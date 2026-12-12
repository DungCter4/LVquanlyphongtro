package com.phongtro.service;

import com.phongtro.dto.LoginRequest;
import com.phongtro.dto.LoginResponse;
import com.phongtro.dto.RegisterRequest;

public interface AuthService {
    LoginResponse login(LoginRequest request);
    LoginResponse register(RegisterRequest request);
}
