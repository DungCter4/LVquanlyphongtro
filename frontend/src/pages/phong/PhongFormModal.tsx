import React from 'react';
import { Alert, Button, Col, Form, Input, InputNumber, Modal, Row, Select, Space, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import { KhuNhaItem, PhongItem } from '../../api/mockData';
import { TrangThaiPhong } from '../../types';
import { formatCurrencyVND, formatMoneyInput } from '../../utils/formatCurrency';

const INTERIOR_PRESETS = [
  'Máy lạnh',
  'Giường 1m6',
  'Tủ quần áo',
  'Máy nước nóng',
  'Gác lửng',
  'Ban công',
  'Tủ lạnh mini',
  'Kệ bếp mini',
  'Bàn học',
  'Wifi tốc độ cao',
];

const ROOM_STATUS_OPTIONS = [
  { value: TrangThaiPhong.TRONG, label: 'Trống' },
  { value: TrangThaiPhong.DANG_THUE, label: 'Đang thuê' },
  { value: TrangThaiPhong.DA_DAT, label: 'Đã đặt' },
  { value: TrangThaiPhong.DANG_SUA_CHUA, label: 'Đang sửa chữa' },
  { value: TrangThaiPhong.CHO_THANH_LY, label: 'Chờ thanh lý' },
  { value: TrangThaiPhong.NGUNG_SU_DUNG, label: 'Ngưng sử dụng' },
];

interface PhongFormModalProps {
  open: boolean;
  editingPhong: PhongItem | null;
  form: FormInstance;
  isStaff: boolean;
  isManagerOrAdmin: boolean;
  khuNhaList: KhuNhaItem[];
  onClose: () => void;
  onSave: (values: any) => void;
  onOpenPhotos: (phongId: number) => void;
}

export const PhongFormModal: React.FC<PhongFormModalProps> = ({
  open,
  editingPhong,
  form,
  isStaff,
  isManagerOrAdmin,
  khuNhaList,
  onClose,
  onSave,
  onOpenPhotos,
}) => {
  const handleToggleInteriorPreset = (preset: string) => {
    const current: string = form.getFieldValue('noiThat') || '';
    const items = current
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = items.some((i) => i.toLowerCase() === preset.toLowerCase());
    const next = exists
      ? items.filter((i) => i.toLowerCase() !== preset.toLowerCase())
      : [...items, preset];
    form.setFieldValue('noiThat', next.join(', '));
  };

  return (
    <Modal
      title={
        editingPhong
          ? isStaff
            ? `Cập Nhật Trạng Thái Phòng ${editingPhong.maPhong}`
            : `Cập Nhật Phòng ${editingPhong.maPhong}`
          : 'Thêm Phòng Mới'
      }
      open={open}
      onCancel={onClose}
      footer={null}
      width={isStaff ? 460 : 620}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={onSave}>
        {isStaff && editingPhong ? (
          <>
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message="Quyền Nhân viên: Chỉ được phép cập nhật trạng thái phòng. Các thông tin chi tiết do Chủ trọ / Quản lý quản trị."
            />
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 16,
                fontSize: 13,
                color: '#334155',
              }}
            >
              <div>
                <strong>{editingPhong.tenPhong}</strong> ({editingPhong.tenKhu})
              </div>
              <div style={{ marginTop: 4, color: '#64748b' }}>
                Tầng {editingPhong.tang} • {editingPhong.dienTich} m² •{' '}
                {formatCurrencyVND(editingPhong.giaThue)}/tháng • Tối đa{' '}
                {editingPhong.soNguoiToiDa} người
              </div>
            </div>
            <Form.Item
              label="Trạng thái phòng"
              name="trangThai"
              rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
            >
              <Select options={ROOM_STATUS_OPTIONS} />
            </Form.Item>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <Space>
                <Button onClick={onClose}>Hủy</Button>
                <Button type="primary" htmlType="submit">
                  Cập nhật trạng thái
                </Button>
              </Space>
            </div>
          </>
        ) : (
          <>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Khu nhà"
                  name="khuNhaId"
                  rules={[{ required: true, message: 'Vui lòng chọn khu nhà' }]}
                >
                  <Select options={khuNhaList.map((k) => ({ value: k.id, label: k.tenKhu }))} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Mã phòng"
                  name="maPhong"
                  rules={[{ required: true, message: 'Vui lòng nhập mã phòng (VD: A101)' }]}
                >
                  <Input placeholder="A101" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Tên hiển thị phòng"
                  name="tenPhong"
                  rules={[{ required: true, message: 'Vui lòng nhập tên phòng' }]}
                >
                  <Input placeholder="Phòng 101" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Tầng" name="tang" rules={[{ required: true, message: 'Vui lòng chọn tầng' }]}>
                  <InputNumber min={1} max={10} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Diện tích (m²)"
                  name="dienTich"
                  rules={[{ required: true, message: 'Vui lòng nhập diện tích' }]}
                >
                  <InputNumber min={10} max={100} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Giá thuê (đ/tháng)"
                  name="giaThue"
                  rules={[{ required: true, message: 'Vui lòng nhập giá thuê' }]}
                >
                  <InputNumber
                    min={500000}
                    step={100000}
                    style={{ width: '100%' }}
                    formatter={formatMoneyInput}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item label="Số người tối đa" name="soNguoiToiDa">
                  <InputNumber min={1} max={10} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Trạng thái" name="trangThai" rules={[{ required: true }]}>
                  <Select options={ROOM_STATUS_OPTIONS} />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Nội thất & Tiện nghi (ngăn cách bằng dấu phẩy)"
              name="noiThat"
              style={{ marginBottom: 8 }}
            >
              <Input.TextArea rows={2} placeholder="Máy lạnh Daikin, Giường 1m6, Tủ quần áo, Nóng lạnh..." />
            </Form.Item>

            <div style={{ marginBottom: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#64748b', marginRight: 4 }}>Chọn nhanh:</span>
              {INTERIOR_PRESETS.map((preset) => (
                <Tag
                  key={preset}
                  color="blue"
                  style={{ cursor: 'pointer', margin: 0, borderRadius: 12 }}
                  onClick={() => handleToggleInteriorPreset(preset)}
                >
                  + {preset}
                </Tag>
              ))}
            </div>

            <Form.Item label="Mô tả phòng" name="moTa">
              <Input.TextArea rows={2} placeholder="Phòng thoáng mát, có ban công, giờ giấc tự do..." />
            </Form.Item>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
              {editingPhong && isManagerOrAdmin ? (
                <Button icon={<PictureOutlined />} onClick={() => onOpenPhotos(editingPhong.id)}>
                  Quản lý ảnh phòng ({editingPhong.hinhAnhList?.length || 0})
                </Button>
              ) : (
                <span />
              )}
              <Space>
                <Button onClick={onClose}>Hủy</Button>
                <Button type="primary" htmlType="submit">
                  Lưu thông tin
                </Button>
              </Space>
            </div>
          </>
        )}
      </Form>
    </Modal>
  );
};
