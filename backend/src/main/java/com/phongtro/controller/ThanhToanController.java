package com.phongtro.controller;

import com.phongtro.dto.*;
import com.phongtro.service.ThanhToanService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ThanhToanController {

    private static final Path RECEIPT_UPLOAD_DIR = Paths.get("uploads", "receipts").toAbsolutePath().normalize();

    private final ThanhToanService thanhToanService;

    @GetMapping("/api/thanh-toan/cau-hinh")
    public ResponseEntity<PaymentConfigResponse> getPaymentConfig() {
        return ResponseEntity.ok(thanhToanService.getPaymentConfig());
    }

    @PostMapping("/api/thanh-toan/vnpay/create")
    public ResponseEntity<VnpayCreateResponse> createVnpayPayment(
            @Valid @RequestBody VnpayCreateRequest request,
            Authentication auth,
            HttpServletRequest httpRequest) {
        String userEmail = auth != null ? auth.getName() : null;
        String clientIp = extractClientIp(httpRequest);
        return ResponseEntity.ok(thanhToanService.createVnpayPayment(request, userEmail, clientIp));
    }

    @GetMapping("/api/thanh-toan/vnpay-verify")
    public ResponseEntity<VnpayVerifyResponse> verifyVnpayReturn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(thanhToanService.verifyVnpayCallback(params));
    }

    @GetMapping("/api/thanh-toan/vnpay-ipn")
    public ResponseEntity<Map<String, String>> vnpayIpn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(thanhToanService.handleVnpayIpn(params));
    }

    @PostMapping(value = "/api/thanh-toan/vietqr/gui-bien-lai", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ThanhToanResponse> submitVietQrReceipt(
            @RequestParam("hoaDonId") Long hoaDonId,
            @RequestParam("soTien") BigDecimal soTien,
            @RequestParam(value = "maGiaoDich", required = false) String maGiaoDich,
            @RequestParam(value = "ghiChu", required = false) String ghiChu,
            @RequestParam("file") MultipartFile file,
            Authentication auth) {
        String userEmail = auth != null ? auth.getName() : null;
        ThanhToanResponse created = thanhToanService.submitVietQrReceipt(
                hoaDonId, soTien, maGiaoDich, ghiChu, file, userEmail);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/api/thanh-toan/cho-duyet")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<List<ThanhToanResponse>> getPendingPayments() {
        return ResponseEntity.ok(thanhToanService.getPendingPayments());
    }

    @PostMapping("/api/thanh-toan/{id}/duyet")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<HoaDonResponse> approvePayment(
            @PathVariable Long id,
            Authentication auth) {
        String reviewerEmail = auth != null ? auth.getName() : null;
        return ResponseEntity.ok(thanhToanService.approvePayment(id, reviewerEmail));
    }

    @PostMapping("/api/thanh-toan/{id}/tu-choi")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<ThanhToanResponse> rejectPayment(
            @PathVariable Long id,
            @Valid @RequestBody TuChoiThanhToanRequest request,
            Authentication auth) {
        String reviewerEmail = auth != null ? auth.getName() : null;
        return ResponseEntity.ok(thanhToanService.rejectPayment(id, request.getLyDo(), reviewerEmail));
    }

    @DeleteMapping("/api/thanh-toan/{id}/huy-cho-duyet")
    public ResponseEntity<ThanhToanResponse> cancelPendingReceipt(
            @PathVariable Long id,
            Authentication auth) {
        String userEmail = auth != null ? auth.getName() : null;
        return ResponseEntity.ok(thanhToanService.cancelPendingReceipt(id, userEmail));
    }

    @GetMapping("/api/uploads/receipts/{filename:.+}")
    public ResponseEntity<Resource> serveReceiptImage(@PathVariable String filename) {
        if (filename == null || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return ResponseEntity.badRequest().build();
        }
        try {
            Path filePath = RECEIPT_UPLOAD_DIR.resolve(filename).normalize();
            if (!filePath.startsWith(RECEIPT_UPLOAD_DIR) || !Files.exists(filePath)) {
                return ResponseEntity.notFound().build();
            }
            Resource resource = new UrlResource(filePath.toUri());
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = MediaType.IMAGE_JPEG_VALUE;
            }
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                    .body(resource);
        } catch (MalformedURLException e) {
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded;
        }
        return request.getRemoteAddr();
    }
}
