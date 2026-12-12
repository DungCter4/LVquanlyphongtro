package com.phongtro.controller;

import com.phongtro.dto.ChiSoDienNuocRequest;
import com.phongtro.dto.ChiSoDienNuocResponse;
import com.phongtro.service.ChiSoDienNuocService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dien-nuoc")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ChiSoDienNuocController {

    private final ChiSoDienNuocService chiSoDienNuocService;

    @GetMapping
    public ResponseEntity<List<ChiSoDienNuocResponse>> getAllChiSo(
            @RequestParam(required = false) Long phongId,
            @RequestParam(required = false) Integer thang,
            @RequestParam(required = false) Integer nam) {
        return ResponseEntity.ok(chiSoDienNuocService.getAll(phongId, thang, nam));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<ChiSoDienNuocResponse> createChiSo(@Valid @RequestBody ChiSoDienNuocRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(chiSoDienNuocService.create(request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> deleteChiSo(@PathVariable Long id) {
        chiSoDienNuocService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
