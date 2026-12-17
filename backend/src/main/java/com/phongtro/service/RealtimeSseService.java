package com.phongtro.service;

import com.phongtro.dto.RealtimeEventDto;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Collection;

public interface RealtimeSseService {

    SseEmitter subscribe(String email, String vaiTro);

    void publishToAll(RealtimeEventDto event);

    void publishToRoles(Collection<String> vaiTros, RealtimeEventDto event);

    void publishToUsers(Collection<String> emails, RealtimeEventDto event);

    void publishAfterCommit(Runnable task);

    void disconnectUser(String email, String reason);

    void sendHeartbeat();

    int getActiveConnectionCount();
}
