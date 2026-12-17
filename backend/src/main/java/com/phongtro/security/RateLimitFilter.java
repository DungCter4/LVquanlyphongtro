package com.phongtro.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_BUCKET_ENTRIES = 2000;

    private static final Map<String, Rule> POST_RULES = Map.of(
            "/api/auth/login", new Rule(
                    "LOGIN",
                    15,
                    60_000L,
                    "Bạn thao tác đăng nhập quá nhiều lần. Vui lòng thử lại sau %d giây!"
            ),
            "/api/auth/refresh", new Rule(
                    "REFRESH",
                    30,
                    60_000L,
                    "Bạn làm mới phiên đăng nhập quá nhanh. Vui lòng thử lại sau %d giây!"
            ),
            "/api/auth/forgot-password", new Rule(
                    "FORGOT_OTP",
                    5,
                    600_000L,
                    "Bạn yêu cầu gửi mã OTP quá nhiều lần. Vui lòng thử lại sau %d giây!"
            ),
            "/api/auth/reset-password", new Rule(
                    "RESET_OTP",
                    10,
                    600_000L,
                    "Bạn thử đặt lại mật khẩu quá nhiều lần. Vui lòng thử lại sau %d giây!"
            ),
            "/api/public/dang-ky-thue", new Rule(
                    "PUBLIC_BOOKING",
                    5,
                    600_000L,
                    "Bạn gửi yêu cầu đặt lịch xem phòng quá nhiều lần. Vui lòng thử lại sau %d giây!"
            )
    );

    @Value("${app.rate-limit.enabled:true}")
    private boolean enabled = true;

    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public void clearBuckets() {
        buckets.clear();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        if (!enabled || !"POST".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        Rule rule = POST_RULES.get(request.getRequestURI());
        if (rule == null) {
            filterChain.doFilter(request, response);
            return;
        }

        long now = System.currentTimeMillis();
        String clientIp = extractClientIp(request);
        String bucketKey = rule.key() + ":" + clientIp;

        if (buckets.size() > MAX_BUCKET_ENTRIES) {
            cleanupExpiredBuckets(now);
        }

        Deque<Long> timestamps = buckets.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());
        long retryAfterSeconds = 0L;
        int remaining;
        boolean blocked;

        synchronized (timestamps) {
            long cutoff = now - rule.windowMs();
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= rule.maxRequests()) {
                long oldest = timestamps.peekFirst() != null ? timestamps.peekFirst() : now;
                long waitMs = Math.max(1000L, (oldest + rule.windowMs()) - now);
                retryAfterSeconds = (waitMs + 999L) / 1000L;
                remaining = 0;
                blocked = true;
            } else {
                timestamps.addLast(now);
                remaining = Math.max(0, rule.maxRequests() - timestamps.size());
                blocked = false;
            }
        }

        response.setHeader("X-RateLimit-Limit", String.valueOf(rule.maxRequests()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));

        if (blocked) {
            response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
            response.setStatus(429);
            response.setContentType("application/json;charset=UTF-8");
            String msg = String.format(rule.messageTemplate(), retryAfterSeconds)
                    .replace("\"", "\\\"");
            String json = String.format(
                    "{\"status\":429,\"error\":\"Too Many Requests\",\"message\":\"%s\",\"retryAfterSeconds\":%d}",
                    msg,
                    retryAfterSeconds
            );
            response.getWriter().write(json);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            String first = forwardedFor.split(",")[0].trim();
            if (!first.isEmpty()) {
                return first;
            }
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr != null && !remoteAddr.isBlank()) ? remoteAddr.trim() : "unknown";
    }

    private void cleanupExpiredBuckets(long now) {
        long longestWindowMs = 600_000L;
        buckets.entrySet().removeIf(entry -> {
            Deque<Long> q = entry.getValue();
            synchronized (q) {
                if (q.isEmpty()) {
                    return true;
                }
                Long newest = q.peekLast();
                return newest == null || newest <= now - longestWindowMs;
            }
        });
    }

    private record Rule(String key, int maxRequests, long windowMs, String messageTemplate) {
    }
}
