package com.phongtro.service;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.dto.HoaDonRequest;
import com.phongtro.dto.HoaDonResponse;
import com.phongtro.entity.HoaDon;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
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

    @Test
    @DisplayName("Quét tự động hóa đơn quá hạn -> Chuyển QUA_HAN & gửi thông báo nhắc nợ HOA_DON_QUA_HAN")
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
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("HOA_DON_QUA_HAN"), eq("INV-202611-A101"), any(LocalDateTime.class)))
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
                eq(overdueInv), eq("HOA_DON_QUA_HAN"), contains("INV-202611-A101"), anyString(), isNull());
        verify(thongBaoService).notifySystemAlertToManagers(eq("HE_THONG_TU_DONG"), anyString(), anyString());
    }

    @Test
    @DisplayName("Quét tự động hợp đồng -> Chuyển SAP_HET_HAN (<= 30 ngày) và DA_HET_HAN (quá hạn)")
    void runDailyChecks_ExpiringAndExpiredContracts_UpdatesStatusesAndNotifies() {
        HopDong expiringHd = HopDong.builder()
                .id(1L)
                .maHopDong("HD-2026-001")
                .phong(phongA101)
                .nguoiDaiDien(khach)
                .ngayBatDau(LocalDate.now().minusMonths(11))
                .ngayKetThuc(LocalDate.now().plusDays(10))
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        HopDong expiredHd = HopDong.builder()
                .id(2L)
                .maHopDong("HD-2026-002")
                .phong(phongA102)
                .nguoiDaiDien(khach)
                .ngayBatDau(LocalDate.now().minusMonths(12))
                .ngayKetThuc(LocalDate.now().minusDays(2))
                .trangThai(TrangThaiHopDong.SAP_HET_HAN)
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(Collections.emptyList());
        when(hopDongRepository.findAll()).thenReturn(List.of(expiringHd, expiredHd));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNam(eq(1L), anyInt(), anyInt())).thenReturn(true);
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
    @DisplayName("Chống gửi trùng thông báo khi đã gửi cảnh báo trước đó trong cùng khung thời gian")
    void runDailyChecks_AlreadyNotified_SkipsDuplicateNotification() {
        HoaDon alreadyQuaHan = HoaDon.builder()
                .id(11L)
                .maHoaDon("INV-202610-A101")
                .phong(phongA101)
                .thang(10)
                .nam(2026)
                .tongTien(BigDecimal.valueOf(3500000))
                .hanThanhToan(LocalDate.now().minusDays(5))
                .trangThai(TrangThaiHoaDon.QUA_HAN)
                .build();

        when(hoaDonRepository.findByTrangThaiIn(anyList())).thenReturn(List.of(alreadyQuaHan));
        when(thanhToanRepository.sumSoTienByHoaDonId(11L)).thenReturn(BigDecimal.ZERO);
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
    @DisplayName("Tới ngày đóng tiền hàng tháng -> Tự động lập hóa đơn kỳ hiện tại và thông báo khách thuê")
    void runDailyChecks_ContractReachedPayDay_AutoCreatesInvoiceAndNotifies() {
        LocalDate today = LocalDate.now();
        HopDong activeHd = HopDong.builder()
                .id(5L)
                .maHopDong("HD-2026-005")
                .phong(phongA101)
                .nguoiDaiDien(khach)
                .ngayBatDau(today.minusMonths(2))
                .ngayKetThuc(today.plusMonths(10))
                .ngayThanhToanHangThang(1)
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
        when(hoaDonRepository.existsByHopDongIdAndThangAndNam(5L, today.getMonthValue(), today.getYear()))
                .thenReturn(false);
        when(hoaDonService.create(any(HoaDonRequest.class))).thenReturn(createdRes);
        when(hoaDonRepository.findById(555L)).thenReturn(java.util.Optional.of(createdEntity));
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                eq("CANH_BAO_THU_TIEN"), anyString(), any(LocalDateTime.class)))
                .thenReturn(true);

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(1, result.getAutoInvoicesCreated());
        assertEquals(1, result.getNotificationsSent());
        assertTrue(createdEntity.getGhiChu().contains("chưa chốt điện nước"));
        verify(hoaDonService).create(any(HoaDonRequest.class));
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(createdEntity), eq("HOA_DON_MOI"), contains("HD-AUTO-A101"), anyString(), isNull());
    }

    @Test
    @DisplayName("Phòng còn hiệu lực bị sót hóa đơn tháng trước hoặc còn hóa đơn chưa đóng -> Báo ngay CANH_BAO_THU_TIEN")
    void runDailyChecks_MissingPriorMonthAndUnpaidInvoice_NotifiesManagersImmediately() {
        LocalDate today = LocalDate.now();
        LocalDate twoMonthsAgo = today.minusMonths(2);
        HopDong activeHd = HopDong.builder()
                .id(6L)
                .maHopDong("HD-2026-006")
                .phong(phongA101)
                .nguoiDaiDien(khach)
                .ngayBatDau(twoMonthsAgo)
                .ngayKetThuc(today.plusMonths(10))
                .ngayThanhToanHangThang(1)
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
        when(hoaDonRepository.existsByHopDongIdAndThangAndNam(6L, today.getMonthValue(), today.getYear()))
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
}
