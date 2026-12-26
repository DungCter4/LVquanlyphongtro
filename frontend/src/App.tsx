import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, Spin } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { MainLayout } from './components/Layout/MainLayout';

const Login = React.lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Dashboard = React.lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const DanhSachPhong = React.lazy(() =>
  import('./pages/phong/DanhSachPhong').then((m) => ({ default: m.DanhSachPhong }))
);
const XemPhong = React.lazy(() =>
  import('./pages/phong/XemPhong').then((m) => ({ default: m.XemPhong }))
);
const DanhSachDangKyThue = React.lazy(() =>
  import('./pages/dangKyThue/DanhSachDangKyThue').then((m) => ({ default: m.DanhSachDangKyThue }))
);
const DanhSachNguoiThue = React.lazy(() =>
  import('./pages/nguoiThue/DanhSachNguoiThue').then((m) => ({ default: m.DanhSachNguoiThue }))
);
const DanhSachHopDong = React.lazy(() =>
  import('./pages/hopDong/DanhSachHopDong').then((m) => ({ default: m.DanhSachHopDong }))
);
const NhapChiSo = React.lazy(() =>
  import('./pages/dienNuoc/NhapChiSo').then((m) => ({ default: m.NhapChiSo }))
);
const DanhSachDichVu = React.lazy(() =>
  import('./pages/dichVu/DanhSachDichVu').then((m) => ({ default: m.DanhSachDichVu }))
);
const DanhSachHoaDon = React.lazy(() =>
  import('./pages/hoaDon/DanhSachHoaDon').then((m) => ({ default: m.DanhSachHoaDon }))
);
const VnpayReturnPage = React.lazy(() =>
  import('./pages/hoaDon/VnpayReturnPage').then((m) => ({ default: m.VnpayReturnPage }))
);
const DanhSachCongNo = React.lazy(() =>
  import('./pages/congNo/DanhSachCongNo').then((m) => ({ default: m.DanhSachCongNo }))
);
const DanhSachYeuCau = React.lazy(() =>
  import('./pages/suaChua/DanhSachYeuCau').then((m) => ({ default: m.DanhSachYeuCau }))
);
const DanhSachTaiKhoan = React.lazy(() =>
  import('./pages/taiKhoan/DanhSachTaiKhoan').then((m) => ({ default: m.DanhSachTaiKhoan }))
);

const RouteLoadingFallback: React.FC = () => (
  <div
    style={{
      minHeight: '55vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    }}
  >
    <Spin size="large" tip="Đang tải trang..." />
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return (
    <MainLayout>
      <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>
    </MainLayout>
  );
};

const PublicOrAuthRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const content = <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>;
  return isAuthenticated ? <MainLayout>{content}</MainLayout> : content;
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
            <Suspense fallback={<RouteLoadingFallback />}>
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
            </Suspense>
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </ConfigProvider>
  );
};

export default App;
