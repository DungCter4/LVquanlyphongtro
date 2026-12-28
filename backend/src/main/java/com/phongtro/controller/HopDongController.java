package com.phongtro.controller;

import com.phongtro.dto.*;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.service.HopDongService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/hop-dong")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class HopDongController {

    private final HopDongService hopDongService;

    @GetMapping
    public ResponseEntity<List<HopDongResponse>> getAll(
            @RequestParam(required = false) TrangThaiHopDong trangThai,
            @RequestParam(required = false) Long phongId) {
        return ResponseEntity.ok(hopDongService.getAll(trangThai, phongId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<HopDongResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(hopDongService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<HopDongResponse> create(@Valid @RequestBody HopDongRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hopDongService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<HopDongResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateHopDongRequest request) {
        return ResponseEntity.ok(hopDongService.update(id, request));
    }

    @GetMapping("/{id}/xem-truoc-thanh-ly")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<ThanhLyPreviewResponse> previewThanhLy(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ngayTraPhong) {
        return ResponseEntity.ok(hopDongService.previewThanhLy(id, ngayTraPhong));
    }

    @PostMapping("/{id}/thanh-ly")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<ThanhLyHopDongResponse> thanhLy(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ThanhLyHopDongRequest request) {
        return ResponseEntity.ok(hopDongService.thanhLy(id, request));
    }

    @PostMapping("/{id}/huy")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<HopDongResponse> huy(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String lyDo = body != null ? body.get("lyDo") : null;
        return ResponseEntity.ok(hopDongService.huy(id, lyDo));
    }

    @PutMapping("/{id}/gia-han")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<HopDongResponse> giaHan(
            @PathVariable Long id,
            @Valid @RequestBody GiaHanHopDongRequest request) {
        return ResponseEntity.ok(hopDongService.giaHan(id, request));
    }

    @PutMapping("/{id}/thanh-vien")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<HopDongResponse> updateThanhVien(
            @PathVariable Long id,
            @Valid @RequestBody UpdateThanhVienHopDongRequest request) {
        return ResponseEntity.ok(hopDongService.updateThanhVien(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        hopDongService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
