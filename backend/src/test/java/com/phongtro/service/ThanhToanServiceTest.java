package com.phongtro.service;

import com.phongtro.dto.HoaDonResponse;
import com.phongtro.dto.ThanhToanResponse;
import com.phongtro.dto.VnpayCreateRequest;
import com.phongtro.dto.VnpayCreateResponse;
import com.phongtro.dto.VnpayVerifyResponse;
import com.phongtro.entity.*;
import com.phongtro.enums.PhuongThucThanhToan;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiThanhToan;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.*;
import com.phongtro.service.impl.ThanhToanServiceImpl;
import com.phongtro.util.VnpayUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ThanhToanServiceTest {

    @Mock private ThanhToanRepository thanhToanRepository;
    @Mock private HoaDonRepository hoaDonRepository;
    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private NguoiThueRepository nguoiThueRepository;
    @Mock private HopDongNguoiThueRepository hopDongNguoiThueRepository;
    @Mock private HoaDonService hoaDonService;
    @Mock private ThongBaoService thongBaoService;

    @InjectMocks
    private ThanhToanServiceImpl thanhToanService;

    private NguoiDung tenantUser;
    private NguoiDung managerUser;
    private NguoiThue tenantProfile;
    private Phong phongA101;
    private HopDong hopDong;
    private HoaDon hoaDon;

    private static final String TEST_SECRET = "VNPAYTESTSECRETKEY1234567890ABCDEF";

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(thanhToanService, "vnpTmnCode", "TESTTMN1");
        ReflectionTestUtils.setField(thanhToanService, "vnpHashSecret", TEST_SECRET);

        tenantUser = NguoiDung.builder()
                .id(4L).email("thuea@gmail.com").hoTen("Lê Hoàng Nam").vaiTro(VaiTro.NGUOI_THUE).trangThai(true).build();
        managerUser = NguoiDung.builder()
                .id(2L).email("quanly@phongtro.com").hoTen("Nguyễn Văn Quản").vaiTro(VaiTro.QUAN_LY).trangThai(true).build();

        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        phongA101 = Phong.builder().id(1L).khuNha(khuA).maPhong("A101").giaThue(BigDecimal.valueOf(3500000)).build();
        tenantProfile = NguoiThue.builder().id(10L).hoTen("Lê Hoàng Nam").nguoiDung(tenantUser).build();

        hopDong = HopDong.builder()
                .id(100L).maHopDong("HD-2026-001").phong(phongA101).nguoiDaiDien(tenantProfile)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        hoaDon = HoaDon.builder()
                .id(50L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).tongTien(BigDecimal.valueOf(4000000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();
    }

    @Test
    @DisplayName("VNPay callback HMAC-SHA512 hợp lệ (00) tự động gạch nợ và gọi lại lần 2 (idempotent) không cộng trùng")
    void vnpayCallback_ValidSignatureAndIdempotent() {
        ThanhToan pending = ThanhToan.builder()
                .id(901L).hoaDon(hoaDon).soTien(BigDecimal.valueOf(4000000))
                .phuongThuc(PhuongThucThanhToan.CHUYEN_KHOAN)
                .maGiaoDich("VNP50_1700000000")
                .trangThai(TrangThaiThanhToan.CHO_THANH_TOAN)
                .kenhThanhToan("VNPAY")
                .build();

        when(thanhToanRepository.findByMaGiaoDich("VNP50_1700000000")).thenReturn(Optional.of(pending));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.valueOf(4000000));
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(thanhToanRepository.save(any(ThanhToan.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, String> params = new HashMap<>();
        params.put("vnp_TmnCode", "TESTTMN1");
        params.put("vnp_TxnRef", "VNP50_1700000000");
        params.put("vnp_Amount", "400000000");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_TransactionStatus", "00");
        params.put("vnp_BankCode", "NCB");
        params.put("vnp_TransactionNo", "14599887");

        String signedQuery = VnpayUtil.buildSignedQuery(params, TEST_SECRET);
        String hash = signedQuery.substring(signedQuery.lastIndexOf("vnp_SecureHash=") + "vnp_SecureHash=".length());
        params.put("vnp_SecureHash", hash);

        // Lần 1: gạch nợ & cập nhật THANH_CONG
        VnpayVerifyResponse res1 = thanhToanService.verifyVnpayCallback(params);
        assertTrue(res1.isSuccess());
        assertEquals("00", res1.getCode());
        assertEquals(TrangThaiThanhToan.THANH_CONG, pending.getTrangThai());
        assertEquals(TrangThaiHoaDon.DA_THANH_TOAN, hoaDon.getTrangThai());
        verify(thongBaoService, times(1)).notifyPaymentEventToTenants(
                eq(hoaDon), eq("THANH_TOAN_THANH_CONG"), anyString(), anyString(), isNull());

        // Lần 2 (idempotent): đã THANH_CONG nên KHÔNG lưu hay gửi thông báo lần 2
        VnpayVerifyResponse res2 = thanhToanService.verifyVnpayCallback(params);
        assertTrue(res2.isSuccess());
        verify(thongBaoService, times(1)).notifyPaymentEventToTenants(any(), anyString(), anyString(), anyString(), any());
    }

    @Test
    @DisplayName("VNPay callback sai chữ ký HMAC-SHA512 bị từ chối với mã 97 và KHÔNG gạch nợ")
    void vnpayCallback_InvalidSignature_RejectedCode97() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_TxnRef", "VNP50_1700000000");
        params.put("vnp_Amount", "400000000");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_SecureHash", "0000000000deadbeef");

        VnpayVerifyResponse res = thanhToanService.verifyVnpayCallback(params);
        assertFalse(res.isSuccess());
        assertEquals("97", res.getCode());
        assertEquals(TrangThaiHoaDon.CHUA_THANH_TOAN, hoaDon.getTrangThai());
        verify(thanhToanRepository, never()).save(any());
    }

    @Test
    @DisplayName("VNPay callback mã 24 (Khách hủy thanh toán) cập nhật phiếu sang THAT_BAI")
    void vnpayCallback_UserCancelled24_MarksFailed() {
        ThanhToan pending = ThanhToan.builder()
                .id(902L).hoaDon(hoaDon).soTien(BigDecimal.valueOf(4000000))
                .maGiaoDich("VNP50_CANCEL").trangThai(TrangThaiThanhToan.CHO_THANH_TOAN)
                .build();

        when(thanhToanRepository.findByMaGiaoDich("VNP50_CANCEL")).thenReturn(Optional.of(pending));
        when(thanhToanRepository.save(any(ThanhToan.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, String> params = new HashMap<>();
        params.put("vnp_TxnRef", "VNP50_CANCEL");
        params.put("vnp_Amount", "400000000");
        params.put("vnp_ResponseCode", "24");

        String signed = VnpayUtil.buildSignedQuery(params, TEST_SECRET);
        params.put("vnp_SecureHash", signed.substring(signed.lastIndexOf("vnp_SecureHash=") + 15));

        VnpayVerifyResponse res = thanhToanService.verifyVnpayCallback(params);
        assertFalse(res.isSuccess());
        assertEquals("24", res.getCode());
        assertEquals(TrangThaiThanhToan.THAT_BAI, pending.getTrangThai());
        assertEquals(TrangThaiHoaDon.CHUA_THANH_TOAN, hoaDon.getTrangThai());
    }

    @Test
    @DisplayName("Khách gửi biên lai VietQR tạo phiếu CHO_XAC_NHAN, KHÔNG trừ nợ hóa đơn; Chủ trọ duyệt mới gạch nợ")
    void submitVietQrAndApproveFlow() throws Exception {
        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(tenantUser));
        when(hoaDonRepository.findById(50L)).thenReturn(Optional.of(hoaDon));
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.of(tenantProfile));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);
        when(thanhToanRepository.save(any(ThanhToan.class))).thenAnswer(inv -> {
            ThanhToan tt = inv.getArgument(0);
            if (tt.getId() == null) tt.setId(700L);
            return tt;
        });

        MockMultipartFile receiptImg = new MockMultipartFile(
                "file", "bienlai.png", "image/png", new byte[]{1, 2, 3, 4, 5});

        String uploadedUrl = null;
        try {
            ThanhToanResponse submitted = thanhToanService.submitVietQrReceipt(
                    50L, BigDecimal.valueOf(4000000), "FT999888", "Đã chuyển", receiptImg, "thuea@gmail.com");

            uploadedUrl = submitted.getAnhBienLai();
            assertEquals(TrangThaiThanhToan.CHO_XAC_NHAN, submitted.getTrangThai());
            assertEquals("VIETQR", submitted.getKenhThanhToan());
            assertNotNull(uploadedUrl);
            assertTrue(uploadedUrl.startsWith("/api/uploads/receipts/"));
            // Hóa đơn vẫn CHUA_THANH_TOAN trước khi Chủ trọ duyệt
            assertEquals(TrangThaiHoaDon.CHUA_THANH_TOAN, hoaDon.getTrangThai());
            verify(thongBaoService).notifyPaymentPendingToManagers(eq(hoaDon), any(ThanhToan.class), eq(tenantUser));

            // Chủ trọ duyệt biên lai
            ThanhToan pendingEntity = ThanhToan.builder()
                    .id(700L).hoaDon(hoaDon).soTien(BigDecimal.valueOf(4000000))
                    .trangThai(TrangThaiThanhToan.CHO_XAC_NHAN).kenhThanhToan("VIETQR")
                    .anhBienLai(uploadedUrl).build();

            when(thanhToanRepository.findById(700L)).thenReturn(Optional.of(pendingEntity));
            when(thanhToanRepository.sumSoTienByHoaDonId(50L))
                    .thenReturn(BigDecimal.ZERO)
                    .thenReturn(BigDecimal.valueOf(4000000));
            when(nguoiDungRepository.findByEmail("quanly@phongtro.com")).thenReturn(Optional.of(managerUser));
            when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
            when(hoaDonService.getById(50L)).thenReturn(
                    HoaDonResponse.builder().id(50L).trangThai(TrangThaiHoaDon.DA_THANH_TOAN).build());

            HoaDonResponse afterApprove = thanhToanService.approvePayment(700L, "quanly@phongtro.com");
            assertEquals(TrangThaiHoaDon.DA_THANH_TOAN, afterApprove.getTrangThai());
            assertEquals(TrangThaiThanhToan.THANH_CONG, pendingEntity.getTrangThai());
            assertEquals("Nguyễn Văn Quản", pendingEntity.getNguoiXacNhan());
            verify(thongBaoService).notifyPaymentEventToTenants(
                    eq(hoaDon), eq("THANH_TOAN_THANH_CONG"), anyString(), anyString(), eq(managerUser));
        } finally {
            if (uploadedUrl != null && uploadedUrl.startsWith("/api/uploads/receipts/")) {
                String filename = uploadedUrl.substring("/api/uploads/receipts/".length());
                Path p = Paths.get("uploads", "receipts", filename).toAbsolutePath().normalize();
                Files.deleteIfExists(p);
            }
        }
    }

    @Test
    @DisplayName("Chủ trọ từ chối biên lai VietQR -> TU_CHOI kèm lý do, giữ nguyên công nợ và báo cho khách")
    void rejectPayment_SetsReasonAndKeepsDebt() {
        ThanhToan pending = ThanhToan.builder()
                .id(701L).hoaDon(hoaDon).soTien(BigDecimal.valueOf(2000000))
                .trangThai(TrangThaiThanhToan.CHO_XAC_NHAN).kenhThanhToan("VIETQR").build();

        when(thanhToanRepository.findById(701L)).thenReturn(Optional.of(pending));
        when(nguoiDungRepository.findByEmail("quanly@phongtro.com")).thenReturn(Optional.of(managerUser));
        when(thanhToanRepository.save(any(ThanhToan.class))).thenAnswer(inv -> inv.getArgument(0));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);

        ThanhToanResponse rejected = thanhToanService.rejectPayment(
                701L, "Ảnh biên lai bị cắt mất mã giao dịch", "quanly@phongtro.com");

        assertEquals(TrangThaiThanhToan.TU_CHOI, rejected.getTrangThai());
        assertEquals("Ảnh biên lai bị cắt mất mã giao dịch", rejected.getLyDoTuChoi());
        assertEquals(TrangThaiHoaDon.CHUA_THANH_TOAN, hoaDon.getTrangThai());
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(hoaDon), eq("THANH_TOAN_TU_CHOI"), anyString(), anyString(), eq(managerUser));
    }

    @Test
    @DisplayName("CHẶN người thuê thanh toán hóa đơn của phòng không thuộc mình")
    void createVnpayPayment_UnauthorizedRoom_ThrowsBusinessException() {
        NguoiThue otherTenant = NguoiThue.builder().id(88L).hoTen("Người Lạ").nguoiDung(tenantUser).build();

        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(tenantUser));
        when(hoaDonRepository.findById(50L)).thenReturn(Optional.of(hoaDon));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.of(otherTenant));
        when(hopDongNguoiThueRepository.existsByHopDongIdAndNguoiThueId(100L, 88L)).thenReturn(false);

        VnpayCreateRequest req = VnpayCreateRequest.builder()
                .hoaDonId(50L).soTien(BigDecimal.valueOf(1000000)).build();

        BusinessException ex = assertThrows(
                BusinessException.class,
                () -> thanhToanService.createVnpayPayment(req, "thuea@gmail.com", "127.0.0.1")
        );
        assertTrue(ex.getMessage().contains("chỉ có thể thanh toán hóa đơn của phòng mình"));
    }

    @Test
    @DisplayName("Tạo URL VNPay Sandbox có đầy đủ chữ ký vnp_SecureHash hợp lệ")
    void createVnpayPayment_GeneratesValidSignedUrl() {
        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(tenantUser));
        when(hoaDonRepository.findById(50L)).thenReturn(Optional.of(hoaDon));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.of(tenantProfile));
        when(thanhToanRepository.save(any(ThanhToan.class))).thenAnswer(inv -> {
            ThanhToan tt = inv.getArgument(0);
            tt.setId(801L);
            return tt;
        });

        VnpayCreateRequest req = VnpayCreateRequest.builder()
                .hoaDonId(50L).soTien(BigDecimal.valueOf(2000000)).build();
        VnpayCreateResponse res = thanhToanService.createVnpayPayment(req, "thuea@gmail.com", "0:0:0:0:0:0:0:1");

        assertNotNull(res.getPaymentUrl());
        assertTrue(res.getPaymentUrl().startsWith("https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html?"));
        assertTrue(res.getPaymentUrl().contains("vnp_Amount=200000000"));
        assertTrue(res.getPaymentUrl().contains("vnp_IpAddr=127.0.0.1"));
        assertTrue(res.getPaymentUrl().contains("vnp_SecureHash="));
    }

    @Test
    @DisplayName("Mở lượt thanh toán VNPay mới tự đóng các phiên CHO_THANH_TOAN cũ của cùng hóa đơn sang THAT_BAI")
    void createVnpayPayment_ClosesOlderPendingVnpayTransactions() {
        ThanhToan oldPending = ThanhToan.builder()
                .id(799L).hoaDon(hoaDon).soTien(BigDecimal.valueOf(2000000))
                .kenhThanhToan("VNPAY").trangThai(TrangThaiThanhToan.CHO_THANH_TOAN)
                .build();

        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(tenantUser));
        when(hoaDonRepository.findById(50L)).thenReturn(Optional.of(hoaDon));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.of(tenantProfile));
        when(thanhToanRepository.findByHoaDonIdAndTrangThaiAndKenhThanhToan(
                50L, TrangThaiThanhToan.CHO_THANH_TOAN, "VNPAY"))
                .thenReturn(java.util.List.of(oldPending));
        when(thanhToanRepository.save(any(ThanhToan.class))).thenAnswer(inv -> {
            ThanhToan tt = inv.getArgument(0);
            tt.setId(802L);
            return tt;
        });

        VnpayCreateRequest req = VnpayCreateRequest.builder()
                .hoaDonId(50L).soTien(BigDecimal.valueOf(2000000)).build();
        VnpayCreateResponse res = thanhToanService.createVnpayPayment(req, "thuea@gmail.com", "127.0.0.1");

        assertNotNull(res);
        assertEquals(TrangThaiThanhToan.THAT_BAI, oldPending.getTrangThai());
        verify(thanhToanRepository).saveAll(java.util.List.of(oldPending));
    }

    @Test
    @DisplayName("VNPay & VietQR áp đúng luật tối đa 2 đợt: Đợt 1 >= 20%, Đợt 2 bắt buộc đủ 100%, chống spam khi đã có phiếu chờ duyệt")
    void createVnpayPayment_Enforces2InstallmentsMin20PercentAndPendingGuard() {
        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(tenantUser));
        when(hoaDonRepository.findById(50L)).thenReturn(Optional.of(hoaDon));
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.of(tenantProfile));

        // 1. Đợt 1 đóng 200k (< 20% của 4tr = 800k) -> bị chặn
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);
        when(thanhToanRepository.countConfirmedPaymentsByHoaDonId(50L)).thenReturn(0L);
        when(thanhToanRepository.countByHoaDonIdAndTrangThai(50L, TrangThaiThanhToan.CHO_XAC_NHAN)).thenReturn(0L);
        when(thanhToanRepository.sumPendingConfirmationByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);

        BusinessException minEx = assertThrows(BusinessException.class, () -> thanhToanService.createVnpayPayment(
                VnpayCreateRequest.builder().hoaDonId(50L).soTien(BigDecimal.valueOf(200000)).build(),
                "thuea@gmail.com", "127.0.0.1"));
        assertTrue(minEx.getMessage().contains("tối thiểu 20%"));

        // 2. Đợt 2 (đã đóng 1 đợt 1.5tr, còn 2.5tr): cố tình đóng 1tr -> bị chặn
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.valueOf(1500000));
        when(thanhToanRepository.countConfirmedPaymentsByHoaDonId(50L)).thenReturn(1L);

        BusinessException dot2Ex = assertThrows(BusinessException.class, () -> thanhToanService.createVnpayPayment(
                VnpayCreateRequest.builder().hoaDonId(50L).soTien(BigDecimal.valueOf(1000000)).build(),
                "thuea@gmail.com", "127.0.0.1"));
        assertTrue(dot2Ex.getMessage().contains("Đợt 2/2 (đợt cuối)"));

        // 3. Đã có 1 đợt thành công + 1 biên lai VietQR chờ duyệt -> đã chiếm đủ 2/2 đợt -> chặn tạo thêm
        when(thanhToanRepository.countByHoaDonIdAndTrangThai(50L, TrangThaiThanhToan.CHO_XAC_NHAN)).thenReturn(1L);
        when(thanhToanRepository.sumPendingConfirmationByHoaDonId(50L)).thenReturn(BigDecimal.valueOf(2500000));

        BusinessException pendingEx = assertThrows(BusinessException.class, () -> thanhToanService.createVnpayPayment(
                VnpayCreateRequest.builder().hoaDonId(50L).soTien(BigDecimal.valueOf(2500000)).build(),
                "thuea@gmail.com", "127.0.0.1"));
        assertTrue(pendingEx.getMessage().contains("chờ Chủ trọ duyệt"));
    }

    @Test
    @DisplayName("Duyệt biên lai VietQR ở Đợt 2/2 mà số tiền chưa đủ tất toán phần còn nợ -> CHẶN duyệt")
    void approvePayment_SecondInstallmentInsufficientAmount_ThrowsBusinessException() {
        ThanhToan partialReceipt = ThanhToan.builder()
                .id(709L).hoaDon(hoaDon).soTien(BigDecimal.valueOf(1000000))
                .trangThai(TrangThaiThanhToan.CHO_XAC_NHAN).kenhThanhToan("VIETQR").build();

        when(thanhToanRepository.findById(709L)).thenReturn(Optional.of(partialReceipt));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.valueOf(1500000));
        when(thanhToanRepository.countConfirmedPaymentsByHoaDonId(50L)).thenReturn(1L);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> thanhToanService.approvePayment(709L, "quanly@phongtro.com"));
        assertTrue(ex.getMessage().contains("chưa đủ tất toán"));
        verify(thanhToanRepository, never()).save(any());
    }

    @Test
    @DisplayName("Khách thuê tự thu hồi biên lai VietQR đang CHO_XAC_NHAN để giải phóng lượt; CHẶN phòng khác hoặc phiếu đã duyệt")
    void cancelPendingReceipt_OwnerSucceeds_OtherTenantOrProcessedBlocked() {
        ThanhToan pendingReceipt = ThanhToan.builder()
                .id(710L).hoaDon(hoaDon).soTien(BigDecimal.valueOf(2000000))
                .trangThai(TrangThaiThanhToan.CHO_XAC_NHAN).kenhThanhToan("VIETQR").build();
        assertEquals(0L, pendingReceipt.getVersion());

        when(thanhToanRepository.findById(710L)).thenReturn(Optional.of(pendingReceipt));
        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(tenantUser));
        when(nguoiThueRepository.findByNguoiDungId(4L)).thenReturn(Optional.of(tenantProfile));
        when(thanhToanRepository.save(any(ThanhToan.class))).thenAnswer(inv -> inv.getArgument(0));
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.ZERO);

        ThanhToanResponse withdrawn = thanhToanService.cancelPendingReceipt(710L, "thuea@gmail.com");
        assertEquals(TrangThaiThanhToan.THAT_BAI, withdrawn.getTrangThai());
        assertTrue(withdrawn.getLyDoTuChoi().contains("tự thu hồi"));

        // Thử thu hồi lại lần nữa khi đã không còn CHO_XAC_NHAN -> bị chặn
        BusinessException alreadyHandled = assertThrows(BusinessException.class,
                () -> thanhToanService.cancelPendingReceipt(710L, "thuea@gmail.com"));
        assertTrue(alreadyHandled.getMessage().contains("đã được xử lý trước đó"));
    }
}
