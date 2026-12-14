package com.phongtro.service.impl;

import com.phongtro.dto.*;
import com.phongtro.entity.*;
import com.phongtro.enums.DonViTinh;
import com.phongtro.enums.LoaiDienNuoc;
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
import java.util.ArrayList;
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

        // 2. Chống xuất trùng hóa đơn cùng hợp đồng, tháng, năm
        if (hoaDonRepository.existsByHopDongIdAndThangAndNam(hopDong.getId(), request.getThang(), request.getNam())) {
            throw new BusinessException(String.format(
                    "Hóa đơn kỳ tháng %d/%d cho phòng %s (HĐ %s) đã tồn tại!",
                    request.getThang(), request.getNam(), phong.getMaPhong(), hopDong.getMaHopDong()));
        }

        List<ChiTietHoaDon> chiTietItems = new ArrayList<>();

        // 3. Tiền phòng
        BigDecimal tienPhong = hopDong.getTienThue();
        chiTietItems.add(ChiTietHoaDon.builder()
                .loai("TIEN_PHONG")
                .moTa(String.format("Tiền thuê phòng tháng %d/%d", request.getThang(), request.getNam()))
                .soLuong(BigDecimal.ONE)
                .donGia(tienPhong)
                .thanhTien(tienPhong)
                .build());

        // 4. Tiền điện (ưu tiên lấy từ bảng chi_so_dien_nuoc đã chốt)
        BigDecimal tienDien = BigDecimal.ZERO;
        Optional<ChiSoDienNuoc> chiSoDienOpt = chiSoDienNuocRepository
                .findByPhongIdAndThangAndNamAndLoai(phong.getId(), request.getThang(), request.getNam(), LoaiDienNuoc.DIEN);
        if (chiSoDienOpt.isPresent()) {
            ChiSoDienNuoc dien = chiSoDienOpt.get();
            tienDien = dien.getThanhTien();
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
        } else if (request.getSoKwhDien() != null && request.getSoKwhDien().compareTo(BigDecimal.ZERO) > 0) {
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

        // 5. Tiền nước (ưu tiên lấy từ bảng chi_so_dien_nuoc đã chốt)
        BigDecimal tienNuoc = BigDecimal.ZERO;
        Optional<ChiSoDienNuoc> chiSoNuocOpt = chiSoDienNuocRepository
                .findByPhongIdAndThangAndNamAndLoai(phong.getId(), request.getThang(), request.getNam(), LoaiDienNuoc.NUOC);
        if (chiSoNuocOpt.isPresent()) {
            ChiSoDienNuoc nuoc = chiSoNuocOpt.get();
            tienNuoc = nuoc.getThanhTien();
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
        } else if (request.getSoM3Nuoc() != null && request.getSoM3Nuoc().compareTo(BigDecimal.ZERO) > 0) {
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

        // 6b. Tiền sửa chữa do khách thuê chịu (phiếu DA_SUA, benChiTra = KHACH_THUE, chưa kết chuyển vào hóa đơn nào)
        BigDecimal tienSuaChua = BigDecimal.ZERO;
        List<YeuCauSuaChua> linkedRepairs = new ArrayList<>();
        List<YeuCauSuaChua> pendingRepairs = yeuCauSuaChuaRepository
                .findByPhongIdAndBenChiTraAndTrangThaiAndHoaDonIsNull(
                        phong.getId(), "KHACH_THUE", TrangThaiSuaChua.DA_SUA);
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

        // 7. Tính hạn thanh toán mặc định
        LocalDate hanThanhToan = request.getHanThanhToan();
        if (hanThanhToan == null) {
            int payDay = hopDong.getNgayThanhToanHangThang() != null
                    ? Math.min(28, Math.max(1, hopDong.getNgayThanhToanHangThang()))
                    : 5;
            LocalDate nextMonth = LocalDate.of(request.getNam(), request.getThang(), 1).plusMonths(1);
            hanThanhToan = LocalDate.of(nextMonth.getYear(), nextMonth.getMonthValue(), payDay);
        }

        String maHoaDon = String.format("HD-%d%02d-%s", request.getNam(), request.getThang(), phong.getMaPhong());
        if (hoaDonRepository.findByMaHoaDon(maHoaDon).isPresent()) {
            maHoaDon = maHoaDon + "-" + (System.currentTimeMillis() % 1000);
        }

        HoaDon hoaDon = HoaDon.builder()
                .maHoaDon(maHoaDon)
                .hopDong(hopDong)
                .phong(phong)
                .thang(request.getThang())
                .nam(request.getNam())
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
        return toResponse(saved);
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

        BigDecimal daThanhToan = thanhToanRepository.sumSoTienByHoaDonId(hoaDonId);
        if (daThanhToan == null) daThanhToan = BigDecimal.ZERO;
        BigDecimal conLai = hoaDon.getTongTien().subtract(daThanhToan);

        // Chặn thu lố số tiền còn nợ
        if (request.getSoTien().compareTo(conLai) > 0) {
            throw new BusinessException(String.format(
                    "Số tiền thu (%s đ) vượt quá số tiền còn phải thanh toán (%s đ)!",
                    request.getSoTien().stripTrailingZeros().toPlainString(),
                    conLai.stripTrailingZeros().toPlainString()));
        }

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
        HoaDon cancelled = hoaDonRepository.save(hoaDon);

        List<YeuCauSuaChua> linkedRepairs = yeuCauSuaChuaRepository.findByHoaDonId(hoaDonId);
        if (linkedRepairs != null) {
            for (YeuCauSuaChua yc : linkedRepairs) {
                yc.setHoaDon(null);
                yeuCauSuaChuaRepository.save(yc);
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
     * Tự động đánh dấu QUA_HAN cho các hóa đơn CHUA_THANH_TOAN đã vượt quá ngày han_thanh_toan.
     */
    @Override
    @Scheduled(cron = "0 5 1 * * *")
    @Transactional
    public void syncOverdueInvoices() {
        LocalDate today = LocalDate.now();
        List<HoaDon> unpaid = hoaDonRepository.findByTrangThai(TrangThaiHoaDon.CHUA_THANH_TOAN);
        for (HoaDon hd : unpaid) {
            if (hd.getHanThanhToan() != null && hd.getHanThanhToan().isBefore(today)) {
                hd.setTrangThai(TrangThaiHoaDon.QUA_HAN);
                hoaDonRepository.save(hd);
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
        BigDecimal conLai = hd.getTongTien().subtract(daThanhToan);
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

        return HoaDonResponse.builder()
                .id(hd.getId())
                .maHoaDon(hd.getMaHoaDon())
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
                .ngayTao(hd.getCreatedAt())
                .ghiChu(hd.getGhiChu())
                .soPhieuChoDuyet(soPhieuChoDuyet)
                .chiTiet(chiTiet)
                .lichSuThanhToan(lichSu)
                .build();
    }
}
