package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutomationRunResult {
    private int upcomingRemindersSent;
    private int autoInvoicesCreated;
    private int overdueInvoicesUpdated;
    private int expiringContractsUpdated;
    private int expiredContractsUpdated;
    private int expiringDepositsCount;
    private int overdueDepositsCount;
    private int autoForfeitedDepositsCount;
    private int notificationsSent;
    private LocalDateTime ranAt;
    private String message;
}
