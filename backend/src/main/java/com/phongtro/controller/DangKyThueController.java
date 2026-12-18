package com.phongtro.controller;

import com.phongtro.dto.DangKyThueResponse;
import com.phongtro.dto.DangKyThueUpdateStatusRequest;
import com.phongtro.dto.ExtendBookingDepositRequest;
import com.phongtro.dto.PublicDangKyThueRequest;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.service.DangKyThueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DangKyThueController {

    private final DangKyThueService dangKyThueService;

    @PostMapping("/api/public/dang-ky-thue")
    public ResponseEntity<DangKyThueResponse> createPublicBooking(
            @Valid @RequestBody PublicDangKyThueRequest request,
            Authentication authentication) {
        String email = (authentication != null && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getName()))
                ? authentication.getName()
                : null;
        return ResponseEntity.ok(dangKyThueService.createPublicBooking(request, email));
    }

    @GetMapping("/api/dang-ky-thue")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<List<DangKyThueResponse>> getAll(
            @RequestParam(required = false) TrangThaiDangKy trangThai,
            @RequestParam(required = false) Long phongId) {
        return ResponseEntity.ok(dangKyThueService.getAll(trangThai, phongId));
    }

    @PutMapping("/api/dang-ky-thue/{id}/trang-thai")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<DangKyThueResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody DangKyThueUpdateStatusRequest request,
            Authentication authentication) {
        String actorEmail = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(dangKyThueService.updateStatus(id, request, actorEmail));
    }

    @PatchMapping("/api/dang-ky-thue/{id}/gia-han-coc")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<DangKyThueResponse> extendDeposit(
            @PathVariable Long id,
            @Valid @RequestBody ExtendBookingDepositRequest request,
            Authentication authentication) {
        String actorEmail = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(dangKyThueService.extendDeposit(id, request, actorEmail));
    }

    @DeleteMapping("/api/dang-ky-thue/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        dangKyThueService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
