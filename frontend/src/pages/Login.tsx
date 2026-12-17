import React, { useState } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Typography,
  Divider,
  Alert,
  Row,
  Col,
  Modal,
  Steps,
  Space,
  Checkbox,
  message,
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  CrownOutlined,
  ShopOutlined,
  TeamOutlined,
  SolutionOutlined,
  HomeOutlined,
  ArrowRightOutlined,
  MailOutlined,
  SafetyOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authApi } from '../api/services';
import { extractApiErrorMessage } from '../api/axiosClient';
import { VaiTro } from '../types';

const { Title, Text, Paragraph } = Typography;

export const Login: React.FC = () => {
  const [loginForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { login, quickLoginAsRole } = useAuth();
  const navigate = useNavigate();

  // Modal Quên mật khẩu qua OTP Gmail (2 bước)
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<0 | 1>(0);
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotFormStep1] = Form.useForm();
  const [forgotFormStep2] = Form.useForm();

  const openForgotModal = () => {
    const currentEmail = String(loginForm.getFieldValue('email') || '').trim();
    setForgotStep(0);
    setForgotError('');
    setForgotEmail(currentEmail);
    forgotFormStep1.setFieldsValue({ email: currentEmail });
    forgotFormStep2.resetFields();
    setForgotModalOpen(true);
  };

  const handleSendOtp = async (emailVal: string) => {
    const trimmed = emailVal.trim();
    if (!trimmed) return;
    try {
      setOtpSending(true);
      setForgotError('');
      const res = await authApi.forgotPassword(trimmed);
      setForgotEmail(trimmed);
      setForgotStep(1);
      message.success(res.message || 'Đã gửi mã OTP 6 số về Gmail của bạn!');
    } catch (err) {
      setForgotError(extractApiErrorMessage(err, 'Không thể gửi mã OTP tới email này!'));
    } finally {
      setOtpSending(false);
    }
  };

  const handleResetPasswordWithOtp = async (values: { otp: string; matKhauMoi: string }) => {
    try {
      setResetSubmitting(true);
      setForgotError('');
      const res = await authApi.resetPassword({
        email: forgotEmail,
        otp: values.otp.trim(),
        matKhauMoi: values.matKhauMoi,
      });
      message.success(res.message || 'Đặt lại mật khẩu thành công!');
      setForgotModalOpen(false);
      loginForm.setFieldsValue({ email: forgotEmail, matKhau: '' });
    } catch (err) {
      setForgotError(extractApiErrorMessage(err, 'Mã OTP không chính xác hoặc đã hết hạn!'));
    } finally {
      setResetSubmitting(false);
    }
  };

  const onFinish = async (values: { email: string; matKhau: string; ghiNho?: boolean }) => {
    try {
      setLoading(true);
      setErrorMessage('');
      const res = await login(values.email, values.matKhau, Boolean(values.ghiNho));
      if (res.success) {
        navigate('/');
      } else {
        setErrorMessage(
          res.message || 'Tài khoản hoặc mật khẩu không chính xác! (Mật khẩu mặc định hệ thống: 123456)'
        );
      }
    } catch (err: any) {
      setErrorMessage('Đã xảy ra lỗi khi đăng nhập.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (role: VaiTro) => {
    try {
      setLoading(true);
      setErrorMessage('');
      const res = await quickLoginAsRole(role);
      if (res.success) {
        navigate('/');
      } else {
        setErrorMessage(res.message || 'Không thể đăng nhập nhanh vào máy chủ Backend.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #60a5fa 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 960,
          borderRadius: 16,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden',
          padding: 0,
        }}
        bodyStyle={{ padding: 0 }}
      >
        <Row>
          {/* Cột trái: Giới thiệu hệ thống */}
          <Col
            xs={0}
            md={11}
            style={{
              background: '#0f172a',
              color: '#fff',
              padding: '40px 32px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🏢</div>
              <Title level={3} style={{ color: '#fff', marginBottom: 12 }}>
                Quản Lý Phòng Trọ
              </Title>
              <Paragraph style={{ color: '#94a3b8', fontSize: 14 }}>
                Hệ thống số hóa toàn diện quy trình vận hành khu nhà trọ, ký kết hợp đồng, tính tiền điện nước và theo dõi công nợ.
              </Paragraph>

              <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ background: '#1e293b', padding: '6px 10px', borderRadius: 8, color: '#38bdf8' }}>✓</div>
                  <Text style={{ color: '#e2e8f0' }}>Quản lý phòng trống & hình ảnh nội thất thực tế</Text>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ background: '#1e293b', padding: '6px 10px', borderRadius: 8, color: '#38bdf8' }}>✓</div>
                  <Text style={{ color: '#e2e8f0' }}>Chốt chỉ số điện nước & tính hóa đơn tự động</Text>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ background: '#1e293b', padding: '6px 10px', borderRadius: 8, color: '#38bdf8' }}>✓</div>
                  <Text style={{ color: '#e2e8f0' }}>Hợp đồng thuê điện tử & nhắc hạn đóng tiền</Text>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ background: '#1e293b', padding: '6px 10px', borderRadius: 8, color: '#38bdf8' }}>✓</div>
                  <Text style={{ color: '#e2e8f0' }}>Cổng tra cứu cho cư dân & thanh toán VietQR</Text>
                </div>
              </div>

              <div
                style={{
                  marginTop: 28,
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                }}
              >
                <div style={{ fontSize: 13, color: '#a7f3d0', fontWeight: 600, marginBottom: 8 }}>
                  Bạn đang tìm phòng trọ để thuê?
                </div>
                <Button
                  type="primary"
                  block
                  icon={<HomeOutlined />}
                  onClick={() => navigate('/xem-phong')}
                  style={{
                    background: '#10b981',
                    borderColor: '#10b981',
                    fontWeight: 600,
                    borderRadius: 8,
                    height: 40,
                  }}
                >
                  Xem phòng trống ngay <ArrowRightOutlined />
                </Button>
              </div>
            </div>

            <div style={{ marginTop: 32, paddingTop: 16, borderTop: '1px solid #334155', color: '#64748b', fontSize: 12 }}>
              Nền tảng Quản Lý Nhà Trọ & Căn Hộ Cho Thuê Chuyên Nghiệp
            </div>
          </Col>

          {/* Cột phải: Form đăng nhập */}
          <Col xs={24} md={13} style={{ padding: '40px 36px' }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Title level={3} style={{ marginBottom: 4, color: '#1e293b' }}>
                Đăng Nhập
              </Title>
              <Text type="secondary">Vui lòng đăng nhập để tiếp tục làm việc</Text>
            </div>

            {errorMessage && (
              <Alert message={errorMessage} type="error" showIcon style={{ marginBottom: 20 }} />
            )}

            <Form
              form={loginForm}
              layout="vertical"
              onFinish={onFinish}
              initialValues={{ email: 'quanly@phongtro.com', matKhau: '123456', ghiNho: false }}
            >
              <Form.Item
                label="Email / Tên đăng nhập"
                name="email"
                rules={[{ required: true, message: 'Vui lòng nhập email!' }]}
              >
                <Input size="large" prefix={<UserOutlined />} placeholder="Ví dụ: quanly@phongtro.com" />
              </Form.Item>

              <Form.Item
                label="Mật khẩu"
                name="matKhau"
                rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
                style={{ marginBottom: 6 }}
              >
                <Input.Password size="large" prefix={<LockOutlined />} placeholder="Nhập mật khẩu" />
              </Form.Item>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <Form.Item name="ghiNho" valuePropName="checked" noStyle>
                  <Checkbox>Ghi nhớ đăng nhập (7 ngày)</Checkbox>
                </Form.Item>
                <Button type="link" size="small" onClick={openForgotModal} style={{ padding: 0, fontWeight: 600 }}>
                  Quên mật khẩu? (Nhận mã OTP qua Gmail)
                </Button>
              </div>

              <Button type="primary" htmlType="submit" size="large" block loading={loading} style={{ height: 44, fontWeight: 600 }}>
                Đăng nhập hệ thống
              </Button>

              <Button
                size="large"
                block
                icon={<HomeOutlined style={{ color: '#059669' }} />}
                onClick={() => navigate('/xem-phong')}
                style={{
                  marginTop: 10,
                  height: 42,
                  fontWeight: 600,
                  color: '#059669',
                  borderColor: '#86efac',
                  background: '#f0fdf4',
                }}
              >
                Xem phòng trọ (Chưa cần đăng nhập)
              </Button>
            </Form>

            <Divider style={{ margin: '20px 0', fontSize: 13, color: '#94a3b8' }}>
              HOẶC ĐĂNG NHẬP NHANH (QUICK DEMO)
            </Divider>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Button
                icon={<CrownOutlined style={{ color: '#d946ef' }} />}
                onClick={() => handleQuickLogin(VaiTro.ADMIN)}
              >
                Admin (Quản trị)
              </Button>

              <Button
                type="dashed"
                icon={<ShopOutlined style={{ color: '#2563eb' }} />}
                onClick={() => handleQuickLogin(VaiTro.QUAN_LY)}
                style={{ borderColor: '#2563eb', color: '#2563eb', fontWeight: 600 }}
              >
                Chủ trọ / Quản lý
              </Button>

              <Button
                icon={<TeamOutlined style={{ color: '#ea580c' }} />}
                onClick={() => handleQuickLogin(VaiTro.NHAN_VIEN)}
              >
                Nhân viên
              </Button>

              <Button
                icon={<SolutionOutlined style={{ color: '#16a34a' }} />}
                onClick={() => handleQuickLogin(VaiTro.NGUOI_THUE)}
              >
                Khách thuê phòng
              </Button>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Modal Quên mật khẩu qua OTP Gmail (2 bước) */}
      <Modal
        open={forgotModalOpen}
        onCancel={() => setForgotModalOpen(false)}
        footer={null}
        width={480}
        destroyOnClose
        title={
          <Space size={8}>
            <SafetyOutlined style={{ color: '#2563eb' }} />
            <span>Khôi Phục Mật Khẩu Qua Gmail OTP</span>
          </Space>
        }
      >
        <Steps
          current={forgotStep}
          size="small"
          style={{ marginBottom: 20, marginTop: 8 }}
          items={[
            { title: 'Nhập Email nhận OTP' },
            { title: 'Xác thực OTP & Đặt mật khẩu' },
          ]}
        />

        {forgotError && (
          <Alert message={forgotError} type="error" showIcon style={{ marginBottom: 14 }} />
        )}

        {forgotStep === 0 ? (
          <Form
            form={forgotFormStep1}
            layout="vertical"
            onFinish={(vals) => handleSendOtp(vals.email)}
          >
            <Form.Item
              label="Email tài khoản cần khôi phục"
              name="email"
              rules={[
                { required: true, message: 'Vui lòng nhập email!' },
                { type: 'email', message: 'Email không đúng định dạng!' },
              ]}
            >
              <Input size="large" prefix={<MailOutlined />} placeholder="VD: dungcter999@gmail.com" />
            </Form.Item>

            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message="Hệ thống sẽ gửi mã OTP gồm 6 chữ số (có hiệu lực 10 phút) về hộp thư Gmail đã đăng ký."
            />

            <div style={{ textAlign: 'right' }}>
              <Space>
                <Button onClick={() => setForgotModalOpen(false)}>Đóng</Button>
                <Button type="primary" htmlType="submit" loading={otpSending} icon={<MailOutlined />}>
                  Gửi mã OTP về Gmail
                </Button>
              </Space>
            </div>
          </Form>
        ) : (
          <Form
            form={forgotFormStep2}
            layout="vertical"
            onFinish={handleResetPasswordWithOtp}
          >
            <div
              style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: 8,
                padding: '10px 12px',
                marginBottom: 14,
                fontSize: 13,
                color: '#166534',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <span>
                Đã gửi OTP tới: <strong>{forgotEmail}</strong>
              </span>
              <Space size={8}>
                <Button
                  type="link"
                  size="small"
                  loading={otpSending}
                  onClick={() => handleSendOtp(forgotEmail)}
                  style={{ padding: 0 }}
                >
                  Gửi lại mã
                </Button>
                <Button
                  type="link"
                  size="small"
                  onClick={() => {
                    setForgotStep(0);
                    setForgotError('');
                  }}
                  style={{ padding: 0 }}
                >
                  Đổi email
                </Button>
              </Space>
            </div>

            <Form.Item
              label="Mã OTP (6 chữ số trong Gmail)"
              name="otp"
              rules={[
                { required: true, message: 'Vui lòng nhập mã OTP!' },
                { pattern: /^\d{6}$/, message: 'Mã OTP phải gồm đúng 6 chữ số!' },
              ]}
            >
              <Input
                size="large"
                maxLength={6}
                placeholder="VD: 123456"
                style={{ letterSpacing: 4, fontWeight: 700 }}
              />
            </Form.Item>

            <Form.Item
              label="Mật khẩu mới"
              name="matKhauMoi"
              rules={[
                { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
                { min: 6, message: 'Mật khẩu mới phải từ 6 ký tự trở lên!' },
              ]}
            >
              <Input.Password size="large" prefix={<LockOutlined />} placeholder="Ít nhất 6 ký tự" />
            </Form.Item>

            <Form.Item
              label="Xác nhận mật khẩu mới"
              name="confirmPassword"
              dependencies={['matKhauMoi']}
              rules={[
                { required: true, message: 'Vui lòng xác nhận mật khẩu mới!' },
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
              <Input.Password size="large" prefix={<LockOutlined />} placeholder="Nhập lại mật khẩu mới" />
            </Form.Item>

            <div style={{ textAlign: 'right' }}>
              <Space>
                <Button onClick={() => setForgotModalOpen(false)}>Hủy</Button>
                <Button type="primary" htmlType="submit" loading={resetSubmitting}>
                  Xác nhận đặt lại mật khẩu
                </Button>
              </Space>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );
};
