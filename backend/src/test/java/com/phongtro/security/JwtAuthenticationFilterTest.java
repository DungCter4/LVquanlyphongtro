package com.phongtro.security;

import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.PhienDangNhap;
import com.phongtro.enums.VaiTro;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.PhienDangNhapRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    private static final String TEST_SECRET =
            "PhongTroXanhTestJwtSecretKey2026ForUnitTestingAtLeast64CharactersLong!";

    @Mock
    private NguoiDungRepository nguoiDungRepository;

    @Mock
    private PhienDangNhapRepository phienDangNhapRepository;

    private JwtUtil jwtUtil;
    private JwtAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        jwtUtil = new JwtUtil(TEST_SECRET, 86_400_000L);
        filter = new JwtAuthenticationFilter(jwtUtil, nguoiDungRepository);
        filter.setPhienDangNhapRepository(phienDangNhapRepository);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Tài khoản đang hoạt động được xác thực và lấy vai trò mới nhất từ DB")
    void doFilterInternal_authenticatesActiveUserWithLatestDbRole() throws Exception {
        NguoiDung tokenUser = NguoiDung.builder()
                .id(2L)
                .hoTen("Nhân viên A")
                .email("nhanvien@phongtro.com")
                .vaiTro(VaiTro.NHAN_VIEN)
                .trangThai(true)
                .build();
        String token = jwtUtil.generateToken(tokenUser);

        NguoiDung latestDbUser = NguoiDung.builder()
                .id(2L)
                .hoTen("Nhân viên A")
                .email("nhanvien@phongtro.com")
                .vaiTro(VaiTro.QUAN_LY)
                .trangThai(true)
                .build();
        when(nguoiDungRepository.findByEmail("nhanvien@phongtro.com")).thenReturn(Optional.of(latestDbUser));

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/phong");
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());
        assertNotNull(chain.getRequest());
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        assertNotNull(auth);
        assertEquals("nhanvien@phongtro.com", auth.getName());
        assertTrue(auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_QUAN_LY".equals(a.getAuthority())));
    }

    @Test
    @DisplayName("Tài khoản vừa bị khóa (trangThai=false) bị chặn 401 ngay lập tức dù JWT còn hạn")
    void doFilterInternal_rejectsLockedUserWith401Immediately() throws Exception {
        NguoiDung lockedUser = NguoiDung.builder()
                .id(3L)
                .hoTen("Khách thuê A")
                .email("thuea@gmail.com")
                .vaiTro(VaiTro.NGUOI_THUE)
                .trangThai(false)
                .build();
        String token = jwtUtil.generateToken(lockedUser);
        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(lockedUser));

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/hoa-don");
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        assertNull(chain.getRequest());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertTrue(response.getContentAsString().contains("bị khóa"));
    }

    @Test
    @DisplayName("Tài khoản đã bị xóa khỏi DB bị chặn 401 ngay lập tức dù JWT còn hạn")
    void doFilterInternal_rejectsDeletedUserWith401Immediately() throws Exception {
        NguoiDung deletedUser = NguoiDung.builder()
                .id(99L)
                .hoTen("Đã xóa")
                .email("deleted@gmail.com")
                .vaiTro(VaiTro.NGUOI_THUE)
                .trangThai(true)
                .build();
        String token = jwtUtil.generateToken(deletedUser);
        when(nguoiDungRepository.findByEmail("deleted@gmail.com")).thenReturn(Optional.empty());

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/hop-dong");
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        assertNull(chain.getRequest());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    @DisplayName("Endpoint công khai vẫn cho đi qua nếu trình duyệt còn gửi kèm JWT cũ của tài khoản bị khóa")
    void doFilterInternal_allowsPublicEndpointEvenWithLockedToken() throws Exception {
        NguoiDung lockedUser = NguoiDung.builder()
                .id(4L)
                .hoTen("Khách cũ")
                .email("old@gmail.com")
                .vaiTro(VaiTro.NGUOI_THUE)
                .trangThai(false)
                .build();
        String token = jwtUtil.generateToken(lockedUser);
        when(nguoiDungRepository.findByEmail("old@gmail.com")).thenReturn(Optional.of(lockedUser));

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/public/phong");
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());
        assertNotNull(chain.getRequest());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    @DisplayName("Access Token mang sid của phiên đã thu hồi bị chặn 401 ngay lập tức")
    void doFilterInternal_rejectsRevokedSessionIdWith401Immediately() throws Exception {
        NguoiDung activeUser = NguoiDung.builder()
                .id(5L)
                .hoTen("Quản lý")
                .email("quanly@phongtro.com")
                .vaiTro(VaiTro.QUAN_LY)
                .trangThai(true)
                .build();
        String token = jwtUtil.generateToken(activeUser, "sid-revoked-001");

        PhienDangNhap revokedSession = PhienDangNhap.builder()
                .id(1L)
                .maPhien("sid-revoked-001")
                .nguoiDung(activeUser)
                .ngayHetHan(LocalDateTime.now().plusDays(1))
                .daThuHoi(true)
                .build();

        when(nguoiDungRepository.findByEmail("quanly@phongtro.com")).thenReturn(Optional.of(activeUser));
        when(phienDangNhapRepository.findByMaPhien("sid-revoked-001")).thenReturn(Optional.of(revokedSession));

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/hoa-don");
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        assertNull(chain.getRequest());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertTrue(response.getContentAsString().contains("thu hồi"));
    }

    @Test
    @DisplayName("Access Token hết hạn trả về 401 (không rơi xuống 403 Access Denied) trên endpoint bảo vệ")
    void doFilterInternal_rejectsExpiredTokenWith401OnProtectedEndpoint() throws Exception {
        JwtUtil expiredJwtUtil = new JwtUtil(TEST_SECRET, -1000L);
        NguoiDung user = NguoiDung.builder()
                .id(1L)
                .hoTen("Admin")
                .email("admin@phongtro.com")
                .vaiTro(VaiTro.ADMIN)
                .trangThai(true)
                .build();
        String expiredToken = expiredJwtUtil.generateToken(user);

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/nguoi-dung");
        request.addHeader("Authorization", "Bearer " + expiredToken);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        assertNull(chain.getRequest());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertTrue(response.getContentAsString().contains("hết hạn"));
    }

    @Test
    @DisplayName("Endpoint công khai vẫn đi qua được ngay cả khi trình duyệt gửi kèm Access Token hết hạn")
    void doFilterInternal_allowsPublicEndpointEvenWithExpiredToken() throws Exception {
        JwtUtil expiredJwtUtil = new JwtUtil(TEST_SECRET, -1000L);
        NguoiDung user = NguoiDung.builder()
                .id(1L)
                .hoTen("Admin")
                .email("admin@phongtro.com")
                .vaiTro(VaiTro.ADMIN)
                .trangThai(true)
                .build();
        String expiredToken = expiredJwtUtil.generateToken(user);

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/public/phong");
        request.addHeader("Authorization", "Bearer " + expiredToken);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());
        assertNotNull(chain.getRequest());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }
}
