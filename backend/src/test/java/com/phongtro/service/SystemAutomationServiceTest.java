package com.phongtro.service;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.dto.HoaDonRequest;
import com.phongtro.dto.HoaDonResponse;
import com.phongtro.entity.DangKyThue;
import com.phongtro.entity.HoaDon;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.entity.ThanhToan;
import com.phongtro.enums.LoaiHoaDon;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.TrangThaiThanhToan;
import com.phongtro.enums.XuLyCoc;
import com.phongtro.repository.DangKyThueRepository;
import com.phongtro.repository.HoaDonRepository;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.repository.ThanhToanRepository;
import com.phongtro.repository.ThongBaoRepository;
import com.phongtro.service.impl.SystemAutomationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SystemAutomationServiceTest {

    @Mock private HoaDonRepository hoaDonRepository;
    @Mock private ThanhToanRepository thanhToanRepository;
    @Mock private HopDongRepository hopDongRepository;
    @Mock private PhongRepository phongRepository;
    @Mock private DangKyThueRepository dangKyThueRepository;
    @Mock private ThongBaoRepository thongBaoRepository;
    @Mock private ThongBaoService thongBaoService;
    @Mock private HoaDonService hoaDonService;

    @InjectMocks
    private SystemAutomationServiceImpl automationService;

    private Phong phongA101;
    private Phong phongA102;
    private NguoiThue khach;

    @BeforeEach
    void setUp() {
        phongA101 = Phong.builder().id(1L).maPhong("A101").trangThai(TrangThaiPhong.DANG_THUE).build();
        phongA102 = Phong.builder().id(2L).maPhong("A102").trangThai(TrangThaiPhong.DANG_THUE).build();
        khach = NguoiThue.builder().id(1L).hoTen("Lê Hoàng Nam").soDienThoai("0934567890").build();
    }

    private LocalDate pickUpcomingPayDateWithin5Days(LocalDate today) {
        for (int offset = 1; offset <= 5; offset++) {
            LocalDate candidate = today.plusDays(offset);
            if (candidate.getDayOfMonth() <= 28) {
                return candidate;
            }
        }
        return today.plusDays(1);
    }

    @Test
    @DisplayName("Quét tự động hóa đơn quá hạn lần đầu -> Chuyển QUA_HAN & gửi thông báo ghi rõ Quá hạn X ngày")
    void runDailyChecks_OverdueUnpaidInvoice_MarksQuaHanAndNotifies() {
        HoaDon overdueInv = HoaDon.builder()
                .id(10L)
                .maHoaDon("INV-202611-A101")
                .phong(phongA101)
                .thang(11)
                .nam(2026)
                .tongTien(BigDecimal.valueOf(3500000))
                .hanThanhToan(LocalDate.now().minusDays(2))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN)
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(List.of(overdueInv));
        when(thanhToanRepository.sumSoTienByHoaDonId(10L)).thenReturn(BigDecimal.ZERO);
        when(thongBaoRepository.existsByLoaiAndTieuDeContaining("HOA_DON_QUA_HAN", "INV-202611-A101"))
                .thenReturn(false);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class)))
                .thenReturn(true);
        when(hopDongRepository.findAll()).thenReturn(Collections.emptyList());

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(TrangThaiHoaDon.QUA_HAN, overdueInv.getTrangThai());
        assertEquals(1, result.getOverdueInvoicesUpdated());
        assertEquals(1, result.getNotificationsSent());
        verify(hoaDonRepository).save(overdueInv);
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(overdueInv), eq("HOA_DON_QUA_HAN"), contains("Quá hạn 2 ngày"), contains("quá hạn 2 ngày"), isNull());
        verify(thongBaoService).notifySystemAlertToManagers(eq("HE_THONG_TU_DONG"), anyString(), anyString());
    }

    @Test
    @DisplayName("Quét tự động hợp đồng -> Chuyển SAP_HET_HAN (<= 30 ngày) và DA_HET_HAN (quá hạn)")
    void runDailyChecks_ExpiringAndExpiredContracts_UpdatesStatusesAndNotifies() {
        LocalDate today = LocalDate.now();
        int deterministicPayDay = Math.min(28, today.getDayOfMonth());

        HopDong expiringHd = HopDong.builder()
                .id(1L)
                .maHopDong("HD-2026-001")
                .phong(phongA101)
                .nguoiDaiDien(khach)
                .ngayBatDau(today.minusMonths(11))
                .ngayKetThuc(today.plusDays(10))
                .ngayThanhToanHangThang(deterministicPayDay)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        HopDong expiredHd = HopDong.builder()
                .id(2L)
                .maHopDong("HD-2026-002")
                .phong(phongA102)
                .nguoiDaiDien(khach)
                .ngayBatDau(today.minusMonths(12))
                .ngayKetThuc(today.minusDays(2))
                .trangThai(TrangThaiHopDong.SAP_HET_HAN)
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findAll()).thenReturn(List.of(expiringHd, expiredHd));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                eq(1L), anyInt(), anyInt(), eq(LoaiHoaDon.DINH_KY), eq(TrangThaiHoaDon.DA_HUY))).thenReturn(true);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(anyString(), anyString(), any(LocalDateTime.class)))
                .thenReturn(false);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class)))
                .thenReturn(true);

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(TrangThaiHopDong.SAP_HET_HAN, expiringHd.getTrangThai());
        assertEquals(TrangThaiHopDong.DA_HET_HAN, expiredHd.getTrangThai());
        assertEquals(1, result.getExpiringContractsUpdated());
        assertEquals(1, result.getExpiredContractsUpdated());
        assertEquals(2, result.getNotificationsSent());
        verify(thongBaoService).notifyContractChange(
                eq(expiringHd), eq("HOP_DONG_SAP_HET_HAN"), contains("HD-2026-001"), anyString(), anyList(), isNull(), anyCollection());
        verify(thongBaoService).notifyContractChange(
                eq(expiredHd), eq("HOP_DONG_HET_HAN"), contains("HD-2026-002"), anyString(), anyList(), isNull(), anyCollection());
    }

    @Test
    @DisplayName("Hóa đơn chưa đóng đồng nào đã báo quá hạn trong vòng 5 ngày -> Không spam gửi trùng")
    void runDailyChecks_AlreadyNotifiedWithin5Days_SkipsDuplicateNotification() {
        HoaDon alreadyQuaHan = HoaDon.builder()
                .id(11L)
                .maHoaDon("INV-202610-A101")
                .phong(phongA101)
                .thang(10)
                .nam(2026)
                .tongTien(BigDecimal.valueOf(3500000))
                .hanThanhToan(LocalDate.now().minusDays(3))
                .trangThai(TrangThaiHoaDon.QUA_HAN)
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(List.of(alreadyQuaHan));
        when(thanhToanRepository.sumSoTienByHoaDonId(11L)).thenReturn(BigDecimal.ZERO);
        when(thongBaoRepository.existsByLoaiAndTieuDeContaining("HOA_DON_QUA_HAN", "INV-202610-A101"))
                .thenReturn(true);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("HOA_DON_QUA_HAN"), eq("INV-202610-A101"), any(LocalDateTime.class)))
                .thenReturn(true);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class)))
                .thenReturn(true);
        when(hopDongRepository.findAll()).thenReturn(Collections.emptyList());

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(0, result.getOverdueInvoicesUpdated());
        assertEquals(0, result.getNotificationsSent());
        verify(thongBaoService, never()).notifyPaymentEventToTenants(any(), anyString(), anyString(), anyString(), any());
    }

    @Test
    @DisplayName("Tới ngày đóng tiền hàng tháng -> Tự động lập hóa đơn kỳ hiện tại đúng ngày đóng tiền & báo khách")
    void runDailyChecks_ContractReachedPayDay_AutoCreatesInvoiceWithExactDueDate() {
        LocalDate today = LocalDate.now();
        int payDay = Math.min(28, today.getDayOfMonth());
        HopDong activeHd = HopDong.builder()
                .id(5L)
                .maHopDong("HD-2026-005")
                .phong(phongA101)
                .nguoiDaiDien(khach)
                .ngayBatDau(today.minusMonths(2))
                .ngayKetThuc(today.plusMonths(10))
                .ngayThanhToanHangThang(payDay)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        HoaDonResponse createdRes = HoaDonResponse.builder()
                .id(555L)
                .maHoaDon("HD-AUTO-A101")
                .tienPhong(BigDecimal.valueOf(3500000))
                .tienDien(BigDecimal.ZERO)
                .tienNuoc(BigDecimal.ZERO)
                .tongTien(BigDecimal.valueOf(3500000))
                .build();

        HoaDon createdEntity = HoaDon.builder()
                .id(555L)
                .maHoaDon("HD-AUTO-A101")
                .phong(phongA101)
                .hopDong(activeHd)
                .thang(today.getMonthValue())
                .nam(today.getYear())
                .tongTien(BigDecimal.valueOf(3500000))
                .ghiChu("Tự động lập theo ngày đóng tiền")
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findAll()).thenReturn(List.of(activeHd));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                5L, today.getMonthValue(), today.getYear(), LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY))
                .thenReturn(false);
        when(hoaDonService.create(any(HoaDonRequest.class))).thenReturn(createdRes);
        when(hoaDonRepository.findById(555L)).thenReturn(java.util.Optional.of(createdEntity));
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class)))
                .thenReturn(true);

        AutomationRunResult result = automationService.runDailyChecks();

        ArgumentCaptor<HoaDonRequest> reqCaptor = ArgumentCaptor.forClass(HoaDonRequest.class);
        verify(hoaDonService).create(reqCaptor.capture());
        assertEquals(LocalDate.of(today.getYear(), today.getMonthValue(), payDay), reqCaptor.getValue().getHanThanhToan());
        assertEquals(1, result.getAutoInvoicesCreated());
        assertEquals(1, result.getNotificationsSent());
        assertTrue(createdEntity.getGhiChu().contains("chưa chốt điện nước"));
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(createdEntity), eq("HOA_DON_MOI"), contains("HD-AUTO-A101"), anyString(), isNull());
    }

    @Test
    @DisplayName("Phòng còn hiệu lực bị sót hóa đơn tháng trước hoặc còn hóa đơn chưa đóng -> Báo ngay CANH_BAO_THU_TIEN")
    void runDailyChecks_MissingPriorMonthAndUnpaidInvoice_NotifiesManagersImmediately() {
        LocalDate today = LocalDate.now();
        LocalDate twoMonthsAgo = today.minusMonths(2);
        int payDay = Math.min(28, today.getDayOfMonth());
        HopDong activeHd = HopDong.builder()
                .id(6L)
                .maHopDong("HD-2026-006")
                .phong(phongA101)
                .nguoiDaiDien(khach)
                .ngayBatDau(twoMonthsAgo)
                .ngayKetThuc(today.plusMonths(10))
                .ngayThanhToanHangThang(payDay)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        // Chỉ có hóa đơn tháng hiện tại, cố tình thiếu tháng trước -> phải phát hiện sót kỳ
        HoaDon currentInv = HoaDon.builder()
                .id(600L).maHoaDon("HD-CUR-A101").phong(phongA101)
                .thang(today.getMonthValue()).nam(today.getYear())
                .tongTien(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN)
                .hanThanhToan(today.plusDays(5))
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(List.of(currentInv));
        when(thanhToanRepository.sumSoTienByHoaDonId(600L)).thenReturn(BigDecimal.ZERO);
        when(hopDongRepository.findAll()).thenReturn(List.of(activeHd));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                6L, today.getMonthValue(), today.getYear(), LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY))
                .thenReturn(true);
        when(hoaDonRepository.findByPhongId(1L)).thenReturn(List.of(currentInv));
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class)))
                .thenReturn(false);

        AutomationRunResult result = automationService.runDailyChecks();

        assertTrue(result.getNotificationsSent() >= 1);
        verify(thongBaoService).notifySystemAlertToManagers(
                eq("CANH_BAO_THU_TIEN"),
                contains("sót kỳ"),
                contains("Phòng A101 sót")
        );
    }

    @Test
    @DisplayName("Trước ngày đóng tiền 1–5 ngày -> Tự động gửi 1 thông báo NHAC_SAP_DEN_HAN (Chuông & Gmail)")
    void runDailyChecks_UpcomingPayDateWithin5Days_SendsUpcomingReminderOnce() {
        LocalDate today = LocalDate.now();
        LocalDate nextDue = pickUpcomingPayDateWithin5Days(today);
        int targetPayDay = nextDue.getDayOfMonth();

        HopDong hd = HopDong.builder()
                .id(7L)
                .maHopDong("HD-2026-007")
                .phong(phongA101)
                .nguoiDaiDien(khach)
                .ngayBatDau(today.minusMonths(2))
                .ngayKetThuc(today.plusMonths(10))
                .ngayThanhToanHangThang(targetPayDay)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        String expectedPeriodTag = String.format("T%02d/%d - Phòng A101", nextDue.getMonthValue(), nextDue.getYear());

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findAll()).thenReturn(List.of(hd));
        when(hoaDonRepository.findByPhongId(1L)).thenReturn(Collections.emptyList());
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("NHAC_SAP_DEN_HAN"), eq(expectedPeriodTag), any(LocalDateTime.class)))
                .thenReturn(false);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class)))
                .thenReturn(true);

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(1, result.getUpcomingRemindersSent());
        assertEquals(1, result.getNotificationsSent());
        verify(thongBaoService).notifyUpcomingPaymentToTenants(
                eq(hd), contains(expectedPeriodTag), contains("ngày thanh toán hóa đơn"));
    }

    @Test
    @DisplayName("Quá hạn 5 ngày chưa đóng gì & Đóng 1 phần sau 15 ngày -> Gửi nhắc đúng mốc 5 ngày / 15 ngày")
    void runDailyChecks_OverdueFollowUpRules_5DaysUnpaidAnd15DaysPartial() {
        LocalDate today = LocalDate.now();
        HoaDon unpaid5Days = HoaDon.builder()
                .id(70L).maHoaDon("INV-UNPAID-5D").phong(phongA101)
                .thang(11).nam(2026).tongTien(BigDecimal.valueOf(3500000))
                .hanThanhToan(today.minusDays(6))
                .trangThai(TrangThaiHoaDon.QUA_HAN).build();

        HoaDon partial15Days = HoaDon.builder()
                .id(71L).maHoaDon("INV-PARTIAL-15D").phong(phongA102)
                .thang(11).nam(2026).tongTien(BigDecimal.valueOf(4000000))
                .hanThanhToan(today.minusDays(18))
                .trangThai(TrangThaiHoaDon.QUA_HAN).build();

        ThanhToan partialPaymentOld = ThanhToan.builder()
                .id(901L).hoaDon(partial15Days).soTien(BigDecimal.valueOf(1500000))
                .trangThai(TrangThaiThanhToan.THANH_CONG)
                .ngayThanhToan(today.minusDays(16).atTime(10, 0))
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(List.of(unpaid5Days, partial15Days));
        when(thanhToanRepository.sumSoTienByHoaDonId(70L)).thenReturn(BigDecimal.ZERO);
        when(thanhToanRepository.sumSoTienByHoaDonId(71L)).thenReturn(BigDecimal.valueOf(1500000));
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(71L)).thenReturn(List.of(partialPaymentOld));

        when(thongBaoRepository.existsByLoaiAndTieuDeContaining("HOA_DON_QUA_HAN", "INV-UNPAID-5D")).thenReturn(true);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("HOA_DON_QUA_HAN"), eq("INV-UNPAID-5D"), any(LocalDateTime.class))).thenReturn(false);

        when(thongBaoRepository.existsByLoaiAndTieuDeContaining("HOA_DON_QUA_HAN", "INV-PARTIAL-15D")).thenReturn(true);
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("HOA_DON_QUA_HAN"), eq("INV-PARTIAL-15D"), any(LocalDateTime.class))).thenReturn(false);

        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class))).thenReturn(true);
        when(hopDongRepository.findAll()).thenReturn(Collections.emptyList());

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(2, result.getNotificationsSent());
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(unpaid5Days), eq("HOA_DON_QUA_HAN"), contains("Quá hạn 6 ngày"), contains("3.500.000"), isNull());
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(partial15Days), eq("HOA_DON_QUA_HAN"), contains("Quá hạn 18 ngày"), contains("Còn thiếu: 2.500.000"), isNull());
    }

    @Test
    @DisplayName("Quét tự động dọn phiên VNPay bỏ dở quá 15 phút sang THAT_BAI")
    void runDailyChecks_ExpiresStalePendingVnpayTransactionsOver15Minutes() {
        ThanhToan stale = ThanhToan.builder()
                .id(999L).kenhThanhToan("VNPAY").trangThai(TrangThaiThanhToan.CHO_THANH_TOAN)
                .ngayThanhToan(LocalDateTime.now().minusMinutes(25))
                .build();

        when(thanhToanRepository.findByTrangThaiAndKenhThanhToanAndNgayThanhToanBefore(
                eq(TrangThaiThanhToan.CHO_THANH_TOAN), eq("VNPAY"), any(LocalDateTime.class)))
                .thenReturn(List.of(stale));
        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findAll()).thenReturn(Collections.emptyList());

        automationService.runDailyChecks();

        assertEquals(TrangThaiThanhToan.THAT_BAI, stale.getTrangThai());
        verify(thanhToanRepository).saveAll(List.of(stale));
    }

    @Test
    @DisplayName("Đặt cọc còn <= 2 ngày (COC_SAP_HET_HAN) và quá hạn 1–3 ngày (COC_QUA_HAN) -> Cảnh báo, KHÔNG tự hủy")
    void runDailyChecks_DepositExpiringAndGraceOverdue_WarnsWithoutCanceling() {
        LocalDate today = LocalDate.now();
        Phong phongDat1 = Phong.builder().id(10L).maPhong("A201").trangThai(TrangThaiPhong.DA_DAT).build();
        Phong phongDat2 = Phong.builder().id(11L).maPhong("A202").trangThai(TrangThaiPhong.DA_DAT).build();

        DangKyThue expiring = DangKyThue.builder()
                .id(101L).phong(phongDat1).nguoiThue(khach)
                .tienCoc(BigDecimal.valueOf(1500000))
                .hanGiuCoc(today.plusDays(2))
                .trangThai(TrangThaiDangKy.DA_COC).build();

        DangKyThue overdueGrace = DangKyThue.builder()
                .id(102L).phong(phongDat2).nguoiThue(khach)
                .tienCoc(BigDecimal.valueOf(2000000))
                .hanGiuCoc(today.minusDays(2))
                .trangThai(TrangThaiDangKy.DA_COC).build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findAll()).thenReturn(Collections.emptyList());
        when(dangKyThueRepository.findByTrangThai(TrangThaiDangKy.DA_COC))
                .thenReturn(List.of(expiring, overdueGrace));
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                anyString(), anyString(), any(LocalDateTime.class))).thenReturn(false);

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(1, result.getExpiringDepositsCount());
        assertEquals(1, result.getOverdueDepositsCount());
        assertEquals(0, result.getAutoForfeitedDepositsCount());
        assertEquals(TrangThaiDangKy.DA_COC, expiring.getTrangThai());
        assertEquals(TrangThaiDangKy.DA_COC, overdueGrace.getTrangThai());
        assertEquals(TrangThaiPhong.DA_DAT, phongDat2.getTrangThai());
        verify(thongBaoService).notifySystemAlertToManagers(eq("COC_SAP_HET_HAN"), contains("Đơn #101"), anyString());
        verify(thongBaoService).notifySystemAlertToManagers(eq("COC_QUA_HAN"), contains("Đơn #102"), anyString());
        verify(thongBaoService, times(2)).notifyBookingStatusToGuest(any(DangKyThue.class), anyString(), isNull());
    }

    @Test
    @DisplayName("Phương án B: Đặt cọc quá hạn > 3 ngày -> Tự động hủy DA_HUY, đánh dấu MAT_COC và trả phòng về TRONG")
    void runDailyChecks_DepositOverdueMoreThan3Days_AutoForfeitsAndReleasesRoom() {
        LocalDate today = LocalDate.now();
        Phong phongDat = Phong.builder().id(12L).maPhong("B102").trangThai(TrangThaiPhong.DA_DAT).build();
        DangKyThue expiredDeposit = DangKyThue.builder()
                .id(103L).phong(phongDat).nguoiThue(khach)
                .tienCoc(BigDecimal.valueOf(1800000))
                .hanGiuCoc(today.minusDays(4))
                .trangThai(TrangThaiDangKy.DA_COC).build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findAll()).thenReturn(Collections.emptyList());
        when(dangKyThueRepository.findByTrangThai(TrangThaiDangKy.DA_COC))
                .thenReturn(List.of(expiredDeposit));
        when(dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(12L, TrangThaiDangKy.DA_COC, 103L))
                .thenReturn(false);

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(1, result.getAutoForfeitedDepositsCount());
        assertEquals(TrangThaiDangKy.DA_HUY, expiredDeposit.getTrangThai());
        assertEquals(XuLyCoc.MAT_COC, expiredDeposit.getXuLyCoc());
        assertEquals(0, BigDecimal.valueOf(1800000).compareTo(expiredDeposit.getSoTienMatCoc()));
        assertEquals(0, BigDecimal.ZERO.compareTo(expiredDeposit.getSoTienHoanCoc()));
        assertTrue(expiredDeposit.getLyDoHuy().contains("quá hạn giữ cọc 4 ngày"));
        assertEquals(TrangThaiPhong.TRONG, phongDat.getTrangThai());
        verify(dangKyThueRepository).save(expiredDeposit);
        verify(phongRepository).save(phongDat);
        verify(thongBaoService).notifyBookingStatusToGuest(eq(expiredDeposit), contains("tự động hủy"), isNull());
        verify(thongBaoService).notifySystemAlertToManagers(eq("COC_TU_DONG_HUY"), contains("Đơn #103"), contains("Mất cọc"));
    }
}
