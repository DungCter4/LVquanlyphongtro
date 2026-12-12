package com.phongtro.controller;

import com.phongtro.dto.NguoiThueRequest;
import com.phongtro.dto.NguoiThueResponse;
import com.phongtro.service.NguoiThueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/nguoi-thue")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class NguoiThueController {

    private final NguoiThueService nguoiThueService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<List<NguoiThueResponse>> getAll() {
        return ResponseEntity.ok(nguoiThueService.getAll());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'NHAN_VIEN')")
    public ResponseEntity<NguoiThueResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(nguoiThueService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<NguoiThueResponse> create(@Valid @RequestBody NguoiThueRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(nguoiThueService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<NguoiThueResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody NguoiThueRequest request) {
        return ResponseEntity.ok(nguoiThueService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        nguoiThueService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
