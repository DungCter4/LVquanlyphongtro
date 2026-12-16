package com.phongtro.service;

import com.phongtro.dto.DangKyThueResponse;
import com.phongtro.dto.DangKyThueUpdateStatusRequest;
import com.phongtro.dto.PublicDangKyThueRequest;
import com.phongtro.entity.DangKyThue;
import com.phongtro.entity.KhuNha;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.exception.BusinessException;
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
}
