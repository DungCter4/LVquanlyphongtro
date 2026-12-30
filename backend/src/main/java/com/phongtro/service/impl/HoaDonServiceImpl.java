package com.phongtro.service.impl;

import com.phongtro.dto.*;
import com.phongtro.entity.*;
import com.phongtro.enums.DonViTinh;
import com.phongtro.enums.LoaiDienNuoc;
import com.phongtro.enums.LoaiHoaDon;
import com.phongtro.enums.PhuongThucThanhToan;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiSuaChua;
import com.phongtro.enums.TrangThaiThanhToan;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.*;
import com.phongtro.service.HoaDonService;
import com.phongtro.service.ThongBaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HoaDonServiceImpl implements HoaDonService {

    private static final BigDecimal DEFAULT_GIA_DIEN = BigDecimal.valueOf(3500);
    private static final BigDecimal DEFAULT_GIA_NUOC = BigDecimal.valueOf(20000);
    public static final int MAX_PAYMENT_INSTALLMENTS = 2;
    public static final int MIN_FIRST_INSTALLMENT_PERCENT = 20;

    public static BigDecimal computeMinFirstInstallment(BigDecimal tongTien, BigDecimal technicalMin) {
        BigDecimal floor = (technicalMin != null && technicalMin.compareTo(BigDecimal.ZERO) > 0)
                ? technicalMin
                : BigDecimal.valueOf(1000);
        if (tongTien == null || tongTien.compareTo(BigDecimal.ZERO) <= 0) {
            return floor;
        }
        // 20% tổng hóa đơn, làm tròn xuống bội số 1.000 đ cho số đẹp
        BigDecimal rawPercent = tongTien.multiply(BigDecimal.valueOf(MIN_FIRST_INSTALLMENT_PERCENT))
                .divide(BigDecimal.valueOf(100), 0, java.math.RoundingMode.DOWN);
        BigDecimal rounded = rawPercent.divide(BigDecimal.valueOf(1000), 0, java.math.RoundingMode.DOWN)
                .multiply(BigDecimal.valueOf(1000));
        BigDecimal effective = rounded.compareTo(floor) > 0 ? rounded : floor;
        return effective.compareTo(tongTien) > 0 ? tongTien : effective;
    }

    public static void validateInstallmentPolicy(
            HoaDon hoaDon,
            BigDecimal soTien,
            BigDecimal conLai,
            long confirmedCount,
            long pendingCount,
            BigDecimal pendingAmount,
            BigDecimal technicalMin) {
        BigDecimal safePending = pendingAmount != null ? pendingAmount : BigDecimal.ZERO;
        long usedSlots = confirmedCount + pendingCount;
        BigDecimal effectiveRemaining = conLai.subtract(safePending).max(BigDecimal.ZERO);

        if (pendingCount > 0 && (usedSlots >= MAX_PAYMENT_INSTALLMENTS || effectiveRemaining.compareTo(BigDecimal.ZERO) <= 0)) {
            throw new BusinessException(String.format(
                    "Hóa đơn %s đang có biên lai VietQR chờ Chủ trọ duyệt (đã dùng %d/%d đợt). Vui lòng chờ duyệt hoặc từ chối biên lai cũ trước khi thanh toán thêm!",
                    hoaDon.getMaHoaDon(), Math.min(usedSlots, MAX_PAYMENT_INSTALLMENTS), MAX_PAYMENT_INSTALLMENTS));
        }

        if (soTien.compareTo(effectiveRemaining) > 0) {
            throw new BusinessException(String.format(
                    "Số tiền thanh toán (%,d đ) vượt quá số tiền còn phải đóng (%,d đ)!",
                    soTien.longValue(), effectiveRemaining.longValue()));
        }

        if (usedSlots >= MAX_PAYMENT_INSTALLMENTS - 1) {
            // Đợt 2/2 (đợt cuối): bắt buộc tất toán 100% phần còn lại
            if (soTien.compareTo(effectiveRemaining) < 0) {
                throw new BusinessException(String.format(
                        "Mỗi hóa đơn chỉ được chia tối đa %d đợt! Đây là Đợt %d/%d (đợt cuối), bắt buộc thanh toán đủ 100%% số tiền còn nợ (%,d đ)!",
                        MAX_PAYMENT_INSTALLMENTS, MAX_PAYMENT_INSTALLMENTS, MAX_PAYMENT_INSTALLMENTS, effectiveRemaining.longValue()));
            }
            return;
        }

        // Đợt 1/2: cho phép đóng đủ 100% hoặc đóng một phần >= 20% tổng hóa đơn
        if (soTien.compareTo(effectiveRemaining) < 0) {
            BigDecimal minFirst = computeMinFirstInstallment(hoaDon.getTongTien(), technicalMin);
            if (effectiveRemaining.compareTo(minFirst) <= 0) {
                throw new BusinessException(String.format(
                        "Số tiền còn nợ (%,d đ) nhỏ hơn mức tối thiểu của Đợt 1/%d — vui lòng thanh toán đủ 100%%!",
                        effectiveRemaining.longValue(), MAX_PAYMENT_INSTALLMENTS));
            }
            if (soTien.compareTo(minFirst) < 0) {
                throw new BusinessException(String.format(
                        "Đợt 1/%d yêu cầu thanh toán tối thiểu %d%% tổng hóa đơn (tối thiểu %,d đ) hoặc thanh toán đủ %,d đ!",
                        MAX_PAYMENT_INSTALLMENTS, MIN_FIRST_INSTALLMENT_PERCENT, minFirst.longValue(), effectiveRemaining.longValue()));
            }
        }
    }

    private static final List<TrangThaiHopDong> ACTIVE_CONTRACT_STATUSES =
            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN);

    private static final List<TrangThaiHoaDon> DEBT_INVOICE_STATUSES =
            List.of(TrangThaiHoaDon.CHUA_THANH_TOAN, TrangThaiHoaDon.THANH_TOAN_MOT_PHAN, TrangThaiHoaDon.QUA_HAN);

    private final HoaDonRepository hoaDonRepository;
    private final ChiTietHoaDonRepository chiTietHoaDonRepository;
    private final ThanhToanRepository thanhToanRepository;
    private final PhongRepository phongRepository;
    private final HopDongRepository hopDongRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final ChiSoDienNuocRepository chiSoDienNuocRepository;
    private final DichVuPhongRepository dichVuPhongRepository;
    private final YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    private final ThongBaoService thongBaoService;
    private final NguoiDungRepository nguoiDungRepository;

    @Override
    @Transactional(readOnly = true)
    public List<HoaDonResponse> getAll(Long phongId, TrangThaiHoaDon trangThai, Integer thang, Integer nam) {
        List<HoaDon> list;
        if (phongId != null) {
            list = hoaDonRepository.findByPhongId(phongId);
        } else if (thang != null && nam != null) {
            list = hoaDonRepository.findByThangAndNam(thang, nam);
        } else if (trangThai != null) {
            list = hoaDonRepository.findByTrangThai(trangThai);
        } else {
            list = hoaDonRepository.findAll();
        }

        List<HoaDon> filtered = list.stream()
                .filter(h -> trangThai == null || h.getTrangThai() == trangThai)
                .filter(h -> thang == null || h.getThang().equals(thang))
                .filter(h -> nam == null || h.getNam().equals(nam))
                .toList();
        return toResponseList(filtered);
    }

    @Override
    @Transactional(readOnly = true)
    public HoaDonResponse getById(Long id) {
        HoaDon hd = hoaDonRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hóa đơn", id));
        return toResponse(hd);
    }

    @Override
    @Transactional
    public HoaDonResponse create(HoaDonRequest request) {
        Phong phong = phongRepository.findById(request.getPhongId())
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", request.getPhongId()));

        if (request.getSoKwhDien() != null && request.getSoKwhDien().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Số kWh điện tiêu thụ không được âm!");
        }
        if (request.getSoM3Nuoc() != null && request.getSoM3Nuoc().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Số m³ nước tiêu thụ không được âm!");
        }

        // 1. Phòng phải có hợp đồng đang hiệu lực mới được xuất hóa đơn
        HopDong hopDong = hopDongRepository
                .findFirstByPhongIdAndTrangThaiIn(phong.getId(), ACTIVE_CONTRACT_STATUSES)
                .orElseThrow(() -> new BusinessException(String.format(
                        "Phòng %s hiện không có hợp đồng hiệu lực! Không thể lập hóa đơn.", phong.getMaPhong())));

        // 2. Chống xuất trùng hóa đơn định kỳ đang hiệu lực cùng hợp đồng, tháng, năm (loại trừ DA_HUY & QUYET_TOAN)
        if (hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                hopDong.getId(), request.getThang(), request.getNam(), LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)) {
            throw new BusinessException(String.format(
                    "Hóa đơn kỳ tháng %d/%d cho phòng %s (HĐ %s) đã tồn tại!",
                    request.getThang(), request.getNam(), phong.getMaPhong(), hopDong.getMaHopDong()));
        }

        List<ChiTietHoaDon> chiTietItems = new ArrayList<>();
        List<ChiSoDienNuoc> linkedMeters = new ArrayList<>();

        // 3. Tiền phòng
        BigDecimal tienPhong = hopDong.getTienThue();
        chiTietItems.add(ChiTietHoaDon.builder()
                .loai("TIEN_PHONG")
                .moTa(String.format("Tiền thuê phòng tháng %d/%d", request.getThang(), request.getNam()))
                .soLuong(BigDecimal.ONE)
                .donGia(tienPhong)
                .thanhTien(tienPhong)
                .build());

        // 4. Tiền điện (ưu tiên lấy từ bảng chi_so_dien_nuoc đã chốt kỳ này và chưa gắn hóa đơn)
        BigDecimal tienDien = BigDecimal.ZERO;
        Optional<ChiSoDienNuoc> chiSoDienOpt = chiSoDienNuocRepository
                .findByPhongIdAndThangAndNamAndLoai(phong.getId(), request.getThang(), request.getNam(), LoaiDienNuoc.DIEN);
        if (chiSoDienOpt.isPresent() && chiSoDienOpt.get().getHoaDon() == null) {
            ChiSoDienNuoc dien = chiSoDienOpt.get();
            tienDien = dien.getThanhTien();
            linkedMeters.add(dien);
            chiTietItems.add(ChiTietHoaDon.builder()
                    .loai("DIEN")
                    .moTa(String.format("Tiền điện (Chỉ số: %s - %s = %s kWh)",
                            dien.getChiSoCu().stripTrailingZeros().toPlainString(),
                            dien.getChiSoMoi().stripTrailingZeros().toPlainString(),
                            dien.getSoTieuThu().stripTrailingZeros().toPlainString()))
                    .soLuong(dien.getSoTieuThu())
                    .donGia(dien.getDonGia())
                    .thanhTien(tienDien)
                    .build());
        } else if (chiSoDienOpt.isEmpty()
                && request.getSoKwhDien() != null
                && request.getSoKwhDien().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal donGiaDien = request.getDonGiaDien() != null ? request.getDonGiaDien() : DEFAULT_GIA_DIEN;
            tienDien = request.getSoKwhDien().multiply(donGiaDien);
            chiTietItems.add(ChiTietHoaDon.builder()
                    .loai("DIEN")
                    .moTa(String.format("Tiền điện (%s kWh × %s đ)",
                            request.getSoKwhDien().stripTrailingZeros().toPlainString(),
                            donGiaDien.stripTrailingZeros().toPlainString()))
                    .soLuong(request.getSoKwhDien())
                    .donGia(donGiaDien)
                    .thanhTien(tienDien)
                    .build());
        }

        // 5. Tiền nước (ưu tiên lấy từ bảng chi_so_dien_nuoc đã chốt kỳ này và chưa gắn hóa đơn)
        BigDecimal tienNuoc = BigDecimal.ZERO;
        Optional<ChiSoDienNuoc> chiSoNuocOpt = chiSoDienNuocRepository
                .findByPhongIdAndThangAndNamAndLoai(phong.getId(), request.getThang(), request.getNam(), LoaiDienNuoc.NUOC);
        if (chiSoNuocOpt.isPresent() && chiSoNuocOpt.get().getHoaDon() == null) {
            ChiSoDienNuoc nuoc = chiSoNuocOpt.get();
            tienNuoc = nuoc.getThanhTien();
            linkedMeters.add(nuoc);
            chiTietItems.add(ChiTietHoaDon.builder()
                    .loai("NUOC")
                    .moTa(String.format("Tiền nước (Chỉ số: %s - %s = %s m³)",
                            nuoc.getChiSoCu().stripTrailingZeros().toPlainString(),
                            nuoc.getChiSoMoi().stripTrailingZeros().toPlainString(),
                            nuoc.getSoTieuThu().stripTrailingZeros().toPlainString()))
                    .soLuong(nuoc.getSoTieuThu())
                    .donGia(nuoc.getDonGia())
                    .thanhTien(tienNuoc)
                    .build());
        } else if (chiSoNuocOpt.isEmpty()
                && request.getSoM3Nuoc() != null
                && request.getSoM3Nuoc().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal donGiaNuoc = request.getDonGiaNuoc() != null ? request.getDonGiaNuoc() : DEFAULT_GIA_NUOC;
            tienNuoc = request.getSoM3Nuoc().multiply(donGiaNuoc);
            chiTietItems.add(ChiTietHoaDon.builder()
                    .loai("NUOC")
                    .moTa(String.format("Tiền nước (%s m³ × %s đ)",
                            request.getSoM3Nuoc().stripTrailingZeros().toPlainString(),
                            donGiaNuoc.stripTrailingZeros().toPlainString()))
                    .soLuong(request.getSoM3Nuoc())
                    .donGia(donGiaNuoc)
                    .thanhTien(tienNuoc)
                    .build());
        }

        // 5b. Cộng dồn điện nước các kỳ trước chưa được tính vào hóa đơn nào
        // (VD: Khách đã thanh toán tiền phòng kỳ trước trước khi chốt điện nước)
        List<ChiSoDienNuoc> unbilledMeters = chiSoDienNuocRepository.findByPhongIdAndHoaDonIsNull(phong.getId());
        if (unbilledMeters != null && !unbilledMeters.isEmpty()) {
            List<ChiSoDienNuoc> priorMeters = unbilledMeters.stream()
                    .filter(c -> c.getNam() < request.getNam()
                            || (c.getNam().equals(request.getNam()) && c.getThang() < request.getThang()))
                    .sorted(Comparator.comparingInt(ChiSoDienNuoc::getNam)
                            .thenComparingInt(ChiSoDienNuoc::getThang)
                            .thenComparing(c -> c.getLoai().name()))
                    .toList();

            if (!priorMeters.isEmpty()) {
                List<HoaDon> existingRoomInvoices = hoaDonRepository.findByPhongId(phong.getId());
                for (ChiSoDienNuoc prior : priorMeters) {
                    HoaDon legacyBilledInvoice = findAlreadyBilledLegacyInvoice(existingRoomInvoices, prior);
                    if (legacyBilledInvoice != null) {
                        // Dữ liệu cũ đã từng được tính ở hóa đơn cùng kỳ -> chỉ gắn liên kết, không cộng trùng
                        prior.setHoaDon(legacyBilledInvoice);
                        chiSoDienNuocRepository.save(prior);
                        continue;
                    }
                    BigDecimal amount = prior.getThanhTien() != null ? prior.getThanhTien() : BigDecimal.ZERO;
                    linkedMeters.add(prior);
                    if (amount.compareTo(BigDecimal.ZERO) > 0) {
                        if (prior.getLoai() == LoaiDienNuoc.DIEN) {
                            tienDien = tienDien.add(amount);
                            chiTietItems.add(ChiTietHoaDon.builder()
                                    .loai("DIEN")
                                    .moTa(String.format("Tiền điện cộng dồn kỳ %02d/%d (Chỉ số: %s - %s = %s kWh)",
                                            prior.getThang(), prior.getNam(),
                                            prior.getChiSoCu().stripTrailingZeros().toPlainString(),
                                            prior.getChiSoMoi().stripTrailingZeros().toPlainString(),
                                            prior.getSoTieuThu().stripTrailingZeros().toPlainString()))
                                    .soLuong(prior.getSoTieuThu())
                                    .donGia(prior.getDonGia())
                                    .thanhTien(amount)
                                    .build());
                        } else {
                            tienNuoc = tienNuoc.add(amount);
                            chiTietItems.add(ChiTietHoaDon.builder()
                                    .loai("NUOC")
                                    .moTa(String.format("Tiền nước cộng dồn kỳ %02d/%d (Chỉ số: %s - %s = %s m³)",
                                            prior.getThang(), prior.getNam(),
                                            prior.getChiSoCu().stripTrailingZeros().toPlainString(),
                                            prior.getChiSoMoi().stripTrailingZeros().toPlainString(),
                                            prior.getSoTieuThu().stripTrailingZeros().toPlainString()))
                                    .soLuong(prior.getSoTieuThu())
                                    .donGia(prior.getDonGia())
                                    .thanhTien(amount)
                                    .build());
                        }
                    }
                }
            }
        }

        // 6. Tiền dịch vụ phòng đang sử dụng (tự nhân theo số người nếu ĐVT = NGUOI, cố định 1 nếu THANG, theo SL nếu SO_LUONG)
        BigDecimal tienDichVu = BigDecimal.ZERO;
        List<DichVuPhong> activeServices = dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(phong.getId());
        Integer actualOccupantsCache = null;
        for (DichVuPhong dvp : activeServices) {
            DichVu dv = dvp.getDichVu();
            if (dv != null && Boolean.TRUE.equals(dv.getTrangThai())) {
                DonViTinh unit = dv.getDonViTinh() != null ? dv.getDonViTinh() : DonViTinh.THANG;
                int qty;
                String moTa;
                if (unit == DonViTinh.NGUOI) {
                    if (actualOccupantsCache == null) {
                        actualOccupantsCache = countUniqueOccupants(hopDong);
                    }
                    qty = actualOccupantsCache;
                    moTa = String.format("%s (%d người)", dv.getTenDichVu(), qty);
                } else if (unit == DonViTinh.THANG) {
                    qty = 1;
                    moTa = dv.getTenDichVu();
                } else {
                    qty = (dvp.getSoLuong() != null && dvp.getSoLuong() > 0) ? dvp.getSoLuong() : 1;
                    moTa = qty > 1 ? String.format("%s (×%d)", dv.getTenDichVu(), qty) : dv.getTenDichVu();
                }
                BigDecimal sl = BigDecimal.valueOf(qty);
                BigDecimal thanhTienDv = dv.getDonGia().multiply(sl);
                tienDichVu = tienDichVu.add(thanhTienDv);
                chiTietItems.add(ChiTietHoaDon.builder()
                        .loai("DICH_VU")
                        .moTa(moTa)
                        .soLuong(sl)
                        .donGia(dv.getDonGia())
                        .thanhTien(thanhTienDv)
                        .build());
            }
        }

        // 6b. Tiền sửa chữa do khách thuê chịu (phiếu DA_SUA hoặc DA_DONG, benChiTra = KHACH_THUE, chưa kết chuyển vào hóa đơn nào)
        BigDecimal tienSuaChua = BigDecimal.ZERO;
        List<YeuCauSuaChua> linkedRepairs = new ArrayList<>();
        List<YeuCauSuaChua> pendingRepairs = yeuCauSuaChuaRepository
                .findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(
                        phong.getId(),
                        "KHACH_THUE",
                        List.of(TrangThaiSuaChua.DA_SUA, TrangThaiSuaChua.DA_DONG));
        if (pendingRepairs != null) {
            for (YeuCauSuaChua yc : pendingRepairs) {
                if (yc.getChiPhi() != null && yc.getChiPhi().compareTo(BigDecimal.ZERO) > 0) {
                    tienSuaChua = tienSuaChua.add(yc.getChiPhi());
                    linkedRepairs.add(yc);
                    String shortLabel = extractRepairShortLabel(yc);
                    chiTietItems.add(ChiTietHoaDon.builder()
                            .loai("SUA_CHUA")
                            .moTa(String.format("Phí sửa chữa (%s): %s", yc.getMaYeuCau(), shortLabel))
                            .soLuong(BigDecimal.ONE)
                            .donGia(yc.getChiPhi())
                            .thanhTien(yc.getChiPhi())
                            .build());
                }
            }
        }

        BigDecimal tongTien = tienPhong.add(tienDien).add(tienNuoc).add(tienDichVu).add(tienSuaChua);

        // 7. Tính hạn thanh toán mặc định (đúng ngày đóng tiền trong kỳ hóa đơn)
        LocalDate hanThanhToan = request.getHanThanhToan();
        if (hanThanhToan == null) {
            int payDay = hopDong.getNgayThanhToanHangThang() != null
                    ? Math.min(28, Math.max(1, hopDong.getNgayThanhToanHangThang()))
                    : 5;
            LocalDate scheduledDue = LocalDate.of(request.getNam(), request.getThang(), payDay);
            if (hopDong.getNgayBatDau() != null
                    && hopDong.getNgayBatDau().getYear() == request.getNam()
                    && hopDong.getNgayBatDau().getMonthValue() == request.getThang()
                    && hopDong.getNgayBatDau().isAfter(scheduledDue)) {
                hanThanhToan = hopDong.getNgayBatDau();
            } else {
                hanThanhToan = scheduledDue;
            }
        }

        String baseMaHoaDon = String.format("HD-%d%02d-%s", request.getNam(), request.getThang(), phong.getMaPhong());
        String maHoaDon = baseMaHoaDon;
        int suffix = 2;
        while (hoaDonRepository.findByMaHoaDon(maHoaDon).isPresent()) {
            maHoaDon = baseMaHoaDon + "-" + suffix++;
        }

        HoaDon hoaDon = HoaDon.builder()
                .maHoaDon(maHoaDon)
                .hopDong(hopDong)
                .phong(phong)
                .thang(request.getThang())
                .nam(request.getNam())
                .loaiHoaDon(LoaiHoaDon.DINH_KY)
                .conHieuLuc(1)
                .tienPhong(tienPhong)
                .tienDien(tienDien)
                .tienNuoc(tienNuoc)
                .tienDichVu(tienDichVu)
                .tongTien(tongTien)
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN)
                .hanThanhToan(hanThanhToan)
                .ghiChu(request.getGhiChu() != null ? request.getGhiChu() : "Hóa đơn định kỳ tháng " + request.getThang() + "/" + request.getNam())
                .build();

        for (ChiTietHoaDon ct : chiTietItems) {
            ct.setHoaDon(hoaDon);
        }
        hoaDon.setChiTietList(chiTietItems);

        HoaDon saved = hoaDonRepository.save(hoaDon);
        for (YeuCauSuaChua yc : linkedRepairs) {
            yc.setHoaDon(saved);
            yeuCauSuaChuaRepository.save(yc);
        }
        for (ChiSoDienNuoc cs : linkedMeters) {
            cs.setHoaDon(saved);
            chiSoDienNuocRepository.save(cs);
        }
        return toResponse(saved);
    }

    @Override
    @Transactional
    public HoaDonResponse capNhatDienNuoc(Long hoaDonId, CapNhatDienNuocHoaDonRequest request, String actorEmail) {
        HoaDon hoaDon = hoaDonRepository.findById(hoaDonId)
                .orElseThrow(() -> new ResourceNotFoundException("Hóa đơn", hoaDonId));

        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_HUY) {
            throw new BusinessException("Không thể cập nhật điện nước cho hóa đơn đã hủy!");
        }

        BigDecimal daTra = thanhToanRepository.sumSoTienByHoaDonId(hoaDonId);
        if (daTra == null) daTra = BigDecimal.ZERO;
        long pendingCount = thanhToanRepository.countByHoaDonIdAndTrangThai(hoaDonId, TrangThaiThanhToan.CHO_XAC_NHAN);

        if (daTra.compareTo(BigDecimal.ZERO) > 0
                || pendingCount > 0
                || hoaDon.getTrangThai() == TrangThaiHoaDon.DA_THANH_TOAN
                || hoaDon.getTrangThai() == TrangThaiHoaDon.THANH_TOAN_MOT_PHAN) {
            throw new BusinessException(
                    "Khách đã thanh toán (hoặc đang có biên lai chờ duyệt) cho hóa đơn này! "
                            + "Không thể sửa hóa đơn đã thu tiền — vui lòng ghi chỉ số ở mục Điện nước để hệ thống tự động cộng dồn vào hóa đơn tháng sau.");
        }

        Phong phong = hoaDon.getPhong();
        int thang = hoaDon.getThang();
        int nam = hoaDon.getNam();
        NguoiDung actor = (actorEmail != null) ? nguoiDungRepository.findByEmail(actorEmail).orElse(null) : null;
        String recorderName = (request != null && request.getNguoiGhi() != null && !request.getNguoiGhi().isBlank())
                ? request.getNguoiGhi().trim()
                : (actor != null ? actor.getHoTen() : "Quản lý");

        List<ChiSoDienNuoc> newlyLinked = new ArrayList<>();
        BigDecimal addedDien = BigDecimal.ZERO;
        BigDecimal addedNuoc = BigDecimal.ZERO;
        List<String> updatedLabels = new ArrayList<>();

        // 1. Cập nhật ĐIỆN kỳ hóa đơn (nếu hóa đơn chưa tính tiền điện kỳ này)
        boolean hasDienAlready = hoaDon.getTienDien() != null && hoaDon.getTienDien().compareTo(BigDecimal.ZERO) > 0;
        if (!hasDienAlready) {
            ChiSoDienNuoc dienRecord = resolveOrCreateUtilityReading(
                    phong, thang, nam, LoaiDienNuoc.DIEN,
                    request != null ? request.getChiSoDienMoi() : null,
                    request != null ? request.getDonGiaDien() : null,
                    DEFAULT_GIA_DIEN,
                    recorderName
            );
            if (dienRecord != null) {
                BigDecimal amount = dienRecord.getThanhTien() != null ? dienRecord.getThanhTien() : BigDecimal.ZERO;
                addedDien = addedDien.add(amount);
                newlyLinked.add(dienRecord);
                ChiTietHoaDon ct = ChiTietHoaDon.builder()
                        .hoaDon(hoaDon)
                        .loai("DIEN")
                        .moTa(String.format("Tiền điện (Chỉ số: %s - %s = %s kWh)",
                                dienRecord.getChiSoCu().stripTrailingZeros().toPlainString(),
                                dienRecord.getChiSoMoi().stripTrailingZeros().toPlainString(),
                                dienRecord.getSoTieuThu().stripTrailingZeros().toPlainString()))
                        .soLuong(dienRecord.getSoTieuThu())
                        .donGia(dienRecord.getDonGia())
                        .thanhTien(amount)
                        .build();
                chiTietHoaDonRepository.save(ct);
                updatedLabels.add("Điện (" + dienRecord.getSoTieuThu().stripTrailingZeros().toPlainString() + " kWh)");
            }
        }

        // 2. Cập nhật NƯỚC kỳ hóa đơn (nếu hóa đơn chưa tính tiền nước kỳ này)
        boolean hasNuocAlready = hoaDon.getTienNuoc() != null && hoaDon.getTienNuoc().compareTo(BigDecimal.ZERO) > 0;
        if (!hasNuocAlready) {
            ChiSoDienNuoc nuocRecord = resolveOrCreateUtilityReading(
                    phong, thang, nam, LoaiDienNuoc.NUOC,
                    request != null ? request.getChiSoNuocMoi() : null,
                    request != null ? request.getDonGiaNuoc() : null,
                    DEFAULT_GIA_NUOC,
                    recorderName
            );
            if (nuocRecord != null) {
                BigDecimal amount = nuocRecord.getThanhTien() != null ? nuocRecord.getThanhTien() : BigDecimal.ZERO;
                addedNuoc = addedNuoc.add(amount);
                newlyLinked.add(nuocRecord);
                ChiTietHoaDon ct = ChiTietHoaDon.builder()
                        .hoaDon(hoaDon)
                        .loai("NUOC")
                        .moTa(String.format("Tiền nước (Chỉ số: %s - %s = %s m³)",
                                nuocRecord.getChiSoCu().stripTrailingZeros().toPlainString(),
                                nuocRecord.getChiSoMoi().stripTrailingZeros().toPlainString(),
                                nuocRecord.getSoTieuThu().stripTrailingZeros().toPlainString()))
                        .soLuong(nuocRecord.getSoTieuThu())
                        .donGia(nuocRecord.getDonGia())
                        .thanhTien(amount)
                        .build();
                chiTietHoaDonRepository.save(ct);
                updatedLabels.add("Nước (" + nuocRecord.getSoTieuThu().stripTrailingZeros().toPlainString() + " m³)");
            }
        }

        if (newlyLinked.isEmpty()) {
            throw new BusinessException(
                    "Chưa có chỉ số điện hoặc nước mới để cập nhật! Vui lòng nhập chỉ số mới hoặc chốt chỉ số ở mục Điện nước trước.");
        }

        hoaDon.setTienDien((hoaDon.getTienDien() != null ? hoaDon.getTienDien() : BigDecimal.ZERO).add(addedDien));
        hoaDon.setTienNuoc((hoaDon.getTienNuoc() != null ? hoaDon.getTienNuoc() : BigDecimal.ZERO).add(addedNuoc));
        hoaDon.setTongTien((hoaDon.getTongTien() != null ? hoaDon.getTongTien() : BigDecimal.ZERO)
                .add(addedDien).add(addedNuoc));

        String noteSuffix = "Đã cập nhật " + String.join(" & ", updatedLabels);
        if (hoaDon.getGhiChu() == null || hoaDon.getGhiChu().isBlank()) {
            hoaDon.setGhiChu(noteSuffix);
        } else {
            String cleanedNote = hoaDon.getGhiChu().replace(" (chưa chốt điện nước)", "").trim();
            hoaDon.setGhiChu(cleanedNote + " | " + noteSuffix);
        }

        HoaDon saved = hoaDonRepository.save(hoaDon);
        for (ChiSoDienNuoc cs : newlyLinked) {
            cs.setHoaDon(saved);
            chiSoDienNuocRepository.save(cs);
        }

        String maPhong = phong.getMaPhong() != null ? phong.getMaPhong() : "-";
        String tieuDe = String.format("Cập nhật điện nước hóa đơn %s - Phòng %s", saved.getMaHoaDon(), maPhong);
        String formattedTotal = NumberFormat.getInstance(new Locale("vi", "VN"))
                .format(saved.getTongTien() != null ? saved.getTongTien().longValue() : 0L);
        String noiDung = String.format(
                "Hóa đơn kỳ %02d/%d của phòng %s vừa được cập nhật chỉ số %s.\nTổng tiền hóa đơn mới: %s đ (cần thanh toán trước %s).",
                thang, nam, maPhong, String.join(" và ", updatedLabels),
                formattedTotal,
                saved.getHanThanhToan() != null ? saved.getHanThanhToan().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "-"
        );
        thongBaoService.notifyPaymentEventToTenants(saved, "CAP_NHAT_DIEN_NUOC_HOA_DON", tieuDe, noiDung, actor);

        return toResponse(saved);
    }

    private ChiSoDienNuoc resolveOrCreateUtilityReading(
            Phong phong,
            int thang,
            int nam,
            LoaiDienNuoc loai,
            BigDecimal chiSoMoiInput,
            BigDecimal donGiaInput,
            BigDecimal defaultDonGia,
            String nguoiGhi) {

        Optional<ChiSoDienNuoc> existingOpt = chiSoDienNuocRepository
                .findByPhongIdAndThangAndNamAndLoai(phong.getId(), thang, nam, loai);
        if (existingOpt.isPresent()) {
            ChiSoDienNuoc existing = existingOpt.get();
            return existing.getHoaDon() == null ? existing : null;
        }
        if (chiSoMoiInput == null) {
            return null;
        }

        // Tìm chỉ số gần nhất trước kỳ (thang, nam) để khóa chiSoCu chính xác
        List<ChiSoDienNuoc> allRoomReadings = chiSoDienNuocRepository.findByPhongId(phong.getId());
        ChiSoDienNuoc prev = (allRoomReadings != null ? allRoomReadings : List.<ChiSoDienNuoc>of()).stream()
                .filter(c -> c.getLoai() == loai
                        && (c.getNam() < nam || (c.getNam().equals(nam) && c.getThang() < thang)))
                .max(Comparator.comparingInt(ChiSoDienNuoc::getNam)
                        .thenComparingInt(ChiSoDienNuoc::getThang)
                        .thenComparingLong(c -> c.getId() != null ? c.getId() : 0L))
                .orElse(null);

        BigDecimal chiSoCu = prev != null && prev.getChiSoMoi() != null ? prev.getChiSoMoi() : BigDecimal.ZERO;
        if (chiSoMoiInput.compareTo(chiSoCu) < 0) {
            String label = loai == LoaiDienNuoc.DIEN ? "điện" : "nước";
            throw new BusinessException(String.format(
                    "Chỉ số %s mới (%s) không được nhỏ hơn chỉ số cũ (%s)!",
                    label,
                    chiSoMoiInput.stripTrailingZeros().toPlainString(),
                    chiSoCu.stripTrailingZeros().toPlainString()));
        }

        BigDecimal donGia = (donGiaInput != null && donGiaInput.compareTo(BigDecimal.ZERO) > 0)
                ? donGiaInput
                : (prev != null && prev.getDonGia() != null && prev.getDonGia().compareTo(BigDecimal.ZERO) > 0
                        ? prev.getDonGia()
                        : defaultDonGia);

        BigDecimal soTieuThu = chiSoMoiInput.subtract(chiSoCu);
        BigDecimal thanhTien = soTieuThu.multiply(donGia);

        ChiSoDienNuoc created = ChiSoDienNuoc.builder()
                .phong(phong)
                .thang(thang)
                .nam(nam)
                .loai(loai)
                .chiSoCu(chiSoCu)
                .chiSoMoi(chiSoMoiInput)
                .soTieuThu(soTieuThu)
                .donGia(donGia)
                .thanhTien(thanhTien)
                .nguoiGhi(nguoiGhi)
                .ngayGhi(LocalDate.now())
                .build();
        return chiSoDienNuocRepository.save(created);
    }

    private HoaDon findAlreadyBilledLegacyInvoice(List<HoaDon> roomInvoices, ChiSoDienNuoc meter) {
        if (roomInvoices == null || meter == null) return null;
        for (HoaDon hd : roomInvoices) {
            if (hd.getTrangThai() == TrangThaiHoaDon.DA_HUY) continue;
            if (!hd.getThang().equals(meter.getThang()) || !hd.getNam().equals(meter.getNam())) continue;
            boolean alreadyBilled = meter.getLoai() == LoaiDienNuoc.DIEN
                    ? (hd.getTienDien() != null && hd.getTienDien().compareTo(BigDecimal.ZERO) > 0)
                    : (hd.getTienNuoc() != null && hd.getTienNuoc().compareTo(BigDecimal.ZERO) > 0);
            if (alreadyBilled) {
                return hd;
            }
        }
        return null;
    }

    @Override
    @Transactional
    public HoaDonResponse thanhToan(Long hoaDonId, ThanhToanRequest request) {
        HoaDon hoaDon = hoaDonRepository.findById(hoaDonId)
                .orElseThrow(() -> new ResourceNotFoundException("Hóa đơn", hoaDonId));

        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_HUY) {
            throw new BusinessException("Không thể thu tiền cho hóa đơn đã hủy!");
        }
        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_THANH_TOAN) {
            throw new BusinessException("Hóa đơn " + hoaDon.getMaHoaDon() + " đã được thanh toán đầy đủ!");
        }
        if (request.getSoTien() == null || request.getSoTien().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Số tiền thanh toán phải lớn hơn 0!");
        }
        if (request.getPhuongThuc() == PhuongThucThanhToan.KHAU_TRU_COC) {
            throw new BusinessException("Phương thức Khấu trừ cọc chỉ được hệ thống tự động ghi nhận khi thanh lý hợp đồng!");
        }

        BigDecimal daThanhToan = thanhToanRepository.sumSoTienByHoaDonId(hoaDonId);
        if (daThanhToan == null) daThanhToan = BigDecimal.ZERO;
        BigDecimal conLai = hoaDon.getTongTien().subtract(daThanhToan);

        // Chặn thu lố số tiền còn nợ & áp quy tắc tối đa 2 đợt (Đợt 1 >= 20%, Đợt 2 đóng đủ 100% còn lại)
        if (request.getSoTien().compareTo(conLai) > 0) {
            throw new BusinessException(String.format(
                    "Số tiền thu (%s đ) vượt quá số tiền còn phải thanh toán (%s đ)!",
                    request.getSoTien().stripTrailingZeros().toPlainString(),
                    conLai.stripTrailingZeros().toPlainString()));
        }
        long confirmedCount = thanhToanRepository.countConfirmedPaymentsByHoaDonId(hoaDonId);
        validateInstallmentPolicy(
                hoaDon,
                request.getSoTien(),
                conLai,
                confirmedCount,
                0L,
                BigDecimal.ZERO,
                BigDecimal.valueOf(1000)
        );

        // Lưu lịch sử giao dịch vào bảng thanh_toan
        LocalDateTime thoiGianThu = request.getNgayThanhToan() != null
                ? request.getNgayThanhToan()
                : LocalDateTime.now();
        String nguoiThu = (request.getNguoiXacNhan() != null && !request.getNguoiXacNhan().isBlank())
                ? request.getNguoiXacNhan().trim()
                : "Quản lý / Nhân viên";

        ThanhToan payment = ThanhToan.builder()
                .hoaDon(hoaDon)
                .soTien(request.getSoTien())
                .ngayThanhToan(thoiGianThu)
                .phuongThuc(request.getPhuongThuc())
                .nganHang(request.getNganHang())
                .maGiaoDich(request.getMaGiaoDich())
                .nguoiXacNhan(nguoiThu)
                .ghiChu(request.getGhiChu())
                .trangThai(TrangThaiThanhToan.THANH_CONG)
                .kenhThanhToan("TRUC_TIEP")
                .ngayDuyet(thoiGianThu)
                .build();
        thanhToanRepository.save(payment);

        // Cập nhật trạng thái hóa đơn
        BigDecimal daThanhToanMoi = daThanhToan.add(request.getSoTien());
        if (daThanhToanMoi.compareTo(hoaDon.getTongTien()) >= 0) {
            hoaDon.setTrangThai(TrangThaiHoaDon.DA_THANH_TOAN);
            List<ThanhToan> staleVnpay = thanhToanRepository.findByHoaDonIdAndTrangThaiAndKenhThanhToan(
                    hoaDonId, TrangThaiThanhToan.CHO_THANH_TOAN, "VNPAY");
            if (staleVnpay != null && !staleVnpay.isEmpty()) {
                for (ThanhToan stale : staleVnpay) {
                    stale.setTrangThai(TrangThaiThanhToan.THAT_BAI);
                    stale.setGhiChu("Phiên VNPay đã hết hạn hoặc hóa đơn đã thanh toán");
                }
                thanhToanRepository.saveAll(staleVnpay);
            }
        } else {
            hoaDon.setTrangThai(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN);
        }

        HoaDon updated = hoaDonRepository.save(hoaDon);
        return toResponse(updated);
    }

    @Override
    @Transactional
    public HoaDonResponse huy(Long hoaDonId) {
        HoaDon hoaDon = hoaDonRepository.findById(hoaDonId)
                .orElseThrow(() -> new ResourceNotFoundException("Hóa đơn", hoaDonId));

        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_HUY) {
            throw new BusinessException("Hóa đơn này đã bị hủy trước đó!");
        }
        if (thanhToanRepository.existsByHoaDonId(hoaDonId)) {
            throw new BusinessException("Không thể hủy hóa đơn đã phát sinh lịch sử thanh toán!");
        }

        hoaDon.setTrangThai(TrangThaiHoaDon.DA_HUY);
        hoaDon.setConHieuLuc(null);
        HoaDon cancelled = hoaDonRepository.save(hoaDon);

        List<YeuCauSuaChua> linkedRepairs = yeuCauSuaChuaRepository.findByHoaDonId(hoaDonId);
        if (linkedRepairs != null) {
            for (YeuCauSuaChua yc : linkedRepairs) {
                yc.setHoaDon(null);
                yeuCauSuaChuaRepository.save(yc);
            }
        }
        List<ChiSoDienNuoc> linkedMeters = chiSoDienNuocRepository.findByHoaDonId(hoaDonId);
        if (linkedMeters != null) {
            for (ChiSoDienNuoc cs : linkedMeters) {
                cs.setHoaDon(null);
                chiSoDienNuocRepository.save(cs);
            }
        }
        return toResponse(cancelled);
    }

    @Override
    @Transactional
    public String guiNhacNo(Long hoaDonId, String loiNhan, String senderEmail) {
        HoaDon hoaDon = hoaDonRepository.findById(hoaDonId)
                .orElseThrow(() -> new ResourceNotFoundException("Hóa đơn", hoaDonId));

        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_HUY) {
            throw new BusinessException("Hóa đơn này đã thanh toán đủ hoặc đã hủy, không cần nhắc nợ!");
        }

        BigDecimal daThanhToan = thanhToanRepository.sumSoTienByHoaDonId(hoaDonId);
        if (daThanhToan == null) {
            daThanhToan = BigDecimal.ZERO;
        }
        BigDecimal conLai = hoaDon.getTongTien().subtract(daThanhToan);
        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_THANH_TOAN || conLai.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Hóa đơn này đã thanh toán đủ hoặc đã hủy, không cần nhắc nợ!");
        }

        NguoiDung sender = (senderEmail != null && !senderEmail.isBlank())
                ? nguoiDungRepository.findByEmail(senderEmail).orElse(null)
                : null;

        String maPhong = hoaDon.getPhong() != null ? hoaDon.getPhong().getMaPhong() : "-";
        String tenKhach = (hoaDon.getHopDong() != null && hoaDon.getHopDong().getNguoiDaiDien() != null)
                ? hoaDon.getHopDong().getNguoiDaiDien().getHoTen()
                : "Quý khách";
        String han = hoaDon.getHanThanhToan() != null
                ? hoaDon.getHanThanhToan().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))
                : "sớm nhất";
        String conLaiFmt = NumberFormat.getInstance(Locale.forLanguageTag("vi-VN"))
                .format(conLai.longValue()) + " đ";

        String tieuDe = String.format("Nhắc thanh toán hóa đơn %s - Phòng %s", hoaDon.getMaHoaDon(), maPhong);
        String noiDung = (loiNhan != null && !loiNhan.isBlank())
                ? loiNhan.trim()
                : String.format(
                        "Kính gửi %s (Phòng %s),\nHóa đơn kỳ tháng %d/%d (%s) hiện còn nợ %s.\nHạn thanh toán: %s.\nVui lòng thanh toán sớm qua cổng VNPay hoặc chuyển khoản VietQR trong mục Hóa đơn để tránh phát sinh trễ hạn. Trân trọng!",
                        tenKhach, maPhong, hoaDon.getThang(), hoaDon.getNam(), hoaDon.getMaHoaDon(), conLaiFmt, han);

        thongBaoService.notifyPaymentEventToTenants(hoaDon, "NHAC_NO_HOA_DON", tieuDe, noiDung, sender);
        return String.format("Đã gửi thông báo nhắc nợ (Web & Gmail) tới %s (Phòng %s)!", tenKhach, maPhong);
    }

    private String extractRepairShortLabel(YeuCauSuaChua yc) {
        if (yc.getTenThietBi() != null && !yc.getTenThietBi().isBlank()) {
            return yc.getTenThietBi().trim();
        }
        String content = yc.getNoiDung() != null ? yc.getNoiDung().trim() : "Sửa chữa sự cố";
        if (content.startsWith("[")) {
            int closeIdx = content.indexOf(']');
            if (closeIdx > 1) {
                content = content.substring(1, closeIdx).trim();
            }
        }
        if (content.length() > 80) {
            content = content.substring(0, 77) + "...";
        }
        return content.isEmpty() ? "Sửa chữa sự cố" : content;
    }

    @Override
    @Transactional
    public CongNoTongHopResponse getCongNoTongHop() {
        syncOverdueInvoices();
        List<HoaDon> debtInvoices = hoaDonRepository.findByTrangThaiIn(DEBT_INVOICE_STATUSES);
        List<HoaDonResponse> debtResponses = debtInvoices.stream()
                .map(this::toResponse)
                .filter(res -> res.getConLai().compareTo(BigDecimal.ZERO) > 0)
                .toList();

        BigDecimal tongCongNo = debtResponses.stream()
                .map(HoaDonResponse::getConLai)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return CongNoTongHopResponse.builder()
                .tongCongNo(tongCongNo)
                .soHoaDonConNo(debtResponses.size())
                .danhSachNo(debtResponses)
                .build();
    }

    /**
     * Tự động đánh dấu QUA_HAN cho các hóa đơn CHUA_THANH_TOAN / THANH_TOAN_MOT_PHAN đã vượt quá ngày han_thanh_toan.
     */
    @Override
    @Scheduled(cron = "0 5 1 * * *")
    @Transactional
    public void syncOverdueInvoices() {
        LocalDate today = LocalDate.now();
        List<HoaDon> unpaid = hoaDonRepository.findByTrangThaiIn(
                List.of(TrangThaiHoaDon.CHUA_THANH_TOAN, TrangThaiHoaDon.THANH_TOAN_MOT_PHAN));
        if (unpaid == null) {
            return;
        }
        for (HoaDon hd : unpaid) {
            if (hd.getHanThanhToan() != null && hd.getHanThanhToan().isBefore(today)) {
                BigDecimal paid = thanhToanRepository.sumSoTienByHoaDonId(hd.getId());
                if (paid == null) paid = BigDecimal.ZERO;
                BigDecimal total = hd.getTongTien() != null ? hd.getTongTien() : BigDecimal.ZERO;
                if (total.subtract(paid).compareTo(BigDecimal.ZERO) > 0) {
                    hd.setTrangThai(TrangThaiHoaDon.QUA_HAN);
                    hoaDonRepository.save(hd);
                }
            }
        }
    }

    private int countUniqueOccupants(HopDong hopDong) {
        if (hopDong == null) {
            return 1;
        }
        Set<Long> residentIds = new HashSet<>();
        if (hopDong.getNguoiDaiDien() != null && hopDong.getNguoiDaiDien().getId() != null) {
            residentIds.add(hopDong.getNguoiDaiDien().getId());
        }
        if (hopDong.getId() != null && hopDongNguoiThueRepository != null) {
            List<HopDongNguoiThue> links = hopDongNguoiThueRepository.findByHopDongId(hopDong.getId());
            if (links != null) {
                for (HopDongNguoiThue link : links) {
                    if (link.getNguoiThue() != null && link.getNguoiThue().getId() != null) {
                        residentIds.add(link.getNguoiThue().getId());
                    }
                }
            }
        }
        return Math.max(1, residentIds.size());
    }

    private List<HoaDonResponse> toResponseList(List<HoaDon> invoices) {
        if (invoices == null || invoices.isEmpty()) {
            return List.of();
        }
        if (invoices.size() == 1) {
            return List.of(toResponse(invoices.get(0)));
        }

        List<Long> ids = invoices.stream().map(HoaDon::getId).toList();
        Map<Long, List<ChiTietHoaDon>> detailsByInvoice = chiTietHoaDonRepository.findByHoaDonIdIn(ids)
                .stream()
                .collect(Collectors.groupingBy(d -> d.getHoaDon().getId()));
        Map<Long, List<ThanhToan>> paymentsByInvoice = thanhToanRepository.findByHoaDonIdInOrderByNgayThanhToanDesc(ids)
                .stream()
                .collect(Collectors.groupingBy(t -> t.getHoaDon().getId()));

        List<HoaDonResponse> responses = new ArrayList<>(invoices.size());
        for (HoaDon hd : invoices) {
            List<ChiTietHoaDon> rawDetails = detailsByInvoice.getOrDefault(hd.getId(), List.of());
            List<ThanhToan> rawPayments = paymentsByInvoice.getOrDefault(hd.getId(), List.of());
            BigDecimal daThanhToan = rawPayments.stream()
                    .filter(t -> t.getSoTien() != null && (t.getTrangThai() == null || t.getTrangThai() == TrangThaiThanhToan.THANH_CONG))
                    .map(ThanhToan::getSoTien)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            responses.add(buildHoaDonResponse(hd, rawDetails, rawPayments, daThanhToan));
        }
        return responses;
    }

    private HoaDonResponse toResponse(HoaDon hd) {
        BigDecimal daThanhToan = thanhToanRepository.sumSoTienByHoaDonId(hd.getId());
        if (daThanhToan == null) daThanhToan = BigDecimal.ZERO;

        List<ChiTietHoaDon> rawDetails = chiTietHoaDonRepository.findByHoaDonId(hd.getId());
        if (rawDetails.isEmpty() && hd.getChiTietList() != null && !hd.getChiTietList().isEmpty()) {
            rawDetails = hd.getChiTietList();
        }
        List<ThanhToan> rawPayments = thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(hd.getId());
        return buildHoaDonResponse(hd, rawDetails, rawPayments, daThanhToan);
    }

    private HoaDonResponse buildHoaDonResponse(
            HoaDon hd,
            List<ChiTietHoaDon> rawDetails,
            List<ThanhToan> rawPayments,
            BigDecimal daThanhToan
    ) {
        BigDecimal conLai = (hd.getTrangThai() == TrangThaiHoaDon.DA_HUY)
                ? BigDecimal.ZERO
                : hd.getTongTien().subtract(daThanhToan);
        if (conLai.compareTo(BigDecimal.ZERO) < 0) conLai = BigDecimal.ZERO;

        List<ChiTietHoaDonDTO> chiTiet = rawDetails.stream()
                .map(ct -> ChiTietHoaDonDTO.builder()
                        .id(ct.getId())
                        .loai(ct.getLoai())
                        .moTa(ct.getMoTa())
                        .soLuong(ct.getSoLuong())
                        .donGia(ct.getDonGia())
                        .thanhTien(ct.getThanhTien())
                        .build())
                .toList();
        BigDecimal tienSuaChua = chiTiet.stream()
                .filter(ct -> "SUA_CHUA".equals(ct.getLoai()) && ct.getThanhTien() != null)
                .map(ChiTietHoaDonDTO::getThanhTien)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        NguoiThue daiDien = hd.getHopDong() != null ? hd.getHopDong().getNguoiDaiDien() : null;
        String tenNguoiThue = daiDien != null ? daiDien.getHoTen() : "Khách thuê";
        BigDecimal finalConLai = conLai;

        List<ThanhToanResponse> lichSu = rawPayments.stream()
                .map(tt -> ThanhToanResponse.builder()
                        .id(tt.getId())
                        .hoaDonId(hd.getId())
                        .maHoaDon(hd.getMaHoaDon())
                        .maPhong(hd.getPhong().getMaPhong())
                        .tenNguoiThue(tenNguoiThue)
                        .thang(hd.getThang())
                        .nam(hd.getNam())
                        .conLaiHoaDon(finalConLai)
                        .soTien(tt.getSoTien())
                        .ngayThanhToan(tt.getNgayThanhToan())
                        .phuongThuc(tt.getPhuongThuc())
                        .nganHang(tt.getNganHang())
                        .maGiaoDich(tt.getMaGiaoDich())
                        .nguoiXacNhan(tt.getNguoiXacNhan())
                        .ghiChu(tt.getGhiChu())
                        .trangThai(tt.getTrangThai() != null ? tt.getTrangThai() : TrangThaiThanhToan.THANH_CONG)
                        .kenhThanhToan(tt.getKenhThanhToan() != null ? tt.getKenhThanhToan() : "TRUC_TIEP")
                        .anhBienLai(tt.getAnhBienLai())
                        .lyDoTuChoi(tt.getLyDoTuChoi())
                        .ngayDuyet(tt.getNgayDuyet())
                        .build())
                .toList();

        long soPhieuChoDuyet = lichSu.stream()
                .filter(tt -> tt.getTrangThai() == TrangThaiThanhToan.CHO_XAC_NHAN)
                .count();
        int soDotDaThanhToan = (int) lichSu.stream()
                .filter(tt -> tt.getTrangThai() == null || tt.getTrangThai() == TrangThaiThanhToan.THANH_CONG)
                .count();
        int soDotConLai = Math.max(0, MAX_PAYMENT_INSTALLMENTS - soDotDaThanhToan);
        BigDecimal soTienToiThieuDot1 = computeMinFirstInstallment(hd.getTongTien(), BigDecimal.valueOf(1000));

        LocalDate today = LocalDate.now();
        long soNgayQuaHan = (hd.getTrangThai() != TrangThaiHoaDon.DA_HUY
                && hd.getTrangThai() != TrangThaiHoaDon.DA_THANH_TOAN
                && conLai.compareTo(BigDecimal.ZERO) > 0
                && hd.getHanThanhToan() != null
                && today.isAfter(hd.getHanThanhToan()))
                ? ChronoUnit.DAYS.between(hd.getHanThanhToan(), today)
                : 0L;

        return HoaDonResponse.builder()
                .id(hd.getId())
                .maHoaDon(hd.getMaHoaDon())
                .loaiHoaDon(hd.getLoaiHoaDon() != null ? hd.getLoaiHoaDon() : LoaiHoaDon.DINH_KY)
                .hopDongId(hd.getHopDong() != null ? hd.getHopDong().getId() : null)
                .phongId(hd.getPhong().getId())
                .maPhong(hd.getPhong().getMaPhong())
                .tenKhu(hd.getPhong().getKhuNha() != null ? hd.getPhong().getKhuNha().getTenKhu() : null)
                .tenNguoiThue(tenNguoiThue)
                .sdtNguoiThue(daiDien != null ? daiDien.getSoDienThoai() : "")
                .thang(hd.getThang())
                .nam(hd.getNam())
                .tienPhong(hd.getTienPhong())
                .tienDien(hd.getTienDien())
                .tienNuoc(hd.getTienNuoc())
                .tienDichVu(hd.getTienDichVu())
                .tienSuaChua(tienSuaChua)
                .tongTien(hd.getTongTien())
                .daThanhToan(daThanhToan)
                .conLai(conLai)
                .trangThai(hd.getTrangThai())
                .hanThanhToan(hd.getHanThanhToan())
                .soNgayQuaHan(soNgayQuaHan)
                .ngayTao(hd.getCreatedAt())
                .ghiChu(hd.getGhiChu())
                .soPhieuChoDuyet(soPhieuChoDuyet)
                .soDotDaThanhToan(soDotDaThanhToan)
                .soDotToiDa(MAX_PAYMENT_INSTALLMENTS)
                .soDotConLai(soDotConLai)
                .soTienToiThieuDot1(soTienToiThieuDot1)
                .chiTiet(chiTiet)
                .lichSuThanhToan(lichSu)
                .build();
    }
}
