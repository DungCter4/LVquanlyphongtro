import React, { useMemo, useState } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Table,
  Button,
  Tag,
  Space,
  Card,
  Input,
  Modal,
  Form,
  InputNumber,
  Select,
  Switch,
  Popconfirm,
  Row,
  Col,
  message,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  AppstoreOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import { DichVuItem } from '../../api/mockData';
import { VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';

export const DanhSachDichVu: React.FC = () => {
  const { role } = useAuth();
  const { dichVuList: services, addDichVu, updateDichVu, deleteDichVu } = useData();
  const [searchText, setSearchText] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<DichVuItem | null>(null);
  const [form] = Form.useForm();

  const isManagerOrAdmin = role === VaiTro.QUAN_LY || role === VaiTro.ADMIN;

  const getUnitTag = (unit: string) => {
    switch (unit) {
      case 'THANG':
        return <Tag color="blue">Theo Tháng</Tag>;
      case 'NGUOI':
        return <Tag color="green">Theo Người</Tag>;
      case 'SO_LUONG':
        return <Tag color="orange">Theo Số Lượng</Tag>;
      default:
        return <Tag>{unit}</Tag>;
    }
  };

  const handleOpenAdd = () => {
    setEditingService(null);
    form.resetFields();
    form.setFieldsValue({
      donViTinh: 'THANG',
      donGia: 100000,
      trangThai: true,
      icon: '⚙️',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (record: DichVuItem) => {
    setEditingService(record);
    const safeUnit = (record.donViTinh as string) === 'LAN' ? 'NGUOI' : record.donViTinh;
    form.setFieldsValue({
      ...record,
      donViTinh: safeUnit,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const res = await deleteDichVu(id);
    if (res.success) {
      message.success('Đã xóa dịch vụ thành công!');
    } else {
      message.error(res.message);
    }
  };

  const handleSave = async (values: any) => {
    if (editingService) {
      const res = await updateDichVu({
        ...editingService,
        ...values,
      });
      if (res.success) {
        message.success('Cập nhật dịch vụ thành công!');
      } else {
        message.error(res.message);
        return;
      }
    } else {
      const res = await addDichVu(values);
      if (res.success) {
        message.success('Thêm dịch vụ mới thành công!');
      } else {
        message.error(res.message);
        return;
      }
    }
    setIsModalOpen(false);
  };

  const serviceSuggestions = useMemo(
    () =>
      services.map((s) => ({
        value: s.tenDichVu,
        label: s.tenDichVu,
        subLabel: s.moTa || undefined,
        tag: s.donViTinh,
      })),
    [services]
  );

  const filteredData = services.filter((s) =>
    matchesSearch(searchText, s.tenDichVu, s.moTa, s.donViTinh)
  );

  const columns = [
    {
      title: 'Tên dịch vụ tiện ích',
      key: 'tenDichVu',
      render: (_: any, r: DichVuItem) => (
        <Space>
          <span style={{ fontSize: 20 }}>{r.icon || '📌'}</span>
          <div>
            <strong style={{ color: '#0f172a', fontSize: 14 }}>{r.tenDichVu}</strong>
            <div style={{ color: '#64748b', fontSize: 12 }}>{r.moTa}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'Đơn giá',
      dataIndex: 'donGia',
      key: 'donGia',
      render: (price: number) => (
        <span style={{ color: '#059669', fontWeight: 700, fontSize: 15 }}>
          {new Intl.NumberFormat('vi-VN').format(price)} đ
        </span>
      ),
    },
    {
      title: 'Đơn vị tính',
      dataIndex: 'donViTinh',
      key: 'donViTinh',
      render: (unit: string) => getUnitTag(unit),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (st: boolean) =>
        st ? (
          <Tag color="success">Đang cung cấp</Tag>
        ) : (
          <Tag color="default">Tạm ngưng</Tag>
        ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: DichVuItem) => (
        <Space>
          {isManagerOrAdmin ? (
            <>
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => handleOpenEdit(record)}
              />
              <Popconfirm
                title="Xác nhận xóa dịch vụ này?"
                okText="Xóa"
                cancelText="Hủy"
                onConfirm={() => handleDelete(record.id)}
              >
                <Button size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </>
          ) : (
            <Tag color="default">Chỉ xem</Tag>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Danh Mục Dịch Vụ & Tiện Ích</h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isManagerOrAdmin
              ? 'Quản lý bảng giá các dịch vụ dùng chung (Wifi, Rác, Giữ xe, Vệ sinh...) tính vào hóa đơn hàng tháng'
              : 'Bảng giá niêm yết các dịch vụ tiện ích tại khu trọ'}
          </p>
        </div>
        {isManagerOrAdmin && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={handleOpenAdd}
            style={{ borderRadius: 8, fontWeight: 600 }}
          >
            Thêm dịch vụ mới
          </Button>
        )}
      </div>

      <Card style={{ marginBottom: 20, borderRadius: 12 }}>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <SearchSuggestInput
              placeholder="Tìm theo tên dịch vụ, mô tả..."
              value={searchText}
              onChange={setSearchText}
              suggestions={serviceSuggestions}
            />
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Table columns={columns} dataSource={filteredData} rowKey="id" pagination={false} />
      </Card>

      {/* Modal Thêm / Sửa Dịch Vụ */}
      <Modal
        title={editingService ? 'Cập Nhật Dịch Vụ' : 'Thêm Dịch Vụ Mới'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={16}>
            <Col span={18}>
              <Form.Item
                label="Tên dịch vụ"
                name="tenDichVu"
                rules={[{ required: true, message: 'Vui lòng nhập tên dịch vụ' }]}
              >
                <Input placeholder="Ví dụ: Giữ xe máy, Wifi..." />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Biểu tượng" name="icon">
                <Input placeholder="Icon emoji: 🛵" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Đơn giá (VNĐ)"
                name="donGia"
                rules={[{ required: true, message: 'Vui lòng nhập đơn giá' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  step={10000}
                  formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Đơn vị tính"
                name="donViTinh"
                rules={[{ required: true }]}
              >
                <Select
                  options={[
                    { value: 'THANG', label: 'Theo Tháng (/phòng)' },
                    { value: 'NGUOI', label: 'Theo Người (/người)' },
                    { value: 'SO_LUONG', label: 'Theo Số Lượng (/chiếc)' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Mô tả chi tiết" name="moTa">
            <Input.TextArea rows={3} placeholder="Mô tả tiêu chuẩn dịch vụ, chu kỳ cung cấp..." />
          </Form.Item>

          <Form.Item label="Trạng thái kích hoạt" name="trangThai" valuePropName="checked">
            <Switch checkedChildren="Đang dùng" unCheckedChildren="Tạm dừng" />
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit">
                Lưu dịch vụ
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
