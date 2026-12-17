package com.phongtro.service;

import com.phongtro.dto.RealtimeEventDto;
import com.phongtro.service.impl.RealtimeSseServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class RealtimeSseServiceTest {

    private static class RecordingSseEmitter extends SseEmitter {
        int sendCount = 0;
        int completeCount = 0;
        int failAfterSendCount = Integer.MAX_VALUE;

        RecordingSseEmitter() {
            super(RealtimeSseServiceImpl.DEFAULT_TIMEOUT_MS);
        }

        @Override
        public void send(SseEventBuilder builder) throws IOException {
            if (sendCount >= failAfterSendCount) {
                throw new IOException("Broken pipe");
            }
            sendCount++;
        }

        @Override
        public synchronized void complete() {
            completeCount++;
        }
    }

    private static class TestableRealtimeSseService extends RealtimeSseServiceImpl {
        private final Deque<SseEmitter> queue = new ArrayDeque<>();

        void enqueueEmitter(SseEmitter emitter) {
            queue.addLast(emitter);
        }

        @Override
        protected SseEmitter createEmitter(long timeoutMs) {
            if (!queue.isEmpty()) {
                return queue.removeFirst();
            }
            return new RecordingSseEmitter();
        }
    }

    @Test
    @DisplayName("subscribe đăng ký kết nối và gửi ngay sự kiện CONNECTED")
    void subscribe_registersConnectionAndSendsConnectedEvent() {
        TestableRealtimeSseService service = new TestableRealtimeSseService();
        RecordingSseEmitter emitter = new RecordingSseEmitter();
        service.enqueueEmitter(emitter);

        SseEmitter result = service.subscribe("Admin@PhongTro.com", "ROLE_ADMIN");

        assertSame(emitter, result);
        assertEquals(1, service.getActiveConnectionCount());
        assertEquals(1, emitter.sendCount);
    }

    @Test
    @DisplayName("subscribe tự đóng kết nối cũ nhất khi cùng một user vượt quá 5 tab")
    void subscribe_evictsOldestConnectionWhenExceedingMaxPerUser() {
        TestableRealtimeSseService service = new TestableRealtimeSseService();
        RecordingSseEmitter firstEmitter = new RecordingSseEmitter();
        service.enqueueEmitter(firstEmitter);

        for (int i = 0; i < RealtimeSseServiceImpl.MAX_CONNECTIONS_PER_USER + 1; i++) {
            service.subscribe("tenant@gmail.com", "NGUOI_THUE");
        }

        assertEquals(RealtimeSseServiceImpl.MAX_CONNECTIONS_PER_USER, service.getActiveConnectionCount());
        assertEquals(1, firstEmitter.completeCount);
    }

    @Test
    @DisplayName("publishToUsers chỉ đẩy sự kiện tới đúng email người nhận (không phân biệt hoa thường)")
    void publishToUsers_deliversOnlyToTargetedEmails() {
        TestableRealtimeSseService service = new TestableRealtimeSseService();
        RecordingSseEmitter targetEmitter = new RecordingSseEmitter();
        RecordingSseEmitter otherEmitter = new RecordingSseEmitter();
        service.enqueueEmitter(targetEmitter);
        service.enqueueEmitter(otherEmitter);

        service.subscribe("thuea@gmail.com", "NGUOI_THUE");
        service.subscribe("admin@phongtro.com", "ADMIN");

        service.publishToUsers(List.of("THUEA@GMAIL.COM"), RealtimeEventDto.builder()
                .type("NOTIFICATION")
                .domain("THONG_BAO")
                .title("Hóa đơn mới")
                .build());

        // 1 lần CONNECTED + 1 lần NOTIFICATION
        assertEquals(2, targetEmitter.sendCount);
        // Chỉ 1 lần CONNECTED
        assertEquals(1, otherEmitter.sendCount);
    }

    @Test
    @DisplayName("publishToRoles chỉ đẩy sự kiện tới các vai trò được chỉ định")
    void publishToRoles_deliversOnlyToTargetedRoles() {
        TestableRealtimeSseService service = new TestableRealtimeSseService();
        RecordingSseEmitter adminEmitter = new RecordingSseEmitter();
        RecordingSseEmitter managerEmitter = new RecordingSseEmitter();
        RecordingSseEmitter tenantEmitter = new RecordingSseEmitter();
        service.enqueueEmitter(adminEmitter);
        service.enqueueEmitter(managerEmitter);
        service.enqueueEmitter(tenantEmitter);

        service.subscribe("admin@phongtro.com", "ROLE_ADMIN");
        service.subscribe("quanly@phongtro.com", "QUAN_LY");
        service.subscribe("thuea@gmail.com", "ROLE_NGUOI_THUE");

        service.publishToRoles(List.of("ADMIN", "ROLE_QUAN_LY"), RealtimeEventDto.builder()
                .type("DATA_CHANGED")
                .domain("THANH_TOAN")
                .build());

        assertEquals(2, adminEmitter.sendCount);
        assertEquals(2, managerEmitter.sendCount);
        assertEquals(1, tenantEmitter.sendCount);
    }

    @Test
    @DisplayName("publishToAll tự gỡ emitter lỗi IO mà không làm ảnh hưởng các client khỏe mạnh")
    void publishToAll_removesBrokenEmitterWithoutAffectingHealthyClients() {
        TestableRealtimeSseService service = new TestableRealtimeSseService();
        RecordingSseEmitter brokenEmitter = new RecordingSseEmitter();
        brokenEmitter.failAfterSendCount = 1; // Cho phép gửi CONNECTED (lần 1), lỗi ở lần thứ 2
        RecordingSseEmitter healthyEmitter = new RecordingSseEmitter();

        service.enqueueEmitter(brokenEmitter);
        service.enqueueEmitter(healthyEmitter);

        service.subscribe("broken@gmail.com", "NGUOI_THUE");
        service.subscribe("healthy@gmail.com", "ADMIN");
        assertEquals(2, service.getActiveConnectionCount());

        service.publishToAll(RealtimeEventDto.builder()
                .type("DATA_CHANGED")
                .domain("HOA_DON")
                .action("POST")
                .build());

        assertEquals(1, service.getActiveConnectionCount());
        assertEquals(1, brokenEmitter.completeCount);
        assertEquals(2, healthyEmitter.sendCount);
    }

    @Test
    @DisplayName("publishAfterCommit chạy ngay lập tức khi gọi ngoài transaction")
    void publishAfterCommit_executesImmediatelyOutsideTransaction() {
        RealtimeSseServiceImpl service = new RealtimeSseServiceImpl();
        AtomicBoolean executed = new AtomicBoolean(false);

        service.publishAfterCommit(() -> executed.set(true));

        assertTrue(executed.get());
    }

    @Test
    @DisplayName("disconnectUser gửi FORCE_LOGOUT tới mọi tab của user bị khóa và đóng sạch kết nối")
    void disconnectUser_sendsForceLogoutAndRemovesUserConnections() {
        TestableRealtimeSseService service = new TestableRealtimeSseService();
        RecordingSseEmitter lockedTab1 = new RecordingSseEmitter();
        RecordingSseEmitter lockedTab2 = new RecordingSseEmitter();
        RecordingSseEmitter otherUser = new RecordingSseEmitter();

        service.enqueueEmitter(lockedTab1);
        service.enqueueEmitter(lockedTab2);
        service.enqueueEmitter(otherUser);

        service.subscribe("locked@gmail.com", "NGUOI_THUE");
        service.subscribe("locked@gmail.com", "NGUOI_THUE");
        service.subscribe("active@phongtro.com", "ADMIN");
        assertEquals(3, service.getActiveConnectionCount());

        service.disconnectUser("LOCKED@GMAIL.COM", "Tài khoản đã bị khóa!");

        assertEquals(1, service.getActiveConnectionCount());
        assertEquals(2, lockedTab1.sendCount); // CONNECTED + FORCE_LOGOUT
        assertEquals(1, lockedTab1.completeCount);
        assertEquals(2, lockedTab2.sendCount);
        assertEquals(1, lockedTab2.completeCount);
        assertEquals(1, otherUser.sendCount);
        assertEquals(0, otherUser.completeCount);
    }
}
