package com.phongtro.scheduler;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.service.SystemAutomationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.scheduler.enabled", havingValue = "true", matchIfMissing = true)
public class SystemAutomationScheduler {

    private final SystemAutomationService systemAutomationService;

    @Scheduled(cron = "${app.scheduler.daily-cron:0 0 8 * * *}", zone = "Asia/Ho_Chi_Minh")
    public void executeDailyAutomation() {
        try {
            AutomationRunResult result = systemAutomationService.runDailyChecks();
            log.info("[SCHEDULER-08H] {}", result.getMessage());
        } catch (Exception ex) {
            log.error("[SCHEDULER-ERROR] Lỗi khi chạy tác vụ tự động hằng ngày: {}", ex.getMessage(), ex);
        }
    }
}
