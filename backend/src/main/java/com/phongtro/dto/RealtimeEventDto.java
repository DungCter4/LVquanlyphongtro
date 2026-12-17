package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RealtimeEventDto {
    private String eventId;
    private String type;
    private String domain;
    private String action;
    private String actorEmail;
    private String title;
    private String message;
    private String notificationType;
    private String timestamp;
}
