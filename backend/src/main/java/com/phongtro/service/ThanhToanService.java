package com.phongtro.service;

import com.phongtro.dto.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public interface ThanhToanService {

    PaymentConfigResponse getPaymentConfig();

    VnpayCreateResponse createVnpayPayment(VnpayCreateRequest request, String userEmail, String clientIp);

    VnpayVerifyResponse verifyVnpayCallback(Map<String, String> vnpParams);

    Map<String, String> handleVnpayIpn(Map<String, String> vnpParams);

    ThanhToanResponse submitVietQrReceipt(
            Long hoaDonId,
            BigDecimal soTien,
            String maGiaoDich,
            String ghiChu,
            MultipartFile file,
            String userEmail
    );

    List<ThanhToanResponse> getPendingPayments();

    HoaDonResponse approvePayment(Long thanhToanId, String reviewerEmail);

    ThanhToanResponse rejectPayment(Long thanhToanId, String lyDo, String reviewerEmail);

    ThanhToanResponse cancelPendingReceipt(Long thanhToanId, String userEmail);
}
