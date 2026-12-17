package com.phongtro.service.impl;

import com.phongtro.dto.RealtimeEventDto;
import com.phongtro.service.RealtimeSseService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Predicate;

@Slf4j
@Service
public class RealtimeSseServiceImpl implements RealtimeSseService {

    public static final long DEFAULT_TIMEOUT_MS = 30L * 60L * 1000L;
    public static final int MAX_CONNECTIONS_PER_USER = 5;
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final ConcurrentHashMap<String, ClientConnection> connections = new ConcurrentHashMap<>();

    protected SseEmitter createEmitter(long timeoutMs) {
        return new SseEmitter(timeoutMs);
    }

    @Override
    public SseEmitter subscribe(String email, String vaiTro) {
        String normalizedEmail = normalizeEmail(email);
        if (normalizedEmail == null) {
            throw new IllegalArgumentException("Email người dùng không hợp lệ khi đăng ký SSE!");
        }
        String normalizedRole = normalizeRole(vaiTro);

        evictOverflowConnections(normalizedEmail);

        String connectionId = UUID.randomUUID().toString();
        SseEmitter emitter = createEmitter(DEFAULT_TIMEOUT_MS);
        ClientConnection conn = new ClientConnection(connectionId, normalizedEmail, normalizedRole, emitter, Instant.now());
        connections.put(connectionId, conn);

        emitter.onCompletion(() -> connections.remove(connectionId, conn));
        emitter.onTimeout(() -> {
            connections.remove(connectionId, conn);
            safeComplete(emitter);
        });
        emitter.onError(ex -> connections.remove(connectionId, conn));

        RealtimeEventDto initialEvent = enrichEvent(RealtimeEventDto.builder()
                .type("CONNECTED")
                .domain("SYSTEM")
                .action("CONNECTED")
                .actorEmail(normalizedEmail)
                .message("Đã kết nối đồng bộ thời gian thực (SSE)")
                .build());

        try {
            emitter.send(SseEmitter.event()
                    .id(initialEvent.getEventId())
                    .name("connected")
                    .data(initialEvent));
        } catch (Exception ex) {
            log.debug("[SSE] Không thể gửi sự kiện khởi tạo tới {}: {}", normalizedEmail, ex.getMessage());
            removeAndComplete(connectionId, conn);
        }

        return emitter;
    }

    @Override
    public void publishToAll(RealtimeEventDto event) {
        if (event == null || connections.isEmpty()) {
            return;
        }
        dispatch(event, conn -> true);
    }

    @Override
    public void publishToRoles(Collection<String> vaiTros, RealtimeEventDto event) {
        if (event == null || vaiTros == null || vaiTros.isEmpty() || connections.isEmpty()) {
            return;
        }
        Set<String> targetRoles = new HashSet<>();
        for (String role : vaiTros) {
            String normalized = normalizeRole(role);
            if (!normalized.isEmpty()) {
                targetRoles.add(normalized);
            }
        }
        if (targetRoles.isEmpty()) {
            return;
        }
        dispatch(event, conn -> targetRoles.contains(conn.vaiTro()));
    }

    @Override
    public void publishToUsers(Collection<String> emails, RealtimeEventDto event) {
        if (event == null || emails == null || emails.isEmpty() || connections.isEmpty()) {
            return;
        }
        Set<String> targetEmails = new HashSet<>();
        for (String email : emails) {
            String normalized = normalizeEmail(email);
            if (normalized != null) {
                targetEmails.add(normalized);
            }
        }
        if (targetEmails.isEmpty()) {
            return;
        }
        dispatch(event, conn -> targetEmails.contains(conn.email()));
    }

    @Override
    public void publishAfterCommit(Runnable task) {
        if (task == null) {
            return;
        }
        if (TransactionSynchronizationManager.isActualTransactionActive()
                && TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    runSafely(task);
                }
            });
        } else {
            runSafely(task);
        }
    }

    @Override
    public void disconnectUser(String email, String reason) {
        String normalizedEmail = normalizeEmail(email);
        if (normalizedEmail == null || connections.isEmpty()) {
            return;
        }
        RealtimeEventDto payload = enrichEvent(RealtimeEventDto.builder()
                .type("FORCE_LOGOUT")
                .domain("AUTH")
                .action("ACCOUNT_LOCKED")
                .actorEmail(normalizedEmail)
                .title("Phiên đăng nhập đã bị thu hồi")
                .message(reason != null && !reason.isBlank()
                        ? reason
                        : "Tài khoản của bạn đã bị khóa hoặc thu hồi quyền truy cập!")
                .build());

        for (Map.Entry<String, ClientConnection> entry : connections.entrySet()) {
            ClientConnection conn = entry.getValue();
            if (!normalizedEmail.equals(conn.email())) {
                continue;
            }
            try {
                conn.emitter().send(SseEmitter.event()
                        .id(payload.getEventId())
                        .name("force_logout")
                        .data(payload));
            } catch (Exception ex) {
                log.debug("[SSE] Lỗi gửi FORCE_LOGOUT tới {}: {}", normalizedEmail, ex.getMessage());
            } finally {
                removeAndComplete(entry.getKey(), conn);
            }
        }
    }

    @Override
    @Scheduled(fixedRate = 25000)
    public void sendHeartbeat() {
        if (connections.isEmpty()) {
            return;
        }
        for (Map.Entry<String, ClientConnection> entry : connections.entrySet()) {
            ClientConnection conn = entry.getValue();
            try {
                conn.emitter().send(SseEmitter.event().comment("heartbeat"));
            } catch (Exception ex) {
                removeAndComplete(entry.getKey(), conn);
            }
        }
    }

    @Override
    public int getActiveConnectionCount() {
        return connections.size();
    }

    private void dispatch(RealtimeEventDto rawEvent, Predicate<ClientConnection> predicate) {
        RealtimeEventDto payload = enrichEvent(rawEvent);
        String eventName = payload.getType() != null
                ? payload.getType().trim().toLowerCase(Locale.ROOT)
                : "message";

        for (Map.Entry<String, ClientConnection> entry : connections.entrySet()) {
            ClientConnection conn = entry.getValue();
            if (!predicate.test(conn)) {
                continue;
            }
            try {
                conn.emitter().send(SseEmitter.event()
                        .id(payload.getEventId())
                        .name(eventName)
                        .data(payload));
            } catch (Exception ex) {
                log.debug("[SSE] Đóng kết nối lỗi của {}: {}", conn.email(), ex.getMessage());
                removeAndComplete(entry.getKey(), conn);
            }
        }
    }

    private void evictOverflowConnections(String normalizedEmail) {
        List<ClientConnection> userConnections = new ArrayList<>();
        for (ClientConnection conn : connections.values()) {
            if (normalizedEmail.equals(conn.email())) {
                userConnections.add(conn);
            }
        }
        if (userConnections.size() < MAX_CONNECTIONS_PER_USER) {
            return;
        }
        userConnections.sort(Comparator.comparing(ClientConnection::connectedAt));
        int toRemove = userConnections.size() - MAX_CONNECTIONS_PER_USER + 1;
        for (int i = 0; i < toRemove && i < userConnections.size(); i++) {
            ClientConnection oldest = userConnections.get(i);
            removeAndComplete(oldest.id(), oldest);
        }
    }

    private void removeAndComplete(String connectionId, ClientConnection conn) {
        connections.remove(connectionId, conn);
        safeComplete(conn.emitter());
    }

    private void safeComplete(SseEmitter emitter) {
        try {
            emitter.complete();
        } catch (Exception ignored) {
            // Bỏ qua lỗi khi emitter đã đóng trước đó
        }
    }

    private void runSafely(Runnable task) {
        try {
            task.run();
        } catch (Exception ex) {
            log.warn("[SSE] Lỗi khi phát sự kiện realtime: {}", ex.getMessage());
        }
    }

    private RealtimeEventDto enrichEvent(RealtimeEventDto source) {
        String eventId = (source.getEventId() != null && !source.getEventId().isBlank())
                ? source.getEventId()
                : UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String timestamp = (source.getTimestamp() != null && !source.getTimestamp().isBlank())
                ? source.getTimestamp()
                : OffsetDateTime.now(VN_ZONE).toString();

        return RealtimeEventDto.builder()
                .eventId(eventId)
                .type(source.getType())
                .domain(source.getDomain())
                .action(source.getAction())
                .actorEmail(source.getActorEmail())
                .title(source.getTitle())
                .message(source.getMessage())
                .notificationType(source.getNotificationType())
                .timestamp(timestamp)
                .build();
    }

    private String normalizeEmail(String email) {
        if (email == null) {
            return null;
        }
        String trimmed = email.trim().toLowerCase(Locale.ROOT);
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeRole(String role) {
        if (role == null) {
            return "";
        }
        String trimmed = role.trim().toUpperCase(Locale.ROOT);
        if (trimmed.startsWith("ROLE_")) {
            trimmed = trimmed.substring(5);
        }
        return trimmed;
    }

    private record ClientConnection(
            String id,
            String email,
            String vaiTro,
            SseEmitter emitter,
            Instant connectedAt) {
    }
}
