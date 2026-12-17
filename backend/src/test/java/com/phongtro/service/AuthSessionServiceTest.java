package com.phongtro.service;

import com.phongtro.dto.ChangePasswordRequest;
import com.phongtro.dto.LoginRequest;
import com.phongtro.dto.LoginResponse;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.PhienDangNhap;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.HopDongNguoiThueRepository;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.repository.PhienDangNhapRepository;
import com.phongtro.security.JwtUtil;
import com.phongtro.service.impl.AuthServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthSessionServiceTest {

    private static final String TEST_SECRET =
            "PhongTroXanhTestJwtSecretKey2026ForUnitTestingAtLeast64CharactersLong!";

    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private NguoiThueRepository nguoiThueRepository;
    @Mock private HopDongRepository hopDongRepository;
    @Mock private HopDongNguoiThueRepository hopDongNguoiThueRepository;
    @Mock private EmailService emailService;
    @Mock private PhienDangNhapRepository phienDangNhapRepository;
    @Mock private RealtimeSseService realtimeSseService;

    private PasswordEncoder passwordEncoder;
    private JwtUtil jwtUtil;
    private AuthServiceImpl authService;
    private NguoiDung adminUser;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtUtil = new JwtUtil(TEST_SECRET, 900_000L, 604_800_000L);
        authService = new AuthServiceImpl(
                nguoiDungRepository,
                nguoiThueRepository,
                hopDongRepository,
                hopDongNguoiThueRepository,
                passwordEncoder,
                jwtUtil,
                emailService
        );
        authService.setPhienDangNhapRepository(phienDangNhapRepository);
        authService.setRealtimeSseService(realtimeSseService);

        adminUser = NguoiDung.builder()
                .id(1L)
                .hoTen("Quản trị viên")
                .email("admin@phongtro.com")
                .matKhau(passwordEncoder.encode("123456"))
                .vaiTro(VaiTro.ADMIN)
                .trangThai(true)
                .build();
    }

    @Test
    @DisplayName("login tạo PhienDangNhap và trả Access Token (15p, có sid) + Refresh Token (7 ngày)")
    void login_createsSessionAndReturnsAccessAndRefreshTokens() {
        when(nguoiDungRepository.findByEmail("admin@phongtro.com")).thenReturn(Optional.of(adminUser));
        when(phienDangNhapRepository.save(any(PhienDangNhap.class))).thenAnswer(inv -> {
            PhienDangNhap s = inv.getArgument(0);
            s.setId(10L);
            return s;
        });

        LoginRequest request = new LoginRequest("admin@phongtro.com", "123456", true);
        LoginResponse response = authService.login(
                request,
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
                "127.0.0.1"
        );

        assertNotNull(response.getToken());
        assertNotNull(response.getRefreshToken());
        assertNotNull(response.getSessionId());
        assertEquals(900L, response.getExpiresInSeconds());
        assertEquals(604_800L, response.getRefreshExpiresInSeconds());
        assertTrue(Boolean.TRUE.equals(response.getGhiNho()));
        assertEquals(response.getSessionId(), jwtUtil.extractSessionId(response.getToken()));

        ArgumentCaptor<PhienDangNhap> captor = ArgumentCaptor.forClass(PhienDangNhap.class);
        verify(phienDangNhapRepository).save(captor.capture());
        PhienDangNhap savedSession = captor.getValue();
        assertEquals("Chrome (Windows)", savedSession.getThietBi());
        assertEquals("127.0.0.1", savedSession.getDiaChiIp());
        assertFalse(Boolean.TRUE.equals(savedSession.getDaThuHoi()));
        assertNotEquals(response.getRefreshToken(), savedSession.getRefreshTokenHash());
        assertEquals(64, savedSession.getRefreshTokenHash().length());
    }

    @Test
    @DisplayName("refreshAccessToken xoay vòng Refresh Token mới (Rotation) và cấp Access Token mới cùng sid")
    void refreshAccessToken_rotatesRefreshTokenAndIssuesNewAccessToken() {
        PhienDangNhap activeSession = PhienDangNhap.builder()
                .id(11L)
                .maPhien("sid-abc-123")
                .nguoiDung(adminUser)
                .refreshTokenHash("old-hash")
                .thietBi("Chrome (Windows)")
                .diaChiIp("127.0.0.1")
                .ghiNho(false)
                .ngayTao(LocalDateTime.now().minusMinutes(16))
                .lanDungCuoi(LocalDateTime.now().minusMinutes(16))
                .ngayHetHan(LocalDateTime.now().plusDays(7))
                .daThuHoi(false)
                .build();

        when(phienDangNhapRepository.findByRefreshTokenHash(anyString())).thenReturn(Optional.of(activeSession));
        when(phienDangNhapRepository.save(any(PhienDangNhap.class))).thenAnswer(inv -> inv.getArgument(0));

        String oldRawToken = "raw-refresh-token-value";
        LoginResponse refreshed = authService.refreshAccessToken(oldRawToken, "Chrome", "127.0.0.1");

        assertNotNull(refreshed.getToken());
        assertNotNull(refreshed.getRefreshToken());
        assertNotEquals(oldRawToken, refreshed.getRefreshToken());
        assertEquals("sid-abc-123", refreshed.getSessionId());
        assertEquals("sid-abc-123", jwtUtil.extractSessionId(refreshed.getToken()));
        assertNotEquals("old-hash", activeSession.getRefreshTokenHash());
    }

    @Test
    @DisplayName("refreshAccessToken từ chối 401 với phiên đã bị thu hồi hoặc Refresh Token cũ")
    void refreshAccessToken_rejectsRevokedOrReusedOldRefreshToken() {
        PhienDangNhap revokedSession = PhienDangNhap.builder()
                .id(12L)
                .maPhien("sid-revoked")
                .nguoiDung(adminUser)
                .refreshTokenHash("revoked-hash")
                .ngayTao(LocalDateTime.now().minusHours(1))
                .lanDungCuoi(LocalDateTime.now().minusHours(1))
                .ngayHetHan(LocalDateTime.now().plusDays(6))
                .daThuHoi(true)
                .ngayThuHoi(LocalDateTime.now().minusMinutes(5))
                .build();

        when(phienDangNhapRepository.findByRefreshTokenHash(anyString())).thenReturn(Optional.of(revokedSession));

        BusinessException ex = assertThrows(
                BusinessException.class,
                () -> authService.refreshAccessToken("old-or-revoked-token", "Chrome", "127.0.0.1")
        );
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    @Test
    @DisplayName("logout đánh dấu thu hồi daThuHoi=true trong cơ sở dữ liệu")
    void logout_revokesSessionInDatabase() {
        PhienDangNhap activeSession = PhienDangNhap.builder()
                .id(13L)
                .maPhien("sid-logout")
                .nguoiDung(adminUser)
                .refreshTokenHash("some-hash")
                .ngayTao(LocalDateTime.now())
                .lanDungCuoi(LocalDateTime.now())
                .ngayHetHan(LocalDateTime.now().plusDays(7))
                .daThuHoi(false)
                .build();

        when(phienDangNhapRepository.findByRefreshTokenHash(anyString())).thenReturn(Optional.of(activeSession));

        authService.logout("my-raw-refresh-token", "sid-logout", "admin@phongtro.com");

        assertTrue(Boolean.TRUE.equals(activeSession.getDaThuHoi()));
        assertNotNull(activeSession.getNgayThuHoi());
        verify(phienDangNhapRepository).save(activeSession);
    }

    @Test
    @DisplayName("logoutAllSessions thu hồi toàn bộ phiên và gửi FORCE_LOGOUT qua SSE")
    void logoutAllSessions_revokesAllActiveSessionsAndDisconnectsSse() {
        PhienDangNhap s1 = PhienDangNhap.builder().id(1L).maPhien("s1").daThuHoi(false).build();
        PhienDangNhap s2 = PhienDangNhap.builder().id(2L).maPhien("s2").daThuHoi(false).build();

        when(nguoiDungRepository.findByEmail("admin@phongtro.com")).thenReturn(Optional.of(adminUser));
        when(phienDangNhapRepository.findByNguoiDungIdAndDaThuHoiFalse(1L)).thenReturn(List.of(s1, s2));
        doAnswer(inv -> {
            inv.<Runnable>getArgument(0).run();
            return null;
        }).when(realtimeSseService).publishAfterCommit(any(Runnable.class));

        authService.logoutAllSessions("admin@phongtro.com");

        assertTrue(Boolean.TRUE.equals(s1.getDaThuHoi()));
        assertTrue(Boolean.TRUE.equals(s2.getDaThuHoi()));
        verify(phienDangNhapRepository).saveAll(List.of(s1, s2));
        verify(realtimeSseService).disconnectUser(eq("admin@phongtro.com"), anyString());
    }

    @Test
    @DisplayName("changePassword tự động thu hồi toàn bộ phiên đăng nhập hiện có")
    void changePassword_revokesExistingSessions() {
        PhienDangNhap oldSession = PhienDangNhap.builder().id(20L).maPhien("s-old").daThuHoi(false).build();
        when(nguoiDungRepository.findByEmail("admin@phongtro.com")).thenReturn(Optional.of(adminUser));
        when(phienDangNhapRepository.findByNguoiDungIdAndDaThuHoiFalse(1L)).thenReturn(List.of(oldSession));

        ChangePasswordRequest req = new ChangePasswordRequest("123456", "654321");
        authService.changePassword("admin@phongtro.com", req);

        assertTrue(Boolean.TRUE.equals(oldSession.getDaThuHoi()));
        verify(phienDangNhapRepository).saveAll(List.of(oldSession));
    }
}
