package com.phongtro.service.impl;

import com.phongtro.dto.*;
import com.phongtro.entity.*;
import com.phongtro.enums.*;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.*;
import com.phongtro.service.HopDongService;
import com.phongtro.service.ThongBaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class HopDongServiceImpl implements HopDongService {

    private static final List<TrangThaiHopDong> BLOCKING_CONTRACT_STATUSES = List.of(
            TrangThaiHopDong.DANG_HIEU_LUC,
            TrangThaiHopDong.SAP_HET_HAN,
            TrangThaiHopDong.CHO_HIEU_LUC
    );

    private static final List<TrangThaiHoaDon> UNPAID_INVOICE_STATUSES = List.of(
            TrangThaiHoaDon.CHUA_THANH_TOAN,
            TrangThaiHoaDon.THANH_TOAN_MOT_PHAN,
            TrangThaiHoaDon.QUA_HAN
    );

    private static final List<TrangThaiSuaChua> BILLABLE_REPAIR_STATUSES = List.of(
            TrangThaiSuaChua.DA_SUA,
            TrangThaiSuaChua.DA_DONG
    );

    private final HopDongRepository hopDongRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final PhongRepository phongRepository;
    private final NguoiThueRepository nguoiThueRepository;
    private final HoaDonRepository hoaDonRepository;
    private final ChiSoDienNuocRepository chiSoDienNuocRepository;
    private final YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    private final ThanhToanRepository thanhToanRepository;
    private final TraPhongRepository traPhongRepository;
    private final DangKyThueRepository dangKyThueRepository;
    private final ThongBaoService thongBaoService;
    private final NguoiDungRepository nguoiDungRepository;

    @Override
    @Transactional
    public List<HopDongResponse> getAll(TrangThaiHopDong trangThai, Long phongId) {
        syncContractStatuses();
        List<HopDong> list;
        if (phongId != null) {
            list = hopDongRepository.findByPhongId(phongId);
            if (trangThai != null) {
                list = list.stream().filter(h -> h.getTrangThai() == trangThai).toList();
            }
        } else if (trangThai != null) {
            list = hopDongRepository.findByTrangThai(trangThai);
        } else {
            list = hopDongRepository.findAll();
        }
        return list.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public HopDongResponse getById(Long id) {
        HopDong hd = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));
        return toResponse(hd);
    }

    @Override
    @Transactional
    public HopDongResponse create(HopDongRequest request) {
        // 1. Validate thời hạn hợp đồng & số tiền
        LocalDate today = LocalDate.now();
        if (request.getNgayBatDau() == null || request.getNgayKetThuc() == null
                || !request.getNgayKetThuc().isAfter(request.getNgayBatDau())) {
            throw new BusinessException("Ngày kết thúc hợp đồng bắt buộc phải sau ngày bắt đầu!");
        }
        if (request.getNgayBatDau().isBefore(today)) {
            throw new BusinessException("Ngày bắt đầu hợp đồng không được nằm trong quá khứ!");
        }
        if (request.getNgayKetThuc().isBefore(today)) {
            throw new BusinessException("Ngày kết thúc hợp đồng không được nằm trong quá khứ!");
        }
        if (request.getTienThue() == null || request.getTienThue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Tiền thuê hàng tháng phải lớn hơn 0!");
        }
        if (request.getTienCoc() == null || request.getTienCoc().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Tiền cọc không được nhỏ hơn 0!");
        }
        if (request.getChuKyThanhToan() != null && request.getChuKyThanhToan() != 1) {
            throw new BusinessException("Hệ thống áp dụng cố định chu kỳ thanh toán 1 tháng/lần!");
        }

        // 2. Xác định trạng thái hợp đồng tự động chuẩn theo ngày thực tế (LocalDate.now())
        if (request.getTrangThai() == TrangThaiHopDong.DA_THANH_LY
                || request.getTrangThai() == TrangThaiHopDong.DA_HUY
                || request.getTrangThai() == TrangThaiHopDong.DA_HET_HAN) {
            throw new BusinessException("Không thể khởi tạo hợp đồng mới với trạng thái " + request.getTrangThai() + "!");
        }
        TrangThaiHopDong targetStatus;
        if (request.getNgayBatDau().isAfter(today)) {
            targetStatus = TrangThaiHopDong.CHO_HIEU_LUC;
        } else if (!request.getNgayKetThuc().isAfter(today.plusDays(30))) {
            targetStatus = TrangThaiHopDong.SAP_HET_HAN;
        } else {
            targetStatus = TrangThaiHopDong.DANG_HIEU_LUC;
        }

        // 3. Kiểm tra phòng & người đại diện tồn tại
        Phong phong = phongRepository.findById(request.getPhongId())
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", request.getPhongId()));
        NguoiThue nguoiDaiDien = nguoiThueRepository.findById(request.getNguoiDaiDienId())
                .orElseThrow(() -> new ResourceNotFoundException("Người thuê đại diện", request.getNguoiDaiDienId()));

        // 4. BỌC LOGIC KIỂM TRA TRẠNG THÁI PHÒNG 100%
        Optional<DangKyThue> matchedBooking = Optional.empty();
        if (phong.getTrangThai() == TrangThaiPhong.DA_DAT) {
            // Chỉ cho phép lập hợp đồng với phòng DA_DAT nếu đúng khách đã đặt cọc phòng đó
            Optional<DangKyThue> bookingOpt = dangKyThueRepository
                    .findFirstByPhongIdAndTrangThai(phong.getId(), TrangThaiDangKy.DA_COC);
            if (bookingOpt.isEmpty() || !bookingOpt.get().getNguoiThue().getId().equals(nguoiDaiDien.getId())) {
                throw new BusinessException(String.format(
                        "Phòng %s đã được khách khác đặt cọc giữ chỗ, không thể tạo hợp đồng cho %s!",
                        phong.getMaPhong(), nguoiDaiDien.getHoTen()));
            }
            matchedBooking = bookingOpt;
        } else if (phong.getTrangThai() != TrangThaiPhong.TRONG) {
            throw new BusinessException(String.format(
                    "Phòng %s hiện không trống (đang ở trạng thái: %s). Không thể tạo hợp đồng mới!",
                    phong.getMaPhong(), getTrangThaiPhongLabel(phong.getTrangThai())));
        } else {
            matchedBooking = dangKyThueRepository
                    .findFirstByPhongIdAndTrangThai(phong.getId(), TrangThaiDangKy.DA_XAC_NHAN)
                    .filter(b -> b.getNguoiThue() != null && b.getNguoiThue().getId().equals(nguoiDaiDien.getId()))
                    .or(() -> dangKyThueRepository
                            .findFirstByPhongIdAndTrangThai(phong.getId(), TrangThaiDangKy.CHO_XAC_NHAN)
                            .filter(b -> b.getNguoiThue() != null && b.getNguoiThue().getId().equals(nguoiDaiDien.getId())));
        }

        // 5. Phòng vệ kép: Chặn tuyệt đối nếu phòng vẫn còn hợp đồng hiệu lực/chờ hiệu lực trong DB
        if (hopDongRepository.existsByPhongIdAndTrangThaiIn(phong.getId(), BLOCKING_CONTRACT_STATUSES)) {
            throw new BusinessException(String.format(
                    "Phòng %s đã có hợp đồng đang hiệu lực hoặc chờ hiệu lực! Không thể tạo hợp đồng trùng lặp.",
                    phong.getMaPhong()));
        }

        // 6. Kiểm tra danh sách thành viên & sức chứa tối đa của phòng
        Set<Long> allMemberIds = new LinkedHashSet<>();
        allMemberIds.add(nguoiDaiDien.getId());
        if (request.getThanhVienIds() != null) {
            allMemberIds.addAll(request.getThanhVienIds());
        }
        if (phong.getSoNguoiToiDa() != null && allMemberIds.size() > phong.getSoNguoiToiDa()) {
            int coResidentsCount = Math.max(0, allMemberIds.size() - 1);
            throw new BusinessException(String.format(
                    "Tổng số người ở (%d người: 1 đại diện + %d ở chung) vượt quá sức chứa tối đa của phòng %s (%d người)!",
                    allMemberIds.size(), coResidentsCount, phong.getMaPhong(), phong.getSoNguoiToiDa()));
        }

        List<NguoiThue> allMembers = new ArrayList<>();
        allMembers.add(nguoiDaiDien);
        for (Long memberId : allMemberIds) {
            if (!memberId.equals(nguoiDaiDien.getId())) {
                NguoiThue member = nguoiThueRepository.findById(memberId)
                        .orElseThrow(() -> new ResourceNotFoundException("Thành viên ở cùng", memberId));
                allMembers.add(member);
            }
        }

        // Chặn 1 khách thuê nằm trong 2 hợp đồng hiệu lực khác nhau cùng lúc
        for (NguoiThue member : allMembers) {
            ensureTenantNotInAnotherActiveContract(member, null);
        }

        // 7. Sinh mã hợp đồng duy nhất
        String maHopDong = (request.getMaHopDong() != null && !request.getMaHopDong().isBlank())
                ? request.getMaHopDong().trim().toUpperCase()
                : generateUniqueMaHopDong();
        if (hopDongRepository.existsByMaHopDongIgnoreCase(maHopDong)) {
            throw new BusinessException("Mã hợp đồng " + maHopDong + " đã tồn tại!");
        }

        // 8. Lưu hợp đồng
        HopDong hopDong = HopDong.builder()
                .maHopDong(maHopDong)
                .phong(phong)
                .nguoiDaiDien(nguoiDaiDien)
                .ngayBatDau(request.getNgayBatDau())
                .ngayKetThuc(request.getNgayKetThuc())
                .tienThue(request.getTienThue())
                .tienCoc(request.getTienCoc())
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(request.getNgayThanhToanHangThang() != null ? request.getNgayThanhToanHangThang() : 5)
                .quyDinh(request.getQuyDinh() != null ? request.getQuyDinh() : "Thanh toán định kỳ đúng hạn, giữ gìn vệ sinh chung.")
                .trangThai(targetStatus)
                .build();

        HopDong savedContract = hopDongRepository.save(hopDong);

        // 9. Lưu bảng liên kết hợp đồng - người thuê & đồng bộ trạng thái người thuê
        for (NguoiThue member : allMembers) {
            HopDongNguoiThue link = HopDongNguoiThue.builder()
                    .hopDong(savedContract)
                    .nguoiThue(member)
                    .laNguoiDaiDien(member.getId().equals(nguoiDaiDien.getId()))
                    .build();
            hopDongNguoiThueRepository.save(link);

            member.setTrangThai("DANG_THUE");
            nguoiThueRepository.save(member);
        }

        // 10. ĐỒNG BỘ TRẠNG THÁI PHÒNG
        if (targetStatus == TrangThaiHopDong.CHO_HIEU_LUC) {
            phong.setTrangThai(TrangThaiPhong.DA_DAT);
        } else {
            phong.setTrangThai(TrangThaiPhong.DANG_THUE);
        }
        phongRepository.save(phong);

        // 11. Nếu chuyển đổi từ phiếu đặt cọc -> cập nhật trạng thái phiếu đăng ký
        if (matchedBooking.isPresent()) {
            DangKyThue booking = matchedBooking.get();
            booking.setTrangThai(TrangThaiDangKy.DA_LAP_HOP_DONG);
            booking.setXuLyCoc(XuLyCoc.CHUA_XU_LY);
            dangKyThueRepository.save(booking);
        }

        return toResponse(savedContract);
    }

    @Override
    @Transactional(readOnly = true)
    public ThanhLyPreviewResponse previewThanhLy(Long id) {
        return previewThanhLy(id, LocalDate.now());
    }

    @Override
    @Transactional(readOnly = true)
    public ThanhLyPreviewResponse previewThanhLy(Long id, LocalDate ngayTraPhongInput) {
        HopDong hopDong = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));

        LocalDate targetNgayTra = ngayTraPhongInput != null ? ngayTraPhongInput : LocalDate.now();
        BigDecimal congNoHoaDon = calculateUnpaidInvoiceDebt(id);
        UnbilledSettlementBundle bundle = collectUnbilledItems(hopDong);
        MissingLiquidationCheck missingCheck = checkMissingLiquidationData(hopDong, targetNgayTra, bundle);
        BigDecimal tongCongNoQuyetToan = congNoHoaDon.add(bundle.tongKhoanTreo);

        return ThanhLyPreviewResponse.builder()
                .hopDongId(hopDong.getId())
                .maHopDong(hopDong.getMaHopDong())
                .maPhong(hopDong.getPhong() != null ? hopDong.getPhong().getMaPhong() : "")
                .tienCoc(hopDong.getTienCoc() != null ? hopDong.getTienCoc() : BigDecimal.ZERO)
                .congNoHoaDon(congNoHoaDon)
                .tienDienChuaLapHoaDon(bundle.tienDien)
                .tienNuocChuaLapHoaDon(bundle.tienNuoc)
                .tienSuaChuaChuaLapHoaDon(bundle.tienSuaChua)
                .tongKhoanTreo(bundle.tongKhoanTreo)
                .tongCongNoQuyetToan(tongCongNoQuyetToan)
                .danhSachKhoanTreo(bundle.descriptions)
                .thieuChiSoDienKyCuoi(missingCheck.thieuDien)
                .thieuChiSoNuocKyCuoi(missingCheck.thieuNuoc)
                .kyCuoiThang(targetNgayTra.getMonthValue())
                .kyCuoiNam(targetNgayTra.getYear())
                .cacKyThieuHoaDon(missingCheck.cacKyThieuHoaDon)
                .coCanhBaoThieuDuLieu(missingCheck.hasAnyWarning())
                .build();
    }

    private BigDecimal calculateUnpaidInvoiceDebt(Long hopDongId) {
        List<HoaDon> unpaidInvoices = hoaDonRepository.findByHopDongIdAndTrangThaiIn(hopDongId, UNPAID_INVOICE_STATUSES);
        BigDecimal congNo = BigDecimal.ZERO;
        if (unpaidInvoices != null) {
            for (HoaDon hd : unpaidInvoices) {
                BigDecimal daTra = thanhToanRepository.sumSoTienByHoaDonId(hd.getId());
                if (daTra == null) daTra = BigDecimal.ZERO;
                BigDecimal conLai = hd.getTongTien().subtract(daTra);
                if (conLai.compareTo(BigDecimal.ZERO) > 0) {
                    congNo = congNo.add(conLai);
                }
            }
        }
        return congNo;
    }

    private static class UnbilledSettlementBundle {
        final List<ChiSoDienNuoc> meters = new ArrayList<>();
        final List<YeuCauSuaChua> repairs = new ArrayList<>();
        final List<String> descriptions = new ArrayList<>();
        BigDecimal tienDien = BigDecimal.ZERO;
        BigDecimal tienNuoc = BigDecimal.ZERO;
        BigDecimal tienSuaChua = BigDecimal.ZERO;
        BigDecimal tongKhoanTreo = BigDecimal.ZERO;
    }

    private UnbilledSettlementBundle collectUnbilledItems(HopDong hopDong) {
        UnbilledSettlementBundle bundle = new UnbilledSettlementBundle();
        if (hopDong == null || hopDong.getPhong() == null) {
            return bundle;
        }
        Long phongId = hopDong.getPhong().getId();
        YearMonth startYm = hopDong.getNgayBatDau() != null ? YearMonth.from(hopDong.getNgayBatDau()) : null;

        if (chiSoDienNuocRepository != null) {
            List<ChiSoDienNuoc> unbilledMeters = chiSoDienNuocRepository.findByPhongIdAndHoaDonIsNull(phongId);
            if (unbilledMeters != null) {
                for (ChiSoDienNuoc cs : unbilledMeters) {
                    if (cs.getThanhTien() == null || cs.getThanhTien().compareTo(BigDecimal.ZERO) <= 0) {
                        continue;
                    }
                    if (startYm != null && cs.getNam() != null && cs.getThang() != null
                            && YearMonth.of(cs.getNam(), cs.getThang()).isBefore(startYm)) {
                        continue;
                    }
                    bundle.meters.add(cs);
                    if (cs.getLoai() == LoaiDienNuoc.DIEN) {
                        bundle.tienDien = bundle.tienDien.add(cs.getThanhTien());
                        bundle.descriptions.add(String.format("Tiền điện T%02d/%d (%s - %s = %s kWh): %s",
                                cs.getThang(), cs.getNam(),
                                cs.getChiSoCu().stripTrailingZeros().toPlainString(),
                                cs.getChiSoMoi().stripTrailingZeros().toPlainString(),
                                cs.getSoTieuThu().stripTrailingZeros().toPlainString(),
                                formatVnd(cs.getThanhTien())));
                    } else {
                        bundle.tienNuoc = bundle.tienNuoc.add(cs.getThanhTien());
                        bundle.descriptions.add(String.format("Tiền nước T%02d/%d (%s - %s = %s m³): %s",
                                cs.getThang(), cs.getNam(),
                                cs.getChiSoCu().stripTrailingZeros().toPlainString(),
                                cs.getChiSoMoi().stripTrailingZeros().toPlainString(),
                                cs.getSoTieuThu().stripTrailingZeros().toPlainString(),
                                formatVnd(cs.getThanhTien())));
                    }
                }
            }
        }

        if (yeuCauSuaChuaRepository != null) {
            List<YeuCauSuaChua> unbilledRepairs = yeuCauSuaChuaRepository
                    .findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(
                            phongId, "KHACH_THUE", BILLABLE_REPAIR_STATUSES);
            if (unbilledRepairs != null) {
                for (YeuCauSuaChua yc : unbilledRepairs) {
                    if (yc.getChiPhi() == null || yc.getChiPhi().compareTo(BigDecimal.ZERO) <= 0) {
                        continue;
                    }
                    bundle.repairs.add(yc);
                    bundle.tienSuaChua = bundle.tienSuaChua.add(yc.getChiPhi());
                    String tenThietBi = (yc.getTenThietBi() != null && !yc.getTenThietBi().isBlank())
                            ? " - " + yc.getTenThietBi()
                            : "";
                    bundle.descriptions.add(String.format("Sửa chữa %s%s: %s",
                            yc.getMaYeuCau(), tenThietBi, formatVnd(yc.getChiPhi())));
                }
            }
        }

        bundle.tongKhoanTreo = bundle.tienDien.add(bundle.tienNuoc).add(bundle.tienSuaChua);
        return bundle;
    }

    private static class MissingLiquidationCheck {
        boolean thieuDien = false;
        boolean thieuNuoc = false;
        final List<String> cacKyThieuHoaDon = new ArrayList<>();

        boolean hasAnyWarning() {
            return thieuDien || thieuNuoc || !cacKyThieuHoaDon.isEmpty();
        }
    }

    private MissingLiquidationCheck checkMissingLiquidationData(
            HopDong hopDong,
            LocalDate ngayTraPhong,
            UnbilledSettlementBundle bundle) {
        MissingLiquidationCheck check = new MissingLiquidationCheck();
        if (hopDong == null
                || hopDong.getPhong() == null
                || hopDong.getNgayBatDau() == null
                || hopDong.getTrangThai() == TrangThaiHopDong.CHO_HIEU_LUC
                || ngayTraPhong == null
                || ngayTraPhong.isBefore(hopDong.getNgayBatDau())) {
            return check;
        }

        Long phongId = hopDong.getPhong().getId();
        YearMonth startYm = YearMonth.from(hopDong.getNgayBatDau());
        YearMonth endYm = YearMonth.from(ngayTraPhong);
        int finalThang = endYm.getMonthValue();
        int finalNam = endYm.getYear();

        List<HoaDon> allContractInvoices = hoaDonRepository.findByHopDongId(hopDong.getId());
        if (allContractInvoices == null) {
            allContractInvoices = Collections.emptyList();
        }

        // 1. Kiểm tra các kỳ đã phát sinh từ tháng bắt đầu đến tháng trả phòng nhưng chưa có hóa đơn định kỳ
        Set<YearMonth> billedRegularMonths = new HashSet<>();
        boolean finalMonthHasDienInInvoice = false;
        boolean finalMonthHasNuocInInvoice = false;
        for (HoaDon hd : allContractInvoices) {
            if (hd.getTrangThai() == TrangThaiHoaDon.DA_HUY) {
                continue;
            }
            if (hd.getNam() != null && hd.getThang() != null) {
                boolean isSettlementOnly = hd.getLoaiHoaDon() == LoaiHoaDon.QUYET_TOAN
                        || (hd.getMaHoaDon() != null
                                && hd.getMaHoaDon().startsWith("QT-")
                                && (hd.getTienPhong() == null || hd.getTienPhong().compareTo(BigDecimal.ZERO) <= 0));
                if (!isSettlementOnly) {
                    billedRegularMonths.add(YearMonth.of(hd.getNam(), hd.getThang()));
                }
                if (hd.getNam() == finalNam && hd.getThang() == finalThang) {
                    if (hd.getTienDien() != null && hd.getTienDien().compareTo(BigDecimal.ZERO) > 0) {
                        finalMonthHasDienInInvoice = true;
                    }
                    if (hd.getTienNuoc() != null && hd.getTienNuoc().compareTo(BigDecimal.ZERO) > 0) {
                        finalMonthHasNuocInInvoice = true;
                    }
                }
            }
        }

        for (YearMonth ym = startYm; !ym.isAfter(endYm); ym = ym.plusMonths(1)) {
            if (!billedRegularMonths.contains(ym)) {
                check.cacKyThieuHoaDon.add(String.format("T%02d/%d", ym.getMonthValue(), ym.getYear()));
            }
        }

        // 2. Kiểm tra đã ghi chỉ số Điện & Nước cho kỳ trả phòng cuối chưa
        boolean hasDienInBundle = bundle != null && bundle.meters.stream()
                .anyMatch(m -> m.getLoai() == LoaiDienNuoc.DIEN
                        && Objects.equals(m.getThang(), finalThang)
                        && Objects.equals(m.getNam(), finalNam));
        boolean hasNuocInBundle = bundle != null && bundle.meters.stream()
                .anyMatch(m -> m.getLoai() == LoaiDienNuoc.NUOC
                        && Objects.equals(m.getThang(), finalThang)
                        && Objects.equals(m.getNam(), finalNam));

        boolean hasDienReading = hasDienInBundle
                || finalMonthHasDienInInvoice
                || (chiSoDienNuocRepository != null && chiSoDienNuocRepository
                        .existsByPhongIdAndThangAndNamAndLoai(phongId, finalThang, finalNam, LoaiDienNuoc.DIEN));
        boolean hasNuocReading = hasNuocInBundle
                || finalMonthHasNuocInInvoice
                || (chiSoDienNuocRepository != null && chiSoDienNuocRepository
                        .existsByPhongIdAndThangAndNamAndLoai(phongId, finalThang, finalNam, LoaiDienNuoc.NUOC));

        check.thieuDien = !hasDienReading;
        check.thieuNuoc = !hasNuocReading;
        return check;
    }

    @Override
    @Transactional
    public ThanhLyHopDongResponse thanhLy(Long id, ThanhLyHopDongRequest request) {
        HopDong hopDong = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));

        if (hopDong.getTrangThai() == TrangThaiHopDong.DA_THANH_LY) {
            throw new BusinessException("Hợp đồng " + hopDong.getMaHopDong() + " đã được thanh lý trước đó!");
        }
        if (hopDong.getTrangThai() == TrangThaiHopDong.DA_HUY) {
            throw new BusinessException("Hợp đồng " + hopDong.getMaHopDong() + " đã bị hủy, không thể thanh lý!");
        }
        if (hopDong.getTrangThai() == TrangThaiHopDong.CHO_HIEU_LUC) {
            throw new BusinessException("Hợp đồng " + hopDong.getMaHopDong()
                    + " chưa đến ngày bắt đầu hiệu lực, vui lòng sử dụng chức năng Hủy hợp đồng thay vì Thanh lý!");
        }

        BigDecimal tienBoiThuong = (request != null && request.getTienBoiThuong() != null)
                ? request.getTienBoiThuong()
                : BigDecimal.ZERO;
        if (tienBoiThuong.compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Tiền bồi thường hư hại không được âm!");
        }

        LocalDate today = LocalDate.now();
        LocalDate ngayTraPhong = (request != null && request.getNgayTraPhong() != null)
                ? request.getNgayTraPhong()
                : today;
        if (hopDong.getNgayBatDau() != null && ngayTraPhong.isBefore(hopDong.getNgayBatDau())) {
            throw new BusinessException(String.format(
                    "Ngày trả phòng thực tế (%s) không được nhỏ hơn ngày bắt đầu hợp đồng (%s)!",
                    formatDateVN(ngayTraPhong), formatDateVN(hopDong.getNgayBatDau())));
        }
        if (ngayTraPhong.isAfter(today)) {
            throw new BusinessException(String.format(
                    "Ngày trả phòng thực tế (%s) không được nằm trong tương lai! Vui lòng chỉ xác nhận thanh lý khi khách bàn giao phòng thực tế.",
                    formatDateVN(ngayTraPhong)));
        }

        boolean matCoc = request != null && Boolean.TRUE.equals(request.getMatCoc());
        boolean xacNhanBoQuaThieuDuLieu = request != null && Boolean.TRUE.equals(request.getXacNhanBoQuaThieuDuLieu());
        String ghiChu = request != null ? request.getGhiChu() : null;
        if (matCoc) {
            if (ghiChu == null || ghiChu.isBlank()) {
                ghiChu = "Mất cọc (trả phòng trước hạn / vi phạm hợp đồng)";
            } else if (!ghiChu.toLowerCase().contains("mất cọc")) {
                ghiChu = "[Mất cọc] " + ghiChu.trim();
            }
        }

        // 1. Tính tổng công nợ hóa đơn cũ + kiểm soát thiếu chỉ số điện/nước kỳ cuối & thiếu hóa đơn định kỳ
        List<HoaDon> unpaidInvoices = new ArrayList<>();
        List<HoaDon> foundUnpaid = hoaDonRepository.findByHopDongIdAndTrangThaiIn(id, UNPAID_INVOICE_STATUSES);
        if (foundUnpaid != null) {
            unpaidInvoices.addAll(foundUnpaid);
        }
        BigDecimal congNoHoaDonCu = BigDecimal.ZERO;
        for (HoaDon hd : unpaidInvoices) {
            BigDecimal daTra = thanhToanRepository.sumSoTienByHoaDonId(hd.getId());
            if (daTra == null) daTra = BigDecimal.ZERO;
            BigDecimal conLai = hd.getTongTien().subtract(daTra);
            if (conLai.compareTo(BigDecimal.ZERO) > 0) {
                congNoHoaDonCu = congNoHoaDonCu.add(conLai);
            }
        }

        // 1.1. Tự động gom các chỉ số điện nước (hoa_don_id == null) và phiếu sửa chữa KHACH_THUE + (DA_SUA/DA_DONG) còn treo
        UnbilledSettlementBundle unbilledBundle = collectUnbilledItems(hopDong);

        // 1.2. Kiểm soát thiếu chỉ số điện nước kỳ cuối & thiếu hóa đơn định kỳ trước khi chốt thanh lý
        MissingLiquidationCheck missingCheck = checkMissingLiquidationData(hopDong, ngayTraPhong, unbilledBundle);
        if (missingCheck.hasAnyWarning()) {
            if (!xacNhanBoQuaThieuDuLieu) {
                List<String> reasons = new ArrayList<>();
                if (missingCheck.thieuDien || missingCheck.thieuNuoc) {
                    List<String> missingMeters = new ArrayList<>();
                    if (missingCheck.thieuDien) missingMeters.add("Điện");
                    if (missingCheck.thieuNuoc) missingMeters.add("Nước");
                    reasons.add(String.format("chưa ghi chỉ số %s kỳ %02d/%d",
                            String.join(" & ", missingMeters),
                            ngayTraPhong.getMonthValue(), ngayTraPhong.getYear()));
                }
                if (!missingCheck.cacKyThieuHoaDon.isEmpty()) {
                    reasons.add("chưa lập hóa đơn định kỳ các tháng: " + String.join(", ", missingCheck.cacKyThieuHoaDon));
                }
                throw new BusinessException("Không thể thanh lý ngay do " + String.join(" và ", reasons)
                        + ". Vui lòng chốt chỉ số / lập hóa đơn trước khi thanh lý, hoặc tích xác nhận bỏ qua thiếu dữ liệu nếu phòng không phát sinh!");
            } else {
                String skipNote = "[Xác nhận bỏ qua kiểm tra thiếu dữ liệu cuối kỳ]";
                ghiChu = (ghiChu == null || ghiChu.isBlank()) ? skipNote : ghiChu.trim() + " | " + skipNote;
            }
        }
        BigDecimal khoanTreoQuyetToan = unbilledBundle.tongKhoanTreo;
        String maHoaDonQuyetToan = null;
        if (khoanTreoQuyetToan.compareTo(BigDecimal.ZERO) > 0) {
            String baseCode = "QT-" + hopDong.getMaHopDong();
            String candidateCode = baseCode;
            int suffix = 2;
            while (hoaDonRepository.findByMaHoaDon(candidateCode).isPresent()) {
                candidateCode = baseCode + "-" + suffix++;
            }
            maHoaDonQuyetToan = candidateCode;

            HoaDon settlementInv = HoaDon.builder()
                    .maHoaDon(maHoaDonQuyetToan)
                    .hopDong(hopDong)
                    .phong(hopDong.getPhong())
                    .thang(ngayTraPhong.getMonthValue())
                    .nam(ngayTraPhong.getYear())
                    .loaiHoaDon(LoaiHoaDon.QUYET_TOAN)
                    .conHieuLuc(1)
                    .tienPhong(BigDecimal.ZERO)
                    .tienDien(unbilledBundle.tienDien)
                    .tienNuoc(unbilledBundle.tienNuoc)
                    .tienDichVu(BigDecimal.ZERO)
                    .tongTien(khoanTreoQuyetToan)
                    .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN)
                    .hanThanhToan(ngayTraPhong)
                    .ghiChu("Hóa đơn quyết toán điện nước & sửa chữa còn treo khi thanh lý hợp đồng " + hopDong.getMaHopDong())
                    .build();

            List<ChiTietHoaDon> settlementLines = new ArrayList<>();
            for (ChiSoDienNuoc cs : unbilledBundle.meters) {
                boolean isDien = cs.getLoai() == LoaiDienNuoc.DIEN;
                settlementLines.add(ChiTietHoaDon.builder()
                        .hoaDon(settlementInv)
                        .loai(isDien ? "DIEN" : "NUOC")
                        .moTa(String.format("Quyết toán %s T%02d/%d (%s - %s = %s %s)",
                                isDien ? "tiền điện" : "tiền nước",
                                cs.getThang(), cs.getNam(),
                                cs.getChiSoCu().stripTrailingZeros().toPlainString(),
                                cs.getChiSoMoi().stripTrailingZeros().toPlainString(),
                                cs.getSoTieuThu().stripTrailingZeros().toPlainString(),
                                isDien ? "kWh" : "m³"))
                        .soLuong(cs.getSoTieuThu())
                        .donGia(cs.getDonGia())
                        .thanhTien(cs.getThanhTien())
                        .build());
            }
            for (YeuCauSuaChua yc : unbilledBundle.repairs) {
                String tenThietBi = (yc.getTenThietBi() != null && !yc.getTenThietBi().isBlank())
                        ? " (" + yc.getTenThietBi() + ")"
                        : "";
                settlementLines.add(ChiTietHoaDon.builder()
                        .hoaDon(settlementInv)
                        .loai("SUA_CHUA")
                        .moTa("Quyết toán sửa chữa " + yc.getMaYeuCau() + tenThietBi)
                        .soLuong(BigDecimal.ONE)
                        .donGia(yc.getChiPhi())
                        .thanhTien(yc.getChiPhi())
                        .build());
            }
            settlementInv.setChiTietList(settlementLines);
            HoaDon savedSettlement = hoaDonRepository.save(settlementInv);

            // Gắn hoa_don_id để đánh dấu ĐÃ QUYẾT TOÁN -> không bị tính lặp sang khách thuê mới
            for (ChiSoDienNuoc cs : unbilledBundle.meters) {
                cs.setHoaDon(savedSettlement);
                chiSoDienNuocRepository.save(cs);
            }
            for (YeuCauSuaChua yc : unbilledBundle.repairs) {
                yc.setHoaDon(savedSettlement);
                yeuCauSuaChuaRepository.save(yc);
            }
            unpaidInvoices.add(savedSettlement);
        }

        BigDecimal congNo = congNoHoaDonCu.add(khoanTreoQuyetToan);

        // 2. CÔNG THỨC QUYẾT TOÁN HOÀN CỌC CHUẨN:
        // - Nếu matCoc = true (trả trước hạn / vi phạm): Không hoàn cọc (0 đ) và không dùng cọc bù nợ; khách tự tất toán công nợ + bồi thường
        // - Nếu matCoc = false: Hoàn cọc = max(0, Tiền cọc - Công nợ - Bồi thường hư hại)
        BigDecimal tienCoc = hopDong.getTienCoc() != null ? hopDong.getTienCoc() : BigDecimal.ZERO;
        BigDecimal tienCocHoanTra;
        BigDecimal tongTienKhachPhaiDongThem;
        BigDecimal soTienCocDaKhauTru = BigDecimal.ZERO;

        if (matCoc) {
            tienCocHoanTra = BigDecimal.ZERO;
            tongTienKhachPhaiDongThem = congNo.add(tienBoiThuong);
        } else {
            BigDecimal ketQuaQuyetToan = tienCoc.subtract(congNo).subtract(tienBoiThuong);
            if (ketQuaQuyetToan.compareTo(BigDecimal.ZERO) >= 0) {
                tienCocHoanTra = ketQuaQuyetToan;
                tongTienKhachPhaiDongThem = BigDecimal.ZERO;
            } else {
                tienCocHoanTra = BigDecimal.ZERO;
                tongTienKhachPhaiDongThem = ketQuaQuyetToan.abs();
            }

            // 2.1. Khấu trừ tiền cọc vào các hóa đơn còn nợ với phương thức riêng KHAU_TRU_COC (không ghi nhầm thành TIEN_MAT)
            BigDecimal cocConLaiChoCongNo = tienCoc.subtract(tienBoiThuong);
            if (cocConLaiChoCongNo.compareTo(BigDecimal.ZERO) > 0 && congNo.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal soTienCanPhanBo = cocConLaiChoCongNo.min(congNo);
                LocalDateTime nowDt = LocalDateTime.now();
                for (HoaDon inv : unpaidInvoices) {
                    if (soTienCanPhanBo.compareTo(BigDecimal.ZERO) <= 0) break;
                    BigDecimal daTra = thanhToanRepository.sumSoTienByHoaDonId(inv.getId());
                    if (daTra == null) daTra = BigDecimal.ZERO;
                    BigDecimal conLai = inv.getTongTien().subtract(daTra);
                    if (conLai.compareTo(BigDecimal.ZERO) <= 0) continue;

                    BigDecimal soTienKhauTru = soTienCanPhanBo.min(conLai);
                    ThanhToan khauTruPayment = ThanhToan.builder()
                            .hoaDon(inv)
                            .soTien(soTienKhauTru)
                            .ngayThanhToan(nowDt)
                            .phuongThuc(PhuongThucThanhToan.KHAU_TRU_COC)
                            .trangThai(TrangThaiThanhToan.THANH_CONG)
                            .kenhThanhToan("KHAU_TRU_COC")
                            .ngayDuyet(nowDt)
                            .nguoiXacNhan("Hệ thống (Quyết toán thanh lý)")
                            .ghiChu("Khấu trừ từ tiền cọc khi thanh lý hợp đồng " + hopDong.getMaHopDong())
                            .build();
                    thanhToanRepository.save(khauTruPayment);
                    soTienCocDaKhauTru = soTienCocDaKhauTru.add(soTienKhauTru);

                    if (daTra.add(soTienKhauTru).compareTo(inv.getTongTien()) >= 0) {
                        inv.setTrangThai(TrangThaiHoaDon.DA_THANH_TOAN);
                    } else {
                        inv.setTrangThai(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN);
                    }
                    hoaDonRepository.save(inv);
                    soTienCanPhanBo = soTienCanPhanBo.subtract(soTienKhauTru);
                }
            }
        }

        BigDecimal congNoSauKhauTru = congNo.subtract(soTienCocDaKhauTru).max(BigDecimal.ZERO);

        // 3. Ghi nhận biên bản quyết toán trả phòng (bảng tra_phong)
        TraPhong traPhong = TraPhong.builder()
                .hopDong(hopDong)
                .phong(hopDong.getPhong())
                .ngayYeuCau(LocalDate.now())
                .ngayTraPhong(ngayTraPhong)
                .tienCocHoanTra(tienCocHoanTra)
                .congNo(congNo)
                .tienBoiThuong(tienBoiThuong)
                .tongTienConLai(tongTienKhachPhaiDongThem)
                .trangThai(TrangThaiTraPhong.HOAN_THANH)
                .ghiChu(ghiChu)
                .build();
        TraPhong savedTraPhong = traPhongRepository.save(traPhong);

        // 4. Cập nhật trạng thái hợp đồng -> DA_THANH_LY
        TrangThaiHopDong oldTrangThai = hopDong.getTrangThai();
        hopDong.setTrangThai(TrangThaiHopDong.DA_THANH_LY);
        if (ghiChu != null && !ghiChu.isBlank()) {
            String prevNote = hopDong.getQuyDinh() != null ? hopDong.getQuyDinh() + " | " : "";
            hopDong.setQuyDinh(prevNote + "[Thanh lý: " + ghiChu + "]");
        }
        hopDongRepository.save(hopDong);

        // 5. ĐỒNG BỘ TRẠNG THÁI PHÒNG -> TRONG
        Phong phong = hopDong.getPhong();
        phong.setTrangThai(TrangThaiPhong.TRONG);
        phongRepository.save(phong);

        // 6. ĐỒNG BỘ TRẠNG THÁI NGƯỜI THUÊ -> DA_TRA (nếu không còn hợp đồng hiệu lực nào khác)
        releaseTenantsIfNoOtherActiveContract(hopDong);

        // 7. Gửi thông báo Web & Email quyết toán thanh lý tới người thuê
        List<ContractChangeItem> changes = new ArrayList<>();
        changes.add(new ContractChangeItem(
                "Trạng thái hợp đồng",
                getTrangThaiHopDongLabel(oldTrangThai),
                "Đã thanh lý"
        ));
        changes.add(new ContractChangeItem(
                "Ngày trả phòng thực tế",
                formatDateVN(hopDong.getNgayKetThuc()),
                formatDateVN(ngayTraPhong)
        ));
        changes.add(new ContractChangeItem(
                "Chính sách hoàn cọc",
                formatVnd(tienCoc),
                matCoc ? "Không hoàn cọc (Mất cọc)" : "Hoàn trả " + formatVnd(tienCocHoanTra)
        ));
        if (khoanTreoQuyetToan.compareTo(BigDecimal.ZERO) > 0) {
            changes.add(new ContractChangeItem(
                    "Điện nước / Sửa chữa còn treo (" + maHoaDonQuyetToan + ")",
                    formatVnd(khoanTreoQuyetToan),
                    String.join("; ", unbilledBundle.descriptions)
            ));
        }
        if (congNo.compareTo(BigDecimal.ZERO) > 0) {
            changes.add(new ContractChangeItem(
                    "Tổng công nợ quyết toán",
                    formatVnd(congNo),
                    matCoc ? "Khách tự tất toán" : "Đã đối trừ cọc khi quyết toán"
            ));
        }
        if (tienBoiThuong.compareTo(BigDecimal.ZERO) > 0) {
            changes.add(new ContractChangeItem(
                    "Tiền bồi thường hư hại",
                    "0 đ",
                    formatVnd(tienBoiThuong)
            ));
        }
        if (tongTienKhachPhaiDongThem.compareTo(BigDecimal.ZERO) > 0) {
            changes.add(new ContractChangeItem(
                    "Số tiền khách cần đóng thêm",
                    "0 đ",
                    formatVnd(tongTienKhachPhaiDongThem)
            ));
        }
        notifySafe(
                hopDong,
                "HOP_DONG_THANH_LY",
                "Biên bản quyết toán thanh lý " + hopDong.getMaHopDong() + " - Phòng " + phong.getMaPhong(),
                "Hợp đồng thuê phòng của bạn đã hoàn tất thanh lý & quyết toán tiền cọc:",
                changes,
                Collections.emptyList()
        );

        return ThanhLyHopDongResponse.builder()
                .traPhongId(savedTraPhong.getId())
                .hopDongId(hopDong.getId())
                .maHopDong(hopDong.getMaHopDong())
                .phongId(phong.getId())
                .maPhong(phong.getMaPhong())
                .ngayTraPhong(ngayTraPhong)
                .tienCocBanDau(tienCoc)
                .congNoHoaDonCu(congNoHoaDonCu)
                .khoanTreoQuyetToan(khoanTreoQuyetToan)
                .maHoaDonQuyetToan(maHoaDonQuyetToan)
                .chiTietKhoanTreo(unbilledBundle.descriptions)
                .tongCongNoTruocKhauTru(congNo)
                .soTienCocDaKhauTru(soTienCocDaKhauTru)
                .congNoConLai(congNoSauKhauTru)
                .tienBoiThuong(tienBoiThuong)
                .matCoc(matCoc)
                .tienCocHoanTra(tienCocHoanTra)
                .tongTienKhachPhaiDongThem(tongTienKhachPhaiDongThem)
                .ghiChu(ghiChu)
                .thongBao(String.format(
                        matCoc
                                ? "Đã thanh lý hợp đồng %s (Không hoàn cọc / Mất cọc) và chuyển phòng %s về trạng thái TRỐNG."
                                : "Đã thanh lý hợp đồng %s và chuyển phòng %s về trạng thái TRỐNG.",
                        hopDong.getMaHopDong(), phong.getMaPhong()))
                .build();
    }

    @Override
    @Transactional
    public HopDongResponse huy(Long id, String lyDo) {
        HopDong hopDong = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));

        if (hopDong.getTrangThai() == TrangThaiHopDong.DA_THANH_LY || hopDong.getTrangThai() == TrangThaiHopDong.DA_HUY) {
            throw new BusinessException("Hợp đồng đã kết thúc (" + hopDong.getTrangThai() + "), không thể hủy!");
        }

        // Không cho phép hủy nếu đã có hóa đơn phát sinh thanh toán -> bắt buộc phải làm thủ tục Thanh lý
        List<HoaDon> contractInvoices = hoaDonRepository.findByHopDongId(id);
        for (HoaDon inv : contractInvoices) {
            if (thanhToanRepository.existsByHoaDonId(inv.getId())) {
                throw new BusinessException(
                        "Hợp đồng đã có giao dịch thu tiền hóa đơn! Vui lòng thực hiện Thanh lý hợp đồng để quyết toán cọc thay vì Hủy.");
            }
        }

        // Hủy các hóa đơn chưa thanh toán của hợp đồng này (nếu có)
        for (HoaDon inv : contractInvoices) {
            inv.setTrangThai(TrangThaiHoaDon.DA_HUY);
            inv.setConHieuLuc(null);
            hoaDonRepository.save(inv);
        }

        hopDong.setTrangThai(TrangThaiHopDong.DA_HUY);
        if (lyDo != null && !lyDo.isBlank()) {
            String prevNote = hopDong.getQuyDinh() != null ? hopDong.getQuyDinh() + " | " : "";
            hopDong.setQuyDinh(prevNote + "[Đã hủy: " + lyDo + "]");
        }
        HopDong saved = hopDongRepository.save(hopDong);

        // Giải phóng phòng về TRONG
        Phong phong = hopDong.getPhong();
        phong.setTrangThai(TrangThaiPhong.TRONG);
        phongRepository.save(phong);

        releaseTenantsIfNoOtherActiveContract(hopDong);

        return toResponse(saved);
    }

    @Override
    @Transactional
    public HopDongResponse giaHan(Long id, GiaHanHopDongRequest request) {
        HopDong hopDong = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));

        if (hopDong.getTrangThai() == TrangThaiHopDong.DA_THANH_LY || hopDong.getTrangThai() == TrangThaiHopDong.DA_HUY) {
            throw new BusinessException("Không thể gia hạn hợp đồng đã thanh lý hoặc đã hủy!");
        }
        LocalDate today = LocalDate.now();
        if (request.getNgayKetThucMoi().isBefore(today)) {
            throw new BusinessException("Ngày kết thúc mới không được nằm trong quá khứ!");
        }
        if (!request.getNgayKetThucMoi().isAfter(hopDong.getNgayKetThuc())) {
            throw new BusinessException("Ngày kết thúc mới phải sau ngày kết thúc hiện tại (" + hopDong.getNgayKetThuc() + ")!");
        }

        LocalDate oldNgayKetThuc = hopDong.getNgayKetThuc();
        BigDecimal oldTienThue = hopDong.getTienThue();

        hopDong.setNgayKetThuc(request.getNgayKetThucMoi());
        if (request.getTienThueMoi() != null) {
            hopDong.setTienThue(request.getTienThueMoi());
        }
        hopDong.setTrangThai(!request.getNgayKetThucMoi().isAfter(today.plusDays(30))
                ? TrangThaiHopDong.SAP_HET_HAN
                : TrangThaiHopDong.DANG_HIEU_LUC);
        if (request.getGhiChu() != null && !request.getGhiChu().isBlank()) {
            String prevNote = hopDong.getQuyDinh() != null ? hopDong.getQuyDinh() + " | " : "";
            hopDong.setQuyDinh(prevNote + "[Gia hạn đến " + request.getNgayKetThucMoi() + ": " + request.getGhiChu() + "]");
        }

        Phong phong = hopDong.getPhong();
        if (phong.getTrangThai() != TrangThaiPhong.DANG_THUE) {
            phong.setTrangThai(TrangThaiPhong.DANG_THUE);
            phongRepository.save(phong);
        }

        HopDong saved = hopDongRepository.save(hopDong);

        List<ContractChangeItem> changes = new ArrayList<>();
        changes.add(new ContractChangeItem(
                "Ngày kết thúc hợp đồng",
                formatDateVN(oldNgayKetThuc),
                formatDateVN(saved.getNgayKetThuc())
        ));
        if (request.getTienThueMoi() != null && !sameMoney(oldTienThue, saved.getTienThue())) {
            changes.add(new ContractChangeItem(
                    "Giá thuê hàng tháng",
                    formatVnd(oldTienThue),
                    formatVnd(saved.getTienThue())
            ));
        }
        if (request.getGhiChu() != null && !request.getGhiChu().isBlank()) {
            changes.add(new ContractChangeItem(
                    "Ghi chú gia hạn",
                    "Không có",
                    request.getGhiChu().trim()
            ));
        }
        notifySafe(
                saved,
                "HOP_DONG_GIA_HAN",
                "Gia hạn hợp đồng " + saved.getMaHopDong() + " - Phòng " + getMaPhongSafe(saved),
                "Hợp đồng thuê phòng của bạn vừa được gia hạn với các thay đổi sau:",
                changes,
                Collections.emptyList()
        );

        return toResponse(saved);
    }

    @Override
    @Transactional
    public HopDongResponse updateThanhVien(Long id, UpdateThanhVienHopDongRequest request) {
        HopDong hopDong = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));

        if (!BLOCKING_CONTRACT_STATUSES.contains(hopDong.getTrangThai())) {
            throw new BusinessException(
                    "Chỉ có thể cập nhật người đại diện và người ở chung cho hợp đồng đang hiệu lực hoặc chờ hiệu lực!");
        }

        Phong phong = hopDong.getPhong();
        NguoiThue newRep = nguoiThueRepository.findById(request.getNguoiDaiDienId())
                .orElseThrow(() -> new ResourceNotFoundException("Người đại diện thuê", request.getNguoiDaiDienId()));

        Set<Long> newMemberIds = new LinkedHashSet<>();
        newMemberIds.add(newRep.getId());
        if (request.getThanhVienIds() != null) {
            newMemberIds.addAll(request.getThanhVienIds());
        }

        if (phong != null && phong.getSoNguoiToiDa() != null && newMemberIds.size() > phong.getSoNguoiToiDa()) {
            int coResidentsCount = Math.max(0, newMemberIds.size() - 1);
            throw new BusinessException(String.format(
                    "Tổng số người ở (%d người: 1 đại diện + %d ở chung) vượt quá số lượng tối đa cho phép của phòng %s (%d người)!",
                    newMemberIds.size(), coResidentsCount, phong.getMaPhong(), phong.getSoNguoiToiDa()));
        }

        List<NguoiThue> targetMembers = new ArrayList<>();
        targetMembers.add(newRep);
        for (Long memberId : newMemberIds) {
            if (!memberId.equals(newRep.getId())) {
                NguoiThue member = nguoiThueRepository.findById(memberId)
                        .orElseThrow(() -> new ResourceNotFoundException("Thành viên ở cùng", memberId));
                targetMembers.add(member);
            }
        }

        // Kiểm tra không cho ghép khách đang ở hợp đồng hiệu lực của phòng khác vào hợp đồng này
        List<HopDongNguoiThue> existingLinks = hopDongNguoiThueRepository.findByHopDongId(id);
        Long oldRepId = hopDong.getNguoiDaiDien() != null ? hopDong.getNguoiDaiDien().getId() : null;
        String oldRepName = hopDong.getNguoiDaiDien() != null ? hopDong.getNguoiDaiDien().getHoTen() : "Chưa có";
        Set<String> oldCoResidentNames = new LinkedHashSet<>();
        Set<Long> existingMemberIds = new HashSet<>();
        if (hopDong.getNguoiDaiDien() != null) {
            existingMemberIds.add(hopDong.getNguoiDaiDien().getId());
        }
        for (HopDongNguoiThue link : existingLinks) {
            NguoiThue linkedTenant = link.getNguoiThue();
            existingMemberIds.add(linkedTenant.getId());
            if (!Objects.equals(linkedTenant.getId(), oldRepId)) {
                oldCoResidentNames.add(linkedTenant.getHoTen());
            }
        }

        for (NguoiThue member : targetMembers) {
            if (!existingMemberIds.contains(member.getId())) {
                ensureTenantNotInAnotherActiveContract(member, id);
            }
        }

        // Gỡ bỏ các thành viên không còn trong danh sách mới
        Map<Long, HopDongNguoiThue> linkByTenantId = new HashMap<>();
        List<NguoiThue> removedTenants = new ArrayList<>();
        for (HopDongNguoiThue link : existingLinks) {
            Long tid = link.getNguoiThue().getId();
            if (!newMemberIds.contains(tid)) {
                hopDongNguoiThueRepository.delete(link);
                removedTenants.add(link.getNguoiThue());
            } else {
                linkByTenantId.put(tid, link);
            }
        }

        for (NguoiThue removed : removedTenants) {
            boolean hasOtherActive = isTenantInOtherActiveContract(removed.getId(), id);
            if (!hasOtherActive) {
                removed.setTrangThai("DA_TRA");
                nguoiThueRepository.save(removed);
            }
        }

        // Cập nhật / thêm mới liên kết thành viên & vai trò người đại diện
        for (NguoiThue member : targetMembers) {
            boolean isRep = member.getId().equals(newRep.getId());
            HopDongNguoiThue existingLink = linkByTenantId.get(member.getId());
            if (existingLink != null) {
                if (!Boolean.valueOf(isRep).equals(existingLink.getLaNguoiDaiDien())) {
                    existingLink.setLaNguoiDaiDien(isRep);
                    hopDongNguoiThueRepository.save(existingLink);
                }
            } else {
                hopDongNguoiThueRepository.save(HopDongNguoiThue.builder()
                        .hopDong(hopDong)
                        .nguoiThue(member)
                        .laNguoiDaiDien(isRep)
                        .build());
            }

            if (!"DANG_THUE".equals(member.getTrangThai())) {
                member.setTrangThai("DANG_THUE");
                nguoiThueRepository.save(member);
            }
        }

        hopDong.setNguoiDaiDien(newRep);
        HopDong saved = hopDongRepository.save(hopDong);

        Set<String> newCoResidentNames = new LinkedHashSet<>();
        for (NguoiThue member : targetMembers) {
            if (!Objects.equals(member.getId(), newRep.getId())) {
                newCoResidentNames.add(member.getHoTen());
            }
        }
        List<ContractChangeItem> memberChanges = new ArrayList<>();
        if (!Objects.equals(oldRepId, newRep.getId())) {
            memberChanges.add(new ContractChangeItem("Người đại diện phòng", oldRepName, newRep.getHoTen()));
        }
        if (!existingMemberIds.equals(newMemberIds) || !Objects.equals(oldRepId, newRep.getId())) {
            String oldCoDisplay = oldCoResidentNames.isEmpty() ? "Không có" : String.join(", ", oldCoResidentNames);
            String newCoDisplay = newCoResidentNames.isEmpty() ? "Không có" : String.join(", ", newCoResidentNames);
            if (!Objects.equals(oldCoDisplay, newCoDisplay)) {
                memberChanges.add(new ContractChangeItem("Thành viên ở chung", oldCoDisplay, newCoDisplay));
            }
        }
        if (!memberChanges.isEmpty()) {
            notifySafe(
                    saved,
                    "HOP_DONG_THANH_VIEN",
                    "Cập nhật thành viên hợp đồng " + saved.getMaHopDong() + " - Phòng " + getMaPhongSafe(saved),
                    "Ban quản lý vừa cập nhật danh sách Người đại diện / Thành viên ở chung:",
                    memberChanges,
                    removedTenants
            );
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public HopDongResponse update(Long id, UpdateHopDongRequest request) {
        HopDong hopDong = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));

        if (!BLOCKING_CONTRACT_STATUSES.contains(hopDong.getTrangThai())) {
            throw new BusinessException(
                    "Chỉ có thể chỉnh sửa hợp đồng đang hiệu lực, sắp hết hạn hoặc chờ hiệu lực! Hợp đồng đã kết thúc được khóa để bảo toàn lịch sử.");
        }

        if (request.getTienThue() == null || request.getTienThue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Tiền thuê hàng tháng phải lớn hơn 0!");
        }
        if (request.getTienCoc() == null || request.getTienCoc().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Tiền cọc không được nhỏ hơn 0!");
        }
        if (request.getChuKyThanhToan() != null && request.getChuKyThanhToan() != 1) {
            throw new BusinessException("Hệ thống áp dụng cố định chu kỳ thanh toán 1 tháng/lần!");
        }
        if (request.getNgayThanhToanHangThang() == null
                || request.getNgayThanhToanHangThang() < 1
                || request.getNgayThanhToanHangThang() > 28) {
            throw new BusinessException("Ngày đóng tiền hàng tháng phải từ ngày 1 đến ngày 28!");
        }

        BigDecimal oldTienThue = hopDong.getTienThue();
        BigDecimal oldTienCoc = hopDong.getTienCoc();
        Integer oldChuKy = hopDong.getChuKyThanhToan();
        Integer oldNgayDong = hopDong.getNgayThanhToanHangThang();
        String oldQuyDinh = hopDong.getQuyDinh();

        hopDong.setTienThue(request.getTienThue());
        hopDong.setTienCoc(request.getTienCoc());
        hopDong.setChuKyThanhToan(1);
        hopDong.setNgayThanhToanHangThang(request.getNgayThanhToanHangThang());
        if (request.getQuyDinh() != null) {
            hopDong.setQuyDinh(request.getQuyDinh().trim());
        }

        HopDong saved = hopDongRepository.save(hopDong);

        List<ContractChangeItem> changes = new ArrayList<>();
        if (!sameMoney(oldTienThue, saved.getTienThue())) {
            changes.add(new ContractChangeItem(
                    "Giá thuê hàng tháng",
                    formatVnd(oldTienThue),
                    formatVnd(saved.getTienThue())
            ));
        }
        if (!sameMoney(oldTienCoc, saved.getTienCoc())) {
            changes.add(new ContractChangeItem(
                    "Tiền cọc giữ chỗ",
                    formatVnd(oldTienCoc),
                    formatVnd(saved.getTienCoc())
            ));
        }
        if (!Objects.equals(oldChuKy, saved.getChuKyThanhToan())) {
            changes.add(new ContractChangeItem(
                    "Chu kỳ thanh toán",
                    formatCycle(oldChuKy),
                    formatCycle(saved.getChuKyThanhToan())
            ));
        }
        if (!Objects.equals(oldNgayDong, saved.getNgayThanhToanHangThang())) {
            changes.add(new ContractChangeItem(
                    "Ngày đóng tiền hàng tháng",
                    formatPayDay(oldNgayDong),
                    formatPayDay(saved.getNgayThanhToanHangThang())
            ));
        }
        if (request.getQuyDinh() != null && !Objects.equals(normalizeText(oldQuyDinh), normalizeText(saved.getQuyDinh()))) {
            changes.add(new ContractChangeItem(
                    "Điều khoản / Quy định",
                    displayTextOrDash(oldQuyDinh),
                    displayTextOrDash(saved.getQuyDinh())
            ));
        }

        if (!changes.isEmpty()) {
            notifySafe(
                    saved,
                    "HOP_DONG_THAY_DOI",
                    "Cập nhật hợp đồng " + saved.getMaHopDong() + " - Phòng " + getMaPhongSafe(saved),
                    "Ban quản lý vừa cập nhật điều khoản hợp đồng thuê phòng của bạn:",
                    changes,
                    Collections.emptyList()
            );
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        HopDong hopDong = hopDongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hợp đồng", id));

        if (BLOCKING_CONTRACT_STATUSES.contains(hopDong.getTrangThai())
                || hopDong.getTrangThai() == TrangThaiHopDong.DA_HET_HAN) {
            throw new BusinessException(
                    "Hợp đồng chưa được thanh lý hoặc hủy! Vui lòng thực hiện Thanh lý để quyết toán cọc và giải phóng phòng trước khi xóa.");
        }
        if (hoaDonRepository.existsByHopDongId(id)) {
            throw new BusinessException(
                    "Không thể xóa hợp đồng đã có lịch sử hóa đơn lưu trữ!");
        }

        hopDongRepository.deleteById(id);
    }

    /**
     * Tự động đồng bộ trạng thái hợp đồng theo ngày hiện tại (LocalDate.now()):
     * - CHO_HIEU_LUC đến ngày bắt đầu -> DANG_HIEU_LUC (+ phòng -> DANG_THUE)
     * - DANG_HIEU_LUC / SAP_HET_HAN quá ngày kết thúc -> DA_HET_HAN
     * - Còn <= 30 ngày đến hạn -> SAP_HET_HAN
     */
    @Override
    @Scheduled(cron = "0 0 1 * * *")
    @Transactional
    public void syncContractStatuses() {
        LocalDate today = LocalDate.now();
        LocalDate expiringThreshold = today.plusDays(30);
        List<HopDong> all = hopDongRepository.findAll();

        for (HopDong hd : all) {
            TrangThaiHopDong st = hd.getTrangThai();
            if (st == TrangThaiHopDong.DA_THANH_LY || st == TrangThaiHopDong.DA_HUY) {
                continue;
            }
            if (hd.getNgayBatDau() == null || hd.getNgayKetThuc() == null) {
                continue;
            }

            TrangThaiHopDong expected;
            if (hd.getNgayKetThuc().isBefore(today)) {
                expected = TrangThaiHopDong.DA_HET_HAN;
            } else if (hd.getNgayBatDau().isAfter(today)) {
                expected = TrangThaiHopDong.CHO_HIEU_LUC;
            } else if (!hd.getNgayKetThuc().isAfter(expiringThreshold)) {
                expected = TrangThaiHopDong.SAP_HET_HAN;
            } else {
                expected = TrangThaiHopDong.DANG_HIEU_LUC;
            }

            if (st != expected) {
                hd.setTrangThai(expected);
                hopDongRepository.save(hd);

                // Nếu hợp đồng chuyển từ CHO_HIEU_LUC sang đang hiệu lực -> phòng chuyển sang DANG_THUE
                if ((expected == TrangThaiHopDong.DANG_HIEU_LUC || expected == TrangThaiHopDong.SAP_HET_HAN)
                        && hd.getPhong() != null && hd.getPhong().getTrangThai() == TrangThaiPhong.DA_DAT) {
                    hd.getPhong().setTrangThai(TrangThaiPhong.DANG_THUE);
                    phongRepository.save(hd.getPhong());
                }
            }
        }
    }

    private void ensureTenantNotInAnotherActiveContract(NguoiThue tenant, Long currentContractId) {
        Optional<HopDong> otherRepContract = currentContractId == null
                ? hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(tenant.getId(), BLOCKING_CONTRACT_STATUSES)
                : hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(tenant.getId(), BLOCKING_CONTRACT_STATUSES)
                        .filter(h -> !h.getId().equals(currentContractId));

        if (otherRepContract.isPresent()) {
            HopDong other = otherRepContract.get();
            throw new BusinessException(String.format(
                    "Khách thuê %s hiện đang là Người đại diện của phòng %s (%s). Vui lòng đổi người đại diện hoặc thanh lý hợp đồng cũ trước!",
                    tenant.getHoTen(),
                    other.getPhong() != null ? other.getPhong().getMaPhong() : "?",
                    other.getMaHopDong()));
        }

        Optional<HopDongNguoiThue> otherMemberLink = hopDongNguoiThueRepository.findByNguoiThueId(tenant.getId())
                .stream()
                .filter(l -> BLOCKING_CONTRACT_STATUSES.contains(l.getHopDong().getTrangThai()))
                .filter(l -> currentContractId == null || !l.getHopDong().getId().equals(currentContractId))
                .findFirst();

        if (otherMemberLink.isPresent()) {
            HopDong other = otherMemberLink.get().getHopDong();
            throw new BusinessException(String.format(
                    "Khách thuê %s hiện đang ở phòng %s (%s). Vui lòng gỡ khỏi phòng cũ trước khi thêm vào hợp đồng mới!",
                    tenant.getHoTen(),
                    other.getPhong() != null ? other.getPhong().getMaPhong() : "?",
                    other.getMaHopDong()));
        }
    }

    private boolean isTenantInOtherActiveContract(Long tenantId, Long excludedContractId) {
        boolean isRepInOtherActive = hopDongRepository.existsByNguoiDaiDienIdAndIdNotAndTrangThaiIn(
                tenantId, excludedContractId, BLOCKING_CONTRACT_STATUSES);
        boolean isMemberInOtherActive = hopDongNguoiThueRepository.findByNguoiThueId(tenantId)
                .stream()
                .anyMatch(l -> !l.getHopDong().getId().equals(excludedContractId)
                        && BLOCKING_CONTRACT_STATUSES.contains(l.getHopDong().getTrangThai()));
        return isRepInOtherActive || isMemberInOtherActive;
    }

    private void releaseTenantsIfNoOtherActiveContract(HopDong terminatedContract) {
        Set<NguoiThue> tenantsToCheck = new LinkedHashSet<>();
        if (terminatedContract.getNguoiDaiDien() != null) {
            tenantsToCheck.add(terminatedContract.getNguoiDaiDien());
        }
        List<HopDongNguoiThue> links = hopDongNguoiThueRepository.findByHopDongId(terminatedContract.getId());
        for (HopDongNguoiThue link : links) {
            tenantsToCheck.add(link.getNguoiThue());
        }

        for (NguoiThue tenant : tenantsToCheck) {
            boolean isRepInOtherActive = hopDongRepository.existsByNguoiDaiDienIdAndIdNotAndTrangThaiIn(
                    tenant.getId(), terminatedContract.getId(), BLOCKING_CONTRACT_STATUSES);
            boolean isMemberInOtherActive = hopDongNguoiThueRepository.findByNguoiThueId(tenant.getId())
                    .stream()
                    .anyMatch(l -> !l.getHopDong().getId().equals(terminatedContract.getId())
                            && BLOCKING_CONTRACT_STATUSES.contains(l.getHopDong().getTrangThai()));
            if (!isRepInOtherActive && !isMemberInOtherActive) {
                tenant.setTrangThai("DA_TRA");
                nguoiThueRepository.save(tenant);
            }
        }
    }

    private String generateUniqueMaHopDong() {
        int year = LocalDate.now().getYear();
        String code;
        do {
            int rand = 100 + new Random().nextInt(900);
            code = "HD-" + year + "-" + rand;
        } while (hopDongRepository.existsByMaHopDongIgnoreCase(code));
        return code;
    }

    private String getTrangThaiPhongLabel(TrangThaiPhong st) {
        return switch (st) {
            case TRONG -> "Trống";
            case DANG_THUE -> "Đang thuê";
            case DA_DAT -> "Đã đặt cọc";
            case DANG_SUA_CHUA -> "Đang sửa chữa";
            case CHO_THANH_LY -> "Chờ thanh lý";
            case NGUNG_SU_DUNG -> "Ngưng sử dụng";
        };
    }

    private HopDongResponse toResponse(HopDong hd) {
        List<HopDongNguoiThue> links = hopDongNguoiThueRepository.findByHopDongId(hd.getId());
        Map<Long, ThanhVienPhongDTO> memberMap = new LinkedHashMap<>();

        if (hd.getNguoiDaiDien() != null) {
            NguoiThue rep = hd.getNguoiDaiDien();
            memberMap.put(rep.getId(), ThanhVienPhongDTO.builder()
                    .nguoiThueId(rep.getId())
                    .hoTen(rep.getHoTen())
                    .soDienThoai(rep.getSoDienThoai())
                    .cccd(rep.getCccd())
                    .laNguoiDaiDien(true)
                    .coTaiKhoan(rep.getNguoiDung() != null)
                    .build());
        }

        for (HopDongNguoiThue link : links) {
            NguoiThue nt = link.getNguoiThue();
            if (nt == null || memberMap.containsKey(nt.getId())) {
                continue;
            }
            boolean isRep = Boolean.TRUE.equals(link.getLaNguoiDaiDien())
                    || (hd.getNguoiDaiDien() != null && hd.getNguoiDaiDien().getId().equals(nt.getId()));
            memberMap.put(nt.getId(), ThanhVienPhongDTO.builder()
                    .nguoiThueId(nt.getId())
                    .hoTen(nt.getHoTen())
                    .soDienThoai(nt.getSoDienThoai())
                    .cccd(nt.getCccd())
                    .laNguoiDaiDien(isRep)
                    .coTaiKhoan(nt.getNguoiDung() != null)
                    .build());
        }

        List<ThanhVienPhongDTO> danhSachNguoiO = memberMap.values().stream()
                .sorted(Comparator.comparing(m -> !Boolean.TRUE.equals(m.getLaNguoiDaiDien())))
                .toList();
        List<String> thanhVien = danhSachNguoiO.stream()
                .map(ThanhVienPhongDTO::getHoTen)
                .toList();

        return HopDongResponse.builder()
                .id(hd.getId())
                .maHopDong(hd.getMaHopDong())
                .phongId(hd.getPhong().getId())
                .maPhong(hd.getPhong().getMaPhong())
                .tenKhu(hd.getPhong().getKhuNha() != null ? hd.getPhong().getKhuNha().getTenKhu() : null)
                .nguoiDaiDienId(hd.getNguoiDaiDien().getId())
                .tenNguoiDaiDien(hd.getNguoiDaiDien().getHoTen())
                .sdtNguoiDaiDien(hd.getNguoiDaiDien().getSoDienThoai())
                .soNguoiToiDa(hd.getPhong() != null ? hd.getPhong().getSoNguoiToiDa() : null)
                .danhSachThanhVien(thanhVien)
                .danhSachNguoiO(danhSachNguoiO)
                .ngayBatDau(hd.getNgayBatDau())
                .ngayKetThuc(hd.getNgayKetThuc())
                .tienThue(hd.getTienThue())
                .tienCoc(hd.getTienCoc())
                .chuKyThanhToan(hd.getChuKyThanhToan())
                .ngayThanhToanHangThang(hd.getNgayThanhToanHangThang())
                .quyDinh(hd.getQuyDinh())
                .trangThai(hd.getTrangThai())
                .build();
    }

    private void notifySafe(
            HopDong hopDong,
            String loai,
            String tieuDe,
            String tomTat,
            List<ContractChangeItem> changes,
            Collection<NguoiThue> extraTenants) {
        if (thongBaoService == null) {
            return;
        }
        thongBaoService.notifyContractChange(
                hopDong,
                loai,
                tieuDe,
                tomTat,
                changes,
                resolveCurrentActor(),
                extraTenants
        );
    }

    private NguoiDung resolveCurrentActor() {
        if (nguoiDungRepository == null) {
            return null;
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return null;
        }
        return nguoiDungRepository.findByEmail(auth.getName()).orElse(null);
    }

    private String getMaPhongSafe(HopDong hopDong) {
        return (hopDong.getPhong() != null && hopDong.getPhong().getMaPhong() != null)
                ? hopDong.getPhong().getMaPhong()
                : "";
    }

    private boolean sameMoney(BigDecimal a, BigDecimal b) {
        if (a == null && b == null) return true;
        if (a == null || b == null) return false;
        return a.compareTo(b) == 0;
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) {
            return "0 đ";
        }
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"));
        nf.setMaximumFractionDigits(0);
        return nf.format(amount) + " đ";
    }

    private String formatDateVN(LocalDate date) {
        if (date == null) {
            return "-";
        }
        return date.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
    }

    private String formatCycle(Integer cycle) {
        return (cycle != null ? cycle : 1) + " tháng/lần";
    }

    private String formatPayDay(Integer day) {
        return "Ngày " + (day != null ? day : 5) + " hàng tháng";
    }

    private String normalizeText(String text) {
        return text == null ? "" : text.replaceAll("\\r?\\n+", "; ").trim();
    }

    private String displayTextOrDash(String text) {
        String normalized = normalizeText(text);
        return normalized.isEmpty() ? "Không có" : normalized;
    }

    private String getTrangThaiHopDongLabel(TrangThaiHopDong st) {
        if (st == null) return "-";
        return switch (st) {
            case DANG_HIEU_LUC -> "Đang hiệu lực";
            case SAP_HET_HAN -> "Sắp hết hạn";
            case DA_HET_HAN -> "Đã hết hạn";
            case DA_THANH_LY -> "Đã thanh lý";
            case DA_HUY -> "Đã hủy";
            case CHO_HIEU_LUC -> "Chờ hiệu lực";
        };
    }
}
