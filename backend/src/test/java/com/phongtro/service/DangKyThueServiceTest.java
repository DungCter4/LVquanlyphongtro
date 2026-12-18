package com.phongtro.service;

import com.phongtro.dto.DangKyThueResponse;
import com.phongtro.dto.DangKyThueUpdateStatusRequest;
import com.phongtro.dto.ExtendBookingDepositRequest;
import com.phongtro.dto.PublicDangKyThueRequest;
import com.phongtro.entity.DangKyThue;
import com.phongtro.entity.KhuNha;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.VaiTro;
import com.phongtro.enums.XuLyCoc;
import com.phongtro.exception.BusinessException;
import org.springframework.http.HttpStatus;
import com.phongtro.repository.DangKyThueRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.service.impl.DangKyThueServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DangKyThueServiceTest {

    @Mock private DangKyThueRepository dangKyThueRepository;
    @Mock private PhongRepository phongRepository;
    @Mock private NguoiThueRepository nguoiThueRepository;
    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private ThongBaoService thongBaoService;
    @Mock private EmailService emailService;

    @InjectMocks
    private DangKyThueServiceImpl dangKyThueService;

    private Phong phongTrong;
    private Phong phongDangThue;

    @BeforeEach
    void setUp() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        phongTrong = Phong.builder()
                .id(3L).khuNha(khuA).maPhong("A201").tenPhong("Phòng 201")
                .giaThue(BigDecimal.valueOf(3500000)).soNguoiToiDa(2)
                .trangThai(TrangThaiPhong.TRONG).build();
        phongDangThue = Phong.builder()
                .id(1L).khuNha(khuA).maPhong("A101").tenPhong("Phòng 101")
                .giaThue(BigDecimal.valueOf(3500000)).soNguoiToiDa(2)
                .trangThai(TrangThaiPhong.DANG_THUE).build();
    }

    @Test
    @DisplayName("Đặt lịch xem phòng TRỐNG công khai -> Tạo khách tạm MOI_TAO, bắn chuông quản lý & gửi email xác nhận")
    void createPublicBooking_VacantRoom_CreatesTempTenantAndNotifies() {
        PublicDangKyThueRequest req = PublicDangKyThueRequest.builder()
                .phongId(3L)
                .hoTen("Trần Thị Thảo")
                .soDienThoai("0988777666")
                .email("thao@gmail.com")
                .soNguoiO(2)
                .ngayDuKienNhan(LocalDate.now().plusDays(2))
                .ghiChu("Xem phòng lúc 17h30")
                .build();

        when(phongRepository.findById(3L)).thenReturn(Optional.of(phongTrong));
        when(nguoiThueRepository.findBySoDienThoai("0988777666")).thenReturn(Optional.empty());
        when(nguoiThueRepository.findByEmail("thao@gmail.com")).thenReturn(Optional.empty());
        when(nguoiThueRepository.existsByCccd(anyString())).thenReturn(false);
        when(nguoiThueRepository.save(any(NguoiThue.class))).thenAnswer(inv -> {
            NguoiThue nt = inv.getArgument(0);
            nt.setId(50L);
            return nt;
        });
        when(dangKyThueRepository.save(any(DangKyThue.class))).thenAnswer(inv -> {
            DangKyThue d = inv.getArgument(0);
            d.setId(12L);
            return d;
        });

        DangKyThueResponse res = dangKyThueService.createPublicBooking(req, null);

        assertEquals(12L, res.getId());
        assertEquals(TrangThaiDangKy.CHO_XAC_NHAN, res.getTrangThai());
        assertEquals("Trần Thị Thảo", res.getHoTen());
        assertEquals(2, res.getSoNguoiO());
        verify(thongBaoService).notifyBookingCreatedToManagers(any(DangKyThue.class));
        verify(emailService).sendHtmlEmailAsync(eq(List.of("thao@gmail.com")), contains("A201"), anyString());
    }

    @Test
    @DisplayName("CHẶN đặt lịch xem/thuê cho phòng ĐANG THUÊ")
    void createPublicBooking_OccupiedRoom_ThrowsBusinessException() {
        PublicDangKyThueRequest req = PublicDangKyThueRequest.builder()
                .phongId(1L)
                .hoTen("Khách Mới")
                .soDienThoai("0911222333")
                .build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongDangThue));

        BusinessException ex = assertThrows(BusinessException.class,
                () -> dangKyThueService.createPublicBooking(req, null));
        assertTrue(ex.getMessage().contains("không mở đăng ký thuê"));
        verify(dangKyThueRepository, never()).save(any());
    }

    @Test
    @DisplayName("CHẶN đặt lịch nếu số người ở vượt quá sức chứa tối đa của phòng")
    void createPublicBooking_ExceedsMaxOccupants_ThrowsBusinessException() {
        PublicDangKyThueRequest req = PublicDangKyThueRequest.builder()
                .phongId(3L)
                .hoTen("Khách Đông Người")
                .soDienThoai("0911222334")
                .soNguoiO(4)
                .build();

        when(phongRepository.findById(3L)).thenReturn(Optional.of(phongTrong));

        BusinessException ex = assertThrows(BusinessException.class,
                () -> dangKyThueService.createPublicBooking(req, null));
        assertTrue(ex.getMessage().contains("vượt quá sức chứa tối đa"));
    }

    @Test
    @DisplayName("Chuyển đơn sang DA_COC tự giữ phòng sang DA_DAT, và DA_HUY tự trả phòng về TRONG")
    void updateStatus_DepositAndCancel_SyncsRoomStatusAndNotifiesGuest() {
        NguoiThue khach = NguoiThue.builder().id(50L).hoTen("Trần Thị Thảo").soDienThoai("0988777666").build();
        DangKyThue booking = DangKyThue.builder()
                .id(12L)
                .phong(phongTrong)
                .nguoiThue(khach)
                .ngayDangKy(LocalDate.now())
                .trangThai(TrangThaiDangKy.CHO_XAC_NHAN)
                .build();

        when(dangKyThueRepository.findById(12L)).thenReturn(Optional.of(booking));
        when(dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(3L, TrangThaiDangKy.DA_COC, 12L))
                .thenReturn(false);
        when(dangKyThueRepository.save(any(DangKyThue.class))).thenAnswer(inv -> inv.getArgument(0));
        when(phongRepository.save(any(Phong.class))).thenAnswer(inv -> inv.getArgument(0));

        DangKyThueResponse depositRes = dangKyThueService.updateStatus(
                12L,
                DangKyThueUpdateStatusRequest.builder()
                        .trangThai(TrangThaiDangKy.DA_COC)
                        .tienCoc(BigDecimal.valueOf(2000000))
                        .build(),
                null);

        assertEquals(TrangThaiDangKy.DA_COC, depositRes.getTrangThai());
        assertEquals(TrangThaiPhong.DA_DAT, phongTrong.getTrangThai());

        DangKyThueResponse cancelRes = dangKyThueService.updateStatus(
                12L,
                DangKyThueUpdateStatusRequest.builder()
                        .trangThai(TrangThaiDangKy.DA_HUY)
                        .lyDoHuy("Khách đổi ý")
                        .build(),
                null);

        assertEquals(TrangThaiDangKy.DA_HUY, cancelRes.getTrangThai());
        assertEquals(TrangThaiPhong.TRONG, phongTrong.getTrangThai());
        verify(thongBaoService, times(2)).notifyBookingStatusToGuest(any(DangKyThue.class), anyString(), isNull());
    }

    @Test
    @DisplayName("Cho phép xóa đơn Đã lập HĐ / Đã hủy để dọn lịch sử; CHẶN xóa đơn đang giữ cọc/chờ xử lý")
    void delete_CompletedBookingAllowed_ActiveDepositBlocked() {
        DangKyThue doneBooking = DangKyThue.builder()
                .id(20L).phong(phongTrong).trangThai(TrangThaiDangKy.DA_LAP_HOP_DONG).build();
        DangKyThue activeDeposit = DangKyThue.builder()
                .id(21L).phong(phongTrong).trangThai(TrangThaiDangKy.DA_COC).build();

        when(dangKyThueRepository.findById(20L)).thenReturn(Optional.of(doneBooking));
        when(dangKyThueRepository.findById(21L)).thenReturn(Optional.of(activeDeposit));

        assertDoesNotThrow(() -> dangKyThueService.delete(20L));
        verify(dangKyThueRepository).delete(doneBooking);

        BusinessException ex = assertThrows(BusinessException.class, () -> dangKyThueService.delete(21L));
        assertTrue(ex.getMessage().contains("bấm Hủy trước"));
        verify(dangKyThueRepository, never()).delete(activeDeposit);
    }

    @Test
    @DisplayName("Nhận cọc mặc định hạn giữ 7 ngày; CHẶN hạn giữ quá khứ hoặc quá 30 ngày")
    void updateStatus_DepositDefault7DaysAndValidation() {
        NguoiThue khach = NguoiThue.builder().id(50L).hoTen("Trần Thị Thảo").soDienThoai("0988777666").build();
        DangKyThue booking = DangKyThue.builder()
                .id(30L).phong(phongTrong).nguoiThue(khach)
                .ngayDangKy(LocalDate.now()).trangThai(TrangThaiDangKy.DA_XAC_NHAN).build();

        when(dangKyThueRepository.findById(30L)).thenReturn(Optional.of(booking));
        when(dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(3L, TrangThaiDangKy.DA_COC, 30L))
                .thenReturn(false);
        when(dangKyThueRepository.save(any(DangKyThue.class))).thenAnswer(inv -> inv.getArgument(0));
        when(phongRepository.save(any(Phong.class))).thenAnswer(inv -> inv.getArgument(0));

        // 1. Chặn ngày quá khứ
        BusinessException pastEx = assertThrows(BusinessException.class, () -> dangKyThueService.updateStatus(
                30L,
                DangKyThueUpdateStatusRequest.builder()
                        .trangThai(TrangThaiDangKy.DA_COC)
                        .tienCoc(BigDecimal.valueOf(1500000))
                        .hanGiuCoc(LocalDate.now().minusDays(1))
                        .build(),
                null));
        assertTrue(pastEx.getMessage().contains("không được nhỏ hơn ngày hôm nay"));

        // 2. Chặn vượt quá 30 ngày
        BusinessException maxEx = assertThrows(BusinessException.class, () -> dangKyThueService.updateStatus(
                30L,
                DangKyThueUpdateStatusRequest.builder()
                        .trangThai(TrangThaiDangKy.DA_COC)
                        .tienCoc(BigDecimal.valueOf(1500000))
                        .hanGiuCoc(LocalDate.now().plusDays(31))
                        .build(),
                null));
        assertTrue(maxEx.getMessage().contains("tối đa là 30 ngày"));

        // 3. Không truyền hanGiuCoc & không có ngayDuKienNhan -> mặc định hôm nay + 7 ngày
        DangKyThueResponse res = dangKyThueService.updateStatus(
                30L,
                DangKyThueUpdateStatusRequest.builder()
                        .trangThai(TrangThaiDangKy.DA_COC)
                        .tienCoc(BigDecimal.valueOf(1500000))
                        .build(),
                null);
        assertEquals(LocalDate.now(), res.getNgayDatCoc());
        assertEquals(LocalDate.now().plusDays(7), res.getHanGiuCoc());
        assertEquals(7L, res.getSoNgayConLaiCoc());
        assertEquals(0L, res.getSoNgayQuaHanCoc());
        assertEquals(XuLyCoc.CHUA_XU_LY, res.getXuLyCoc());
    }

    @Test
    @DisplayName("Gia hạn giữ cọc: hợp lệ cập nhật hạn mới & báo khách; CHẶN ngày mới <= hạn cũ")
    void extendDeposit_ValidUpdatesDeadline_InvalidRejected() {
        NguoiThue khach = NguoiThue.builder().id(50L).hoTen("Trần Thị Thảo").soDienThoai("0988777666").build();
        LocalDate oldDeadline = LocalDate.now().plusDays(2);
        DangKyThue booking = DangKyThue.builder()
                .id(31L).phong(phongTrong).nguoiThue(khach)
                .ngayDangKy(LocalDate.now().minusDays(5))
                .ngayDatCoc(LocalDate.now().minusDays(5))
                .hanGiuCoc(oldDeadline)
                .tienCoc(BigDecimal.valueOf(1500000))
                .trangThai(TrangThaiDangKy.DA_COC).build();

        when(dangKyThueRepository.findById(31L)).thenReturn(Optional.of(booking));
        when(dangKyThueRepository.save(any(DangKyThue.class))).thenAnswer(inv -> inv.getArgument(0));

        // Chặn gia hạn <= hạn cũ
        BusinessException badEx = assertThrows(BusinessException.class, () -> dangKyThueService.extendDeposit(
                31L,
                ExtendBookingDepositRequest.builder().hanGiuCocMoi(oldDeadline).build(),
                null));
        assertTrue(badEx.getMessage().contains("lớn hơn hạn giữ cọc hiện tại"));

        // Gia hạn hợp lệ thêm 5 ngày
        LocalDate newDeadline = oldDeadline.plusDays(5);
        DangKyThueResponse res = dangKyThueService.extendDeposit(
                31L,
                ExtendBookingDepositRequest.builder().hanGiuCocMoi(newDeadline).ghiChu("Khách đi công tác").build(),
                null);
        assertEquals(newDeadline, res.getHanGiuCoc());
        assertTrue(res.getGhiChu().contains("Gia hạn:"));
        verify(thongBaoService).notifyBookingStatusToGuest(eq(booking), contains("gia hạn thời gian giữ cọc"), isNull());
    }

    @Test
    @DisplayName("Hủy phiếu DA_COC: hỗ trợ HOAN_MOT_PHAN, HOAN_COC, MAT_COC; CHẶN Nhân viên (403)")
    void updateStatus_CancelDepositedBooking_SettlementAndRoleGuard() {
        NguoiThue khach = NguoiThue.builder().id(50L).hoTen("Trần Thị Thảo").soDienThoai("0988777666").build();
        phongTrong.setTrangThai(TrangThaiPhong.DA_DAT);
        DangKyThue booking = DangKyThue.builder()
                .id(32L).phong(phongTrong).nguoiThue(khach)
                .ngayDangKy(LocalDate.now().minusDays(8))
                .ngayDatCoc(LocalDate.now().minusDays(8))
                .hanGiuCoc(LocalDate.now().minusDays(1))
                .tienCoc(BigDecimal.valueOf(2000000))
                .trangThai(TrangThaiDangKy.DA_COC).build();

        NguoiDung nhanVien = NguoiDung.builder().id(3L).email("nv@phongtro.com").vaiTro(VaiTro.NHAN_VIEN).build();
        NguoiDung quanLy = NguoiDung.builder().id(2L).email("ql@phongtro.com").vaiTro(VaiTro.QUAN_LY).build();

        when(dangKyThueRepository.findById(32L)).thenReturn(Optional.of(booking));
        when(nguoiDungRepository.findByEmail("nv@phongtro.com")).thenReturn(Optional.of(nhanVien));
        when(nguoiDungRepository.findByEmail("ql@phongtro.com")).thenReturn(Optional.of(quanLy));
        when(dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(3L, TrangThaiDangKy.DA_COC, 32L))
                .thenReturn(false);
        when(dangKyThueRepository.save(any(DangKyThue.class))).thenAnswer(inv -> inv.getArgument(0));
        when(phongRepository.save(any(Phong.class))).thenAnswer(inv -> inv.getArgument(0));

        // 1. Nhân viên bị chặn 403
        BusinessException staffEx = assertThrows(BusinessException.class, () -> dangKyThueService.updateStatus(
                32L,
                DangKyThueUpdateStatusRequest.builder()
                        .trangThai(TrangThaiDangKy.DA_HUY)
                        .xuLyCoc(XuLyCoc.MAT_COC)
                        .lyDoHuy("Khách bỏ cọc")
                        .build(),
                "nv@phongtro.com"));
        assertEquals(HttpStatus.FORBIDDEN, staffEx.getStatus());

        // 2. Quản lý chọn hoàn 1 phần (hoàn 800k, giữ 1.2tr)
        DangKyThueResponse partialRes = dangKyThueService.updateStatus(
                32L,
                DangKyThueUpdateStatusRequest.builder()
                        .trangThai(TrangThaiDangKy.DA_HUY)
                        .xuLyCoc(XuLyCoc.HOAN_MOT_PHAN)
                        .soTienHoanCoc(BigDecimal.valueOf(800000))
                        .lyDoHuy("Thỏa thuận hoàn 40% tiền cọc")
                        .build(),
                "ql@phongtro.com");

        assertEquals(TrangThaiDangKy.DA_HUY, partialRes.getTrangThai());
        assertEquals(XuLyCoc.HOAN_MOT_PHAN, partialRes.getXuLyCoc());
        assertEquals(0, BigDecimal.valueOf(800000).compareTo(partialRes.getSoTienHoanCoc()));
        assertEquals(0, BigDecimal.valueOf(1200000).compareTo(partialRes.getSoTienMatCoc()));
        assertEquals(TrangThaiPhong.TRONG, phongTrong.getTrangThai());
    }
}
