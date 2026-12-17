import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const TOKEN_STORAGE_KEY = 'phongtro_jwt_token';
export const REFRESH_TOKEN_STORAGE_KEY = 'phongtro_refresh_token';
export const SESSION_ID_STORAGE_KEY = 'phongtro_session_id';
export const USER_STORAGE_KEY = 'phongtro_current_user';
export const REMEMBER_ME_STORAGE_KEY = 'phongtro_remember_me';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const ALL_AUTH_KEYS = [
  TOKEN_STORAGE_KEY,
  REFRESH_TOKEN_STORAGE_KEY,
  SESSION_ID_STORAGE_KEY,
  USER_STORAGE_KEY,
  REMEMBER_ME_STORAGE_KEY,
];

export interface RefreshedSessionPayload {
  token: string;
  refreshToken?: string;
  sessionId?: string;
  expiresInSeconds?: number;
  refreshExpiresInSeconds?: number;
  ghiNho?: boolean;
  tokenType?: string;
  id: number;
  email: string;
  hoTen: string;
  vaiTro: string;
  soDienThoai?: string;
  nguoiThueId?: number;
  phongId?: number;
  maPhong?: string;
  laNguoiDaiDien?: boolean;
}

export function migrateLegacyAuthStorage(): void {
  const legacyToken = localStorage.getItem(TOKEN_STORAGE_KEY);
  const remembered = localStorage.getItem(REMEMBER_ME_STORAGE_KEY) === 'true';
  const hasRefresh = Boolean(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY));
  if (legacyToken && (!remembered || !hasRefresh)) {
    ALL_AUTH_KEYS.forEach((k) => localStorage.removeItem(k));
  }
}

function getActiveStorage(): Storage | null {
  if (sessionStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)) {
    return sessionStorage;
  }
  if (
    localStorage.getItem(REMEMBER_ME_STORAGE_KEY) === 'true' &&
    (localStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY))
  ) {
    return localStorage;
  }
  return null;
}

export function isRememberedSession(): boolean {
  if (sessionStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)) {
    return false;
  }
  return localStorage.getItem(REMEMBER_ME_STORAGE_KEY) === 'true';
}

export function getStoredAccessToken(): string | null {
  return getActiveStorage()?.getItem(TOKEN_STORAGE_KEY) || null;
}

export function getStoredRefreshToken(): string | null {
  return getActiveStorage()?.getItem(REFRESH_TOKEN_STORAGE_KEY) || null;
}

export function getStoredSessionId(): string | null {
  return getActiveStorage()?.getItem(SESSION_ID_STORAGE_KEY) || null;
}

export function getStoredUserRaw(): string | null {
  return getActiveStorage()?.getItem(USER_STORAGE_KEY) || null;
}

export function saveAuthSession(data: {
  token: string;
  refreshToken?: string;
  sessionId?: string;
  userJson: string;
  rememberMe: boolean;
}): void {
  const target = data.rememberMe ? localStorage : sessionStorage;
  const other = data.rememberMe ? sessionStorage : localStorage;

  ALL_AUTH_KEYS.forEach((k) => other.removeItem(k));

  target.setItem(TOKEN_STORAGE_KEY, data.token);
  target.setItem(USER_STORAGE_KEY, data.userJson);
  target.setItem(REMEMBER_ME_STORAGE_KEY, data.rememberMe ? 'true' : 'false');

  if (data.refreshToken) {
    target.setItem(REFRESH_TOKEN_STORAGE_KEY, data.refreshToken);
  }
  if (data.sessionId) {
    target.setItem(SESSION_ID_STORAGE_KEY, data.sessionId);
  }
}

export function clearAuthSession(): void {
  ALL_AUTH_KEYS.forEach((k) => {
    sessionStorage.removeItem(k);
    localStorage.removeItem(k);
  });
}

let inFlightRefreshPromise: Promise<RefreshedSessionPayload | null> | null = null;

export async function refreshAccessTokenSingleFlight(): Promise<RefreshedSessionPayload | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    return null;
  }

  const rememberMe = isRememberedSession();

  inFlightRefreshPromise = (async () => {
    try {
      const { data } = await axios.post<RefreshedSessionPayload>(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken },
        {
          timeout: 15000,
          headers: { 'Content-Type': 'application/json' },
        }
      );

      if (!data || !data.token) {
        clearAuthSession();
        window.dispatchEvent(new CustomEvent('phongtro:auth-expired'));
        return null;
      }

      const userAccount = {
        id: data.id,
        email: data.email,
        hoTen: data.hoTen,
        vaiTro: data.vaiTro,
        soDienThoai: data.soDienThoai || '',
        nguoiThueId: data.nguoiThueId,
        phongId: data.phongId,
        maPhong: data.maPhong,
        laNguoiDaiDien: data.laNguoiDaiDien,
      };

      saveAuthSession({
        token: data.token,
        refreshToken: data.refreshToken || refreshToken,
        sessionId: data.sessionId || getStoredSessionId() || undefined,
        userJson: JSON.stringify(userAccount),
        rememberMe,
      });

      window.dispatchEvent(
        new CustomEvent('phongtro:token-refreshed', { detail: data })
      );
      return data;
    } catch {
      clearAuthSession();
      window.dispatchEvent(new CustomEvent('phongtro:auth-expired'));
      return null;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isAuthSkipEndpoint(url: string): boolean {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/logout') ||
    url.includes('/auth/forgot-password') ||
    url.includes('/auth/reset-password')
  );
}

function isAccessTokenExpiringSoon(token: string, skewMs = 30_000): boolean {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 <= Date.now() + skewMs;
    }
    return false;
  } catch {
    return true;
  }
}

// Tự động làm mới Access Token sắp hết hạn và đính kèm JWT vào mọi request
axiosClient.interceptors.request.use(
  async (config) => {
    const url = config.url || '';
    let token = getStoredAccessToken();

    if (
      !isAuthSkipEndpoint(url) &&
      getStoredRefreshToken() &&
      (!token || isAccessTokenExpiringSoon(token, 30_000))
    ) {
      const refreshed = await refreshAccessTokenSingleFlight();
      token = refreshed?.token || getStoredAccessToken();
    }

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Tự động dùng Refresh Token đổi Access Token mới khi gặp 401
axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalConfig = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const url = originalConfig?.url || '';

    if (
      status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !isAuthSkipEndpoint(url) &&
      getStoredRefreshToken()
    ) {
      originalConfig._retry = true;
      const refreshed = await refreshAccessTokenSingleFlight();
      if (refreshed?.token) {
        originalConfig.headers = originalConfig.headers || {};
        originalConfig.headers.Authorization = `Bearer ${refreshed.token}`;
        return axiosClient(originalConfig);
      }
    }

    return Promise.reject(error);
  }
);

// Trích xuất thông báo lỗi Tiếng Việt chuẩn xác từ Backend Spring Boot
export function extractApiErrorMessage(error: unknown, fallback = 'Đã xảy ra lỗi khi kết nối máy chủ!'): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{
      message?: string;
      details?: Record<string, string>;
      status?: number;
    }>;

    // Không nhận được phản hồi -> Backend chưa bật hoặc lỗi mạng
    if (!axiosErr.response) {
      return 'Không thể kết nối tới máy chủ Backend (http://localhost:8080). Vui lòng kiểm tra Spring Boot và MySQL đã khởi động chưa!';
    }

    const data = axiosErr.response.data;
    if (data) {
      if (data.details && Object.keys(data.details).length > 0) {
        const detailText = Object.values(data.details).join('; ');
        return data.message ? `${data.message} (${detailText})` : detailText;
      }
      if (data.message) {
        return data.message;
      }
      if (typeof data === 'string') {
        return data;
      }
    }

    if (axiosErr.response.status === 401) {
      return 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại!';
    }
    if (axiosErr.response.status === 403) {
      return 'Tài khoản của bạn không có quyền thực hiện thao tác này!';
    }
    if (axiosErr.response.status === 404) {
      return 'Không tìm thấy dữ liệu yêu cầu trên máy chủ!';
    }
    if (axiosErr.response.status === 429) {
      return 'Bạn thao tác quá nhiều lần trong thời gian ngắn. Vui lòng đợi một lát rồi thử lại!';
    }
    if (axiosErr.response.status >= 500) {
      return 'Không thể kết nối tới máy chủ Backend (http://localhost:8080) hoặc MySQL chưa bật. Vui lòng kiểm tra XAMPP và Spring Boot đã chạy chưa!';
    }
  }
  return fallback;
}

export default axiosClient;
