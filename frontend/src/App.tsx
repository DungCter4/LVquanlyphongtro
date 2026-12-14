import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { MainLayout } from './components/Layout/MainLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { DanhSachPhong } from './pages/phong/DanhSachPhong';
import { XemPhong } from './pages/phong/XemPhong';
import { DanhSachDangKyThue } from './pages/dangKyThue/DanhSachDangKyThue';
import { DanhSachNguoiThue } from './pages/nguoiThue/DanhSachNguoiThue';
import { DanhSachHopDong } from './pages/hopDong/DanhSachHopDong';
import { NhapChiSo } from './pages/dienNuoc/NhapChiSo';
import { DanhSachDichVu } from './pages/dichVu/DanhSachDichVu';
import { DanhSachHoaDon } from './pages/hoaDon/DanhSachHoaDon';
import { VnpayReturnPage } from './pages/hoaDon/VnpayReturnPage';
import { DanhSachCongNo } from './pages/congNo/DanhSachCongNo';
import { DanhSachYeuCau } from './pages/suaChua/DanhSachYeuCau';
import { DanhSachTaiKhoan } from './pages/taiKhoan/DanhSachTaiKhoan';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <MainLayout>{children}</MainLayout>;
};

const PublicOrAuthRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <MainLayout>{children}</MainLayout> : <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        token: {
          colorPrimary: '#1d4ed8',
          borderRadius: 8,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
      }}
    >
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/xem-phong"
              element={
                <PublicOrAuthRoute>
                  <XemPhong />
                </PublicOrAuthRoute>
              }
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/phong"
              element={
                <ProtectedRoute>
                  <DanhSachPhong />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dang-ky-thue"
              element={
                <ProtectedRoute>
                  <DanhSachDangKyThue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/nguoi-thue"
              element={
                <ProtectedRoute>
                  <DanhSachNguoiThue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hop-dong"
              element={
                <ProtectedRoute>
                  <DanhSachHopDong />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dien-nuoc"
              element={
                <ProtectedRoute>
                  <NhapChiSo />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dich-vu"
              element={
                <ProtectedRoute>
                  <DanhSachDichVu />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hoa-don"
              element={
                <ProtectedRoute>
                  <DanhSachHoaDon />
                </ProtectedRoute>
              }
            />
            <Route
              path="/thanh-toan/vnpay-ket-qua"
              element={
                <PublicOrAuthRoute>
                  <VnpayReturnPage />
                </PublicOrAuthRoute>
              }
            />
            <Route
              path="/cong-no"
              element={
                <ProtectedRoute>
                  <DanhSachCongNo />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sua-chua"
              element={
                <ProtectedRoute>
                  <DanhSachYeuCau />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tai-khoan"
              element={
                <ProtectedRoute>
                  <DanhSachTaiKhoan />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DataProvider>
    </AuthProvider>
    </ConfigProvider>
  );
};

export default App;
