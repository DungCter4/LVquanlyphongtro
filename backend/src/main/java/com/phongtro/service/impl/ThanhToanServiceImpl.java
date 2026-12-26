package com.phongtro.service.impl;

import com.phongtro.dto.*;
import com.phongtro.entity.*;
import com.phongtro.enums.PhuongThucThanhToan;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiThanhToan;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.*;
import com.phongtro.service.HoaDonService;
import com.phongtro.service.ThanhToanService;
import com.phongtro.service.ThongBaoService;
import com.phongtro.util.VnpayUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ThanhToanServiceImpl implements ThanhToanService {

    private static final long MAX_RECEIPT_SIZE_BYTES = 5L * 1024L * 1024L;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");
    private static final Path RECEIPT_UPLOAD_DIR = Paths.get("uploads", "receipts").toAbsolutePath().normalize();
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNPAY_TIME_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final ThanhToanRepository thanhToanRepository;
    private final HoaDonRepository hoaDonRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final NguoiThueRepository nguoiThueRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final HoaDonService hoaDonService;
    private final ThongBaoService thongBaoService;

    @Value("${app.payment.bank-id:MB}")
    private String bankId = "MB";

    @Value("${app.payment.bank-name:MB Bank (Quân Đội)}")
    private String bankName = "MB Bank (Quân Đội)";

    @Value("${app.payment.account-no:3004200499}")
    private String accountNo = "3004200499";

    @Value("${app.payment.account-name:NGUYEN QUANG DUNG}")
    private String accountName = "NGUYEN QUANG DUNG";

    @Value("${app.payment.vietqr-template:compact2}")
    private String vietQrTemplate = "compact2";

    @Value("${vnpay.tmn-code:}")
    private String vnpTmnCode = "";

    @Value("${vnpay.hash-secret:}")
    private String vnpHashSecret = "";

    @Value("${vnpay.pay-url:https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html}")
    private String vnpPayUrl = "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html";

    @Value("${vnpay.return-url:http://localhost:3000/thanh-toan/vnpay-ket-qua}")
    private String vnpReturnUrl = "http://localhost:3000/thanh-toan/vnpay-ket-qua";

    @Override
    public PaymentConfigResponse getPaymentConfig() {
        return PaymentConfigResponse.builder()
                .bankId(bankId)
                .bankName(bankName)
                .accountNo(accountNo)
                .accountName(accountName)
                .vietQrTemplate(vietQrTemplate)
                .vnpayConfigured(isVnpayConfigured())
                .build();
    }

    @Override
    @Transactional
    public VnpayCreateResponse createVnpayPayment(VnpayCreateRequest request, String userEmail, String clientIp) {
        if (!isVnpayConfigured()) {
            throw new BusinessException(
                    "Cổng VNPay Sandbox chưa được cấu hình mã vnpay.tmn-code và vnpay.hash-secret trong application.properties!"
            );
        }

        NguoiDung caller = findCaller(userEmail);
        HoaDon hoaDon = hoaDonRepository.findById(request.getHoaDonId())
                .orElseThrow(() -> new ResourceNotFoundException("Hóa đơn", request.getHoaDonId()));

        validatePayableInvoiceAndOwnership(hoaDon, caller, request.getSoTien(), BigDecimal.valueOf(10000));

        expirePendingVnpayForInvoice(hoaDon.getId(), null);

        String maGiaoDich = String.format("VNP%d_%d", hoaDon.getId(), System.currentTimeMillis());
        LocalDateTime now = LocalDateTime.now(VN_ZONE);

        ThanhToan pending = ThanhToan.builder()
                .hoaDon(hoaDon)
                .soTien(request.getSoTien())
                .ngayThanhToan(now)
                .phuongThuc(PhuongThucThanhToan.CHUYEN_KHOAN)
                .nganHang("VNPay Sandbox")
                .maGiaoDich(maGiaoDich)
                .nguoiXacNhan(caller != null ? caller.getHoTen() : "Khách thuê")
                .ghiChu("Chờ xác nhận VNPay")
                .trangThai(TrangThaiThanhToan.CHO_THANH_TOAN)
                .kenhThanhToan("VNPAY")
                .build();
        ThanhToan saved = thanhToanRepository.save(pending);

        ZonedDateTime vnNow = ZonedDateTime.now(VN_ZONE);
        long vnpAmount = request.getSoTien().multiply(BigDecimal.valueOf(100)).longValue();
        String maPhong = hoaDon.getPhong() != null ? hoaDon.getPhong().getMaPhong() : "";

        Map<String, String> vnpParams = new HashMap<>();
        vnpParams.put("vnp_Version", "2.1.0");
        vnpParams.put("vnp_Command", "pay");
        vnpParams.put("vnp_TmnCode", vnpTmnCode.trim());
        vnpParams.put("vnp_Amount", String.valueOf(vnpAmount));
        vnpParams.put("vnp_CurrCode", "VND");
        vnpParams.put("vnp_TxnRef", maGiaoDich);
        vnpParams.put("vnp_OrderInfo", "Thanh toan hoa don " + hoaDon.getMaHoaDon() + " phong " + maPhong);
        vnpParams.put("vnp_OrderType", "billpayment");
        vnpParams.put("vnp_Locale", "vn");
        vnpParams.put("vnp_ReturnUrl", vnpReturnUrl);
        vnpParams.put("vnp_IpAddr", sanitizeClientIp(clientIp));
        vnpParams.put("vnp_CreateDate", vnNow.format(VNPAY_TIME_FORMAT));
        vnpParams.put("vnp_ExpireDate", vnNow.plusMinutes(15).format(VNPAY_TIME_FORMAT));

        String signedQuery = VnpayUtil.buildSignedQuery(vnpParams, vnpHashSecret.trim());
        String paymentUrl = vnpPayUrl + "?" + signedQuery;

        return VnpayCreateResponse.builder()
                .paymentUrl(paymentUrl)
                .maGiaoDich(maGiaoDich)
                .thanhToanId(saved.getId())
                .build();
    }

    @Override
    @Transactional
    public VnpayVerifyResponse verifyVnpayCallback(Map<String, String> vnpParams) {
        if (!isVnpayConfigured() || !VnpayUtil.verifySignature(vnpParams, vnpHashSecret.trim())) {
            return VnpayVerifyResponse.builder()
                    .success(false)
                    .code("97")
                    .message("Chữ ký bảo mật VNPay (HMAC-SHA512) không hợp lệ!")
                    .build();
        }

        String txnRef = vnpParams.get("vnp_TxnRef");
        String responseCode = vnpParams.get("vnp_ResponseCode");
        String transactionStatus = vnpParams.get("vnp_TransactionStatus");
        String bankCode = vnpParams.get("vnp_BankCode");
        String vnpTransactionNo = vnpParams.get("vnp_TransactionNo");
        String vnpAmountRaw = vnpParams.get("vnp_Amount");

        if (txnRef == null || txnRef.isBlank()) {
            return VnpayVerifyResponse.builder()
                    .success(false)
                    .code("01")
                    .message("Thiếu mã tham chiếu giao dịch vnp_TxnRef!")
                    .build();
        }

        ThanhToan payment = thanhToanRepository.findByMaGiaoDich(txnRef).orElse(null);
        if (payment == null) {
            return VnpayVerifyResponse.builder()
                    .success(false)
                    .code("01")
                    .maGiaoDich(txnRef)
                    .message("Không tìm thấy phiếu thanh toán tương ứng với mã giao dịch " + txnRef)
                    .build();
        }

        HoaDon hoaDon = payment.getHoaDon();
        String maPhong = (hoaDon != null && hoaDon.getPhong() != null) ? hoaDon.getPhong().getMaPhong() : "";

        // Kiểm tra khớp số tiền VNPay trả về (vnp_Amount = VND * 100)
        if (!isMatchingVnpAmount(payment.getSoTien(), vnpAmountRaw)) {
            return VnpayVerifyResponse.builder()
                    .success(false)
                    .code("04")
                    .hoaDonId(hoaDon != null ? hoaDon.getId() : null)
                    .maHoaDon(hoaDon != null ? hoaDon.getMaHoaDon() : null)
                    .maPhong(maPhong)
                    .maGiaoDich(txnRef)
                    .message("Số tiền phản hồi từ VNPay không khớp với số tiền giao dịch!")
                    .build();
        }

        boolean isPaidSuccess = "00".equals(responseCode)
                && (transactionStatus == null || transactionStatus.isBlank() || "00".equals(transactionStatus));

        // Idempotent: nếu giao dịch đã xử lý thành công trước đó (IPN gọi trước Return hoặc F5), không cộng trùng
        if (payment.getTrangThai() == TrangThaiThanhToan.THANH_CONG) {
            return VnpayVerifyResponse.builder()
                    .success(true)
                    .code("00")
                    .message("Giao dịch thanh toán VNPay đã được xác nhận thành công!")
                    .hoaDonId(hoaDon != null ? hoaDon.getId() : null)
                    .maHoaDon(hoaDon != null ? hoaDon.getMaHoaDon() : null)
                    .maPhong(maPhong)
                    .maGiaoDich(txnRef)
                    .vnpTransactionNo(vnpTransactionNo)
                    .nganHang(payment.getNganHang())
                    .soTien(payment.getSoTien())
                    .ngayThanhToan(payment.getNgayThanhToan())
                    .build();
        }

        if (isPaidSuccess) {
            LocalDateTime now = LocalDateTime.now(VN_ZONE);
            String resolvedBank = (bankCode != null && !bankCode.isBlank())
                    ? "VNPay (" + bankCode.trim() + ")"
                    : "Cổng VNPay";
            String txNote = (vnpTransactionNo != null && !vnpTransactionNo.isBlank())
                    ? "Thanh toán tự động qua VNPay • Mã GD VNPay: " + vnpTransactionNo
                    : "Thanh toán tự động qua cổng VNPay";

            payment.setTrangThai(TrangThaiThanhToan.THANH_CONG);
            payment.setKenhThanhToan("VNPAY");
            payment.setNganHang(resolvedBank);
            payment.setNguoiXacNhan("Cổng thanh toán VNPay");
            payment.setNgayThanhToan(now);
            payment.setNgayDuyet(now);
            payment.setGhiChu(txNote);
            thanhToanRepository.save(payment);

            if (hoaDon != null) {
                expirePendingVnpayForInvoice(hoaDon.getId(), payment.getId());
                refreshInvoiceStatusAfterPayment(hoaDon);
                String body = String.format(
                        "Hóa đơn %s (Phòng %s) vừa được thanh toán tự động qua cổng VNPay.\nSố tiền đã thanh toán: %,d đ\nNgân hàng: %s\nMã giao dịch: %s\nCảm ơn bạn đã thanh toán đúng hạn!",
                        hoaDon.getMaHoaDon(),
                        maPhong,
                        payment.getSoTien().longValue(),
                        resolvedBank,
                        vnpTransactionNo != null && !vnpTransactionNo.isBlank() ? vnpTransactionNo : txnRef
                );
                thongBaoService.notifyPaymentEventToTenants(
                        hoaDon,
                        "THANH_TOAN_THANH_CONG",
                        "Biên lai thanh toán VNPay thành công - " + hoaDon.getMaHoaDon(),
                        body,
                        null
                );
            }

            return VnpayVerifyResponse.builder()
                    .success(true)
                    .code("00")
                    .message("Thanh toán qua VNPay thành công! Hóa đơn đã được tự động gạch nợ.")
                    .hoaDonId(hoaDon != null ? hoaDon.getId() : null)
                    .maHoaDon(hoaDon != null ? hoaDon.getMaHoaDon() : null)
                    .maPhong(maPhong)
                    .maGiaoDich(txnRef)
                    .vnpTransactionNo(vnpTransactionNo)
                    .nganHang(resolvedBank)
                    .soTien(payment.getSoTien())
                    .ngayThanhToan(now)
                    .build();
        }

        // Giao dịch thất bại hoặc khách hàng hủy thanh toán
        if (payment.getTrangThai() == TrangThaiThanhToan.CHO_THANH_TOAN) {
            payment.setTrangThai(TrangThaiThanhToan.THAT_BAI);
            payment.setGhiChu(VnpayUtil.resolveResponseMessage(responseCode));
            thanhToanRepository.save(payment);
        }

        return VnpayVerifyResponse.builder()
                .success(false)
                .code(responseCode != null ? responseCode : "99")
                .message(VnpayUtil.resolveResponseMessage(responseCode))
                .hoaDonId(hoaDon != null ? hoaDon.getId() : null)
                .maHoaDon(hoaDon != null ? hoaDon.getMaHoaDon() : null)
                .maPhong(maPhong)
                .maGiaoDich(txnRef)
                .vnpTransactionNo(vnpTransactionNo)
                .soTien(payment.getSoTien())
                .ngayThanhToan(payment.getNgayThanhToan())
                .build();
    }

    @Override
    @Transactional
    public Map<String, String> handleVnpayIpn(Map<String, String> vnpParams) {
        Map<String, String> res = new HashMap<>();
        if (!isVnpayConfigured() || !VnpayUtil.verifySignature(vnpParams, vnpHashSecret.trim())) {
            res.put("RspCode", "97");
            res.put("Message", "Invalid Checksum");
            return res;
        }
        String txnRef = vnpParams.get("vnp_TxnRef");
        ThanhToan payment = txnRef != null ? thanhToanRepository.findByMaGiaoDich(txnRef).orElse(null) : null;
        if (payment == null) {
            res.put("RspCode", "01");
            res.put("Message", "Order not Found");
            return res;
        }
        if (!isMatchingVnpAmount(payment.getSoTien(), vnpParams.get("vnp_Amount"))) {
            res.put("RspCode", "04");
            res.put("Message", "Invalid Amount");
            return res;
        }
        if (payment.getTrangThai() == TrangThaiThanhToan.THANH_CONG) {
            res.put("RspCode", "02");
            res.put("Message", "Order already confirmed");
            return res;
        }

        verifyVnpayCallback(vnpParams);
        res.put("RspCode", "00");
        res.put("Message", "Confirm Success");
        return res;
    }

    @Override
    @Transactional
    public ThanhToanResponse submitVietQrReceipt(
            Long hoaDonId,
            BigDecimal soTien,
            String maGiaoDich,
            String ghiChu,
            MultipartFile file,
            String userEmail) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Vui lòng đính kèm ảnh chụp biên lai chuyển khoản!");
        }

        NguoiDung caller = findCaller(userEmail);
        HoaDon hoaDon = hoaDonRepository.findById(hoaDonId)
                .orElseThrow(() -> new ResourceNotFoundException("Hóa đơn", hoaDonId));

        validatePayableInvoiceAndOwnership(hoaDon, caller, soTien, BigDecimal.valueOf(1000));

        String receiptUrl = storeReceiptImage(file);
        LocalDateTime now = LocalDateTime.now(VN_ZONE);

        ThanhToan pending = ThanhToan.builder()
                .hoaDon(hoaDon)
                .soTien(soTien)
                .ngayThanhToan(now)
                .phuongThuc(PhuongThucThanhToan.CHUYEN_KHOAN)
                .nganHang(bankName)
                .maGiaoDich(maGiaoDich != null && !maGiaoDich.isBlank() ? maGiaoDich.trim() : null)
                .nguoiXacNhan("Chờ chủ trọ duyệt")
                .ghiChu(ghiChu != null && !ghiChu.isBlank() ? ghiChu.trim() : "Khách gửi biên lai chuyển khoản VietQR")
                .trangThai(TrangThaiThanhToan.CHO_XAC_NHAN)
                .kenhThanhToan("VIETQR")
                .anhBienLai(receiptUrl)
                .build();

        ThanhToan saved = thanhToanRepository.save(pending);
        thongBaoService.notifyPaymentPendingToManagers(hoaDon, saved, caller);

        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ThanhToanResponse> getPendingPayments() {
        return thanhToanRepository.findByTrangThaiOrderByCreatedAtDesc(TrangThaiThanhToan.CHO_XAC_NHAN)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public HoaDonResponse approvePayment(Long thanhToanId, String reviewerEmail) {
        ThanhToan payment = thanhToanRepository.findById(thanhToanId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiếu thanh toán", thanhToanId));

        if (payment.getTrangThai() != TrangThaiThanhToan.CHO_XAC_NHAN) {
            throw new BusinessException("Phiếu thanh toán này không ở trạng thái chờ duyệt!");
        }

        HoaDon hoaDon = payment.getHoaDon();
        if (hoaDon == null) {
            throw new BusinessException("Không tìm thấy hóa đơn gắn với phiếu thanh toán này!");
        }
        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_HUY) {
            throw new BusinessException("Không thể duyệt thanh toán cho hóa đơn đã hủy!");
        }

        BigDecimal daThanhToan = safeSumPaid(hoaDon.getId());
        BigDecimal conLai = hoaDon.getTongTien().subtract(daThanhToan).max(BigDecimal.ZERO);
        if (payment.getSoTien().compareTo(conLai) > 0) {
            throw new BusinessException(String.format(
                    "Số tiền trên phiếu (%,d đ) lớn hơn số tiền còn nợ hiện tại của hóa đơn (%,d đ)!",
                    payment.getSoTien().longValue(), conLai.longValue()));
        }
        long confirmedCount = thanhToanRepository.countConfirmedPaymentsByHoaDonId(hoaDon.getId());
        if (confirmedCount >= HoaDonServiceImpl.MAX_PAYMENT_INSTALLMENTS - 1
                && payment.getSoTien().compareTo(conLai) < 0) {
            throw new BusinessException(String.format(
                    "Hóa đơn %s đã thanh toán %d/%d đợt! Biên lai này (%,d đ) chưa đủ tất toán số tiền còn nợ (%,d đ) — vui lòng từ chối biên lai và yêu cầu khách đóng đủ Đợt %d/%d.",
                    hoaDon.getMaHoaDon(), confirmedCount, HoaDonServiceImpl.MAX_PAYMENT_INSTALLMENTS,
                    payment.getSoTien().longValue(), conLai.longValue(),
                    HoaDonServiceImpl.MAX_PAYMENT_INSTALLMENTS, HoaDonServiceImpl.MAX_PAYMENT_INSTALLMENTS));
        }

        NguoiDung reviewer = findCaller(reviewerEmail);
        String reviewerName = reviewer != null ? reviewer.getHoTen() : "Chủ trọ / Quản lý";
        LocalDateTime now = LocalDateTime.now(VN_ZONE);

        payment.setTrangThai(TrangThaiThanhToan.THANH_CONG);
        payment.setNguoiXacNhan(reviewerName);
        payment.setNgayDuyet(now);
        thanhToanRepository.save(payment);

        refreshInvoiceStatusAfterPayment(hoaDon);
        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_THANH_TOAN) {
            expirePendingVnpayForInvoice(hoaDon.getId(), null);
        }

        String maPhong = hoaDon.getPhong() != null ? hoaDon.getPhong().getMaPhong() : "-";
        String body = String.format(
                "Chủ trọ / Quản lý (%s) đã xác nhận nhận đủ khoản chuyển khoản VietQR của phòng %s.\nHóa đơn: %s\nSố tiền đã ghi nhận: %,d đ\nTrạng thái hóa đơn hiện tại đã được cập nhật tự động.",
                reviewerName,
                maPhong,
                hoaDon.getMaHoaDon(),
                payment.getSoTien().longValue()
        );
        thongBaoService.notifyPaymentEventToTenants(
                hoaDon,
                "THANH_TOAN_THANH_CONG",
                "Xác nhận thanh toán VietQR thành công - " + hoaDon.getMaHoaDon(),
                body,
                reviewer
        );

        return hoaDonService.getById(hoaDon.getId());
    }

    @Override
    @Transactional
    public ThanhToanResponse rejectPayment(Long thanhToanId, String lyDo, String reviewerEmail) {
        if (lyDo == null || lyDo.isBlank()) {
            throw new BusinessException("Vui lòng nhập lý do từ chối biên lai!");
        }

        ThanhToan payment = thanhToanRepository.findById(thanhToanId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiếu thanh toán", thanhToanId));

        if (payment.getTrangThai() != TrangThaiThanhToan.CHO_XAC_NHAN) {
            throw new BusinessException("Chỉ có thể từ chối phiếu thanh toán đang ở trạng thái chờ duyệt!");
        }

        NguoiDung reviewer = findCaller(reviewerEmail);
        String reviewerName = reviewer != null ? reviewer.getHoTen() : "Chủ trọ / Quản lý";
        LocalDateTime now = LocalDateTime.now(VN_ZONE);

        payment.setTrangThai(TrangThaiThanhToan.TU_CHOI);
        payment.setLyDoTuChoi(lyDo.trim());
        payment.setNguoiXacNhan(reviewerName);
        payment.setNgayDuyet(now);
        ThanhToan saved = thanhToanRepository.save(payment);

        HoaDon hoaDon = payment.getHoaDon();
        if (hoaDon != null) {
            String maPhong = hoaDon.getPhong() != null ? hoaDon.getPhong().getMaPhong() : "-";
            String body = String.format(
                    "Phiếu chuyển khoản VietQR (%,d đ) cho hóa đơn %s - Phòng %s chưa được duyệt.\nLý do: %s\nNgười kiểm tra: %s\nVui lòng kiểm tra lại giao dịch ngân hàng hoặc tải lên biên lai rõ hơn.",
                    payment.getSoTien().longValue(),
                    hoaDon.getMaHoaDon(),
                    maPhong,
                    lyDo.trim(),
                    reviewerName
            );
            thongBaoService.notifyPaymentEventToTenants(
                    hoaDon,
                    "THANH_TOAN_TU_CHOI",
                    "Biên lai chuyển khoản bị từ chối - " + hoaDon.getMaHoaDon(),
                    body,
                    reviewer
            );
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public ThanhToanResponse cancelPendingReceipt(Long thanhToanId, String userEmail) {
        ThanhToan payment = thanhToanRepository.findById(thanhToanId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiếu thanh toán", thanhToanId));

        if (payment.getTrangThai() != TrangThaiThanhToan.CHO_XAC_NHAN) {
            throw new BusinessException("Biên lai này đã được xử lý trước đó, không thể thu hồi!");
        }
        if (!"VIETQR".equalsIgnoreCase(payment.getKenhThanhToan())) {
            throw new BusinessException("Chỉ có thể thu hồi biên lai chuyển khoản VietQR đang chờ duyệt!");
        }

        HoaDon hoaDon = payment.getHoaDon();
        NguoiDung caller = findCaller(userEmail);
        if (caller != null && caller.getVaiTro() == VaiTro.NGUOI_THUE) {
            NguoiThue tenant = findTenantForUser(caller);
            if (tenant == null) {
                throw new BusinessException("Tài khoản của bạn chưa liên kết hồ sơ người thuê phòng!");
            }
            boolean authorized = false;
            HopDong hd = hoaDon != null ? hoaDon.getHopDong() : null;
            if (hd != null) {
                if (hd.getNguoiDaiDien() != null && hd.getNguoiDaiDien().getId().equals(tenant.getId())) {
                    authorized = true;
                } else if (hopDongNguoiThueRepository.existsByHopDongIdAndNguoiThueId(hd.getId(), tenant.getId())) {
                    authorized = true;
                }
            }
            if (!authorized) {
                throw new BusinessException("Bạn chỉ có thể thu hồi biên lai của phòng mình đang thuê!");
            }
        }

        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        payment.setTrangThai(TrangThaiThanhToan.THAT_BAI);
        payment.setLyDoTuChoi("Khách thuê tự thu hồi biên lai chờ duyệt");
        payment.setGhiChu("Đã thu hồi biên lai VietQR đang chờ duyệt");
        payment.setNguoiXacNhan(caller != null ? caller.getHoTen() : "Khách thuê");
        payment.setNgayDuyet(now);
        ThanhToan saved = thanhToanRepository.save(payment);

        return toResponse(saved);
    }

    private void validatePayableInvoiceAndOwnership(
            HoaDon hoaDon,
            NguoiDung caller,
            BigDecimal soTien,
            BigDecimal minAmount) {
        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_HUY) {
            throw new BusinessException("Không thể thanh toán hóa đơn đã hủy!");
        }
        if (hoaDon.getTrangThai() == TrangThaiHoaDon.DA_THANH_TOAN) {
            throw new BusinessException("Hóa đơn " + hoaDon.getMaHoaDon() + " đã được thanh toán đầy đủ!");
        }
        if (soTien == null || soTien.compareTo(minAmount) < 0) {
            throw new BusinessException(String.format("Số tiền thanh toán tối thiểu là %,d đ!", minAmount.longValue()));
        }

        BigDecimal daThanhToan = safeSumPaid(hoaDon.getId());
        BigDecimal conLai = hoaDon.getTongTien().subtract(daThanhToan).max(BigDecimal.ZERO);
        if (conLai.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Hóa đơn này đã được thanh toán đủ!");
        }
        if (soTien.compareTo(conLai) > 0) {
            throw new BusinessException(String.format(
                    "Số tiền thanh toán (%,d đ) vượt quá số tiền còn nợ (%,d đ)!",
                    soTien.longValue(), conLai.longValue()));
        }

        if (caller != null && caller.getVaiTro() == VaiTro.NGUOI_THUE) {
            NguoiThue tenant = findTenantForUser(caller);
            if (tenant == null) {
                throw new BusinessException("Tài khoản của bạn chưa liên kết hồ sơ người thuê phòng!");
            }
            boolean authorized = false;
            HopDong hd = hoaDon.getHopDong();
            if (hd != null) {
                if (hd.getNguoiDaiDien() != null && hd.getNguoiDaiDien().getId().equals(tenant.getId())) {
                    authorized = true;
                } else if (hopDongNguoiThueRepository.existsByHopDongIdAndNguoiThueId(hd.getId(), tenant.getId())) {
                    authorized = true;
                }
            }
            if (!authorized) {
                throw new BusinessException("Bạn chỉ có thể thanh toán hóa đơn của phòng mình đang thuê!");
            }
        }

        // Quy tắc chia tối đa 2 đợt cố định (Đợt 1 >= 20% tổng hóa đơn; Đợt 2 bắt buộc đóng đủ 100% còn lại)
        long confirmedCount = thanhToanRepository.countConfirmedPaymentsByHoaDonId(hoaDon.getId());
        long pendingCount = thanhToanRepository.countByHoaDonIdAndTrangThai(
                hoaDon.getId(), TrangThaiThanhToan.CHO_XAC_NHAN);
        BigDecimal pendingAmount = thanhToanRepository.sumPendingConfirmationByHoaDonId(hoaDon.getId());
        HoaDonServiceImpl.validateInstallmentPolicy(
                hoaDon, soTien, conLai, confirmedCount, pendingCount, pendingAmount, minAmount);
    }

    private NguoiThue findTenantForUser(NguoiDung user) {
        if (user == null) return null;
        return nguoiThueRepository.findByNguoiDungId(user.getId())
                .orElseGet(() -> user.getEmail() != null
                        ? nguoiThueRepository.findByEmail(user.getEmail()).orElse(null)
                        : null);
    }

    private NguoiDung findCaller(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }
        return nguoiDungRepository.findByEmail(email).orElse(null);
    }

    private void expirePendingVnpayForInvoice(Long hoaDonId, Long excludeId) {
        if (hoaDonId == null) {
            return;
        }
        List<ThanhToan> staleList = thanhToanRepository.findByHoaDonIdAndTrangThaiAndKenhThanhToan(
                hoaDonId, TrangThaiThanhToan.CHO_THANH_TOAN, "VNPAY");
        if (staleList == null || staleList.isEmpty()) {
            return;
        }
        List<ThanhToan> toClose = new ArrayList<>();
        for (ThanhToan stale : staleList) {
            if (excludeId != null && excludeId.equals(stale.getId())) {
                continue;
            }
            stale.setTrangThai(TrangThaiThanhToan.THAT_BAI);
            stale.setGhiChu("Phiên VNPay đã hết hạn hoặc bị thay thế");
            toClose.add(stale);
        }
        if (!toClose.isEmpty()) {
            thanhToanRepository.saveAll(toClose);
        }
    }

    private BigDecimal safeSumPaid(Long hoaDonId) {
        BigDecimal sum = thanhToanRepository.sumSoTienByHoaDonId(hoaDonId);
        return sum != null ? sum : BigDecimal.ZERO;
    }

    private void refreshInvoiceStatusAfterPayment(HoaDon hoaDon) {
        BigDecimal daThanhToanMoi = safeSumPaid(hoaDon.getId());
        if (daThanhToanMoi.compareTo(hoaDon.getTongTien()) >= 0) {
            hoaDon.setTrangThai(TrangThaiHoaDon.DA_THANH_TOAN);
        } else if (daThanhToanMoi.compareTo(BigDecimal.ZERO) > 0) {
            hoaDon.setTrangThai(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN);
        }
        hoaDonRepository.save(hoaDon);
    }

    private boolean isMatchingVnpAmount(BigDecimal expectedVnd, String vnpAmountRaw) {
        if (expectedVnd == null || vnpAmountRaw == null || vnpAmountRaw.isBlank()) {
            return false;
        }
        try {
            long expectedMinor = expectedVnd.multiply(BigDecimal.valueOf(100)).longValue();
            long actualMinor = Long.parseLong(vnpAmountRaw.trim());
            return expectedMinor == actualMinor;
        } catch (NumberFormatException ex) {
            return false;
        }
    }

    private boolean isVnpayConfigured() {
        return vnpTmnCode != null && !vnpTmnCode.isBlank()
                && vnpHashSecret != null && !vnpHashSecret.isBlank();
    }

    private String sanitizeClientIp(String ip) {
        if (ip == null || ip.isBlank() || ip.contains(":")) {
            return "127.0.0.1";
        }
        int commaIdx = ip.indexOf(',');
        String clean = commaIdx > 0 ? ip.substring(0, commaIdx).trim() : ip.trim();
        return clean.isEmpty() || clean.contains(":") ? "127.0.0.1" : clean;
    }

    private String storeReceiptImage(MultipartFile file) {
        if (file.getSize() > MAX_RECEIPT_SIZE_BYTES) {
            throw new BusinessException("Ảnh biên lai vượt quá dung lượng tối đa 5MB!");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase(Locale.ROOT).startsWith("image/")) {
            throw new BusinessException("Vui lòng chỉ tải lên file hình ảnh (.jpg, .png, .webp)!");
        }
        String original = file.getOriginalFilename();
        String ext = extractAllowedExtension(original, contentType);
        String filename = "receipt-" + UUID.randomUUID() + "." + ext;

        try {
            Files.createDirectories(RECEIPT_UPLOAD_DIR);
            Path target = RECEIPT_UPLOAD_DIR.resolve(filename).normalize();
            if (!target.startsWith(RECEIPT_UPLOAD_DIR)) {
                throw new BusinessException("Đường dẫn file biên lai không hợp lệ!");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return "/api/uploads/receipts/" + filename;
        } catch (IOException ex) {
            log.error("Lỗi lưu ảnh biên lai thanh toán", ex);
            throw new BusinessException("Không thể lưu ảnh biên lai lên máy chủ!");
        }
    }

    private String extractAllowedExtension(String originalFilename, String contentType) {
        if (originalFilename != null && originalFilename.contains(".")) {
            String ext = originalFilename.substring(originalFilename.lastIndexOf('.') + 1)
                    .toLowerCase(Locale.ROOT)
                    .trim();
            if (ALLOWED_EXTENSIONS.contains(ext)) {
                return ext;
            }
        }
        if (contentType.contains("png")) return "png";
        if (contentType.contains("webp")) return "webp";
        if (contentType.contains("gif")) return "gif";
        return "jpg";
    }

    private ThanhToanResponse toResponse(ThanhToan tt) {
        HoaDon hd = tt.getHoaDon();
        BigDecimal conLaiHoaDon = BigDecimal.ZERO;
        String tenNguoiThue = "Khách thuê";
        if (hd != null) {
            BigDecimal paid = safeSumPaid(hd.getId());
            conLaiHoaDon = hd.getTongTien().subtract(paid).max(BigDecimal.ZERO);
            if (hd.getHopDong() != null && hd.getHopDong().getNguoiDaiDien() != null) {
                tenNguoiThue = hd.getHopDong().getNguoiDaiDien().getHoTen();
            }
        }
        return ThanhToanResponse.builder()
                .id(tt.getId())
                .hoaDonId(hd != null ? hd.getId() : null)
                .maHoaDon(hd != null ? hd.getMaHoaDon() : null)
                .maPhong(hd != null && hd.getPhong() != null ? hd.getPhong().getMaPhong() : null)
                .tenNguoiThue(tenNguoiThue)
                .thang(hd != null ? hd.getThang() : null)
                .nam(hd != null ? hd.getNam() : null)
                .conLaiHoaDon(conLaiHoaDon)
                .soTien(tt.getSoTien())
                .ngayThanhToan(tt.getNgayThanhToan())
                .phuongThuc(tt.getPhuongThuc())
                .nganHang(tt.getNganHang())
                .maGiaoDich(tt.getMaGiaoDich())
                .nguoiXacNhan(tt.getNguoiXacNhan())
                .ghiChu(tt.getGhiChu())
                .trangThai(tt.getTrangThai() != null ? tt.getTrangThai() : TrangThaiThanhToan.THANH_CONG)
                .kenhThanhToan(tt.getKenhThanhToan() != null ? tt.getKenhThanhToan() : "TRUC_TIEP")
                .anhBienLai(tt.getAnhBienLai())
                .lyDoTuChoi(tt.getLyDoTuChoi())
                .ngayDuyet(tt.getNgayDuyet())
                .build();
    }
}
