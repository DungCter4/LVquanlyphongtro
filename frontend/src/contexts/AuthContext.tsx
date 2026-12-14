import React, { createContext, useContext, useState } from 'react';
import { VaiTro } from '../types';
import { UserAccount } from '../api/mockData';
import { authApi, BackendLoginResponse } from '../api/services';
import {
  extractApiErrorMessage,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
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
  login: (email: string, matKhau: string) => Promise<AuthActionResult>;
  quickLoginAsRole: (targetRole: VaiTro) => Promise<AuthActionResult>;
  updateCurrentUser: (res: BackendLoginResponse) => void;
  logout: () => void;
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken || isJwtExpired(savedToken)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
    return savedToken;
  });

  const [user, setUser] = useState<UserAccount | null>(() => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    const savedUser = localStorage.getItem(USER_STORAGE_KEY);
    if (savedToken && savedUser && !isJwtExpired(savedToken)) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }
    return null;
  });

  const login = async (email: string, matKhau: string): Promise<AuthActionResult> => {
    try {
      const response = await authApi.login(email.trim(), matKhau);
      const userAccount = authApi.toUserAccount(response);

      localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userAccount));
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
    return login(cred.email, cred.matKhau);
  };

  const updateCurrentUser = (res: BackendLoginResponse) => {
    const userAccount = authApi.toUserAccount(res);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userAccount));
    setToken(res.token);
    setUser(userAccount);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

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
