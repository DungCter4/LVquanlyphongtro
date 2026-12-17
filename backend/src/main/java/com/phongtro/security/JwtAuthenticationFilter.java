package com.phongtro.security;

import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.PhienDangNhap;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.PhienDangNhapRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String LOCKED_ACCOUNT_JSON =
            "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Tài khoản của bạn đã bị khóa hoặc không còn tồn tại. Vui lòng liên hệ Quản trị viên!\"}";

    private static final String REVOKED_SESSION_JSON =
            "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Phiên đăng nhập đã hết hạn hoặc đã bị thu hồi. Vui lòng đăng nhập lại!\"}";

    private static final String EXPIRED_OR_INVALID_TOKEN_JSON =
            "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Access Token đã hết hạn hoặc không hợp lệ.\"}";

    private final JwtUtil jwtUtil;
    private final NguoiDungRepository nguoiDungRepository;

    @Autowired(required = false)
    private PhienDangNhapRepository phienDangNhapRepository;

    public void setPhienDangNhapRepository(PhienDangNhapRepository phienDangNhapRepository) {
        this.phienDangNhapRepository = phienDangNhapRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            if (jwtUtil.validateToken(token)) {
                String email = jwtUtil.extractEmail(token);

                if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                    String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
                    Optional<NguoiDung> userOpt = nguoiDungRepository.findByEmail(normalizedEmail);
                    if (userOpt.isEmpty() && !normalizedEmail.equals(email.trim())) {
                        userOpt = nguoiDungRepository.findByEmail(email.trim());
                    }

                    if (userOpt.isEmpty() || !Boolean.TRUE.equals(userOpt.get().getTrangThai())) {
                        SecurityContextHolder.clearContext();
                        if (!isPublicRequest(request)) {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write(LOCKED_ACCOUNT_JSON);
                            return;
                        }
                        filterChain.doFilter(request, response);
                        return;
                    }

                    if (phienDangNhapRepository != null) {
                        String sid = jwtUtil.extractSessionId(token);
                        if (sid != null && !sid.isBlank()) {
                            Optional<PhienDangNhap> sessionOpt = phienDangNhapRepository.findByMaPhien(sid);
                            boolean invalidSession = sessionOpt.isEmpty()
                                    || Boolean.TRUE.equals(sessionOpt.get().getDaThuHoi())
                                    || (sessionOpt.get().getNgayHetHan() != null
                                            && sessionOpt.get().getNgayHetHan().isBefore(LocalDateTime.now()));
                            if (invalidSession) {
                                SecurityContextHolder.clearContext();
                                if (!isPublicRequest(request)) {
                                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                                    response.setContentType("application/json;charset=UTF-8");
                                    response.getWriter().write(REVOKED_SESSION_JSON);
                                    return;
                                }
                                filterChain.doFilter(request, response);
                                return;
                            }
                        }
                    }

                    NguoiDung user = userOpt.get();
                    String vaiTro = user.getVaiTro() != null
                            ? user.getVaiTro().name()
                            : jwtUtil.extractVaiTro(token);
                    String principalEmail = user.getEmail() != null ? user.getEmail() : email;

                    SimpleGrantedAuthority authority = new SimpleGrantedAuthority("ROLE_" + vaiTro);
                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(principalEmail, null, List.of(authority));
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            } else {
                SecurityContextHolder.clearContext();
                if (!isPublicRequest(request)) {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write(EXPIRED_OR_INVALID_TOKEN_JSON);
                    return;
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean isPublicRequest(HttpServletRequest request) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String uri = request.getRequestURI();
        if (uri == null) {
            return false;
        }
        return uri.startsWith("/api/public/")
                || uri.equals("/api/auth/login")
                || uri.equals("/api/auth/register")
                || uri.equals("/api/auth/refresh")
                || uri.equals("/api/auth/logout")
                || uri.equals("/api/auth/forgot-password")
                || uri.equals("/api/auth/reset-password")
                || uri.startsWith("/api/uploads/")
                || uri.equals("/api/thanh-toan/vnpay-verify")
                || uri.equals("/api/thanh-toan/vnpay-ipn");
    }
}
