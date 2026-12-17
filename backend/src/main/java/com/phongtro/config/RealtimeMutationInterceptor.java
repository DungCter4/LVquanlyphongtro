package com.phongtro.config;

import com.phongtro.dto.RealtimeEventDto;
import com.phongtro.service.RealtimeSseService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class RealtimeMutationInterceptor implements HandlerInterceptor {

    private static final Set<String> MUTATION_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final RealtimeSseService realtimeSseService;

    @Override
    public void afterCompletion(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler,
            Exception ex) {
        if (ex != null || response == null) {
            return;
        }
        int status = response.getStatus();
        if (status < 200 || status >= 300) {
            return;
        }

        String uri = request.getRequestURI();
        String method = request.getMethod();
        if (uri == null || method == null || !uri.startsWith("/api/")) {
            return;
        }
        if (uri.startsWith("/api/realtime")
                || uri.equals("/api/auth/login")
                || uri.equals("/api/auth/refresh")
                || uri.equals("/api/auth/logout")
                || uri.equals("/api/auth/forgot-password")
                || uri.equals("/api/auth/reset-password")
                || uri.startsWith("/api/uploads")) {
            return;
        }

        boolean isVnpayCallback = "GET".equalsIgnoreCase(method)
                && ("/api/thanh-toan/vnpay-verify".equals(uri) || "/api/thanh-toan/vnpay-ipn".equals(uri));
        boolean isMutation = MUTATION_METHODS.contains(method.toUpperCase());

        if (!isMutation && !isVnpayCallback) {
            return;
        }

        String domain = resolveDomain(uri);
        if (domain == null) {
            return;
        }

        String action = isVnpayCallback ? "VNPAY_CALLBACK" : method.toUpperCase();
        String actorEmail = resolveActorEmail();

        RealtimeEventDto event = RealtimeEventDto.builder()
                .type("DATA_CHANGED")
                .domain(domain)
                .action(action)
                .actorEmail(actorEmail)
                .build();

        if ("THONG_BAO".equals(domain) && actorEmail != null) {
            realtimeSseService.publishToUsers(List.of(actorEmail), event);
        } else {
            realtimeSseService.publishToAll(event);
        }
    }

    private String resolveDomain(String uri) {
        if (uri.startsWith("/api/hoa-don")) return "HOA_DON";
        if (uri.startsWith("/api/thanh-toan")) return "THANH_TOAN";
        if (uri.startsWith("/api/hop-dong")) return "HOP_DONG";
        if (uri.startsWith("/api/phong")) return "PHONG";
        if (uri.startsWith("/api/khu-nha")) return "KHU_NHA";
        if (uri.startsWith("/api/nguoi-thue")) return "NGUOI_THUE";
        if (uri.startsWith("/api/dien-nuoc") || uri.startsWith("/api/chi-so-dien-nuoc")) return "CHI_SO_DIEN_NUOC";
        if (uri.startsWith("/api/dich-vu")) return "DICH_VU";
        if (uri.startsWith("/api/sua-chua") || uri.startsWith("/api/yeu-cau-sua-chua")) return "SUA_CHUA";
        if (uri.startsWith("/api/dang-ky-thue") || uri.startsWith("/api/public/dang-ky-thue")) return "DANG_KY_THUE";
        if (uri.startsWith("/api/nguoi-dung")) return "NGUOI_DUNG";
        if (uri.startsWith("/api/thong-bao")) return "THONG_BAO";
        if (uri.startsWith("/api/dashboard")) return "AUTOMATION";
        if (uri.equals("/api/auth/register")
                || uri.equals("/api/auth/profile")
                || uri.equals("/api/auth/change-password")) {
            return "NGUOI_DUNG";
        }
        return null;
    }

    private String resolveActorEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }
        String name = auth.getName();
        return (name != null && !name.isBlank() && !"anonymousUser".equalsIgnoreCase(name)) ? name : null;
    }
}
