import axios, { AxiosError } from 'axios';

export const TOKEN_STORAGE_KEY = 'phongtro_jwt_token';
export const USER_STORAGE_KEY = 'phongtro_current_user';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Tự động đính kèm JWT Bearer token vào mọi request
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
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
    if (axiosErr.response.status >= 500) {
      return 'Không thể kết nối tới máy chủ Backend (http://localhost:8080) hoặc MySQL chưa bật. Vui lòng kiểm tra XAMPP và Spring Boot đã chạy chưa!';
    }
  }
  return fallback;
}

export default axiosClient;
