package com.phongtro.scheduler;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.dto.RealtimeEventDto;
import com.phongtro.service.RealtimeSseService;
import com.phongtro.service.SystemAutomationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.scheduler.enabled", havingValue = "true", matchIfMissing = true)
public class SystemAutomationScheduler {

    private final SystemAutomationService systemAutomationService;

    @Autowired(required = false)
    private RealtimeSseService realtimeSseService;

    @Value("${app.scheduler.run-on-startup:true}")
    private boolean runOnStartup = true;

    @EventListener(ApplicationReadyEvent.class)
    public void executeOnStartup() {
        if (!runOnStartup) {
            return;
        }
        try {
            AutomationRunResult result = systemAutomationService.runDailyChecks();
            log.info("[SCHEDULER-STARTUP] {}", result.getMessage());
        } catch (Exception ex) {
            log.error("[SCHEDULER-STARTUP-ERROR] Lỗi khi tự động chạy bù lúc khởi động: {}", ex.getMessage(), ex);
        }
    }

    @Scheduled(cron = "${app.scheduler.daily-cron:0 0 8 * * *}", zone = "Asia/Ho_Chi_Minh")
    public void executeDailyAutomation() {
        try {
            AutomationRunResult result = systemAutomationService.runDailyChecks();
            log.info("[SCHEDULER-08H] {}", result.getMessage());
            notifyClientsIfChanged(result);
        } catch (Exception ex) {
            log.error("[SCHEDULER-ERROR] Lỗi khi chạy tác vụ tự động hằng ngày: {}", ex.getMessage(), ex);
        }
    }

    @Scheduled(cron = "${app.scheduler.hourly-cron:0 5 * * * *}", zone = "Asia/Ho_Chi_Minh")
    public void executeHourlyCatchUp() {
        try {
            AutomationRunResult result = systemAutomationService.runDailyChecks();
            if (result.getUpcomingRemindersSent() > 0
                    || result.getAutoInvoicesCreated() > 0
                    || result.getOverdueInvoicesUpdated() > 0
                    || result.getExpiringDepositsCount() > 0
                    || result.getOverdueDepositsCount() > 0
                    || result.getAutoForfeitedDepositsCount() > 0
                    || result.getNotificationsSent() > 0) {
                log.info("[SCHEDULER-HOURLY] {}", result.getMessage());
                notifyClientsIfChanged(result);
            }
        } catch (Exception ex) {
            log.error("[SCHEDULER-HOURLY-ERROR] Lỗi khi kiểm tra tự động hằng giờ: {}", ex.getMessage(), ex);
        }
    }

    private void notifyClientsIfChanged(AutomationRunResult result) {
        if (realtimeSseService == null || result == null) {
            return;
        }
        boolean hasChanges = result.getUpcomingRemindersSent() > 0
                || result.getAutoInvoicesCreated() > 0
                || result.getOverdueInvoicesUpdated() > 0
                || result.getExpiringDepositsCount() > 0
                || result.getOverdueDepositsCount() > 0
                || result.getAutoForfeitedDepositsCount() > 0
                || result.getNotificationsSent() > 0;
        if (!hasChanges) {
            return;
        }
        realtimeSseService.publishToAll(RealtimeEventDto.builder()
                .type("DATA_CHANGED")
                .domain("AUTOMATION")
                .action("SCHEDULER")
                .message(result.getMessage())
                .build());
    }
}
