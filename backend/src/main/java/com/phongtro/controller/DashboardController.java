package com.phongtro.controller;

import com.phongtro.dto.DashboardThongKeResponse;
import com.phongtro.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/thong-ke")
    public ResponseEntity<DashboardThongKeResponse> getThongKeTongQuan() {
        return ResponseEntity.ok(dashboardService.getThongKeTongQuan());
    }
}
