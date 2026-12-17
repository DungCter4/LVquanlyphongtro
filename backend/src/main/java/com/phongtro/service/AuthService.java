package com.phongtro.service;

import com.phongtro.dto.*;

import java.util.List;

public interface AuthService {
    LoginResponse login(LoginRequest request);
    LoginResponse login(LoginRequest request, String userAgent, String clientIp);
    LoginResponse register(RegisterRequest request);
    LoginResponse refreshAccessToken(String refreshToken, String userAgent, String clientIp);
    void logout(String refreshToken, String sessionId, String email);
    void logoutAllSessions(String email);
    List<PhienDangNhapResponse> getMySessions(String email, String currentSessionId);
    void revokeSession(Long sessionRecordId, String email);
    LoginResponse getCurrentUserProfile(String email);
    LoginResponse updateProfile(String email, UpdateProfileRequest request);
    void changePassword(String email, ChangePasswordRequest request);
    String sendForgotPasswordOtp(String email);
    void resetPasswordWithOtp(ForgotPasswordResetRequest request);
}
