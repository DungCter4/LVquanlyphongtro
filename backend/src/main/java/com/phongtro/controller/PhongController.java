package com.phongtro.controller;

import com.phongtro.dto.AddHinhAnhRequest;
import com.phongtro.dto.PhongRequest;
import com.phongtro.dto.PhongResponse;
import com.phongtro.dto.UpdateTrangThaiPhongRequest;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.service.PhongService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/phong")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PhongController {

    private final PhongService phongService;

    @GetMapping
    public ResponseEntity<List<PhongResponse>> getAllPhongs(
            @RequestParam(required = false) Long khuNhaId,
            @RequestParam(required = false) TrangThaiPhong trangThai) {
        return ResponseEntity.ok(phongService.getAll(khuNhaId, trangThai));
    }

    @GetMapping("/trong")
    public ResponseEntity<List<PhongResponse>> getAvailableRoomsForContract() {
        return ResponseEntity.ok(phongService.getAvailableRoomsForContract());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PhongResponse> getPhongById(@PathVariable Long id) {
        return ResponseEntity.ok(phongService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<PhongResponse> createPhong(@Valid @RequestBody PhongRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(phongService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<PhongResponse> updatePhong(
            @PathVariable Long id,
            @Valid @RequestBody PhongRequest request) {
        return ResponseEntity.ok(phongService.update(id, request));
    }

    @PatchMapping("/{id}/trang-thai")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<PhongResponse> updatePhongStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTrangThaiPhongRequest request) {
        return ResponseEntity.ok(phongService.updateStatus(id, request.getTrangThai()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> deletePhong(@PathVariable Long id) {
        phongService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ==================== QUẢN LÝ HÌNH ẢNH PHÒNG (ADMIN & QUẢN LÝ) ====================

    @PostMapping("/{id}/hinh-anh")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<PhongResponse> addImageUrl(
            @PathVariable Long id,
            @Valid @RequestBody AddHinhAnhRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(phongService.addImageUrl(id, request));
    }

    @PostMapping(value = "/{id}/hinh-anh/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<PhongResponse> uploadImages(
            @PathVariable Long id,
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(value = "moTa", required = false) String moTa) {
        return ResponseEntity.status(HttpStatus.CREATED).body(phongService.uploadImages(id, files, moTa));
    }

    @PatchMapping("/{id}/hinh-anh/{imageId}/bia")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<PhongResponse> setCoverImage(
            @PathVariable Long id,
            @PathVariable Long imageId) {
        return ResponseEntity.ok(phongService.setCoverImage(id, imageId));
    }

    @DeleteMapping("/{id}/hinh-anh/{imageId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<PhongResponse> deleteImage(
            @PathVariable Long id,
            @PathVariable Long imageId) {
        return ResponseEntity.ok(phongService.deleteImage(id, imageId));
    }
}
