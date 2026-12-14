package com.phongtro.controller;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.dto.DashboardThongKeResponse;
import com.phongtro.service.DashboardService;
import com.phongtro.service.SystemAutomationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DashboardController {

    private final DashboardService dashboardService;
    private final SystemAutomationService systemAutomationService;

    @GetMapping("/thong-ke")
    public ResponseEntity<DashboardThongKeResponse> getThongKeTongQuan() {
        return ResponseEntity.ok(dashboardService.getThongKeTongQuan());
    }

    @PostMapping("/chay-tu-dong")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ResponseEntity<AutomationRunResult> runAutomationNow() {
        return ResponseEntity.ok(systemAutomationService.runDailyChecks());
    }
}
