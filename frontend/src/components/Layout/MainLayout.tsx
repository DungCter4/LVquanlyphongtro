import React, { useState } from 'react';
import {
  Layout,
  Menu,
  Button,
  Dropdown,
  Avatar,
  Tag,
  Space,
  Input,
  Badge,
  Popover,
  Modal,
  Empty,
  Typography,
  message,
  Alert,
} from 'antd';
import {
  DashboardOutlined,
  HomeOutlined,
  TeamOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  AppstoreOutlined,
  DollarOutlined,
  CreditCardOutlined,
  ToolOutlined,
  LogoutOutlined,
  UserOutlined,
  SwapOutlined,
  SearchOutlined,
  BellOutlined,
  CheckOutlined,
  ArrowRightOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { ThongBaoItem } from '../../api/services';
import { VaiTro } from '../../types';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState<ThongBaoItem | null>(null);
  const { user, role, logout, quickLoginAsRole } = useAuth();
  const {
    backendError,
    refreshAllData,
    yeuCauList,
    thongBaoList,
    unreadThongBaoCount,
    markThongBaoRead,
    markAllThongBaoRead,
  } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const pendingNotifCount = yeuCauList.filter(
    (r) => r.trangThai !== 'DA_SUA' && r.trangThai !== 'DA_DONG'
  ).length;
  const totalBellBadge =
    role === VaiTro.NGUOI_THUE
      ? unreadThongBaoCount
      : unreadThongBaoCount + pendingNotifCount;

  const getNotifTypeMeta = (loai: string) => {
    switch (loai) {
      case 'HOP_DONG_THAY_DOI':
        return { color: 'orange', label: 'Thay đổi hợp đồng' };
      case 'HOP_DONG_GIA_HAN':
        return { color: 'blue', label: 'Gia hạn hợp đồng' };
      case 'HOP_DONG_THANH_VIEN':
        return { color: 'purple', label: 'Thành viên phòng' };
      case 'HOP_DONG_THANH_LY':
        return { color: 'red', label: 'Quyết toán thanh lý' };
      default:
        return { color: 'cyan', label: 'Thông báo' };
    }
  };

  const extractDiffPreview = (noiDung: string): string[] => {
    const lines = noiDung
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const diffLines = lines.filter((l) => l.includes('→'));
    if (diffLines.length > 0) {
      return diffLines.slice(0, 2);
    }
    return lines.slice(0, 2);
  };

  const handleOpenNotifDetail = async (item: ThongBaoItem) => {
    setNotifPopoverOpen(false);
    setSelectedNotif(item);
    if (!item.daDoc) {
      await markThongBaoRead(item.id);
    }
  };

  const renderNotifPopoverContent = () => (
    <div style={{ width: 'min(400px, 88vw)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 10,
          borderBottom: '1px solid #f1f5f9',
          marginBottom: 8,
        }}
      >
        <Space size={8}>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
            Thông báo
          </span>
          {unreadThongBaoCount > 0 && (
            <Tag color="blue" style={{ margin: 0, borderRadius: 10 }}>
              {unreadThongBaoCount} chưa đọc
            </Tag>
          )}
        </Space>
        {unreadThongBaoCount > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CheckOutlined />}
            onClick={() => markAllThongBaoRead()}
            style={{ padding: 0, fontSize: 12 }}
          >
            Đánh dấu đã đọc tất cả
          </Button>
        )}
      </div>

      {role !== VaiTro.NGUOI_THUE && pendingNotifCount > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 8,
            padding: '8px 12px',
            marginBottom: 10,
            fontSize: 12,
          }}
        >
          <span style={{ color: '#92400e', fontWeight: 500 }}>
            Có <strong>{pendingNotifCount}</strong> yêu cầu sửa chữa đang chờ xử lý
          </span>
          <Button
            type="link"
            size="small"
            onClick={() => {
              setNotifPopoverOpen(false);
              navigate('/sua-chua');
            }}
            style={{ padding: 0, fontWeight: 600 }}
          >
            Xem
          </Button>
        </div>
      )}

      {thongBaoList.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Chưa có thông báo nào"
          style={{ margin: '20px 0' }}
        />
      ) : (
        <div style={{ maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
          {thongBaoList.map((item) => {
            const typeMeta = getNotifTypeMeta(item.loai);
            const previewLines = extractDiffPreview(item.noiDung);
            return (
              <div
                key={item.id}
                onClick={() => handleOpenNotifDetail(item)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  marginBottom: 6,
                  cursor: 'pointer',
                  border: item.daDoc ? '1px solid #f1f5f9' : '1px solid #bfdbfe',
                  background: item.daDoc ? '#ffffff' : '#eff6ff',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 4,
                  }}
                >
                  <Tag color={typeMeta.color} style={{ margin: 0, fontSize: 11 }}>
                    {typeMeta.label}
                  </Tag>
                  <Space size={6}>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {item.ngayGui}
                    </Text>
                    {!item.daDoc && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: '#2563eb',
                          display: 'inline-block',
                        }}
                      />
                    )}
                  </Space>
                </div>
                <div
                  style={{
                    fontWeight: item.daDoc ? 500 : 700,
                    fontSize: 13,
                    color: '#0f172a',
                    marginBottom: 4,
                  }}
                >
                  {item.tieuDe}
                </div>
                {previewLines.map((line, idx) => (
                  <div
                    key={idx}
                    style={{
                      fontSize: 12,
                      color: line.includes('→') ? '#1d4ed8' : '#475569',
                      lineHeight: 1.45,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {line}
                  </div>
                ))}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Người gửi: {item.tenNguoiGui}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const siderWidth = collapsed ? 80 : 250;

  const handleSwitchRole = async (targetRole: VaiTro) => {
    const res = await quickLoginAsRole(targetRole);
    if (res.success) {
      message.success('Đã chuyển vai trò và đồng bộ phiên JWT với máy chủ!');
    } else {
      message.error(res.message || 'Không thể chuyển vai trò!');
    }
  };

  const getRoleBadge = (r: VaiTro | null) => {
    switch (r) {
      case VaiTro.ADMIN:
        return <Tag color="magenta" style={{ margin: 0, fontWeight: 600 }}>Quản Trị Viên (Admin)</Tag>;
      case VaiTro.QUAN_LY:
        return <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>Chủ Trọ / Quản Lý</Tag>;
      case VaiTro.NHAN_VIEN:
        return <Tag color="orange" style={{ margin: 0, fontWeight: 600 }}>Nhân Viên</Tag>;
      case VaiTro.NGUOI_THUE:
        return <Tag color="green" style={{ margin: 0, fontWeight: 600 }}>Khách Thuê</Tag>;
      default:
        return null;
    }
  };

  // Menu items được tối ưu theo từng vai trò
  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Tổng quan phòng của tôi' : 'Tổng quan (Dashboard)',
    },
    {
      key: '/phong',
      icon: <HomeOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Phòng của tôi' : 'Quản lý phòng trọ',
    },
    ...(role === VaiTro.NGUOI_THUE
      ? [
          {
            key: '/xem-phong',
            icon: <SearchOutlined style={{ fontSize: 16 }} />,
            label: 'Xem phòng trống',
          },
        ]
      : []),
    ...(role !== VaiTro.NGUOI_THUE
      ? [
          {
            key: '/nguoi-thue',
            icon: <TeamOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý người thuê',
          },
          {
            key: '/hop-dong',
            icon: <FileTextOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý hợp đồng',
          },
        ]
      : [
          {
            key: '/hop-dong',
            icon: <FileTextOutlined style={{ fontSize: 16 }} />,
            label: 'Hợp đồng của tôi',
          },
        ]),
    {
      key: '/dien-nuoc',
      icon: <ThunderboltOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Chỉ số điện nước phòng' : 'Ghi chỉ số điện nước',
    },
    ...(role !== VaiTro.NGUOI_THUE
      ? [
          {
            key: '/dich-vu',
            icon: <AppstoreOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý dịch vụ',
          },
        ]
      : []),
    {
      key: '/hoa-don',
      icon: <DollarOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Hóa đơn của tôi' : 'Hóa đơn & Thu tiền',
    },
    ...(role !== VaiTro.NGUOI_THUE
      ? [
          {
            key: '/cong-no',
            icon: <CreditCardOutlined style={{ fontSize: 16 }} />,
            label: 'Theo dõi công nợ',
          },
        ]
      : []),
    {
      key: '/sua-chua',
      icon: <ToolOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Báo hỏng & Sửa chữa' : 'Yêu cầu bảo trì / sự cố',
    },
    ...(role === VaiTro.ADMIN || role === VaiTro.QUAN_LY
      ? [
          {
            key: '/tai-khoan',
            icon: <SafetyCertificateOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý tài khoản',
          },
        ]
      : []),
  ];

  return (
    <Layout style={{ minHeight: '100vh', background: '#f1f5f9' }}>
      {/* ==================== SIDEBAR CỐ ĐỊNH (FIXED LEFT) ==================== */}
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
          zIndex: 1001,
          borderRight: '1px solid #e2e8f0',
          boxShadow: '2px 0 8px 0 rgba(15, 23, 42, 0.04)',
          background: '#ffffff',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* Brand Logo Header */}
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? '0' : '0 20px',
            borderBottom: '1px solid #f1f5f9',
            cursor: 'pointer',
            background: 'linear-gradient(to right, #ffffff, #f8fafc)',
          }}
          onClick={() => navigate('/')}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 20,
              fontWeight: 700,
              boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)',
              flexShrink: 0,
            }}
          >
            🏠
          </div>

          {!collapsed && (
            <div style={{ marginLeft: 12, lineHeight: 1.2 }}>
              <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a', letterSpacing: '-0.3px' }}>
                PHÒNG TRỌ XANH
              </div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
                Hệ Thống Quản Lý Trọ
              </div>
            </div>
          )}
        </div>

        {/* Menu Items */}
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{
            borderRight: 0,
            marginTop: 12,
            padding: '0 8px',
            fontSize: 14,
            fontWeight: 500,
          }}
        />
      </Sider>

      {/* ==================== KHU VỰC CHÍNH BÊN PHẢI ==================== */}
      <Layout style={{ marginLeft: siderWidth, transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}>
        {/* ==================== HEADER CỐ ĐỊNH (FIXED TOP) ==================== */}
        <Header
          style={{
            padding: '0 24px',
            background: '#ffffff',
            position: 'fixed',
            top: 0,
            right: 0,
            left: siderWidth,
            height: 64,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {/* Nút thu gọn Sidebar + Thanh tìm kiếm nhanh */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: 16, width: 36, height: 36, color: '#475569' }}
            />

            <Input
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              placeholder="Tìm nhanh mã phòng, tên khách, số hóa đơn..."
              style={{
                width: 320,
                borderRadius: 20,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
              allowClear
            />
          </div>

          {/* Cụm công cụ bên phải Header (Role switcher, Notification, Profile) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Quick Demo Role Switcher */}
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
                style={{
                  borderRadius: 20,
                  borderColor: '#93c5fd',
                  color: '#1d4ed8',
                  background: '#eff6ff',
                  fontWeight: 600,
                  fontSize: 13,
                }}
              >
                Chuyển vai trò thử nghiệm
              </Button>
            </Dropdown>

            {/* Chuông thông báo */}
            <Popover
              content={renderNotifPopoverContent()}
              trigger="click"
              placement="bottomRight"
              open={notifPopoverOpen}
              onOpenChange={setNotifPopoverOpen}
            >
              <Badge count={totalBellBadge} size="small" offset={[-2, 2]}>
                <Button
                  type="text"
                  shape="circle"
                  icon={<BellOutlined style={{ fontSize: 18, color: '#475569' }} />}
                  aria-label="Thông báo hệ thống"
                />
              </Badge>
            </Popover>

            {/* Profile người dùng */}
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'profile',
                    icon: <UserOutlined />,
                    label: 'Thông tin tài khoản',
                  },
                  {
                    type: 'divider',
                  },
                  {
                    key: 'logout',
                    icon: <LogoutOutlined />,
                    danger: true,
                    label: 'Đăng xuất',
                    onClick: () => {
                      logout();
                      navigate('/login');
                    },
                  },
                ],
              }}
              placement="bottomRight"
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '4px 10px',
                  borderRadius: 24,
                  cursor: 'pointer',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <Avatar
                  style={{
                    backgroundColor: '#1d4ed8',
                    color: '#fff',
                    fontWeight: 600,
                  }}
                  icon={<UserOutlined />}
                />
                <div style={{ lineHeight: 1.2, textAlign: 'left' }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>
                    {user?.hoTen}
                  </div>
                  <div style={{ fontSize: 11 }}>
                    {getRoleBadge(role)}
                  </div>
                </div>
              </div>
            </Dropdown>
          </div>
        </Header>

        {/* ==================== NỘI DUNG CUỘN RIÊNG BIỆT (SCROLLABLE CONTENT) ==================== */}
        <Content
          style={{
            marginTop: 64, // Cách Header cố định 64px
            padding: 24,
            minHeight: 'calc(100vh - 64px)',
            background: '#f8fafc',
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

      {/* Modal chi tiết thông báo (hỗ trợ hiển thị đối chiếu Cũ → Mới) */}
      <Modal
        open={Boolean(selectedNotif)}
        onCancel={() => setSelectedNotif(null)}
        width={620}
        title={
          selectedNotif ? (
            <Space size={8} wrap>
              <Tag color={getNotifTypeMeta(selectedNotif.loai).color} style={{ margin: 0 }}>
                {getNotifTypeMeta(selectedNotif.loai).label}
              </Tag>
              <span>{selectedNotif.tieuDe}</span>
            </Space>
          ) : null
        }
        footer={[
          selectedNotif?.loai?.startsWith('HOP_DONG_') ? (
            <Button
              key="contract"
              type="primary"
              onClick={() => {
                setSelectedNotif(null);
                navigate('/hop-dong');
              }}
            >
              Xem hợp đồng
            </Button>
          ) : null,
          <Button key="close" onClick={() => setSelectedNotif(null)}>
            Đóng
          </Button>,
        ].filter(Boolean)}
      >
        {selectedNotif && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '10px 14px',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: 13,
              }}
            >
              <span>
                <strong>Người thực hiện:</strong> {selectedNotif.tenNguoiGui}
              </span>
              <span>
                <strong>Thời gian:</strong> {selectedNotif.ngayGui}
              </span>
            </div>

            {selectedNotif.noiDung
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line, index) => {
                const diffMatch = line.match(/^•\s*(.+?):\s*(.+?)\s*→\s*(.+)$/);
                if (diffMatch) {
                  const [, fieldLabel, oldVal, newVal] = diffMatch;
                  return (
                    <div
                      key={index}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: 8,
                        padding: '10px 12px',
                        background: '#ffffff',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a', marginBottom: 6 }}>
                        {fieldLabel}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            color: '#b91c1c',
                            fontSize: 13,
                          }}
                        >
                          Cũ: {oldVal}
                        </span>
                        <ArrowRightOutlined style={{ color: '#64748b' }} />
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: '#ecfdf5',
                            border: '1px solid #a7f3d0',
                            color: '#047857',
                            fontWeight: 700,
                            fontSize: 13,
                          }}
                        >
                          Mới: {newVal}
                        </span>
                      </div>
                    </div>
                  );
                }

                const isNote = line.startsWith('Lưu ý:');
                return (
                  <div
                    key={index}
                    style={
                      isNote
                        ? {
                            background: '#fffbeb',
                            border: '1px solid #fde68a',
                            borderRadius: 8,
                            padding: '8px 12px',
                            color: '#92400e',
                            fontSize: 13,
                          }
                        : {
                            color: '#334155',
                            fontSize: 13,
                            lineHeight: 1.5,
                          }
                    }
                  >
                    {line}
                  </div>
                );
              })}
          </div>
        )}
      </Modal>
    </Layout>
  );
};
