package com.phongtro.service;

import com.phongtro.dto.*;

public interface AuthService {
    LoginResponse login(LoginRequest request);
    LoginResponse register(RegisterRequest request);
    LoginResponse getCurrentUserProfile(String email);
    LoginResponse updateProfile(String email, UpdateProfileRequest request);
    void changePassword(String email, ChangePasswordRequest request);
    String sendForgotPasswordOtp(String email);
    void resetPasswordWithOtp(ForgotPasswordResetRequest request);
}
