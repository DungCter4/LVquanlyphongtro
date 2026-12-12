package com.phongtro.service;

import com.phongtro.dto.CreateNguoiDungRequest;
import com.phongtro.dto.NguoiDungResponse;
import com.phongtro.dto.NguoiThueRequest;
import com.phongtro.dto.NguoiThueResponse;
import com.phongtro.dto.ResetPasswordRequest;
import com.phongtro.entity.DangKyThue;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.HopDongNguoiThue;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.entity.TraPhong;
import com.phongtro.entity.YeuCauSuaChua;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.DangKyThueRepository;
import com.phongtro.repository.HopDongNguoiThueRepository;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.repository.TraPhongRepository;
import com.phongtro.repository.YeuCauSuaChuaRepository;
import com.phongtro.service.impl.NguoiDungServiceImpl;
import com.phongtro.service.impl.NguoiThueServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NguoiDungServiceTest {

    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private NguoiThueRepository nguoiThueRepository;
    @Mock private HopDongRepository hopDongRepository;
    @Mock private HopDongNguoiThueRepository hopDongNguoiThueRepository;
    @Mock private PhongRepository phongRepository;
    @Mock private YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    @Mock private DangKyThueRepository dangKyThueRepository;
    @Mock private TraPhongRepository traPhongRepository;

    private PasswordEncoder passwordEncoder;
    private NguoiDungServiceImpl nguoiDungService;
    private NguoiThueServiceImpl nguoiThueService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        nguoiDungService = new NguoiDungServiceImpl(
                nguoiDungRepository, nguoiThueRepository, hopDongRepository, passwordEncoder);
        nguoiThueService = new NguoiThueServiceImpl(
                nguoiThueRepository, nguoiDungRepository, hopDongRepository,
                hopDongNguoiThueRepository, phongRepository,
                yeuCauSuaChuaRepository, dangKyThueRepository, traPhongRepository,
                passwordEncoder);
    }

    @Test
    @DisplayName("QUAN_LY chỉ xem được tài khoản cấp dưới (NHAN_VIEN, NGUOI_THUE), ẩn ADMIN và QUAN_LY")
    void getAll_ManagerOnlySeesSubordinateRoles() {
        NguoiDung admin = NguoiDung.builder().id(1L).email("admin@phongtro.com").vaiTro(VaiTro.ADMIN).trangThai(true).build();
        NguoiDung quanly = NguoiDung.builder().id(2L).email("quanly@phongtro.com").vaiTro(VaiTro.QUAN_LY).trangThai(true).build();
        NguoiDung nv = NguoiDung.builder().id(3L).email("nhanvien@phongtro.com").vaiTro(VaiTro.NHAN_VIEN).trangThai(true).build();
        NguoiDung khach = NguoiDung.builder().id(4L).email("thuea@gmail.com").vaiTro(VaiTro.NGUOI_THUE).trangThai(true).build();

        when(nguoiDungRepository.findAll()).thenReturn(List.of(admin, quanly, nv, khach));
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.empty());

        List<NguoiDungResponse> res = nguoiDungService.getAll(null, "quanly@phongtro.com", VaiTro.QUAN_LY);

        assertEquals(2, res.size());
        assertTrue(res.stream().allMatch(u -> u.getVaiTro() == VaiTro.NHAN_VIEN || u.getVaiTro() == VaiTro.NGUOI_THUE));
    }

    @Test
    @DisplayName("CHẶN QUAN_LY tạo tài khoản ADMIN hoặc QUAN_LY (403 Forbidden - Chống leo thang đặc quyền)")
    void create_ManagerCannotCreateAdminOrManager() {
        CreateNguoiDungRequest createAdmin = CreateNguoiDungRequest.builder()
                .hoTen("Fake Admin").email("fakeadmin@phongtro.com").matKhau("123456").vaiTro(VaiTro.ADMIN).build();

        BusinessException ex1 = assertThrows(BusinessException.class,
                () -> nguoiDungService.create(createAdmin, "quanly@phongtro.com", VaiTro.QUAN_LY));
        assertEquals(HttpStatus.FORBIDDEN, ex1.getStatus());

        CreateNguoiDungRequest createManager = CreateNguoiDungRequest.builder()
                .hoTen("Fake Manager").email("fakemgr@phongtro.com").matKhau("123456").vaiTro(VaiTro.QUAN_LY).build();

        BusinessException ex2 = assertThrows(BusinessException.class,
                () -> nguoiDungService.create(createManager, "quanly@phongtro.com", VaiTro.QUAN_LY));
        assertEquals(HttpStatus.FORBIDDEN, ex2.getStatus());

        verify(nguoiDungRepository, never()).save(any());
    }

    @Test
    @DisplayName("QUAN_LY tạo tài khoản NHAN_VIEN mới thành công với mật khẩu mã hóa BCrypt")
    void create_ManagerCreatesStaffSuccessfully() {
        CreateNguoiDungRequest req = CreateNguoiDungRequest.builder()
                .hoTen("Nguyễn Nhân Viên Mới").email("nv2@phongtro.com").matKhau("123456")
                .soDienThoai("0999888777").vaiTro(VaiTro.NHAN_VIEN).build();

        when(nguoiDungRepository.existsByEmail("nv2@phongtro.com")).thenReturn(false);
        when(nguoiDungRepository.save(any(NguoiDung.class))).thenAnswer(inv -> {
            NguoiDung u = inv.getArgument(0);
            u.setId(20L);
            return u;
        });

        NguoiDungResponse res = nguoiDungService.create(req, "quanly@phongtro.com", VaiTro.QUAN_LY);

        assertEquals("nv2@phongtro.com", res.getEmail());
        assertEquals(VaiTro.NHAN_VIEN, res.getVaiTro());
        assertTrue(res.getTrangThai());
    }

    @Test
    @DisplayName("CHẶN ADMIN tự khóa hoặc tự xóa chính tài khoản đang đăng nhập")
    void selfProtection_CannotLockOrDeleteSelf() {
        NguoiDung admin = NguoiDung.builder().id(1L).email("admin@phongtro.com").vaiTro(VaiTro.ADMIN).trangThai(true).build();
        when(nguoiDungRepository.findById(1L)).thenReturn(Optional.of(admin));

        BusinessException lockEx = assertThrows(BusinessException.class,
                () -> nguoiDungService.toggleTrangThai(1L, "admin@phongtro.com", VaiTro.ADMIN));
        assertTrue(lockEx.getMessage().contains("không thể tự khóa"));

        BusinessException delEx = assertThrows(BusinessException.class,
                () -> nguoiDungService.delete(1L, "admin@phongtro.com", VaiTro.ADMIN));
        assertTrue(delEx.getMessage().contains("không thể tự xóa"));
    }

    @Test
    @DisplayName("CHẶN QUAN_LY đổi mật khẩu hoặc khóa tài khoản ADMIN (403 Forbidden)")
    void managerCannotTouchAdminAccount() {
        NguoiDung admin = NguoiDung.builder().id(1L).email("admin@phongtro.com").vaiTro(VaiTro.ADMIN).trangThai(true).build();
        when(nguoiDungRepository.findById(1L)).thenReturn(Optional.of(admin));

        BusinessException ex1 = assertThrows(BusinessException.class,
                () -> nguoiDungService.resetPassword(1L, new ResetPasswordRequest("newpass123"), "quanly@phongtro.com", VaiTro.QUAN_LY));
        assertEquals(HttpStatus.FORBIDDEN, ex1.getStatus());

        BusinessException ex2 = assertThrows(BusinessException.class,
                () -> nguoiDungService.toggleTrangThai(1L, "quanly@phongtro.com", VaiTro.QUAN_LY));
        assertEquals(HttpStatus.FORBIDDEN, ex2.getStatus());
    }

    @Test
    @DisplayName("Thêm khách thuê mới có tick 'Cấp tài khoản' -> Tự động tạo NguoiDung (NGUOI_THUE) & liên kết nguoiDungId")
    void createTenant_WithAutoAccount_CreatesAndLinksUser() {
        NguoiThueRequest req = NguoiThueRequest.builder()
                .hoTen("Trần Khách Mới").cccd("079209999888").soDienThoai("0988777666")
                .email("khachmoi@gmail.com").capTaiKhoan(true).matKhau("matkhau123").build();

        when(nguoiThueRepository.existsByCccd("079209999888")).thenReturn(false);
        when(nguoiDungRepository.existsByEmail("khachmoi@gmail.com")).thenReturn(false);
        when(nguoiDungRepository.save(any(NguoiDung.class))).thenAnswer(inv -> {
            NguoiDung u = inv.getArgument(0);
            assertTrue(passwordEncoder.matches("matkhau123", u.getMatKhau()));
            assertEquals(VaiTro.NGUOI_THUE, u.getVaiTro());
            u.setId(55L);
            return u;
        });
        when(nguoiThueRepository.save(any(NguoiThue.class))).thenAnswer(inv -> {
            NguoiThue t = inv.getArgument(0);
            t.setId(88L);
            return t;
        });
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(88L), anyList())).thenReturn(Optional.empty());
        when(hopDongNguoiThueRepository.findByNguoiThueId(88L)).thenReturn(Collections.emptyList());

        NguoiThueResponse res = nguoiThueService.create(req);

        assertEquals(55L, res.getNguoiDungId());
        assertTrue(res.getCoTaiKhoan());
        verify(nguoiDungRepository, times(1)).save(any(NguoiDung.class));
    }

    @Test
    @DisplayName("Cập nhật người thuê gán vào phòng đang có hợp đồng -> Lưu liên kết ở chung & đồng bộ trạng thái")
    void updateTenant_AssignToOccupiedRoom_SavesCoResidentLink() {
        Phong phongA102 = Phong.builder()
                .id(2L).maPhong("A102").soNguoiToiDa(3).trangThai(TrangThaiPhong.DANG_THUE).build();
        NguoiThue daiDien = NguoiThue.builder().id(2L).hoTen("Phạm Thị Thuê B").cccd("079201005678").build();
        NguoiThue abc = NguoiThue.builder()
                .id(10L).hoTen("abc").cccd("04354353445").soDienThoai("054545454").trangThai("DA_TRA").build();
        HopDong hdA102 = HopDong.builder()
                .id(20L).maHopDong("HD-2026-002").phong(phongA102).nguoiDaiDien(daiDien)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();
        HopDongNguoiThue repLink = HopDongNguoiThue.builder()
                .id(100L).hopDong(hdA102).nguoiThue(daiDien).laNguoiDaiDien(true).build();
        HopDongNguoiThue newAbcLink = HopDongNguoiThue.builder()
                .id(101L).hopDong(hdA102).nguoiThue(abc).laNguoiDaiDien(false).build();

        when(nguoiThueRepository.findById(10L)).thenReturn(Optional.of(abc));
        when(nguoiThueRepository.save(any(NguoiThue.class))).thenAnswer(inv -> inv.getArgument(0));
        when(phongRepository.findById(2L)).thenReturn(Optional.of(phongA102));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(2L), anyList())).thenReturn(Optional.of(hdA102));
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(10L), anyList()))
                .thenReturn(Optional.empty());
        when(hopDongNguoiThueRepository.findByNguoiThueId(10L))
                .thenReturn(Collections.emptyList())
                .thenReturn(List.of(newAbcLink));
        when(hopDongNguoiThueRepository.findByHopDongId(20L)).thenReturn(List.of(repLink));

        NguoiThueRequest req = NguoiThueRequest.builder()
                .hoTen("abc").cccd("04354353445").soDienThoai("054545454")
                .phongId(2L).laNguoiDaiDien(false).capNhatPhong(true)
                .build();

        NguoiThueResponse res = nguoiThueService.update(10L, req);

        verify(hopDongNguoiThueRepository).save(argThat(link ->
                link.getHopDong().getId().equals(20L)
                        && link.getNguoiThue().getId().equals(10L)
                        && Boolean.FALSE.equals(link.getLaNguoiDaiDien())));
        assertEquals(2L, res.getPhongId());
        assertEquals("A102", res.getMaPhong());
        assertEquals(Boolean.FALSE, res.getLaNguoiDaiDien());
        assertEquals("Phạm Thị Thuê B", res.getTenNguoiDaiDien());
        assertEquals("DANG_THUE", res.getTrangThai());
    }

    @Test
    @DisplayName("CHẶN gán người ở chung vào phòng đã đủ số người tối đa cho phép")
    void updateTenant_RoomAtMaxCapacity_ThrowsBusinessException() {
        Phong phongA101 = Phong.builder()
                .id(1L).maPhong("A101").soNguoiToiDa(2).trangThai(TrangThaiPhong.DANG_THUE).build();
        NguoiThue rep = NguoiThue.builder().id(1L).hoTen("Lê Văn Thuê A").build();
        NguoiThue roomMate = NguoiThue.builder().id(2L).hoTen("Nguyễn Ở Chung").build();
        NguoiThue abc = NguoiThue.builder().id(10L).hoTen("abc").cccd("04354353445").soDienThoai("054545454").build();
        HopDong hdA101 = HopDong.builder()
                .id(10L).maHopDong("HD-2026-001").phong(phongA101).nguoiDaiDien(rep)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        when(nguoiThueRepository.findById(10L)).thenReturn(Optional.of(abc));
        when(nguoiThueRepository.save(any(NguoiThue.class))).thenAnswer(inv -> inv.getArgument(0));
        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hdA101));
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(10L), anyList())).thenReturn(Optional.empty());
        when(hopDongNguoiThueRepository.findByNguoiThueId(10L)).thenReturn(Collections.emptyList());
        when(hopDongNguoiThueRepository.findByHopDongId(10L)).thenReturn(List.of(
                HopDongNguoiThue.builder().hopDong(hdA101).nguoiThue(rep).laNguoiDaiDien(true).build(),
                HopDongNguoiThue.builder().hopDong(hdA101).nguoiThue(roomMate).laNguoiDaiDien(false).build()
        ));

        NguoiThueRequest req = NguoiThueRequest.builder()
                .hoTen("abc").cccd("04354353445").soDienThoai("054545454")
                .phongId(1L).laNguoiDaiDien(false).capNhatPhong(true)
                .build();

        BusinessException ex = assertThrows(BusinessException.class, () -> nguoiThueService.update(10L, req));
        assertTrue(ex.getMessage().contains("đã đủ số người tối đa"));
        verify(hopDongNguoiThueRepository, never()).save(any());
    }

    @Test
    @DisplayName("Phân loại đúng 3 nhóm KHACH_MOI / DANG_THUE / KHACH_CU kèm mốc thời gian và quyền xóa")
    void getAll_ClassifiesNewCurrentAndPastTenantsProperly() {
        Phong phongA101 = Phong.builder().id(1L).maPhong("A101").build();
        Phong phongB202 = Phong.builder().id(2L).maPhong("B202").build();

        NguoiDung accNew = NguoiDung.builder().id(101L).trangThai(true).build();
        NguoiDung accPastLocked = NguoiDung.builder().id(102L).trangThai(false).build();

        NguoiThue khachMoi = NguoiThue.builder()
                .id(1L).hoTen("Khách Mới Tạo").cccd("111").soDienThoai("0901")
                .trangThai("DA_TRA").nguoiDung(accNew)
                .createdAt(LocalDateTime.of(2026, 12, 8, 10, 0)).build();

        NguoiThue dangThue = NguoiThue.builder()
                .id(2L).hoTen("Khách Đang Ở").cccd("222").soDienThoai("0902")
                .trangThai("DANG_THUE").build();
        HopDong hdActive = HopDong.builder()
                .id(11L).maHopDong("HD-2026-011").phong(phongA101).nguoiDaiDien(dangThue)
                .ngayBatDau(LocalDate.of(2026, 12, 1)).ngayKetThuc(LocalDate.of(2027, 12, 1))
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        NguoiThue khachCu = NguoiThue.builder()
                .id(3L).hoTen("Khách Cũ Đã Trả").cccd("333").soDienThoai("0903")
                .trangThai("DA_TRA").nguoiDung(accPastLocked).build();
        HopDong hdPast = HopDong.builder()
                .id(12L).maHopDong("HD-2026-005").phong(phongB202).nguoiDaiDien(khachCu)
                .ngayBatDau(LocalDate.of(2025, 1, 1)).ngayKetThuc(LocalDate.of(2026, 10, 30))
                .trangThai(TrangThaiHopDong.DA_THANH_LY)
                .updatedAt(LocalDateTime.of(2026, 11, 2, 14, 0)).build();
        TraPhong traPhongPast = TraPhong.builder()
                .id(9L).hopDong(hdPast).phong(phongB202).ngayTraPhong(LocalDate.of(2026, 11, 2)).build();

        when(nguoiThueRepository.findAll()).thenReturn(List.of(khachMoi, dangThue, khachCu));
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.empty());
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(2L), anyList())).thenReturn(Optional.of(hdActive));
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(3L), anyList())).thenReturn(Optional.empty());
        when(hopDongRepository.findByNguoiDaiDienId(1L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.findByNguoiDaiDienId(2L)).thenReturn(List.of(hdActive));
        when(hopDongRepository.findByNguoiDaiDienId(3L)).thenReturn(List.of(hdPast));
        when(traPhongRepository.findByHopDongId(12L)).thenReturn(Optional.of(traPhongPast));

        List<NguoiThueResponse> responses = nguoiThueService.getAll();
        assertEquals(3, responses.size());

        NguoiThueResponse resNew = responses.get(0);
        assertEquals("KHACH_MOI", resNew.getPhanLoai());
        assertEquals(0, resNew.getTongSoHopDong());
        assertTrue(Boolean.TRUE.equals(resNew.getCoTheXoa()));
        assertTrue(Boolean.TRUE.equals(resNew.getTaiKhoanHoatDong()));
        assertNotNull(resNew.getNgayTao());

        NguoiThueResponse resActive = responses.get(1);
        assertEquals("DANG_THUE", resActive.getPhanLoai());
        assertEquals(LocalDate.of(2026, 12, 1), resActive.getNgayBatDauThue());
        assertFalse(Boolean.TRUE.equals(resActive.getCoTheXoa()));

        NguoiThueResponse resPast = responses.get(2);
        assertEquals("KHACH_CU", resPast.getPhanLoai());
        assertEquals(1, resPast.getTongSoHopDong());
        assertEquals("B202", resPast.getMaPhongCuGanNhat());
        assertEquals(LocalDate.of(2026, 11, 2), resPast.getNgayTraPhongGanNhat());
        assertFalse(Boolean.TRUE.equals(resPast.getCoTheXoa()));
        assertFalse(Boolean.TRUE.equals(resPast.getTaiKhoanHoatDong()));
    }

    @Test
    @DisplayName("CHẶN xóa khách thuê cũ đã có hợp đồng DA_THANH_LY để bảo toàn dữ liệu DB")
    void delete_PastTenantWithLiquidatedContract_ThrowsBusinessException() {
        NguoiThue khachCu = NguoiThue.builder().id(3L).hoTen("Lê Văn Thuê A").trangThai("DA_TRA").build();
        HopDong hdPast = HopDong.builder().id(12L).maHopDong("HD-2025-001").trangThai(TrangThaiHopDong.DA_THANH_LY).build();

        when(nguoiThueRepository.findById(3L)).thenReturn(Optional.of(khachCu));
        when(hopDongRepository.existsByNguoiDaiDienIdAndTrangThaiIn(eq(3L), anyList())).thenReturn(false);
        when(hopDongNguoiThueRepository.findByNguoiThueId(3L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.findByNguoiDaiDienId(3L)).thenReturn(List.of(hdPast));

        BusinessException ex = assertThrows(BusinessException.class, () -> nguoiThueService.delete(3L));
        assertTrue(ex.getMessage().contains("khách thuê cũ"));
        verify(nguoiThueRepository, never()).deleteById(any());
    }

    @Test
    @DisplayName("CHẶN xóa khách tuy chưa có hợp đồng nhưng đã phát sinh yêu cầu bảo trì / đăng ký thuê")
    void delete_TenantWithRepairOrRegistration_ThrowsBusinessException() {
        NguoiThue khachCoSuCo = NguoiThue.builder().id(4L).hoTen("Khách Có Bảo Trì").trangThai("DA_TRA").build();

        when(nguoiThueRepository.findById(4L)).thenReturn(Optional.of(khachCoSuCo));
        when(hopDongRepository.existsByNguoiDaiDienIdAndTrangThaiIn(eq(4L), anyList())).thenReturn(false);
        when(hopDongNguoiThueRepository.findByNguoiThueId(4L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.findByNguoiDaiDienId(4L)).thenReturn(Collections.emptyList());
        when(yeuCauSuaChuaRepository.findByNguoiGuiId(4L)).thenReturn(List.of(YeuCauSuaChua.builder().id(1L).build()));

        BusinessException ex1 = assertThrows(BusinessException.class, () -> nguoiThueService.delete(4L));
        assertTrue(ex1.getMessage().contains("bảo trì"));

        when(yeuCauSuaChuaRepository.findByNguoiGuiId(4L)).thenReturn(Collections.emptyList());
        when(dangKyThueRepository.findByNguoiThueId(4L)).thenReturn(List.of(DangKyThue.builder().id(2L).build()));

        BusinessException ex2 = assertThrows(BusinessException.class, () -> nguoiThueService.delete(4L));
        assertTrue(ex2.getMessage().contains("đăng ký thuê"));

        verify(nguoiThueRepository, never()).deleteById(any());
    }

    @Test
    @DisplayName("CHO PHÉP xóa sạch khách mới tạo chưa từng phát sinh hợp đồng, bảo trì hay đăng ký thuê")
    void delete_CleanNewTenant_DeletesSuccessfully() {
        NguoiThue khachMoi = NguoiThue.builder().id(5L).hoTen("abc").trangThai("DA_TRA").build();

        when(nguoiThueRepository.findById(5L)).thenReturn(Optional.of(khachMoi));
        when(hopDongRepository.existsByNguoiDaiDienIdAndTrangThaiIn(eq(5L), anyList())).thenReturn(false);
        when(hopDongNguoiThueRepository.findByNguoiThueId(5L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.findByNguoiDaiDienId(5L)).thenReturn(Collections.emptyList());
        when(yeuCauSuaChuaRepository.findByNguoiGuiId(5L)).thenReturn(Collections.emptyList());
        when(dangKyThueRepository.findByNguoiThueId(5L)).thenReturn(Collections.emptyList());

        nguoiThueService.delete(5L);

        verify(nguoiThueRepository, times(1)).deleteById(5L);
    }
}
