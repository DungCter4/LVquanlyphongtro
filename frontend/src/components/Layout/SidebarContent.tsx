import React from 'react';
import { Menu } from 'antd';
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
  SearchOutlined,
  SafetyCertificateOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { VaiTro } from '../../types';

interface SidebarContentProps {
  compact: boolean;
  onNavigate?: () => void;
}

export const SidebarContent: React.FC<SidebarContentProps> = ({ compact, onNavigate }) => {
  const { role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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
      : [
          {
            key: '/dang-ky-thue',
            icon: <CalendarOutlined style={{ fontSize: 16 }} />,
            label: 'Đặt lịch & Đăng ký thuê',
          },
        ]),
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
    <>
      <div
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: compact ? 'center' : 'flex-start',
          padding: compact ? '0' : '0 20px',
          borderBottom: '1px solid #f1f5f9',
          cursor: 'pointer',
          background: 'linear-gradient(to right, #ffffff, #f8fafc)',
        }}
        onClick={() => {
          navigate('/');
          onNavigate?.();
        }}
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

        {!compact && (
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

      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => {
          navigate(key);
          onNavigate?.();
        }}
        style={{
          borderRight: 0,
          marginTop: 12,
          padding: '0 8px',
          fontSize: 14,
          fontWeight: 500,
        }}
      />
    </>
  );
};
