import React, { useState } from 'react';
import { Avatar, Dropdown, Form, Tag, message } from 'antd';
import { LockOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { authApi, PhienDangNhapItem } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { ProfileAccountModal } from './ProfileAccountModal';
import { VaiTro } from '../../types';

interface HeaderUserMenuProps {
  isMobile: boolean;
}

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

export const HeaderUserMenu: React.FC<HeaderUserMenuProps> = ({ isMobile }) => {
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'PROFILE' | 'PASSWORD' | 'SESSIONS'>('PROFILE');
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [sessions, setSessions] = useState<PhienDangNhapItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  const { user, role, logout, logoutAll, updateCurrentUser } = useAuth();
  const { refreshAllData } = useData();
  const navigate = useNavigate();

  const loadMySessions = async () => {
    try {
      setSessionsLoading(true);
      const data = await authApi.getSessions();
      setSessions(data);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể tải danh sách phiên đăng nhập!'));
    } finally {
      setSessionsLoading(false);
    }
  };

  const openProfileModal = (tab: 'PROFILE' | 'PASSWORD' | 'SESSIONS') => {
    setProfileModalTab(tab);
    profileForm.setFieldsValue({
      email: user?.email || '',
      hoTen: user?.hoTen || '',
      soDienThoai: user?.soDienThoai || '',
    });
    passwordForm.resetFields();
    setProfileModalOpen(true);
    if (tab === 'SESSIONS') {
      void loadMySessions();
    }
  };

  const handleRevokeSession = async (sessionId: number) => {
    try {
      setRevokingId(sessionId);
      await authApi.revokeSession(sessionId);
      message.success('Đã thu hồi phiên đăng nhập!');
      await loadMySessions();
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể thu hồi phiên đăng nhập!'));
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAllDevices = async () => {
    try {
      setLoggingOutAll(true);
      await logoutAll();
      message.success('Đã đăng xuất khỏi tất cả thiết bị!');
      setProfileModalOpen(false);
      navigate('/login');
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể đăng xuất tất cả thiết bị!'));
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleSaveProfile = async (values: { hoTen: string; soDienThoai?: string }) => {
    try {
      setProfileSaving(true);
      const updated = await authApi.updateProfile({
        hoTen: values.hoTen,
        soDienThoai: values.soDienThoai,
      });
      updateCurrentUser(updated);
      await refreshAllData();
      message.success('Đã cập nhật thông tin hồ sơ tài khoản!');
      setProfileModalOpen(false);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể cập nhật thông tin tài khoản!'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (values: { matKhauCu: string; matKhauMoi: string }) => {
    try {
      setPasswordSaving(true);
      const res = await authApi.changePassword({
        matKhauCu: values.matKhauCu,
        matKhauMoi: values.matKhauMoi,
      });
      message.success(res.message || 'Đổi mật khẩu thành công!');
      passwordForm.resetFields();
      setProfileModalOpen(false);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể đổi mật khẩu!'));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <>
      <Dropdown
        menu={{
          items: [
            {
              key: 'profile',
              icon: <UserOutlined />,
              label: 'Thông tin tài khoản',
              onClick: () => openProfileModal('PROFILE'),
            },
            {
              key: 'password',
              icon: <LockOutlined />,
              label: 'Đổi mật khẩu',
              onClick: () => openProfileModal('PASSWORD'),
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
            gap: isMobile ? 0 : 10,
            padding: isMobile ? '3px' : '4px 10px',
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
          {!isMobile && (
            <div style={{ lineHeight: 1.2, textAlign: 'left' }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>
                {user?.hoTen}
              </div>
              <div style={{ fontSize: 11 }}>{getRoleBadge(role)}</div>
            </div>
          )}
        </div>
      </Dropdown>

      <ProfileAccountModal
        open={profileModalOpen}
        activeTab={profileModalTab}
        role={role}
        maPhong={user?.maPhong}
        profileForm={profileForm}
        passwordForm={passwordForm}
        profileSaving={profileSaving}
        passwordSaving={passwordSaving}
        sessions={sessions}
        sessionsLoading={sessionsLoading}
        revokingId={revokingId}
        loggingOutAll={loggingOutAll}
        getRoleBadge={getRoleBadge}
        onClose={() => setProfileModalOpen(false)}
        onChangeTab={(nextTab) => {
          setProfileModalTab(nextTab);
          if (nextTab === 'SESSIONS') {
            void loadMySessions();
          }
        }}
        onSaveProfile={handleSaveProfile}
        onChangePassword={handleChangePassword}
        onRevokeSession={handleRevokeSession}
        onLogoutAllDevices={handleLogoutAllDevices}
      />
    </>
  );
};
