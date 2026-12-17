package com.phongtro.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitFilterTest {

    private RateLimitFilter filter;

    @BeforeEach
    void setUp() {
        filter = new RateLimitFilter();
        filter.setEnabled(true);
        filter.clearBuckets();
    }

    @Test
    @DisplayName("Cho phép request trong ngưỡng và gắn đầy đủ X-RateLimit headers")
    void doFilterInternal_allowsRequestsWithinLimitAndSetsHeaders() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
        request.setRemoteAddr("192.168.1.10");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());
        assertNotNull(chain.getRequest());
        assertEquals("15", response.getHeader("X-RateLimit-Limit"));
        assertEquals("14", response.getHeader("X-RateLimit-Remaining"));
    }

    @Test
    @DisplayName("Chặn HTTP 429 sau 5 lần POST /api/auth/forgot-password từ cùng 1 IP")
    void doFilterInternal_blocksForgotPasswordAfter5RequestsWith429() throws Exception {
        for (int i = 0; i < 5; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/auth/forgot-password");
            req.setRemoteAddr("10.0.0.5");
            MockHttpServletResponse res = new MockHttpServletResponse();
            MockFilterChain chain = new MockFilterChain();
            filter.doFilter(req, res, chain);
            assertEquals(200, res.getStatus());
            assertNotNull(chain.getRequest());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/auth/forgot-password");
        blockedReq.setRemoteAddr("10.0.0.5");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        MockFilterChain blockedChain = new MockFilterChain();

        filter.doFilter(blockedReq, blockedRes, blockedChain);

        assertEquals(429, blockedRes.getStatus());
        assertNull(blockedChain.getRequest());
        assertNotNull(blockedRes.getHeader("Retry-After"));
        assertEquals("0", blockedRes.getHeader("X-RateLimit-Remaining"));
        assertTrue(blockedRes.getContentAsString().contains("OTP"));
    }

    @Test
    @DisplayName("Chặn HTTP 429 sau 5 lần POST /api/public/dang-ky-thue từ cùng 1 IP")
    void doFilterInternal_blocksPublicBookingAfter5RequestsWith429() throws Exception {
        for (int i = 0; i < 5; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/public/dang-ky-thue");
            req.addHeader("X-Forwarded-For", "203.0.113.10, 10.0.0.1");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/public/dang-ky-thue");
        blockedReq.addHeader("X-Forwarded-For", "203.0.113.10");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        MockFilterChain blockedChain = new MockFilterChain();

        filter.doFilter(blockedReq, blockedRes, blockedChain);

        assertEquals(429, blockedRes.getStatus());
        assertNull(blockedChain.getRequest());
    }

    @Test
    @DisplayName("Chặn HTTP 429 sau 15 lần POST /api/auth/login trong 1 phút")
    void doFilterInternal_blocksLoginAfter15RequestsWith429() throws Exception {
        for (int i = 0; i < 15; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/auth/login");
            req.setRemoteAddr("172.16.0.99");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/auth/login");
        blockedReq.setRemoteAddr("172.16.0.99");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        MockFilterChain blockedChain = new MockFilterChain();

        filter.doFilter(blockedReq, blockedRes, blockedChain);

        assertEquals(429, blockedRes.getStatus());
        assertNull(blockedChain.getRequest());
    }

    @Test
    @DisplayName("Tách biệt bộ đếm giới hạn theo từng địa chỉ IP khác nhau")
    void doFilterInternal_isolatesLimitsByClientIp() throws Exception {
        for (int i = 0; i < 5; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/auth/forgot-password");
            req.setRemoteAddr("10.1.1.1");
            filter.doFilter(req, new MockHttpServletResponse(), new MockFilterChain());
        }

        MockHttpServletRequest otherIpReq = new MockHttpServletRequest("POST", "/api/auth/forgot-password");
        otherIpReq.setRemoteAddr("10.1.1.2");
        MockHttpServletResponse otherIpRes = new MockHttpServletResponse();
        MockFilterChain otherIpChain = new MockFilterChain();

        filter.doFilter(otherIpReq, otherIpRes, otherIpChain);

        assertEquals(200, otherIpRes.getStatus());
        assertNotNull(otherIpChain.getRequest());
    }

    @Test
    @DisplayName("Không giới hạn các endpoint nghiệp vụ thông thường hoặc request GET")
    void doFilterInternal_ignoresNonRateLimitedEndpoints() throws Exception {
        for (int i = 0; i < 30; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/public/phong");
            req.setRemoteAddr("10.2.2.2");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
            assertNull(res.getHeader("X-RateLimit-Limit"));
        }
    }
}
