import React from 'react';
import { Button, Col, Form, Input, InputNumber, Modal, Row, Space } from 'antd';
import type { FormInstance } from 'antd';
import { EditOutlined, LockOutlined } from '@ant-design/icons';
import { HopDongItem } from '../../api/mockData';
import { formatDateVN } from '../../utils/formatDate';
import { formatMoneyInput } from '../../utils/formatCurrency';

interface HopDongEditModalProps {
  contract: HopDongItem | null;
  form: FormInstance;
  onCancel: () => void;
  onFinish: (values: any) => void;
}

export const HopDongEditModal: React.FC<HopDongEditModalProps> = ({
  contract,
  form,
  onCancel,
  onFinish,
}) => (
  <Modal
    title={
      <div>
        <span>Sửa Hợp Đồng: {contract?.maHopDong}</span>
        <div style={{ fontSize: 12, fontWeight: 400, color: '#64748b', marginTop: 2 }}>
          Điều chỉnh ngày đóng tiền, chu kỳ, đơn giá hoặc quy định cho các kỳ thu tiếp theo
        </div>
      </div>
    }
    open={!!contract}
    onCancel={onCancel}
    footer={null}
    width={600}
    destroyOnClose
  >
    {contract && (
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: 16,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
            <LockOutlined style={{ marginRight: 6, color: '#64748b' }} />
            Thông tin cố định (được khóa để bảo toàn chứng từ &amp; lịch sử hóa đơn)
          </div>
          <Row gutter={[12, 8]}>
            <Col span={12}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Mã hợp đồng</div>
              <Input size="small" value={contract.maHopDong} disabled prefix={<LockOutlined />} />
            </Col>
            <Col span={12}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Phòng thuê</div>
              <Input size="small" value={`Phòng ${contract.maPhong}`} disabled prefix={<LockOutlined />} />
            </Col>
            <Col span={12}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>
                Người đại diện (Đổi tại mục Thành viên)
              </div>
              <Input
                size="small"
                value={`${contract.tenNguoiDaiDien} (${contract.sdtNguoiDaiDien})`}
                disabled
                prefix={<LockOutlined />}
              />
            </Col>
            <Col span={12}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>
                Thời hạn (Đổi tại mục Gia hạn)
              </div>
              <Input
                size="small"
                value={`${formatDateVN(contract.ngayBatDau)} → ${formatDateVN(contract.ngayKetThuc)}`}
                disabled
                prefix={<LockOutlined />}
              />
            </Col>
          </Row>
        </div>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="Ngày đóng tiền hàng tháng (1 - 28)"
              name="ngayThanhToanHangThang"
              rules={[{ required: true, message: 'Vui lòng chọn ngày đóng tiền (1-28)' }]}
            >
              <InputNumber min={1} max={28} style={{ width: '100%' }} addonBefore="Ngày" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Chu kỳ thanh toán (cố định)"
              name="chuKyThanhToan"
              rules={[{ required: true, message: 'Chu kỳ thanh toán cố định 1 tháng/lần' }]}
              extra="Cố định 1 tháng/lần"
            >
              <InputNumber min={1} max={1} disabled style={{ width: '100%' }} addonAfter="tháng / lần" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="Giá thuê phòng (VNĐ/tháng)"
              name="tienThue"
              rules={[{ required: true, message: 'Vui lòng nhập tiền thuê' }]}
              extra="Chỉ áp dụng cho hóa đơn lập sau thời điểm sửa"
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1000}
                step={100000}
                formatter={formatMoneyInput}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Tiền cọc giữ chỗ (VNĐ)"
              name="tienCoc"
              rules={[{ required: true, message: 'Vui lòng nhập tiền cọc' }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={0}
                step={100000}
                formatter={formatMoneyInput}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Điều khoản & Quy định riêng" name="quyDinh">
          <Input.TextArea rows={3} placeholder="Quy định giờ giấc, vệ sinh, giữ gìn tài sản..." />
        </Form.Item>

        <div style={{ textAlign: 'right', marginTop: 16 }}>
          <Space>
            <Button onClick={onCancel}>Hủy</Button>
            <Button type="primary" htmlType="submit" icon={<EditOutlined />}>
              Lưu điều chỉnh hợp đồng
            </Button>
          </Space>
        </div>
      </Form>
    )}
  </Modal>
);
