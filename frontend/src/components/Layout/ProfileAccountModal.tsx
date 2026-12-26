import React from 'react';
import { Button, Empty, Form, Input, Modal, Popconfirm, Space, Spin, Tabs, Tag, Typography } from 'antd';
import type { FormInstance } from 'antd';
import {
  DeleteOutlined,
  DesktopOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { PhienDangNhapItem } from '../../api/services';
import { formatDateTimeVN } from '../../utils/formatDate';
import { VaiTro } from '../../types';

const { Text } = Typography;

interface ProfileAccountModalProps {
  open: boolean;
  activeTab: 'PROFILE' | 'PASSWORD' | 'SESSIONS';
  role: VaiTro | null;
  maPhong?: string;
  profileForm: FormInstance;
  passwordForm: FormInstance;
  profileSaving: boolean;
  passwordSaving: boolean;
  sessions: PhienDangNhapItem[];
  sessionsLoading: boolean;
  revokingId: number | null;
  loggingOutAll: boolean;
  getRoleBadge: (r: VaiTro | null) => React.ReactNode;
  onClose: () => void;
  onChangeTab: (tab: 'PROFILE' | 'PASSWORD' | 'SESSIONS') => void;
  onSaveProfile: (values: { hoTen: string; soDienThoai?: string }) => void;
  onChangePassword: (values: { matKhauCu: string; matKhauMoi: string }) => void;
  onRevokeSession: (sessionId: number) => void;
  onLogoutAllDevices: () => void;
}

export const ProfileAccountModal: React.FC<ProfileAccountModalProps> = ({
  open,
  activeTab,
  role,
  maPhong,
  profileForm,
  passwordForm,
  profileSaving,
  passwordSaving,
  sessions,
  sessionsLoading,
  revokingId,
  loggingOutAll,
  getRoleBadge,
  onClose,
  onChangeTab,
  onSaveProfile,
  onChangePassword,
  onRevokeSession,
  onLogoutAllDevices,
}) => (
  <Modal
    open={open}
    onCancel={onClose}
    footer={null}
    width={520}
    destroyOnClose
    title={
      <Space size={8}>
        <UserOutlined style={{ color: '#2563eb' }} />
        <span>Tài Khoản &amp; Bảo Mật</span>
      </Space>
    }
  >
    <Tabs
      activeKey={activeTab}
      onChange={(k) => onChangeTab(k as 'PROFILE' | 'PASSWORD' | 'SESSIONS')}
      items={[
        {
          key: 'PROFILE',
          label: (
            <span>
              <UserOutlined style={{ marginRight: 6 }} />
              Hồ sơ cá nhân
            </span>
          ),
          children: (
            <Form form={profileForm} layout="vertical" onFinish={onSaveProfile}>
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '10px 14px',
                  marginBottom: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span>Vai trò hệ thống:</span>
                <Space>
                  {getRoleBadge(role)}
                  {maPhong && <Tag color="geekblue">Phòng {maPhong}</Tag>}
                </Space>
              </div>

              <Form.Item label="Email đăng nhập" name="email">
                <Input prefix={<MailOutlined />} disabled />
              </Form.Item>

              <Form.Item
                label="Họ và tên"
                name="hoTen"
                rules={[{ required: true, message: 'Vui lòng nhập họ và tên!' }]}
              >
                <Input prefix={<UserOutlined />} placeholder="Nhập họ và tên hiển thị" />
              </Form.Item>

              <Form.Item label="Số điện thoại" name="soDienThoai">
                <Input prefix={<PhoneOutlined />} placeholder="VD: 0901234567" />
              </Form.Item>

              <div style={{ textAlign: 'right', marginTop: 12 }}>
                <Space>
                  <Button onClick={onClose}>Đóng</Button>
                  <Button type="primary" htmlType="submit" loading={profileSaving}>
                    Lưu thông tin
                  </Button>
                </Space>
              </div>
            </Form>
          ),
        },
        {
          key: 'PASSWORD',
          label: (
            <span>
              <LockOutlined style={{ marginRight: 6 }} />
              Đổi mật khẩu
            </span>
          ),
          children: (
            <Form form={passwordForm} layout="vertical" onFinish={onChangePassword}>
              <Form.Item
                label="Mật khẩu hiện tại"
                name="matKhauCu"
                rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại!' }]}
              >
                <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu đang dùng" />
              </Form.Item>

              <Form.Item
                label="Mật khẩu mới"
                name="matKhauMoi"
                rules={[
                  { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
                  { min: 6, message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' },
                ]}
              >
                <Input.Password prefix={<LockOutlined />} placeholder="Ít nhất 6 ký tự" />
              </Form.Item>

              <Form.Item
                label="Xác nhận mật khẩu mới"
                name="confirmPassword"
                dependencies={['matKhauMoi']}
                rules={[
                  { required: true, message: 'Vui lòng xác nhận lại mật khẩu mới!' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('matKhauMoi') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                    },
                  }),
                ]}
              >
                <Input.Password prefix={<LockOutlined />} placeholder="Nhập lại mật khẩu mới" />
              </Form.Item>

              <div style={{ textAlign: 'right', marginTop: 12 }}>
                <Space>
                  <Button onClick={onClose}>Đóng</Button>
                  <Button type="primary" htmlType="submit" loading={passwordSaving}>
                    Cập nhật mật khẩu
                  </Button>
                </Space>
              </div>
            </Form>
          ),
        },
        {
          key: 'SESSIONS',
          label: (
            <span>
              <DesktopOutlined style={{ marginRight: 6 }} />
              Phiên đăng nhập
            </span>
          ),
          children: (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Access Token: 15 phút • Refresh Token: 7 ngày
                </Text>
                <Popconfirm
                  title="Đăng xuất khỏi tất cả thiết bị?"
                  description="Mọi phiên đăng nhập (bao gồm cả thiết bị hiện tại) sẽ bị thu hồi ngay."
                  okText="Đăng xuất tất cả"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                  onConfirm={onLogoutAllDevices}
                >
                  <Button danger size="small" loading={loggingOutAll}>
                    Đăng xuất tất cả thiết bị
                  </Button>
                </Popconfirm>
              </div>

              {sessionsLoading ? (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <Spin />
                </div>
              ) : sessions.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="Không tìm thấy phiên đăng nhập nào đang hoạt động"
                />
              ) : (
                <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: s.phienHienTai ? '1px solid #86efac' : '1px solid #e2e8f0',
                        background: s.phienHienTai ? '#f0fdf4' : '#f8fafc',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <DesktopOutlined style={{ color: '#2563eb' }} />
                          <strong style={{ fontSize: 13 }}>{s.thietBi || 'Trình duyệt Web'}</strong>
                          {s.phienHienTai && <Tag color="green" style={{ margin: 0 }}>Phiên hiện tại</Tag>}
                          {s.ghiNho && <Tag color="blue" style={{ margin: 0 }}>Ghi nhớ 7 ngày</Tag>}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                          IP: {s.diaChiIp || '-'} • Hoạt động cuối: {formatDateTimeVN(s.lanDungCuoi)}
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>
                          Hết hạn: {formatDateTimeVN(s.ngayHetHan)}
                        </div>
                      </div>

                      {!s.phienHienTai && (
                        <Popconfirm
                          title="Thu hồi phiên đăng nhập này?"
                          okText="Thu hồi"
                          cancelText="Hủy"
                          onConfirm={() => onRevokeSession(s.id)}
                        >
                          <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            loading={revokingId === s.id}
                          >
                            Thu hồi
                          </Button>
                        </Popconfirm>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ),
        },
      ]}
    />
  </Modal>
);
