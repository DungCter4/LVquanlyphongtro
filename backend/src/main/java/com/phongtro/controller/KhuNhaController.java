package com.phongtro.controller;

import com.phongtro.dto.KhuNhaDTO;
import com.phongtro.service.KhuNhaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/khu-nha")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class KhuNhaController {

    private final KhuNhaService khuNhaService;

    @GetMapping
    public ResponseEntity<List<KhuNhaDTO>> getAll() {
        return ResponseEntity.ok(khuNhaService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<KhuNhaDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(khuNhaService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<KhuNhaDTO> create(@Valid @RequestBody KhuNhaDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(khuNhaService.create(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<KhuNhaDTO> update(@PathVariable Long id, @Valid @RequestBody KhuNhaDTO dto) {
        return ResponseEntity.ok(khuNhaService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        khuNhaService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
