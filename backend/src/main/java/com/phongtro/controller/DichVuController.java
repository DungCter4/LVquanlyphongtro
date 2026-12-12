package com.phongtro.controller;

import com.phongtro.dto.DichVuDTO;
import com.phongtro.dto.DichVuPhongRequest;
import com.phongtro.service.DichVuService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dich-vu")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DichVuController {

    private final DichVuService dichVuService;

    @GetMapping
    public ResponseEntity<List<DichVuDTO>> getAll() {
        return ResponseEntity.ok(dichVuService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<DichVuDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(dichVuService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<DichVuDTO> create(@Valid @RequestBody DichVuDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(dichVuService.create(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<DichVuDTO> update(@PathVariable Long id, @Valid @RequestBody DichVuDTO dto) {
        return ResponseEntity.ok(dichVuService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        dichVuService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/phong")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> dangKyDichVuChoPhong(@Valid @RequestBody DichVuPhongRequest request) {
        dichVuService.dangKyDichVuChoPhong(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PatchMapping("/phong/{dichVuPhongId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> capNhatSoLuongDichVuPhong(
            @PathVariable Long dichVuPhongId,
            @RequestBody Map<String, Integer> body) {
        Integer soLuong = body != null ? body.get("soLuong") : null;
        dichVuService.capNhatSoLuongDichVuPhong(dichVuPhongId, soLuong);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/phong/{dichVuPhongId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> huyDichVuPhong(@PathVariable Long dichVuPhongId) {
        dichVuService.huyDichVuPhong(dichVuPhongId);
        return ResponseEntity.noContent().build();
    }
}
