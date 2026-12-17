import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Spin } from 'antd';
import { VaiTro } from '../types';
import { UserAccount } from '../api/mockData';
import { authApi, BackendLoginResponse } from '../api/services';
import {
  clearAuthSession,
  extractApiErrorMessage,
  getStoredAccessToken,
  getStoredRefreshToken,
  getStoredSessionId,
  getStoredUserRaw,
  isRememberedSession,
  migrateLegacyAuthStorage,
  refreshAccessTokenSingleFlight,
  RefreshedSessionPayload,
  saveAuthSession,
} from '../api/axiosClient';

export interface AuthActionResult {
  success: boolean;
  message?: string;
}

interface AuthContextType {
  user: UserAccount | null;
  token: string | null;
  role: VaiTro | null;
  isAuthenticated: boolean;
  login: (email: string, matKhau: string, ghiNho?: boolean) => Promise<AuthActionResult>;
  quickLoginAsRole: (targetRole: VaiTro) => Promise<AuthActionResult>;
  updateCurrentUser: (res: BackendLoginResponse) => void;
  logout: () => void;
  logoutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_ACCOUNTS_BY_ROLE: Record<VaiTro, { email: string; matKhau: string }> = {
  [VaiTro.ADMIN]: { email: 'admin@phongtro.com', matKhau: '123456' },
  [VaiTro.QUAN_LY]: { email: 'quanly@phongtro.com', matKhau: '123456' },
  [VaiTro.NHAN_VIEN]: { email: 'nhanvien@phongtro.com', matKhau: '123456' },
  [VaiTro.NGUOI_THUE]: { email: 'thuea@gmail.com', matKhau: '123456' },
};

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
}

migrateLegacyAuthStorage();

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    const savedToken = getStoredAccessToken();
    if (!savedToken || isJwtExpired(savedToken)) {
      if (!getStoredRefreshToken()) {
        clearAuthSession();
      }
      return null;
    }
    return savedToken;
  });

  const [user, setUser] = useState<UserAccount | null>(() => {
    const savedToken = getStoredAccessToken();
    const savedUser = getStoredUserRaw();
    if (savedToken && savedUser && !isJwtExpired(savedToken)) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [initializing, setInitializing] = useState<boolean>(() => {
    const savedToken = getStoredAccessToken();
    const refreshToken = getStoredRefreshToken();
    return Boolean(refreshToken && (!savedToken || isJwtExpired(savedToken)));
  });

  useEffect(() => {
    let active = true;
    if (initializing) {
      refreshAccessTokenSingleFlight()
        .then((refreshed) => {
          if (!active) return;
          if (refreshed?.token) {
            const account = authApi.toUserAccount(refreshed as unknown as BackendLoginResponse);
            setToken(refreshed.token);
            setUser(account);
          } else {
            setToken(null);
            setUser(null);
          }
        })
        .finally(() => {
          if (active) setInitializing(false);
        });
    }
    return () => {
      active = false;
    };
  }, [initializing]);

  useEffect(() => {
    const handleTokenRefreshed = (evt: Event) => {
      const customEvt = evt as CustomEvent<RefreshedSessionPayload>;
      const data = customEvt.detail;
      if (data?.token) {
        const account = authApi.toUserAccount(data as unknown as BackendLoginResponse);
        setToken(data.token);
        setUser(account);
      }
    };

    const handleAuthExpired = () => {
      setToken(null);
      setUser(null);
    };

    window.addEventListener('phongtro:token-refreshed', handleTokenRefreshed);
    window.addEventListener('phongtro:auth-expired', handleAuthExpired);
    return () => {
      window.removeEventListener('phongtro:token-refreshed', handleTokenRefreshed);
      window.removeEventListener('phongtro:auth-expired', handleAuthExpired);
    };
  }, []);

  const login = async (email: string, matKhau: string, ghiNho = false): Promise<AuthActionResult> => {
    try {
      const response = await authApi.login(email.trim(), matKhau, ghiNho);
      const userAccount = authApi.toUserAccount(response);

      saveAuthSession({
        token: response.token,
        refreshToken: response.refreshToken,
        sessionId: response.sessionId,
        userJson: JSON.stringify(userAccount),
        rememberMe: Boolean(ghiNho),
      });
      setToken(response.token);
      setUser(userAccount);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: extractApiErrorMessage(error, 'Email hoặc mật khẩu không chính xác!'),
      };
    }
  };

  const quickLoginAsRole = async (targetRole: VaiTro): Promise<AuthActionResult> => {
    const cred = DEMO_ACCOUNTS_BY_ROLE[targetRole] || DEMO_ACCOUNTS_BY_ROLE[VaiTro.QUAN_LY];
    return login(cred.email, cred.matKhau, false);
  };

  const updateCurrentUser = (res: BackendLoginResponse) => {
    const userAccount = authApi.toUserAccount(res);
    saveAuthSession({
      token: res.token,
      refreshToken: res.refreshToken || getStoredRefreshToken() || undefined,
      sessionId: res.sessionId || getStoredSessionId() || undefined,
      userJson: JSON.stringify(userAccount),
      rememberMe: isRememberedSession(),
    });
    setToken(res.token);
    setUser(userAccount);
  };

  const logout = useCallback(() => {
    const refreshToken = getStoredRefreshToken();
    const accessToken = getStoredAccessToken();
    if (refreshToken || accessToken) {
      void authApi.logout(refreshToken).catch(() => {
        // Bỏ qua lỗi mạng khi dọn phiên phía client
      });
    }
    clearAuthSession();
    setToken(null);
    setUser(null);
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll();
    } finally {
      clearAuthSession();
      setToken(null);
      setUser(null);
    }
  }, []);

  if (initializing) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f1f5f9',
        }}
      >
        <Spin size="large" tip="Đang khôi phục phiên đăng nhập..." />
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user ? user.vaiTro : null,
        isAuthenticated: !!user && !!token,
        login,
        quickLoginAsRole,
        updateCurrentUser,
        logout,
        logoutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
