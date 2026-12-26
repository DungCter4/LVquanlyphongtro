package com.phongtro.service;

import com.phongtro.dto.AddHinhAnhRequest;
import com.phongtro.dto.ChangePasswordRequest;
import com.phongtro.dto.ForgotPasswordResetRequest;
import com.phongtro.dto.LoginRequest;
import com.phongtro.dto.LoginResponse;
import com.phongtro.dto.PhongRequest;
import com.phongtro.dto.PhongResponse;
import com.phongtro.dto.UpdateProfileRequest;
import com.phongtro.entity.DichVu;
import com.phongtro.entity.DichVuPhong;
import com.phongtro.entity.HinhAnhPhong;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.HopDongNguoiThue;
import com.phongtro.entity.KhuNha;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.entity.TaiSan;
import com.phongtro.entity.TaiSanPhong;
import com.phongtro.enums.DonViTinh;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.*;
import com.phongtro.security.JwtUtil;
import com.phongtro.service.impl.AuthServiceImpl;
import com.phongtro.service.impl.PhongServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PhongAndAuthServiceTest {

    @Mock private PhongRepository phongRepository;
    @Mock private KhuNhaRepository khuNhaRepository;
    @Mock private HopDongRepository hopDongRepository;
    @Mock private HopDongNguoiThueRepository hopDongNguoiThueRepository;
    @Mock private HoaDonRepository hoaDonRepository;
    @Mock private HinhAnhPhongRepository hinhAnhPhongRepository;
    @Mock private TaiSanPhongRepository taiSanPhongRepository;
    @Mock private DichVuPhongRepository dichVuPhongRepository;
    @Mock private DangKyThueRepository dangKyThueRepository;

    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private NguoiThueRepository nguoiThueRepository;
    @Mock private EmailService emailService;

    private PhongServiceImpl phongService;
    private AuthServiceImpl authService;
    private PasswordEncoder passwordEncoder;
    private JwtUtil jwtUtil;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtUtil = new JwtUtil("PhongTroSecretKey2026VeryLongAndSecureKeyForJWTTokenGeneration", 86400000L);

        phongService = new PhongServiceImpl(
                phongRepository, khuNhaRepository, hopDongRepository,
                hopDongNguoiThueRepository, hoaDonRepository,
                hinhAnhPhongRepository, taiSanPhongRepository, dichVuPhongRepository,
                dangKyThueRepository);
        authService = new AuthServiceImpl(
                nguoiDungRepository, nguoiThueRepository, hopDongRepository,
                hopDongNguoiThueRepository, passwordEncoder, jwtUtil, emailService);
    }

    @Test
    @DisplayName("CHẶN tự ý đổi phòng đang có hợp đồng hiệu lực sang TRONG")
    void updatePhong_HasActiveContract_CannotForceVacant() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong existing = Phong.builder()
                .id(1L).khuNha(khuA).maPhong("A101").giaThue(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiPhong.DANG_THUE).build();

        PhongRequest req = PhongRequest.builder()
                .khuNhaId(1L).maPhong("A101").giaThue(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiPhong.TRONG).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(khuNhaRepository.findById(1L)).thenReturn(Optional.of(khuA));
        when(hopDongRepository.existsByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(true);

        BusinessException ex = assertThrows(BusinessException.class, () -> phongService.update(1L, req));
        assertTrue(ex.getMessage().contains("đang có hợp đồng hiệu lực"));
    }

    @Test
    @DisplayName("CHẶN tự ý chuyển phòng trống sang DANG_THUE khi chưa có hợp đồng")
    void updatePhong_NoActiveContract_CannotForceOccupied() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong existing = Phong.builder()
                .id(3L).khuNha(khuA).maPhong("A201").giaThue(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiPhong.TRONG).build();

        PhongRequest req = PhongRequest.builder()
                .khuNhaId(1L).maPhong("A201").giaThue(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiPhong.DANG_THUE).build();

        when(phongRepository.findById(3L)).thenReturn(Optional.of(existing));
        when(khuNhaRepository.findById(1L)).thenReturn(Optional.of(khuA));
        when(hopDongRepository.existsByPhongIdAndTrangThaiIn(eq(3L), anyList())).thenReturn(false);

        BusinessException ex = assertThrows(BusinessException.class, () -> phongService.update(3L, req));
        assertTrue(ex.getMessage().contains("chưa có hợp đồng hiệu lực"));
    }

    @Test
    @DisplayName("CHẶN xóa phòng đang ở trạng thái DANG_THUE")
    void deletePhong_Occupied_ThrowsBusinessException() {
        Phong existing = Phong.builder().id(1L).maPhong("A101").trangThai(TrangThaiPhong.DANG_THUE).build();
        when(phongRepository.findById(1L)).thenReturn(Optional.of(existing));

        BusinessException ex = assertThrows(BusinessException.class, () -> phongService.delete(1L));
        assertTrue(ex.getMessage().contains("Không thể xóa phòng"));
    }

    @Test
    @DisplayName("Đăng nhập: Đúng mật khẩu BCrypt trả JWT chuẩn; Sai mật khẩu trả 401 UNAUTHORIZED")
    void login_ValidatesPasswordStrictlyAndReturnsValidJwt() {
        String encoded = passwordEncoder.encode("123456");
        NguoiDung admin = NguoiDung.builder()
                .id(1L).email("admin@phongtro.com").hoTen("Admin")
                .matKhau(encoded).vaiTro(VaiTro.ADMIN).trangThai(true).build();

        when(nguoiDungRepository.findByEmail("admin@phongtro.com")).thenReturn(Optional.of(admin));

        // 1. Đúng mật khẩu -> Thành công & JWT hợp lệ
        LoginResponse ok = authService.login(new LoginRequest("admin@phongtro.com", "123456"));
        assertNotNull(ok.getToken());
        assertTrue(jwtUtil.validateToken(ok.getToken()));
        assertEquals("admin@phongtro.com", jwtUtil.extractEmail(ok.getToken()));
        assertEquals("ADMIN", jwtUtil.extractVaiTro(ok.getToken()));

        // 2. Sai mật khẩu -> Chặn 401
        BusinessException wrongPw = assertThrows(BusinessException.class,
                () -> authService.login(new LoginRequest("admin@phongtro.com", "sai_mat_khau")));
        assertEquals(HttpStatus.UNAUTHORIZED, wrongPw.getStatus());

        // 3. Kiểm chứng trực tiếp hash trong database/schema.sql khớp chính xác mật khẩu "123456"
        String schemaSqlHash = "$2a$10$5QxzDRJyNz3Tm0Eg7eq/2.jcN7RPHcXwk/.o61gqmyDP4CC7Fo.Ly";
        assertTrue(passwordEncoder.matches("123456", schemaSqlHash));
        assertFalse(passwordEncoder.matches("admin123", schemaSqlHash));
    }

    @Test
    @DisplayName("Public API xem phòng ẩn tên người đang ở, ẩn phòng NGUNG_SU_DUNG và trả về đủ ảnh + nội thất")
    void getPublicRooms_HidesOccupantsAndExcludesDisabledRooms() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").diaChi("123 Nguyễn Văn Cừ").build();
        Phong pTrong = Phong.builder()
                .id(3L).khuNha(khuA).maPhong("A201").tenPhong("Phòng A201")
                .giaThue(BigDecimal.valueOf(3500000)).trangThai(TrangThaiPhong.TRONG)
                .noiThat("Máy lạnh, Giường 1m6, Wifi").build();
        Phong pNgung = Phong.builder()
                .id(9L).khuNha(khuA).maPhong("B201").trangThai(TrangThaiPhong.NGUNG_SU_DUNG).build();

        HinhAnhPhong img1 = HinhAnhPhong.builder()
                .id(11L).phong(pTrong).url("/images/rooms/room-1.jpg").moTa("Ảnh chính").laAnhBia(true).thuTu(1).build();

        when(phongRepository.findAll()).thenReturn(List.of(pTrong, pNgung));
        when(hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(3L)).thenReturn(List.of(img1));
        when(taiSanPhongRepository.findByPhongId(3L)).thenReturn(Collections.emptyList());

        List<PhongResponse> result = phongService.getPublicRooms(null, null);

        assertEquals(1, result.size());
        assertEquals("A201", result.get(0).getMaPhong());
        assertTrue(result.get(0).getNguoiDangO().isEmpty());
        assertEquals(1, result.get(0).getHinhAnhList().size());
        assertEquals(3, result.get(0).getDanhSachNoiThat().size());
    }

    @Test
    @DisplayName("Quản lý ảnh phòng: Thêm ảnh đầu tiên tự đặt làm ảnh bìa, xóa ảnh bìa tự đôn ảnh kế tiếp")
    void manageRoomImages_AddAndDeleteSyncsCoverPhoto() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong phong = Phong.builder().id(3L).khuNha(khuA).maPhong("A201").trangThai(TrangThaiPhong.TRONG).build();

        HinhAnhPhong img1 = HinhAnhPhong.builder()
                .id(101L).phong(phong).url("/images/rooms/room-1.jpg").laAnhBia(true).thuTu(1).build();
        HinhAnhPhong img2 = HinhAnhPhong.builder()
                .id(102L).phong(phong).url("/images/rooms/room-5.jpg").laAnhBia(false).thuTu(2).build();

        when(phongRepository.findById(3L)).thenReturn(Optional.of(phong));
        when(hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(3L))
                .thenReturn(Collections.emptyList())
                .thenReturn(List.of(img1));
        when(taiSanPhongRepository.findByPhongId(3L)).thenReturn(Collections.emptyList());

        PhongResponse added = phongService.addImageUrl(3L, AddHinhAnhRequest.builder()
                .url("/images/rooms/room-1.jpg").moTa("Ảnh chính").build());
        assertEquals("/images/rooms/room-1.jpg", added.getHinhAnh());
        verify(hinhAnhPhongRepository).save(any(HinhAnhPhong.class));

        // Xóa ảnh bìa img1 -> img2 tự được đặt làm ảnh bìa
        when(hinhAnhPhongRepository.findById(101L)).thenReturn(Optional.of(img1));
        when(hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(3L))
                .thenReturn(List.of(img2));
        PhongResponse afterDelete = phongService.deleteImage(3L, 101L);
        assertTrue(img2.getLaAnhBia());
        assertEquals("/images/rooms/room-5.jpg", afterDelete.getHinhAnh());
    }

    @Test
    @DisplayName("Chi tiết phòng nội bộ trả về đủ Hợp đồng hiện tại, Đại diện + Ở ghép, Dịch vụ đang dùng và khử trùng nội thất")
    void getById_ReturnsContractOccupantsServicesAndDeduplicatesInterior() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong phong = Phong.builder()
                .id(1L).khuNha(khuA).maPhong("A101").tenPhong("Phòng A101")
                .giaThue(BigDecimal.valueOf(3500000)).soNguoiToiDa(2)
                .trangThai(TrangThaiPhong.DANG_THUE)
                .noiThat("Máy lạnh Daikin, Wifi tốc độ cao").build();

        NguoiThue rep = NguoiThue.builder()
                .id(10L).hoTen("Nguyễn Dũng").soDienThoai("034534255")
                .cccd("079201001234").email("dung@gmail.com").build();
        NguoiThue co = NguoiThue.builder()
                .id(11L).hoTen("Trần Thị Lan").soDienThoai("0988777666")
                .cccd("079201009999").email("lan@gmail.com").build();

        HopDong hd = HopDong.builder()
                .id(50L).maHopDong("HD-2026-001").phong(phong).nguoiDaiDien(rep)
                .ngayBatDau(LocalDate.of(2026, 1, 1)).ngayKetThuc(LocalDate.of(2026, 12, 31))
                .tienThue(BigDecimal.valueOf(3500000)).tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(1).ngayThanhToanHangThang(10)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        DichVu dvWifi = DichVu.builder()
                .id(1L).tenDichVu("Internet").donGia(BigDecimal.valueOf(100000))
                .donViTinh(DonViTinh.THANG).trangThai(true).build();
        DichVu dvMayGiat = DichVu.builder()
                .id(2L).tenDichVu("Máy giặt").donGia(BigDecimal.valueOf(30000))
                .donViTinh(DonViTinh.NGUOI).trangThai(true).build();
        DichVu dvGiuXe = DichVu.builder()
                .id(3L).tenDichVu("Giữ xe").donGia(BigDecimal.valueOf(100000))
                .donViTinh(DonViTinh.SO_LUONG).trangThai(true).build();
        DichVuPhong dvpWifi = DichVuPhong.builder()
                .id(77L).phong(phong).dichVu(dvWifi).soLuong(1)
                .ngayBatDau(LocalDate.of(2026, 1, 1)).build();
        DichVuPhong dvpMayGiat = DichVuPhong.builder()
                .id(78L).phong(phong).dichVu(dvMayGiat).soLuong(1)
                .ngayBatDau(LocalDate.of(2026, 1, 1)).build();
        DichVuPhong dvpGiuXe = DichVuPhong.builder()
                .id(79L).phong(phong).dichVu(dvGiuXe).soLuong(3)
                .ngayBatDau(LocalDate.of(2026, 1, 1)).build();

        TaiSan tsMayLanh = TaiSan.builder().id(1L).tenTaiSan("Máy lạnh").moTa("Hoạt động tốt").build();
        TaiSanPhong tsp = TaiSanPhong.builder().id(5L).phong(phong).taiSan(tsMayLanh).soLuong(1).tinhTrang("TOT").build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phong));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hd));
        when(hopDongNguoiThueRepository.findByHopDongId(50L)).thenReturn(List.of(
                HopDongNguoiThue.builder().id(1L).hopDong(hd).nguoiThue(rep).laNguoiDaiDien(true).build(),
                HopDongNguoiThue.builder().id(2L).hopDong(hd).nguoiThue(co).laNguoiDaiDien(false).build()
        ));
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(1L)).thenReturn(List.of(dvpWifi, dvpMayGiat, dvpGiuXe));
        when(hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(1L)).thenReturn(Collections.emptyList());
        when(taiSanPhongRepository.findByPhongId(1L)).thenReturn(List.of(tsp));

        PhongResponse res = phongService.getById(1L);

        assertNotNull(res.getHopDongHienTai());
        assertEquals("HD-2026-001", res.getHopDongHienTai().getMaHopDong());
        assertEquals(10, res.getHopDongHienTai().getNgayThanhToanHangThang());
        assertEquals(2, res.getDanhSachNguoiO().size());
        assertTrue(res.getDanhSachNguoiO().get(0).getLaNguoiDaiDien());
        assertEquals("dung@gmail.com", res.getDanhSachNguoiO().get(0).getEmail());
        assertFalse(res.getDanhSachNguoiO().get(1).getLaNguoiDaiDien());
        assertEquals("lan@gmail.com", res.getDanhSachNguoiO().get(1).getEmail());
        assertEquals(3, res.getDanhSachDichVu().size());
        assertEquals("Internet", res.getDanhSachDichVu().get(0).getTenDichVu());
        assertEquals(0, BigDecimal.valueOf(100000).compareTo(res.getDanhSachDichVu().get(0).getThanhTien()));
        // Máy giặt (NGUOI) tự nhân 2 người ở thực tế = 60,000 đ
        assertEquals(2, res.getDanhSachDichVu().get(1).getSoLuong());
        assertEquals(0, BigDecimal.valueOf(60000).compareTo(res.getDanhSachDichVu().get(1).getThanhTien()));
        // Giữ xe (SO_LUONG) nhân 3 xe = 300,000 đ
        assertEquals(3, res.getDanhSachDichVu().get(2).getSoLuong());
        assertEquals(0, BigDecimal.valueOf(300000).compareTo(res.getDanhSachDichVu().get(2).getThanhTien()));
        // "Máy lạnh" đã có trong tai_san_phong nên "Máy lạnh Daikin" được khử trùng lặp, chỉ thêm "Wifi tốc độ cao"
        assertEquals(2, res.getDanhSachNoiThat().size());
    }

    @Test
    @DisplayName("Cập nhật hồ sơ cá nhân -> Cập nhật NguoiDung và đồng bộ sang NguoiThue liên kết")
    void updateProfile_UpdatesUserAndSyncedTenantProfile() {
        NguoiDung user = NguoiDung.builder()
                .id(4L).email("thuea@gmail.com").hoTen("Tên Cũ").soDienThoai("0900000000")
                .vaiTro(VaiTro.NGUOI_THUE).trangThai(true).build();
        NguoiThue nt = NguoiThue.builder()
                .id(10L).hoTen("Tên Cũ").soDienThoai("0900000000").nguoiDung(user).build();

        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(user));
        when(nguoiDungRepository.save(any(NguoiDung.class))).thenAnswer(inv -> inv.getArgument(0));
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.of(nt));
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(10L), anyList())).thenReturn(Optional.empty());
        when(hopDongNguoiThueRepository.findByNguoiThueId(10L)).thenReturn(Collections.emptyList());

        LoginResponse res = authService.updateProfile(
                "thuea@gmail.com",
                UpdateProfileRequest.builder().hoTen("Lê Hoàng Nam Mới").soDienThoai("0987654321").build()
        );

        assertEquals("Lê Hoàng Nam Mới", res.getHoTen());
        assertEquals("0987654321", res.getSoDienThoai());
        assertEquals("Lê Hoàng Nam Mới", nt.getHoTen());
        assertEquals("0987654321", nt.getSoDienThoai());
        verify(nguoiThueRepository).save(nt);
    }

    @Test
    @DisplayName("Đổi mật khẩu: CHẶN sai mật khẩu cũ; Đổi thành công mã hóa BCrypt mới")
    void changePassword_ValidatesOldPasswordAndEncodesNew() {
        NguoiDung user = NguoiDung.builder()
                .id(2L).email("quanly@phongtro.com").hoTen("Quản lý")
                .matKhau(passwordEncoder.encode("123456")).vaiTro(VaiTro.QUAN_LY).trangThai(true).build();
        when(nguoiDungRepository.findByEmail("quanly@phongtro.com")).thenReturn(Optional.of(user));

        BusinessException badOld = assertThrows(
                BusinessException.class,
                () -> authService.changePassword("quanly@phongtro.com",
                        ChangePasswordRequest.builder().matKhauCu("sairoi").matKhauMoi("moi123456").build())
        );
        assertTrue(badOld.getMessage().contains("Mật khẩu hiện tại không chính xác"));

        authService.changePassword("quanly@phongtro.com",
                ChangePasswordRequest.builder().matKhauCu("123456").matKhauMoi("moi123456").build());
        assertTrue(passwordEncoder.matches("moi123456", user.getMatKhau()));
        verify(nguoiDungRepository).save(user);
    }

    @Test
    @DisplayName("Quên mật khẩu OTP Gmail: Gửi OTP 6 số, chặn OTP sai, đổi thành công khi đúng OTP và không dùng lại được")
    void forgotPasswordOtp_SendsEmailVerifiesAndSingleUse() {
        NguoiDung user = NguoiDung.builder()
                .id(5L).email("dungcter999@gmail.com").hoTen("Nguyễn Quang Dũng")
                .matKhau(passwordEncoder.encode("oldpass")).vaiTro(VaiTro.QUAN_LY).trangThai(true).build();

        when(nguoiDungRepository.findByEmail("dungcter999@gmail.com")).thenReturn(Optional.of(user));

        org.mockito.ArgumentCaptor<String> htmlCaptor = org.mockito.ArgumentCaptor.forClass(String.class);
        String msg = authService.sendForgotPasswordOtp("dungcter999@gmail.com");
        assertTrue(msg.contains("OTP"));
        verify(emailService).sendHtmlEmailAsync(eq(List.of("dungcter999@gmail.com")), anyString(), htmlCaptor.capture());

        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("(\\d{6})").matcher(
                htmlCaptor.getValue().replaceAll("<[^>]+>", " "));
        String extractedOtp = null;
        while (matcher.find()) {
            extractedOtp = matcher.group(1);
        }
        assertNotNull(extractedOtp);

        // Nhập sai OTP -> Chặn
        BusinessException wrongOtp = assertThrows(
                BusinessException.class,
                () -> authService.resetPasswordWithOtp(
                        ForgotPasswordResetRequest.builder()
                                .email("dungcter999@gmail.com").otp("000000").matKhauMoi("newpass99").build())
        );
        assertTrue(wrongOtp.getMessage().contains("OTP không chính xác"));

        // Nhập đúng OTP -> Đổi mật khẩu thành công
        authService.resetPasswordWithOtp(
                ForgotPasswordResetRequest.builder()
                        .email("dungcter999@gmail.com").otp(extractedOtp).matKhauMoi("newpass99").build());
        assertTrue(passwordEncoder.matches("newpass99", user.getMatKhau()));

        // Thử dùng lại OTP cũ -> Chặn
        final String usedOtp = extractedOtp;
        BusinessException reuse = assertThrows(
                BusinessException.class,
                () -> authService.resetPasswordWithOtp(
                        ForgotPasswordResetRequest.builder()
                                .email("dungcter999@gmail.com").otp(usedOtp).matKhauMoi("another99").build())
        );
        assertTrue(reuse.getMessage().contains("chưa yêu cầu mã OTP hoặc mã đã được sử dụng"));
    }

    @Test
    @DisplayName("Quên mật khẩu với email chưa đăng ký -> Báo lỗi NOT_FOUND")
    void forgotPasswordOtp_UnknownEmail_ThrowsBusinessException() {
        when(nguoiDungRepository.findByEmail("khongtontai@gmail.com")).thenReturn(Optional.empty());
        BusinessException ex = assertThrows(
                BusinessException.class,
                () -> authService.sendForgotPasswordOtp("khongtontai@gmail.com")
        );
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
    }

    @Test
    @DisplayName("Danh sách nhiều phòng sử dụng truy vấn batch (chống N+1) và ánh xạ đúng ảnh/tài sản/cư dân")
    void getAllRooms_BatchFetchesRelationsInConstantQueries() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong p1 = Phong.builder()
                .id(1L).khuNha(khuA).maPhong("A101").tenPhong("Phòng A101")
                .giaThue(BigDecimal.valueOf(3500000)).trangThai(TrangThaiPhong.DANG_THUE).build();
        Phong p2 = Phong.builder()
                .id(2L).khuNha(khuA).maPhong("A102").tenPhong("Phòng A102")
                .giaThue(BigDecimal.valueOf(3200000)).trangThai(TrangThaiPhong.TRONG).build();

        NguoiThue rep = NguoiThue.builder().id(10L).hoTen("Nguyễn An").soDienThoai("090111222").cccd("079001").build();
        HopDong hd1 = HopDong.builder()
                .id(50L).maHopDong("HD-01").phong(p1).nguoiDaiDien(rep)
                .tienThue(BigDecimal.valueOf(3500000)).tienCoc(BigDecimal.valueOf(7000000))
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();
        HinhAnhPhong img1 = HinhAnhPhong.builder()
                .id(100L).phong(p1).url("/images/a101.jpg").laAnhBia(true).thuTu(1).build();

        when(phongRepository.findAll()).thenReturn(List.of(p1, p2));
        when(hinhAnhPhongRepository.findByPhongIdInOrderByLaAnhBiaDescThuTuAscIdAsc(anyList())).thenReturn(List.of(img1));
        when(taiSanPhongRepository.findByPhongIdIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findByPhongIdInAndTrangThaiIn(anyList(), anyList())).thenReturn(List.of(hd1));
        when(hopDongNguoiThueRepository.findByHopDongIdIn(anyList())).thenReturn(Collections.emptyList());
        when(dichVuPhongRepository.findByPhongIdInAndNgayKetThucIsNull(anyList())).thenReturn(Collections.emptyList());

        List<PhongResponse> res = phongService.getAll(null, null);

        assertEquals(2, res.size());
        assertEquals("A101", res.get(0).getMaPhong());
        assertEquals("Nguyễn An", res.get(0).getNguoiDaiDienTen());
        assertEquals("/images/a101.jpg", res.get(0).getHinhAnh());
        assertEquals("A102", res.get(1).getMaPhong());
        verify(hinhAnhPhongRepository).findByPhongIdInOrderByLaAnhBiaDescThuTuAscIdAsc(List.of(1L, 2L));
        verify(hopDongRepository).findByPhongIdInAndTrangThaiIn(eq(List.of(1L, 2L)), anyList());
    }

    @Test
    @DisplayName("Cập nhật trạng thái phòng giữ nguyên thông tin chi tiết phòng (dùng cho Nhân viên)")
    void updateStatus_ChangesOnlyRoomStatusAndPreservesDetails() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong existing = Phong.builder()
                .id(10L).khuNha(khuA).maPhong("A205").tenPhong("Phòng A205")
                .giaThue(BigDecimal.valueOf(3500000)).noiThat("Máy lạnh, Giường 1m6")
                .trangThai(TrangThaiPhong.TRONG).build();

        when(phongRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(hopDongRepository.existsByPhongIdAndTrangThaiIn(eq(10L), anyList())).thenReturn(false);
        when(phongRepository.save(any(Phong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(10L)).thenReturn(Collections.emptyList());
        when(taiSanPhongRepository.findByPhongId(10L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(10L), anyList())).thenReturn(Optional.empty());
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(10L)).thenReturn(Collections.emptyList());

        PhongResponse res = phongService.updateStatus(10L, TrangThaiPhong.DANG_SUA_CHUA);

        assertEquals(TrangThaiPhong.DANG_SUA_CHUA, res.getTrangThai());
        assertEquals("A205", res.getMaPhong());
        assertEquals(BigDecimal.valueOf(3500000), res.getGiaThue());
        assertEquals("Máy lạnh, Giường 1m6", res.getNoiThat());
    }

    @Test
    @DisplayName("CHẶN đổi trạng thái phòng đang có hợp đồng hiệu lực sang TRONG qua API trạng thái")
    void updateStatus_HasActiveContract_CannotForceVacant() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong existing = Phong.builder()
                .id(11L).khuNha(khuA).maPhong("A102").giaThue(BigDecimal.valueOf(4000000))
                .trangThai(TrangThaiPhong.DANG_THUE).build();

        when(phongRepository.findById(11L)).thenReturn(Optional.of(existing));
        when(hopDongRepository.existsByPhongIdAndTrangThaiIn(eq(11L), anyList())).thenReturn(true);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> phongService.updateStatus(11L, TrangThaiPhong.TRONG));
        assertTrue(ex.getMessage().contains("đang có hợp đồng hiệu lực"));
    }

    @Test
    @DisplayName("CHẶN đổi trạng thái phòng đang có đơn đặt cọc DA_COC sang DANG_SUA_CHUA hoặc TRONG")
    void updateStatus_HasActiveDeposit_BlocksMaintenanceOrVacant() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        Phong existing = Phong.builder()
                .id(12L).khuNha(khuA).maPhong("A202").giaThue(BigDecimal.valueOf(4500000))
                .trangThai(TrangThaiPhong.DA_DAT).build();

        when(phongRepository.findById(12L)).thenReturn(Optional.of(existing));
        when(hopDongRepository.existsByPhongIdAndTrangThaiIn(eq(12L), anyList())).thenReturn(false);
        when(dangKyThueRepository.existsByPhongIdAndTrangThai(12L, com.phongtro.enums.TrangThaiDangKy.DA_COC))
                .thenReturn(true);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> phongService.updateStatus(12L, TrangThaiPhong.DANG_SUA_CHUA));
        assertTrue(ex.getMessage().contains("đơn đặt cọc giữ chỗ"));
    }
}
