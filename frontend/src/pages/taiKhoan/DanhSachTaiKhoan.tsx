import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Table,
  Button,
  Tag,
  Space,
  Card,
  Input,
  Select,
  Modal,
  Form,
  Popconfirm,
  Row,
  Col,
  Statistic,
  Alert,
  Tooltip,
  message,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  LockOutlined,
  UnlockOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { nguoiDungApi, NguoiDungItem } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { formatDateVN } from '../../utils/formatDate';

export const DanhSachTaiKhoan: React.FC = () => {
  const { user, role } = useAuth();
  const { realtimeVersion, lastRealtimeEvent } = useData();
  const navigate = useNavigate();

  const isAdmin = role === VaiTro.ADMIN;
  const isManager = role === VaiTro.QUAN_LY;
  const canAccess = isAdmin || isManager;

  const [accounts, setAccounts] = useState<NguoiDungItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterRole, setFilterRole] = useState<VaiTro | 'ALL'>('ALL');

  // Modal Tạo / Sửa tài khoản
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<NguoiDungItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  // Modal Đặt lại mật khẩu
  const [resetTarget, setResetTarget] = useState<NguoiDungItem | null>(null);
  const [resetForm] = Form.useForm();

  const fetchAccounts = useCallback(async (silent = false) => {
    if (!canAccess) return;
    if (!silent) {
      setLoading(true);
    }
    try {
      const data = await nguoiDungApi.getAll();
      setAccounts(data);
    } catch (err) {
      if (!silent) {
        message.error(extractApiErrorMessage(err, 'Không thể tải danh sách tài khoản!'));
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [canAccess]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts, role]);

  useEffect(() => {
    if (realtimeVersion === 0) return;
    const domain = lastRealtimeEvent?.domain;
    if (!domain || ['NGUOI_DUNG', 'NGUOI_THUE'].includes(domain)) {
      void fetchAccounts(true);
    }
  }, [realtimeVersion, lastRealtimeEvent, fetchAccounts]);

  const accountSuggestions = useMemo(
    () =>
      accounts.map((acc) => ({
        value: acc.hoTen || acc.email,
        label: acc.hoTen,
        subLabel: [acc.email, acc.soDienThoai].filter(Boolean).join(' • '),
        tag: acc.vaiTro,
      })),
    [accounts]
  );

  if (!canAccess) {
    return (
      <Card style={{ borderRadius: 12, textAlign: 'center', padding: '40px 20px' }}>
        <Alert
          type="warning"
          showIcon
          message="Giới Hạn Phân Quyền (RBAC)"
          description="Trang Quản lý tài khoản chỉ dành cho Quản trị viên (Admin) và Chủ trọ / Quản lý."
          style={{ maxWidth: 600, margin: '0 auto 20px auto', textAlign: 'left' }}
        />
        <Button type="primary" onClick={() => navigate('/')}>
          Quay về trang chủ
        </Button>
      </Card>
    );
  }

  // Danh sách vai trò được phép tạo theo phân cấp RBAC
  const allowedRoleOptions = isAdmin
    ? [
        { value: VaiTro.ADMIN, label: 'Quản trị viên (Admin)' },
        { value: VaiTro.QUAN_LY, label: 'Chủ trọ / Quản lý' },
        { value: VaiTro.NHAN_VIEN, label: 'Nhân viên vận hành / thu tiền' },
        { value: VaiTro.NGUOI_THUE, label: 'Khách thuê phòng' },
      ]
    : [
        { value: VaiTro.NHAN_VIEN, label: 'Nhân viên vận hành / thu tiền' },
        { value: VaiTro.NGUOI_THUE, label: 'Khách thuê phòng' },
      ];

  const getRoleTag = (r: VaiTro) => {
    switch (r) {
      case VaiTro.ADMIN:
        return <Tag color="magenta">Admin</Tag>;
      case VaiTro.QUAN_LY:
        return <Tag color="blue">Chủ trọ / Quản lý</Tag>;
      case VaiTro.NHAN_VIEN:
        return <Tag color="orange">Nhân viên</Tag>;
      case VaiTro.NGUOI_THUE:
        return <Tag color="green">Khách thuê</Tag>;
      default:
        return <Tag>{r}</Tag>;
    }
  };

  const handleOpenAdd = () => {
    setEditingAccount(null);
    form.resetFields();
    form.setFieldsValue({
      vaiTro: VaiTro.NHAN_VIEN,
      matKhau: '123456',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (record: NguoiDungItem) => {
    setEditingAccount(record);
    form.setFieldsValue({
      hoTen: record.hoTen,
      email: record.email,
      soDienThoai: record.soDienThoai,
      vaiTro: record.vaiTro,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (values: any) => {
    setSubmitting(true);
    try {
      if (editingAccount) {
        await nguoiDungApi.update(editingAccount.id, {
          hoTen: values.hoTen,
          soDienThoai: values.soDienThoai,
          vaiTro: values.vaiTro,
        });
        message.success('Cập nhật thông tin tài khoản thành công!');
      } else {
        await nguoiDungApi.create({
          hoTen: values.hoTen,
          email: values.email,
          matKhau: values.matKhau,
          soDienThoai: values.soDienThoai,
          vaiTro: values.vaiTro,
        });
        message.success('Tạo tài khoản mới và lưu vào CSDL thành công!');
      }
      setIsModalOpen(false);
      await fetchAccounts();
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLock = async (record: NguoiDungItem) => {
    try {
      await nguoiDungApi.toggleTrangThai(record.id);
      message.success(
        record.trangThai
          ? `Đã khóa tài khoản ${record.email}!`
          : `Đã mở khóa tài khoản ${record.email}!`
      );
      await fetchAccounts();
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    }
  };

  const handleDelete = async (record: NguoiDungItem) => {
    try {
      await nguoiDungApi.delete(record.id);
      message.success(`Đã xóa tài khoản ${record.email}!`);
      await fetchAccounts();
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    }
  };

  const handleOpenResetPassword = (record: NguoiDungItem) => {
    setResetTarget(record);
    resetForm.resetFields();
    resetForm.setFieldsValue({ matKhauMoi: '123456' });
  };

  const handleResetPassword = async (values: { matKhauMoi: string }) => {
    if (!resetTarget) return;
    setSubmitting(true);
    try {
      await nguoiDungApi.resetPassword(resetTarget.id, values.matKhauMoi);
      message.success(`Đã đặt lại mật khẩu mới cho tài khoản ${resetTarget.email}!`);
      setResetTarget(null);
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredData = accounts.filter((acc) => {
    const matchSearch = matchesSearch(
      searchText,
      acc.hoTen,
      acc.email,
      acc.soDienThoai,
      acc.vaiTro
    );
    const matchRole = filterRole === 'ALL' || acc.vaiTro === filterRole;
    return matchSearch && matchRole;
  });

  const activeCount = accounts.filter((a) => a.trangThai).length;
  const lockedCount = accounts.filter((a) => !a.trangThai).length;
  const staffCount = accounts.filter((a) => a.vaiTro === VaiTro.NHAN_VIEN).length;

  const columns = [
    {
      title: 'Họ và tên',
      dataIndex: 'hoTen',
      key: 'hoTen',
      render: (text: string, record: NguoiDungItem) => {
        const isSelf = user?.email?.toLowerCase() === record.email.toLowerCase();
        return (
          <div>
            <strong style={{ color: '#0f172a' }}>{text}</strong>
            {isSelf && (
              <Tag color="cyan" style={{ marginLeft: 8, fontSize: 11 }}>
                Bạn
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: 'Email đăng nhập',
      dataIndex: 'email',
      key: 'email',
      render: (email: string) => <span style={{ color: '#1d4ed8', fontWeight: 500 }}>{email}</span>,
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'soDienThoai',
      key: 'soDienThoai',
      render: (sdt?: string) => sdt || <span style={{ color: '#94a3b8' }}>Chưa cập nhật</span>,
    },
    {
      title: 'Vai trò',
      dataIndex: 'vaiTro',
      key: 'vaiTro',
      render: (r: VaiTro, record: NguoiDungItem) => (
        <Space size={4}>
          {getRoleTag(r)}
          {record.maPhong && <Tag color="geekblue">P.{record.maPhong}</Tag>}
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (active: boolean) =>
        active ? (
          <Tag color="success" icon={<CheckCircleOutlined />}>
            Đang hoạt động
          </Tag>
        ) : (
          <Tag color="error" icon={<StopOutlined />}>
            Đã khóa
          </Tag>
        ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d?: string) => (
        <span style={{ whiteSpace: 'nowrap', color: '#64748b' }}>{formatDateVN(d)}</span>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: NguoiDungItem) => {
        const isSelf = user?.email?.toLowerCase() === record.email.toLowerCase();
        return (
          <Space size="small">
            <Tooltip title="Sửa thông tin">
              <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)} />
            </Tooltip>
            <Tooltip title="Đặt lại mật khẩu">
              <Button
                size="small"
                icon={<KeyOutlined />}
                onClick={() => handleOpenResetPassword(record)}
              />
            </Tooltip>
            <Tooltip title={isSelf ? 'Không thể tự khóa tài khoản đang dùng' : record.trangThai ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}>
              <Popconfirm
                title={record.trangThai ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'}
                description={
                  record.trangThai
                    ? 'Người dùng sẽ không thể đăng nhập hệ thống sau khi bị khóa.'
                    : 'Người dùng sẽ có thể đăng nhập lại hệ thống.'
                }
                onConfirm={() => handleToggleLock(record)}
                okText="Xác nhận"
                cancelText="Hủy"
                disabled={isSelf}
              >
                <Button
                  size="small"
                  disabled={isSelf}
                  danger={record.trangThai}
                  icon={record.trangThai ? <LockOutlined /> : <UnlockOutlined />}
                />
              </Popconfirm>
            </Tooltip>
            <Tooltip title={isSelf ? 'Không thể tự xóa tài khoản đang dùng' : 'Xóa tài khoản'}>
              <Popconfirm
                title="Xác nhận xóa tài khoản này?"
                description="Nếu tài khoản khách thuê đang có hợp đồng hiệu lực, hệ thống sẽ chặn xóa."
                onConfirm={() => handleDelete(record)}
                okText="Xóa"
                cancelText="Hủy"
                disabled={isSelf}
              >
                <Button size="small" danger disabled={isSelf} icon={<DeleteOutlined />} />
              </Popconfirm>
            </Tooltip>
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <Alert
        type="info"
        showIcon
        icon={<SafetyCertificateOutlined />}
        message={
          isAdmin
            ? 'Quyền Quản Trị Viên (Admin): Toàn quyền tạo, chỉnh sửa, khóa và đặt lại mật khẩu cho tất cả 4 vai trò.'
            : 'Quyền Chủ Trọ / Quản Lý: Được tạo và quản lý tài khoản cấp dưới (Nhân viên & Khách thuê). Không thể can thiệp tài khoản Admin / Quản lý.'
        }
        style={{ marginBottom: 16, borderRadius: 10 }}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#1e293b' }}>Quản Lý Tài Khoản Hệ Thống</h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            Tạo tài khoản nhân viên mới, cấp tài khoản khách thuê, khóa tài khoản và đặt lại mật khẩu
          </p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={handleOpenAdd}>
          Tạo tài khoản mới
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} md={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic
              title="Tổng tài khoản"
              value={accounts.length}
              prefix={<TeamOutlined style={{ color: '#2563eb' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic
              title="Đang hoạt động"
              value={activeCount}
              valueStyle={{ color: '#16a34a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic
              title="Đã khóa"
              value={lockedCount}
              valueStyle={{ color: '#dc2626' }}
              prefix={<StopOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic
              title="Tài khoản Nhân viên"
              value={staffCount}
              valueStyle={{ color: '#ea580c' }}
            />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginBottom: 20, borderRadius: 12 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={14}>
            <SearchSuggestInput
              placeholder="Tìm theo họ tên, email đăng nhập, số điện thoại..."
              value={searchText}
              onChange={setSearchText}
              suggestions={accountSuggestions}
            />
          </Col>
          <Col xs={24} md={10}>
            <Select
              style={{ width: '100%' }}
              value={filterRole}
              onChange={(val) => setFilterRole(val)}
              options={[
                { value: 'ALL', label: isAdmin ? 'Tất cả vai trò' : 'Tất cả (Nhân viên & Khách thuê)' },
                ...allowedRoleOptions,
              ]}
            />
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Table
          columns={columns}
          dataSource={filteredData}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 8 }}
        />
      </Card>

      {/* Modal Tạo / Sửa tài khoản */}
      <Modal
        title={editingAccount ? `Cập nhật tài khoản: ${editingAccount.email}` : 'Tạo Tài Khoản Mới'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item
            label="Họ và tên"
            name="hoTen"
            rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
          >
            <Input placeholder="VD: Nguyễn Văn An" />
          </Form.Item>

          <Form.Item
            label="Email đăng nhập"
            name="email"
            rules={[
              { required: true, message: 'Vui lòng nhập email' },
              { type: 'email', message: 'Email không đúng định dạng' },
            ]}
          >
            <Input placeholder="VD: nhanvien2@phongtro.com" disabled={!!editingAccount} />
          </Form.Item>

          {!editingAccount && (
            <Form.Item
              label="Mật khẩu khởi tạo"
              name="matKhau"
              rules={[
                { required: true, message: 'Vui lòng nhập mật khẩu' },
                { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
              ]}
              extra="Mật khẩu sẽ được mã hóa BCrypt an toàn trên máy chủ (mặc định gợi ý: 123456)"
            >
              <Input.Password placeholder="Nhập mật khẩu tối thiểu 6 ký tự" />
            </Form.Item>
          )}

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Số điện thoại" name="soDienThoai">
                <Input placeholder="09xxxxxxxx" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Vai trò (Phân quyền)"
                name="vaiTro"
                rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
              >
                <Select
                  options={allowedRoleOptions}
                  disabled={
                    !!editingAccount &&
                    user?.email?.toLowerCase() === editingAccount.email.toLowerCase()
                  }
                />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {editingAccount ? 'Lưu thay đổi' : 'Tạo tài khoản'}
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* Modal Đặt lại mật khẩu */}
      <Modal
        title={`Đặt lại mật khẩu: ${resetTarget?.email}`}
        open={!!resetTarget}
        onCancel={() => setResetTarget(null)}
        footer={null}
        destroyOnClose
      >
        <Form form={resetForm} layout="vertical" onFinish={handleResetPassword}>
          <Form.Item
            label="Mật khẩu mới"
            name="matKhauMoi"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới' },
              { min: 6, message: 'Mật khẩu mới tối thiểu 6 ký tự' },
            ]}
          >
            <Input.Password placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)" />
          </Form.Item>
          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setResetTarget(null)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                Cập nhật mật khẩu
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
