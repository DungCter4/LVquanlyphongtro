package com.phongtro.service;

import com.phongtro.dto.AutomationRunResult;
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
        when(thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(anyString(), anyString(), any(LocalDateTime.class)))
                .thenReturn(false);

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
        when(hopDongRepository.findAll()).thenReturn(Collections.emptyList());

        AutomationRunResult result = automationService.runDailyChecks();

        assertEquals(0, result.getOverdueInvoicesUpdated());
        assertEquals(0, result.getNotificationsSent());
        verify(thongBaoService, never()).notifyPaymentEventToTenants(any(), anyString(), anyString(), anyString(), any());
    }
}
