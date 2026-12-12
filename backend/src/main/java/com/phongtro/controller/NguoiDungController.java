package com.phongtro.controller;

import com.phongtro.dto.CreateNguoiDungRequest;
import com.phongtro.dto.NguoiDungResponse;
import com.phongtro.dto.ResetPasswordRequest;
import com.phongtro.dto.UpdateNguoiDungRequest;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.service.NguoiDungService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/nguoi-dung")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
public class NguoiDungController {

    private final NguoiDungService nguoiDungService;

    @GetMapping
    public ResponseEntity<List<NguoiDungResponse>> getAll(
            @RequestParam(required = false) VaiTro vaiTro,
            Authentication auth) {
        return ResponseEntity.ok(nguoiDungService.getAll(vaiTro, auth.getName(), extractCallerRole(auth)));
    }

    @PostMapping
    public ResponseEntity<NguoiDungResponse> create(
            @Valid @RequestBody CreateNguoiDungRequest request,
            Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(nguoiDungService.create(request, auth.getName(), extractCallerRole(auth)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<NguoiDungResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateNguoiDungRequest request,
            Authentication auth) {
        return ResponseEntity.ok(nguoiDungService.update(id, request, auth.getName(), extractCallerRole(auth)));
    }

    @PatchMapping("/{id}/trang-thai")
    public ResponseEntity<NguoiDungResponse> toggleTrangThai(
            @PathVariable Long id,
            Authentication auth) {
        return ResponseEntity.ok(nguoiDungService.toggleTrangThai(id, auth.getName(), extractCallerRole(auth)));
    }

    @PatchMapping("/{id}/dat-lai-mat-khau")
    public ResponseEntity<Void> resetPassword(
            @PathVariable Long id,
            @Valid @RequestBody ResetPasswordRequest request,
            Authentication auth) {
        nguoiDungService.resetPassword(id, request, auth.getName(), extractCallerRole(auth));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        nguoiDungService.delete(id, auth.getName(), extractCallerRole(auth));
        return ResponseEntity.noContent().build();
    }

    private VaiTro extractCallerRole(Authentication auth) {
        if (auth == null || auth.getAuthorities() == null) {
            throw new BusinessException("Không xác định được quyền của phiên đăng nhập!", HttpStatus.UNAUTHORIZED);
        }
        for (GrantedAuthority authority : auth.getAuthorities()) {
            String name = authority.getAuthority();
            if (name != null && name.startsWith("ROLE_")) {
                try {
                    return VaiTro.valueOf(name.substring(5));
                } catch (IllegalArgumentException ignored) {
                }
            }
        }
        throw new BusinessException("Vai trò người dùng không hợp lệ!", HttpStatus.FORBIDDEN);
    }
}
