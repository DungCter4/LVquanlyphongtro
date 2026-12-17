package com.phongtro.config;

import com.phongtro.dto.RealtimeEventDto;
import com.phongtro.service.RealtimeSseService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Collection;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RealtimeMutationInterceptorTest {

    @Mock
    private RealtimeSseService realtimeSseService;

    @InjectMocks
    private RealtimeMutationInterceptor interceptor;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void authenticateAs(String email, String role) {
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                email,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("POST /api/hoa-don thành công phát DATA_CHANGED với domain HOA_DON")
    void afterCompletion_publishesDataChangedOnSuccessfulPostInvoice() {
        authenticateAs("quanly@phongtro.com", "QUAN_LY");
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/hoa-don");
        MockHttpServletResponse response = new MockHttpServletResponse();
        response.setStatus(201);

        interceptor.afterCompletion(request, response, new Object(), null);

        ArgumentCaptor<RealtimeEventDto> captor = ArgumentCaptor.forClass(RealtimeEventDto.class);
        verify(realtimeSseService, times(1)).publishToAll(captor.capture());

        RealtimeEventDto event = captor.getValue();
        assertEquals("DATA_CHANGED", event.getType());
        assertEquals("HOA_DON", event.getDomain());
        assertEquals("POST", event.getAction());
        assertEquals("quanly@phongtro.com", event.getActorEmail());
    }

    @Test
    @DisplayName("GET /api/thanh-toan/vnpay-verify thành công phát DATA_CHANGED action VNPAY_CALLBACK")
    void afterCompletion_publishesDataChangedOnVnpayVerifyGetCallback() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/thanh-toan/vnpay-verify");
        MockHttpServletResponse response = new MockHttpServletResponse();
        response.setStatus(200);

        interceptor.afterCompletion(request, response, new Object(), null);

        ArgumentCaptor<RealtimeEventDto> captor = ArgumentCaptor.forClass(RealtimeEventDto.class);
        verify(realtimeSseService, times(1)).publishToAll(captor.capture());

        RealtimeEventDto event = captor.getValue();
        assertEquals("DATA_CHANGED", event.getType());
        assertEquals("THANH_TOAN", event.getDomain());
        assertEquals("VNPAY_CALLBACK", event.getAction());
    }

    @Test
    @DisplayName("Bỏ qua các request GET đọc dữ liệu thông thường")
    void afterCompletion_ignoresNormalGetRequests() {
        authenticateAs("admin@phongtro.com", "ADMIN");
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/hoa-don");
        MockHttpServletResponse response = new MockHttpServletResponse();
        response.setStatus(200);

        interceptor.afterCompletion(request, response, new Object(), null);

        verifyNoInteractions(realtimeSseService);
    }

    @Test
    @DisplayName("Bỏ qua khi response lỗi 4xx/5xx hoặc có exception")
    void afterCompletion_ignoresErrorResponsesAndExceptions() {
        authenticateAs("admin@phongtro.com", "ADMIN");

        MockHttpServletRequest request1 = new MockHttpServletRequest("POST", "/api/phong");
        MockHttpServletResponse response1 = new MockHttpServletResponse();
        response1.setStatus(400);
        interceptor.afterCompletion(request1, response1, new Object(), null);

        MockHttpServletRequest request2 = new MockHttpServletRequest("DELETE", "/api/phong/1");
        MockHttpServletResponse response2 = new MockHttpServletResponse();
        response2.setStatus(200);
        interceptor.afterCompletion(request2, response2, new Object(), new RuntimeException("DB fail"));

        verifyNoInteractions(realtimeSseService);
    }

    @Test
    @DisplayName("Bỏ qua endpoint đăng nhập /api/auth/login")
    void afterCompletion_ignoresAuthLoginEndpoint() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
        MockHttpServletResponse response = new MockHttpServletResponse();
        response.setStatus(200);

        interceptor.afterCompletion(request, response, new Object(), null);

        verifyNoInteractions(realtimeSseService);
    }

    @Test
    @DisplayName("PATCH /api/thong-bao/* chỉ phát đồng bộ riêng tới chính người dùng thao tác")
    @SuppressWarnings("unchecked")
    void afterCompletion_routesThongBaoPatchOnlyToActorUser() {
        authenticateAs("thuea@gmail.com", "NGUOI_THUE");
        MockHttpServletRequest request = new MockHttpServletRequest("PATCH", "/api/thong-bao/15/da-doc");
        MockHttpServletResponse response = new MockHttpServletResponse();
        response.setStatus(204);

        interceptor.afterCompletion(request, response, new Object(), null);

        ArgumentCaptor<Collection<String>> emailsCaptor = ArgumentCaptor.forClass(Collection.class);
        ArgumentCaptor<RealtimeEventDto> eventCaptor = ArgumentCaptor.forClass(RealtimeEventDto.class);
        verify(realtimeSseService, times(1)).publishToUsers(emailsCaptor.capture(), eventCaptor.capture());
        verify(realtimeSseService, never()).publishToAll(any());

        assertTrue(emailsCaptor.getValue().contains("thuea@gmail.com"));
        assertEquals("THONG_BAO", eventCaptor.getValue().getDomain());
        assertEquals("PATCH", eventCaptor.getValue().getAction());
    }

    @Test
    @DisplayName("Ánh xạ chuẩn các route thực tế /api/sua-chua và /api/dien-nuoc sang domain realtime")
    void afterCompletion_mapsSuaChuaAndDienNuocRealRoutes() {
        authenticateAs("nhanvien@phongtro.com", "NHAN_VIEN");

        MockHttpServletRequest repairReq = new MockHttpServletRequest("POST", "/api/sua-chua");
        MockHttpServletResponse repairRes = new MockHttpServletResponse();
        repairRes.setStatus(201);
        interceptor.afterCompletion(repairReq, repairRes, new Object(), null);

        MockHttpServletRequest meterReq = new MockHttpServletRequest("POST", "/api/dien-nuoc");
        MockHttpServletResponse meterRes = new MockHttpServletResponse();
        meterRes.setStatus(201);
        interceptor.afterCompletion(meterReq, meterRes, new Object(), null);

        ArgumentCaptor<RealtimeEventDto> captor = ArgumentCaptor.forClass(RealtimeEventDto.class);
        verify(realtimeSseService, times(2)).publishToAll(captor.capture());

        List<RealtimeEventDto> captured = captor.getAllValues();
        assertEquals("SUA_CHUA", captured.get(0).getDomain());
        assertEquals("CHI_SO_DIEN_NUOC", captured.get(1).getDomain());
    }
}
