package com.phongtro.controller;

import com.phongtro.dto.CapNhatDienNuocHoaDonRequest;
import com.phongtro.dto.CongNoTongHopResponse;
import com.phongtro.dto.HoaDonRequest;
import com.phongtro.dto.HoaDonResponse;
import com.phongtro.dto.NhacNoRequest;
import com.phongtro.dto.ThanhToanRequest;
import com.phongtro.entity.NguoiDung;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.VaiTro;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.service.HoaDonService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/hoa-don")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class HoaDonController {

    private final HoaDonService hoaDonService;
    private final NguoiDungRepository nguoiDungRepository;

    @GetMapping
    public ResponseEntity<List<HoaDonResponse>> getAll(
            @RequestParam(required = false) Long phongId,
            @RequestParam(required = false) TrangThaiHoaDon trangThai,
            @RequestParam(required = false) Integer thang,
            @RequestParam(required = false) Integer nam) {
        return ResponseEntity.ok(hoaDonService.getAll(phongId, trangThai, thang, nam));
    }

    @GetMapping("/{id}")
    public ResponseEntity<HoaDonResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(hoaDonService.getById(id));
    }

    @GetMapping("/cong-no")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<CongNoTongHopResponse> getCongNoTongHop() {
        return ResponseEntity.ok(hoaDonService.getCongNoTongHop());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<HoaDonResponse> create(@Valid @RequestBody HoaDonRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hoaDonService.create(request));
    }

    @PostMapping("/{id}/cap-nhat-dien-nuoc")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<HoaDonResponse> capNhatDienNuoc(
            @PathVariable Long id,
            @RequestBody(required = false) CapNhatDienNuocHoaDonRequest request,
            Authentication auth) {
        String actorEmail = auth != null ? auth.getName() : null;
        return ResponseEntity.ok(hoaDonService.capNhatDienNuoc(id, request, actorEmail));
    }

    @PostMapping("/{id}/thanh-toan")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<HoaDonResponse> thanhToan(
            @PathVariable Long id,
            @Valid @RequestBody ThanhToanRequest request,
            Authentication auth) {
        if (auth != null && auth.getName() != null) {
            NguoiDung caller = nguoiDungRepository.findByEmail(auth.getName()).orElse(null);
            if (caller != null) {
                if (caller.getVaiTro() == VaiTro.NHAN_VIEN) {
                    // Nhân viên thu tiền luôn ghi nhận đúng tên tài khoản đang đăng nhập
                    request.setNguoiXacNhan(caller.getHoTen());
                } else if (request.getNguoiXacNhan() == null || request.getNguoiXacNhan().isBlank()) {
                    request.setNguoiXacNhan(caller.getHoTen());
                }
            }
        }
        return ResponseEntity.ok(hoaDonService.thanhToan(id, request));
    }

    @PostMapping("/{id}/huy")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<HoaDonResponse> huy(@PathVariable Long id) {
        return ResponseEntity.ok(hoaDonService.huy(id));
    }

    @PostMapping("/{id}/nhac-no")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<Map<String, String>> nhacNo(
            @PathVariable Long id,
            @RequestBody(required = false) NhacNoRequest request,
            Authentication auth) {
        String senderEmail = auth != null ? auth.getName() : null;
        String loiNhan = request != null ? request.getLoiNhan() : null;
        String message = hoaDonService.guiNhacNo(id, loiNhan, senderEmail);
        return ResponseEntity.ok(Map.of("message", message));
    }
}
