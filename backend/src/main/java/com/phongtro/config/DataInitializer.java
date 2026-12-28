package com.phongtro.config;

import com.phongtro.entity.*;
import com.phongtro.enums.DonViTinh;
import com.phongtro.enums.LoaiDienNuoc;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiThanhToan;
import com.phongtro.enums.VaiTro;
import com.phongtro.enums.XuLyCoc;
import com.phongtro.repository.*;
import com.phongtro.service.HoaDonService;
import com.phongtro.service.HopDongService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Khởi tạo & đồng bộ dữ liệu tự động khi khởi động Backend:
 * 1. Đảm bảo tài khoản mẫu dùng hash BCrypt chuẩn cho mật khẩu mặc định "123456".
 * 2. Tự động nâng cấp dữ liệu mẫu năm 2024 (nếu DB cũ đã import bản cũ) sang mốc thời gian hiện tại (LocalDate.now()).
 * 3. Đồng bộ trạng thái hợp đồng (SAP_HET_HAN / DA_HET_HAN / DANG_HIEU_LUC) và hóa đơn quá hạn (QUA_HAN) theo ngày thực tế.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private static final String BROKEN_LEGACY_HASH =
            "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

    private final NguoiDungRepository nguoiDungRepository;
    private final HopDongRepository hopDongRepository;
    private final ChiSoDienNuocRepository chiSoDienNuocRepository;
    private final HoaDonRepository hoaDonRepository;
    private final ChiTietHoaDonRepository chiTietHoaDonRepository;
    private final ThanhToanRepository thanhToanRepository;
    private final YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    private final DangKyThueRepository dangKyThueRepository;
    private final DichVuRepository dichVuRepository;
    private final DichVuPhongRepository dichVuPhongRepository;
    private final PhongRepository phongRepository;
    private final HinhAnhPhongRepository hinhAnhPhongRepository;
    private final HopDongService hopDongService;
    private final HoaDonService hoaDonService;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    @Override
    @Transactional
    public void run(String... args) {
        ensureSchemaCompatibility();
        ensureDemoUsers();
        migrateLegacy2024DatesToCurrentTimeline();
        migrateLegacyPerUseServices();
        backfillPaymentStatuses();
        expireStaleVnpayTransactions();
        backfillMeterInvoiceLinks();
        backfillBookingDepositDates();
        normalizeContractBillingCycle();
        ensureRoomPhotosAndInterior();
        hopDongService.syncContractStatuses();
        hoaDonService.syncOverdueInvoices();
    }

    /**
     * Đồng bộ schema trên DB hiện có:
     * 1. Bổ sung ENUM thanh_toan.phuong_thuc = KHAU_TRU_COC và chuẩn hóa các bản ghi khấu trừ cọc cũ.
     * 2. Bổ sung hoa_don.loai_hoa_don (DINH_KY / QUYET_TOAN) & hoa_don.con_hieu_luc (1 / NULL),
     *    thay khóa cứng uk_hoa_don_thang bằng uk_hoa_don_hieu_luc để vừa chống trùng hóa đơn hiệu lực,
     *    vừa cho phép lập hóa đơn quyết toán QT-... cùng tháng và cho phép hủy rồi lập lại hóa đơn.
     */
    private void ensureSchemaCompatibility() {
        try {
            jdbcTemplate.execute(
                    "ALTER TABLE thanh_toan MODIFY COLUMN phuong_thuc "
                            + "ENUM('TIEN_MAT','CHUYEN_KHOAN','KHAU_TRU_COC') NOT NULL DEFAULT 'TIEN_MAT'");
            int migrated = jdbcTemplate.update(
                    "UPDATE thanh_toan SET phuong_thuc = 'KHAU_TRU_COC', kenh_thanh_toan = 'KHAU_TRU_COC' "
                            + "WHERE phuong_thuc = 'TIEN_MAT' AND ghi_chu LIKE 'Khấu trừ từ tiền cọc%'");
            if (migrated > 0) {
                log.info("[DataInitializer] Đã chuẩn hóa {} bản ghi khấu trừ cọc sang phương thức KHAU_TRU_COC.", migrated);
            }
        } catch (Exception ex) {
            log.debug("[DataInitializer] Bỏ qua nâng cấp ENUM phuong_thuc: {}", ex.getMessage());
        }

        try {
            Integer hasLoaiCol = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS "
                            + "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoa_don' AND COLUMN_NAME = 'loai_hoa_don'",
                    Integer.class);
            if (hasLoaiCol != null && hasLoaiCol == 0) {
                jdbcTemplate.execute(
                        "ALTER TABLE hoa_don ADD COLUMN loai_hoa_don ENUM('DINH_KY','QUYET_TOAN') "
                                + "NOT NULL DEFAULT 'DINH_KY' AFTER nam");
                log.info("[DataInitializer] Đã bổ sung cột hoa_don.loai_hoa_don.");
            }
            jdbcTemplate.update(
                    "UPDATE hoa_don SET loai_hoa_don = 'QUYET_TOAN' "
                            + "WHERE ma_hoa_don LIKE 'QT-%' AND loai_hoa_don <> 'QUYET_TOAN'");

            Integer hasActiveCol = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS "
                            + "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoa_don' AND COLUMN_NAME = 'con_hieu_luc'",
                    Integer.class);
            if (hasActiveCol != null && hasActiveCol == 0) {
                jdbcTemplate.execute(
                        "ALTER TABLE hoa_don ADD COLUMN con_hieu_luc TINYINT NULL DEFAULT 1 AFTER loai_hoa_don");
                log.info("[DataInitializer] Đã bổ sung cột hoa_don.con_hieu_luc.");
            }
            jdbcTemplate.update("UPDATE hoa_don SET con_hieu_luc = NULL WHERE trang_thai = 'DA_HUY' AND con_hieu_luc IS NOT NULL");
            jdbcTemplate.update("UPDATE hoa_don SET con_hieu_luc = 1 WHERE trang_thai <> 'DA_HUY' AND con_hieu_luc IS NULL");

            Integer hasOldUk = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS "
                            + "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoa_don' AND INDEX_NAME = 'uk_hoa_don_thang'",
                    Integer.class);
            if (hasOldUk != null && hasOldUk > 0) {
                Integer hasHopDongIdx = jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS "
                                + "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoa_don' AND INDEX_NAME = 'idx_hoa_don_hop_dong'",
                        Integer.class);
                if (hasHopDongIdx == null || hasHopDongIdx == 0) {
                    jdbcTemplate.execute("ALTER TABLE hoa_don ADD INDEX idx_hoa_don_hop_dong (hop_dong_id)");
                }
                jdbcTemplate.execute("ALTER TABLE hoa_don DROP INDEX uk_hoa_don_thang");
                log.info("[DataInitializer] Đã gỡ khóa cũ uk_hoa_don_thang trên bảng hoa_don.");
            }

            Integer hasNewUk = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS "
                            + "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoa_don' AND INDEX_NAME = 'uk_hoa_don_hieu_luc'",
                    Integer.class);
            if (hasNewUk == null || hasNewUk == 0) {
                jdbcTemplate.execute(
                        "ALTER TABLE hoa_don ADD UNIQUE KEY uk_hoa_don_hieu_luc "
                                + "(hop_dong_id, thang, nam, loai_hoa_don, con_hieu_luc)");
                log.info("[DataInitializer] Đã tạo khóa UNIQUE mới uk_hoa_don_hieu_luc trên bảng hoa_don.");
            }
        } catch (Exception ex) {
            log.warn("[DataInitializer] Bỏ qua nâng cấp bảng hoa_don (có thể đang chạy DB in-memory): {}", ex.getMessage());
        }
    }

    private void normalizeContractBillingCycle() {
        List<HopDong> all = hopDongRepository.findAll();
        int updated = 0;
        for (HopDong hd : all) {
            if (hd.getChuKyThanhToan() == null || hd.getChuKyThanhToan() != 1) {
                hd.setChuKyThanhToan(1);
                hopDongRepository.save(hd);
                updated++;
            }
        }
        if (updated > 0) {
            log.info("[DataInitializer] Đã chuẩn hóa chu kỳ thanh toán về 1 tháng/lần cho {} hợp đồng.", updated);
        }
    }

    private void backfillMeterInvoiceLinks() {
        List<ChiSoDienNuoc> allMeters = chiSoDienNuocRepository.findAll();
        if (allMeters.isEmpty()) return;
        List<HoaDon> allInvoices = hoaDonRepository.findAll();
        if (allInvoices.isEmpty()) return;

        int linkedCount = 0;
        for (ChiSoDienNuoc cs : allMeters) {
            if (cs.getHoaDon() != null || cs.getPhong() == null) continue;
            for (HoaDon hd : allInvoices) {
                if (hd.getTrangThai() == TrangThaiHoaDon.DA_HUY || hd.getPhong() == null) continue;
                if (!hd.getPhong().getId().equals(cs.getPhong().getId())) continue;
                if (!hd.getThang().equals(cs.getThang()) || !hd.getNam().equals(cs.getNam())) continue;
                boolean billed = cs.getLoai() == LoaiDienNuoc.DIEN
                        ? (hd.getTienDien() != null && hd.getTienDien().signum() > 0)
                        : (hd.getTienNuoc() != null && hd.getTienNuoc().signum() > 0);
                if (billed) {
                    cs.setHoaDon(hd);
                    chiSoDienNuocRepository.save(cs);
                    linkedCount++;
                    break;
                }
            }
        }
        if (linkedCount > 0) {
            log.info("[DataInitializer] Đã liên kết {} bản ghi chỉ số điện nước cũ vào hóa đơn tương ứng.", linkedCount);
        }
    }

    private void backfillBookingDepositDates() {
        List<DangKyThue> depositedBookings = dangKyThueRepository.findByTrangThai(TrangThaiDangKy.DA_COC);
        if (depositedBookings == null || depositedBookings.isEmpty()) {
            return;
        }
        LocalDate today = LocalDate.now();
        int updatedCount = 0;
        for (DangKyThue dk : depositedBookings) {
            boolean changed = false;
            if (dk.getNgayDatCoc() == null) {
                dk.setNgayDatCoc(dk.getNgayDangKy() != null ? dk.getNgayDangKy() : today);
                changed = true;
            }
            if (dk.getHanGiuCoc() == null) {
                LocalDate expected = dk.getNgayDuKienNhan();
                if (expected != null && !expected.isBefore(today)) {
                    dk.setHanGiuCoc(expected);
                } else {
                    dk.setHanGiuCoc(today.plusDays(com.phongtro.service.impl.DangKyThueServiceImpl.DEFAULT_DEPOSIT_HOLD_DAYS));
                }
                changed = true;
            }
            if (dk.getXuLyCoc() == null) {
                dk.setXuLyCoc(XuLyCoc.CHUA_XU_LY);
                changed = true;
            }
            if (changed) {
                dangKyThueRepository.save(dk);
                updatedCount++;
            }
        }
        if (updatedCount > 0) {
            log.info("[DataInitializer] Đã bổ sung hạn giữ cọc mặc định cho {} phiếu đặt cọc cũ.", updatedCount);
        }
    }

    private void ensureDemoUsers() {
        List<NguoiDung> users = nguoiDungRepository.findAll();

        if (users.isEmpty()) {
            String defaultHash = passwordEncoder.encode("123456");
            List<NguoiDung> seedUsers = List.of(
                    NguoiDung.builder()
                            .hoTen("Quản trị viên")
                            .email("admin@phongtro.com")
                            .matKhau(defaultHash)
                            .soDienThoai("0901234567")
                            .vaiTro(VaiTro.ADMIN)
                            .trangThai(true)
                            .build(),
                    NguoiDung.builder()
                            .hoTen("Nguyễn Văn Quản")
                            .email("quanly@phongtro.com")
                            .matKhau(defaultHash)
                            .soDienThoai("0912345678")
                            .vaiTro(VaiTro.QUAN_LY)
                            .trangThai(true)
                            .build(),
                    NguoiDung.builder()
                            .hoTen("Trần Thị Nhân")
                            .email("nhanvien@phongtro.com")
                            .matKhau(defaultHash)
                            .soDienThoai("0923456789")
                            .vaiTro(VaiTro.NHAN_VIEN)
                            .trangThai(true)
                            .build(),
                    NguoiDung.builder()
                            .hoTen("Lê Văn Thuê A")
                            .email("thuea@gmail.com")
                            .matKhau(defaultHash)
                            .soDienThoai("0934567890")
                            .vaiTro(VaiTro.NGUOI_THUE)
                            .trangThai(true)
                            .build()
            );
            nguoiDungRepository.saveAll(seedUsers);
            log.info("[DataInitializer] Đã khởi tạo 4 tài khoản mẫu (mật khẩu mặc định: 123456).");
            return;
        }

        int fixedCount = 0;
        String validHash = passwordEncoder.encode("123456");
        for (NguoiDung u : users) {
            String currentHash = u.getMatKhau();
            boolean isNotBcrypt = currentHash == null
                    || (!currentHash.startsWith("$2a$") && !currentHash.startsWith("$2b$") && !currentHash.startsWith("$2y$"));
            if (BROKEN_LEGACY_HASH.equals(currentHash) || isNotBcrypt) {
                u.setMatKhau(validHash);
                nguoiDungRepository.save(u);
                fixedCount++;
            }
        }
        if (fixedCount > 0) {
            log.info("[DataInitializer] Đã tự động sửa hash BCrypt lỗi cũ cho {} tài khoản về mật khẩu chuẩn: 123456.", fixedCount);
        }
    }

    /**
     * Nếu DB hiện tại vẫn đang chứa bộ dữ liệu mẫu năm 2024 (từ bản schema.sql trước đó),
     * tự động tịnh tiến toàn bộ ngày hợp đồng, chỉ số điện nước, hóa đơn, thanh toán, sửa chữa
     * về đúng mốc thời gian hiện tại (LocalDate.now()) để vận hành thực tế chuẩn xác.
     */
    private void migrateLegacy2024DatesToCurrentTimeline() {
        LocalDate today = LocalDate.now();
        int currentYear = today.getYear();
        if (currentYear <= 2024) {
            return;
        }

        boolean hasLegacySeed = hopDongRepository.findByMaHopDong("HD-2024-001").isPresent();
        if (!hasLegacySeed) {
            return;
        }

        int yearDelta = currentYear - 2024;
        log.info("[DataInitializer] Phát hiện dữ liệu mẫu năm 2024 -> Đang tự động đồng bộ mốc thời gian lên năm {}...", currentYear);

        // 1. Cập nhật hợp đồng mẫu (HD-2024-001 -> sắp hết hạn trong ~24 ngày; 002 & 003 -> đang hiệu lực)
        for (HopDong hd : hopDongRepository.findAll()) {
            if ("HD-2024-001".equals(hd.getMaHopDong())) {
                hd.setMaHopDong("HD-" + currentYear + "-001");
                LocalDate endDate = today.plusDays(24);
                hd.setNgayBatDau(endDate.minusYears(1));
                hd.setNgayKetThuc(endDate);
                hd.setTrangThai(TrangThaiHopDong.SAP_HET_HAN);
                hopDongRepository.save(hd);
            } else if ("HD-2024-002".equals(hd.getMaHopDong())) {
                hd.setMaHopDong("HD-" + currentYear + "-002");
                hd.setNgayBatDau(hd.getNgayBatDau().plusYears(yearDelta));
                hd.setNgayKetThuc(hd.getNgayKetThuc().plusYears(yearDelta));
                hd.setTrangThai(TrangThaiHopDong.DANG_HIEU_LUC);
                hopDongRepository.save(hd);
            } else if ("HD-2024-003".equals(hd.getMaHopDong())) {
                hd.setMaHopDong("HD-" + currentYear + "-003");
                hd.setNgayBatDau(hd.getNgayBatDau().plusYears(yearDelta));
                hd.setNgayKetThuc(hd.getNgayKetThuc().plusYears(yearDelta));
                hd.setTrangThai(TrangThaiHopDong.DANG_HIEU_LUC);
                hopDongRepository.save(hd);
            }
        }

        // 2. Cập nhật chỉ số điện nước năm 2024 -> năm hiện tại
        for (ChiSoDienNuoc cs : chiSoDienNuocRepository.findAll()) {
            if (cs.getNam() != null && cs.getNam() == 2024) {
                cs.setNam(currentYear);
                if (cs.getNgayGhi() != null) {
                    LocalDate shifted = cs.getNgayGhi().plusYears(yearDelta);
                    if (shifted.isAfter(today)) {
                        shifted = today.minusDays(1);
                    }
                    cs.setNgayGhi(shifted);
                }
                chiSoDienNuocRepository.save(cs);
            }
        }

        // 3. Cập nhật hóa đơn năm 2024 -> năm hiện tại
        for (HoaDon inv : hoaDonRepository.findAll()) {
            if (inv.getNam() != null && inv.getNam() == 2024) {
                inv.setNam(currentYear);
                if (inv.getMaHoaDon() != null && inv.getMaHoaDon().contains("2024")) {
                    inv.setMaHoaDon(inv.getMaHoaDon().replace("2024", String.valueOf(currentYear)));
                }
                if (inv.getHanThanhToan() != null) {
                    inv.setHanThanhToan(inv.getHanThanhToan().plusYears(yearDelta));
                }
                if (inv.getTrangThai() == TrangThaiHoaDon.CHUA_THANH_TOAN
                        && inv.getHanThanhToan() != null
                        && inv.getHanThanhToan().isBefore(today)) {
                    inv.setTrangThai(TrangThaiHoaDon.QUA_HAN);
                }
                hoaDonRepository.save(inv);
            }
        }

        // 4. Cập nhật mô tả chi tiết hóa đơn chứa "/2024"
        for (ChiTietHoaDon ct : chiTietHoaDonRepository.findAll()) {
            if (ct.getMoTa() != null && ct.getMoTa().contains("/2024")) {
                ct.setMoTa(ct.getMoTa().replace("/2024", "/" + currentYear));
                chiTietHoaDonRepository.save(ct);
            }
        }

        // 5. Cập nhật lịch sử thanh toán năm 2024 -> năm hiện tại (không vượt quá hiện tại)
        LocalDateTime now = LocalDateTime.now();
        for (ThanhToan tt : thanhToanRepository.findAll()) {
            if (tt.getNgayThanhToan() != null && tt.getNgayThanhToan().getYear() == 2024) {
                LocalDateTime shifted = tt.getNgayThanhToan().plusYears(yearDelta);
                if (shifted.isAfter(now)) {
                    shifted = now.minusDays(1);
                }
                tt.setNgayThanhToan(shifted);
                if (tt.getMaGiaoDich() != null && tt.getMaGiaoDich().contains("2024")) {
                    tt.setMaGiaoDich(tt.getMaGiaoDich().replace("2024", String.valueOf(currentYear)));
                }
                thanhToanRepository.save(tt);
            }
        }

        // 6. Cập nhật yêu cầu sửa chữa năm 2024 -> năm hiện tại
        for (YeuCauSuaChua yc : yeuCauSuaChuaRepository.findAll()) {
            if (yc.getMaYeuCau() != null && yc.getMaYeuCau().contains("2024")) {
                yc.setMaYeuCau(yc.getMaYeuCau().replace("2024", String.valueOf(currentYear)));
            }
            if (yc.getNgayGui() != null && yc.getNgayGui().getYear() == 2024) {
                yc.setNgayGui(now.minusDays(3));
            }
            if (yc.getNgayHoanThanh() != null && yc.getNgayHoanThanh().getYear() == 2024) {
                yc.setNgayHoanThanh(now.minusDays(1));
            }
            yeuCauSuaChuaRepository.save(yc);
        }

        // 7. Cập nhật đăng ký thuê & dịch vụ phòng năm 2024 -> năm hiện tại
        for (DangKyThue dk : dangKyThueRepository.findAll()) {
            if (dk.getNgayDangKy() != null && dk.getNgayDangKy().getYear() == 2024) {
                dk.setNgayDangKy(today.minusDays(6));
            }
            if (dk.getNgayDuKienNhan() != null && dk.getNgayDuKienNhan().getYear() == 2024) {
                dk.setNgayDuKienNhan(today.plusDays(10));
            }
            dangKyThueRepository.save(dk);
        }

        for (DichVuPhong dvp : dichVuPhongRepository.findAll()) {
            if (dvp.getNgayBatDau() != null && dvp.getNgayBatDau().getYear() == 2024) {
                dvp.setNgayBatDau(dvp.getNgayBatDau().plusYears(yearDelta));
                dichVuPhongRepository.save(dvp);
            }
        }

        log.info("[DataInitializer] Hoàn tất nâng cấp toàn bộ mốc thời gian dữ liệu mẫu lên năm {}!", currentYear);
    }

    /**
     * Tự động khởi tạo bộ hình ảnh mẫu nhiều góc chụp & mô tả nội thất cho các phòng chưa có ảnh,
     * giúp trang Xem phòng công khai và trang Quản lý phòng hiển thị trực quan ngay lập tức.
     */
    private void ensureRoomPhotosAndInterior() {
        List<Phong> allRooms = phongRepository.findAll();
        if (allRooms.isEmpty()) {
            return;
        }

        int seededPhotos = 0;
        for (Phong p : allRooms) {
            String code = p.getMaPhong() != null ? p.getMaPhong().toUpperCase() : "";

            // Bổ sung mô tả nội thất mặc định nếu phòng chưa có
            if (p.getNoiThat() == null || p.getNoiThat().isBlank()) {
                if (code.contains("A102") || code.contains("A302")) {
                    p.setNoiThat("Gác lửng gỗ, Máy lạnh Inverter, Giường 1m6, Tủ quần áo, Bàn học, Máy nước nóng, Kệ bếp mini, Wifi tốc độ cao");
                } else if (code.contains("A202")) {
                    p.setNoiThat("2 Giường ngủ cao cấp, Máy lạnh Daikin, Tủ lạnh mini, Tủ quần áo lớn, Bàn làm việc, Máy nước nóng, Cửa sổ lớn view thành phố");
                } else if (code.startsWith("A")) {
                    p.setNoiThat("Máy lạnh Daikin, Giường gỗ 1m6, Tủ quần áo 2 cánh, Bàn học, Máy nước nóng Ariston, Ban công thoáng mát, Wifi tốc độ cao");
                } else {
                    p.setNoiThat("Giường ngủ 1m6, Quạt trần Panasonic, Máy lạnh, Tủ quần áo, Bàn học, Nhà vệ sinh khép kín, Wifi miễn phí");
                }
                phongRepository.save(p);
            }

            // Bổ sung bộ 3 ảnh góc chụp nếu phòng chưa có ảnh nào trong bảng hinh_anh_phong
            if (hinhAnhPhongRepository.countByPhongId(p.getId()) == 0) {
                String coverImg;
                String coverCaption;
                if (code.contains("A102") || code.contains("A302")) {
                    coverImg = "/images/rooms/room-2.jpg";
                    coverCaption = "Không gian phòng gác lửng rộng rãi, thoáng sáng";
                } else if (code.contains("A202") || code.contains("B102") || code.contains("B202")) {
                    coverImg = "/images/rooms/room-3.jpg";
                    coverCaption = "Phòng đôi cao cấp đầy đủ nội thất, cửa sổ lớn";
                } else if (code.startsWith("B")) {
                    coverImg = "/images/rooms/room-4.jpg";
                    coverCaption = "Không gian phòng gọn gàng, sạch sẽ đầy đủ tiện nghi";
                } else {
                    coverImg = "/images/rooms/room-1.jpg";
                    coverCaption = "Không gian phòng chính có ban công đón nắng tự nhiên";
                }

                List<HinhAnhPhong> defaultGallery = List.of(
                        HinhAnhPhong.builder()
                                .phong(p)
                                .url(coverImg)
                                .moTa(coverCaption)
                                .laAnhBia(true)
                                .thuTu(1)
                                .build(),
                        HinhAnhPhong.builder()
                                .phong(p)
                                .url("/images/rooms/room-5.jpg")
                                .moTa("Khu vực bếp nấu mini, bồn rửa mặt đá và tủ đồ tiện lợi")
                                .laAnhBia(false)
                                .thuTu(2)
                                .build(),
                        HinhAnhPhong.builder()
                                .phong(p)
                                .url("/images/rooms/room-6.jpg")
                                .moTa("Nhà vệ sinh khép kín sạch sẽ, có vách kính và máy nước nóng")
                                .laAnhBia(false)
                                .thuTu(3)
                                .build()
                );
                hinhAnhPhongRepository.saveAll(defaultGallery);
                p.setHinhAnh(coverImg);
                phongRepository.save(p);
                seededPhotos += defaultGallery.size();
            }
        }

        if (seededPhotos > 0) {
            log.info("[DataInitializer] Đã khởi tạo {} hình ảnh & thông tin nội thất cho các phòng trọ.", seededPhotos);
        }
    }

    @SuppressWarnings("deprecation")
    private void migrateLegacyPerUseServices() {
        List<DichVu> allServices = dichVuRepository.findAll();
        int migratedLan = 0;
        int migratedParking = 0;
        for (DichVu dv : allServices) {
            if (dv.getDonViTinh() == DonViTinh.LAN) {
                dv.setDonViTinh(DonViTinh.NGUOI);
                if (dv.getMoTa() != null && dv.getMoTa().contains("(mỗi lần)")) {
                    dv.setMoTa(dv.getMoTa().replace("(mỗi lần)", "hàng tháng (theo người)"));
                }
                dichVuRepository.save(dv);
                migratedLan++;
            } else if (dv.getDonViTinh() == DonViTinh.THANG && dv.getTenDichVu() != null) {
                String lowerName = dv.getTenDichVu().toLowerCase();
                if (lowerName.contains("giữ xe") || lowerName.contains("gửi xe")) {
                    dv.setDonViTinh(DonViTinh.SO_LUONG);
                    dichVuRepository.save(dv);
                    migratedParking++;
                }
            }
        }
        if (migratedLan > 0) {
            log.info("[DataInitializer] Đã chuyển đổi {} dịch vụ từ đơn vị 'Theo Lần' sang 'Theo Người'.", migratedLan);
        }
        if (migratedParking > 0) {
            log.info("[DataInitializer] Đã chuẩn hóa {} dịch vụ Giữ xe sang đơn vị 'Theo Số Lượng'.", migratedParking);
        }
    }

    private void backfillPaymentStatuses() {
        List<ThanhToan> payments = thanhToanRepository.findAll();
        int updated = 0;
        for (ThanhToan tt : payments) {
            boolean dirty = false;
            if (tt.getTrangThai() == null) {
                tt.setTrangThai(TrangThaiThanhToan.THANH_CONG);
                dirty = true;
            }
            if (tt.getKenhThanhToan() == null || tt.getKenhThanhToan().isBlank()) {
                tt.setKenhThanhToan("TRUC_TIEP");
                dirty = true;
            }
            if (dirty) {
                thanhToanRepository.save(tt);
                updated++;
            }
        }
        if (updated > 0) {
            log.info("[DataInitializer] Đã chuẩn hóa trạng thái/kênh cho {} bản ghi thanh toán cũ.", updated);
        }
    }

    private void expireStaleVnpayTransactions() {
        LocalDateTime cutoff = LocalDateTime.now().minusMinutes(15);
        List<ThanhToan> staleVnpay = thanhToanRepository
                .findByTrangThaiAndKenhThanhToanAndNgayThanhToanBefore(
                        TrangThaiThanhToan.CHO_THANH_TOAN, "VNPAY", cutoff);
        if (staleVnpay == null || staleVnpay.isEmpty()) {
            return;
        }
        for (ThanhToan tt : staleVnpay) {
            tt.setTrangThai(TrangThaiThanhToan.THAT_BAI);
            tt.setGhiChu("Phiên VNPay đã hết hạn (quá 15 phút)");
        }
        thanhToanRepository.saveAll(staleVnpay);
        log.info("[DataInitializer] Đã tự động dọn {} phiên VNPay bỏ dở quá 15 phút.", staleVnpay.size());
    }
}
