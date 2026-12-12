package com.phongtro.controller;

import com.phongtro.dto.CapNhatSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaResponse;
import com.phongtro.enums.TrangThaiSuaChua;
import com.phongtro.service.YeuCauSuaChuaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sua-chua")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class YeuCauSuaChuaController {

    private final YeuCauSuaChuaService yeuCauSuaChuaService;

    @GetMapping
    public ResponseEntity<List<YeuCauSuaChuaResponse>> getAll(
            @RequestParam(required = false) Long phongId,
            @RequestParam(required = false) TrangThaiSuaChua trangThai) {
        return ResponseEntity.ok(yeuCauSuaChuaService.getAll(phongId, trangThai));
    }

    @GetMapping("/{id}")
    public ResponseEntity<YeuCauSuaChuaResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(yeuCauSuaChuaService.getById(id));
    }

    @PostMapping
    public ResponseEntity<YeuCauSuaChuaResponse> create(@Valid @RequestBody YeuCauSuaChuaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(yeuCauSuaChuaService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<YeuCauSuaChuaResponse> capNhat(
            @PathVariable Long id,
            @Valid @RequestBody CapNhatSuaChuaRequest request) {
        return ResponseEntity.ok(yeuCauSuaChuaService.capNhat(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        yeuCauSuaChuaService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
