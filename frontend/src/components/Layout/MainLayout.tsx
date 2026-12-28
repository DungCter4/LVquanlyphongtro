import React, { useEffect, useState } from 'react';
import { Alert, Button, Drawer, Dropdown, Grid, Layout, Tooltip, message } from 'antd';
import { MenuFoldOutlined, MenuUnfoldOutlined, SwapOutlined } from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { VaiTro } from '../../types';
import { SidebarContent } from './SidebarContent';
import { HeaderQuickSearch } from './HeaderQuickSearch';
import { HeaderNotificationBell } from './HeaderNotificationBell';
import { HeaderUserMenu } from './HeaderUserMenu';

const { Header, Sider, Content } = Layout;

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const screens = Grid.useBreakpoint();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const isMobile =
    screens.md !== undefined
      ? !screens.md
      : typeof window !== 'undefined'
        ? window.innerWidth < 768
        : false;

  useEffect(() => {
    if (!isMobile) {
      setMobileDrawerOpen(false);
    }
  }, [isMobile]);

  const { quickLoginAsRole } = useAuth();
  const { backendError, refreshAllData, realtimeStatus } = useData();

  const siderWidth = isMobile ? 0 : collapsed ? 80 : 250;
  const sidebarIsCompact = !isMobile && collapsed;

  const handleSwitchRole = async (targetRole: VaiTro) => {
    const res = await quickLoginAsRole(targetRole);
    if (res.success) {
      message.success('Đã chuyển vai trò và đồng bộ phiên JWT với máy chủ!');
    } else {
      message.error(res.message || 'Không thể chuyển vai trò!');
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f1f5f9', maxWidth: '100vw', overflowX: 'hidden' }}>
      {!isMobile ? (
        <Sider
          collapsible
          collapsed={collapsed}
          trigger={null}
          theme="light"
          width={250}
          collapsedWidth={80}
          style={{
            overflow: 'auto',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 100,
            borderRight: '1px solid #e2e8f0',
            boxShadow: '2px 0 8px 0 rgba(15, 23, 42, 0.04)',
            background: '#ffffff',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <SidebarContent compact={sidebarIsCompact} />
        </Sider>
      ) : (
        <Drawer
          placement="left"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          width={260}
          closable={false}
          styles={{ body: { padding: 0, background: '#ffffff' } }}
          zIndex={1002}
        >
          <SidebarContent compact={false} onNavigate={() => setMobileDrawerOpen(false)} />
        </Drawer>
      )}

      <Layout style={{ marginLeft: siderWidth, minWidth: 0, transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <Header
          style={{
            padding: isMobile ? '0 12px' : '0 24px',
            background: '#ffffff',
            position: 'fixed',
            top: 0,
            right: 0,
            left: siderWidth,
            height: 64,
            zIndex: 99,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 16 }}>
            <Button
              type="text"
              icon={isMobile || collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => (isMobile ? setMobileDrawerOpen((v) => !v) : setCollapsed(!collapsed))}
              aria-label={isMobile ? 'Mở menu điều hướng' : 'Thu gọn thanh bên'}
              style={{ fontSize: 16, width: 36, height: 36, color: '#475569' }}
            />
            <HeaderQuickSearch isMobile={isMobile} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 16 }}>
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'admin',
                    label: '👑 Đổi sang Admin (Quản trị)',
                    onClick: () => handleSwitchRole(VaiTro.ADMIN),
                  },
                  {
                    key: 'quanly',
                    label: '🏢 Đổi sang Chủ trọ / Quản lý',
                    onClick: () => handleSwitchRole(VaiTro.QUAN_LY),
                  },
                  {
                    key: 'nhanvien',
                    label: '👷 Đổi sang Nhân viên thu tiền',
                    onClick: () => handleSwitchRole(VaiTro.NHAN_VIEN),
                  },
                  {
                    key: 'nguoithue',
                    label: '👤 Đổi sang Khách thuê phòng',
                    onClick: () => handleSwitchRole(VaiTro.NGUOI_THUE),
                  },
                ],
              }}
              placement="bottomRight"
            >
              <Button
                type="dashed"
                icon={<SwapOutlined style={{ color: '#2563eb' }} />}
                aria-label="Chuyển vai trò thử nghiệm"
                style={{
                  borderRadius: 20,
                  borderColor: '#93c5fd',
                  color: '#1d4ed8',
                  background: '#eff6ff',
                  fontWeight: 600,
                  fontSize: 13,
                  padding: isMobile ? '0 10px' : undefined,
                }}
              >
                {!isMobile && 'Chuyển vai trò thử nghiệm'}
              </Button>
            </Dropdown>

            {realtimeStatus !== 'disconnected' && (
              <Tooltip
                title={
                  realtimeStatus === 'connected'
                    ? 'Đồng bộ thời gian thực (SSE) đang hoạt động — dữ liệu và thông báo tự cập nhật không cần F5'
                    : 'Đang tự động kết nối lại luồng dữ liệu thời gian thực (SSE)...'
                }
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: isMobile ? '4px 8px' : '4px 10px',
                    borderRadius: 999,
                    background: realtimeStatus === 'connected' ? '#f0fdf4' : '#fffbeb',
                    border: `1px solid ${realtimeStatus === 'connected' ? '#bbf7d0' : '#fde68a'}`,
                    color: realtimeStatus === 'connected' ? '#15803d' : '#b45309',
                    fontSize: 12,
                    fontWeight: 600,
                    lineHeight: 1,
                    userSelect: 'none',
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: realtimeStatus === 'connected' ? '#22c55e' : '#f59e0b',
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  {!isMobile && (
                    <span>
                      {realtimeStatus === 'connected' ? 'Trực tiếp' : 'Đang nối lại...'}
                    </span>
                  )}
                </div>
              </Tooltip>
            )}

            <HeaderNotificationBell />
            <HeaderUserMenu isMobile={isMobile} />
          </div>
        </Header>

        <Content
          style={{
            marginTop: 64,
            padding: isMobile ? 12 : 24,
            minHeight: 'calc(100vh - 64px)',
            background: '#f8fafc',
            minWidth: 0,
          }}
        >
          {backendError && (
            <Alert
              type="error"
              showIcon
              message="Mất kết nối tới máy chủ Backend (Spring Boot)"
              description={backendError}
              style={{ marginBottom: 16, borderRadius: 10 }}
              action={
                <Button size="small" type="primary" danger onClick={() => refreshAllData()}>
                  Thử kết nối lại
                </Button>
              }
            />
          )}
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};
