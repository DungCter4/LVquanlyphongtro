import React from 'react';
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal, Space } from 'antd';
import type { FormInstance } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { DangKyThueItem } from '../../api/services';
import { getTodayVNISO } from '../../utils/formatDate';
import { formatMoneyInput, parseMoneyInput } from '../../utils/formatCurrency';

export const MAX_DEPOSIT_HOLD_DAYS = 30;

interface DangKyDepositModalProps {
  depositItem: DangKyThueItem | null;
  form: FormInstance;
  loading: boolean;
  onCancel: () => void;
  onFinish: (values: { tienCoc: number; hanGiuCoc?: Dayjs; ghiChu?: string }) => void;
}

export const DangKyDepositModal: React.FC<DangKyDepositModalProps> = ({
  depositItem,
  form,
  loading,
  onCancel,
  onFinish,
}) => (
  <Modal
    open={!!depositItem}
    onCancel={onCancel}
    footer={null}
    destroyOnClose
    title={`Nhận Tiền Cọc Giữ Phòng ${depositItem?.maPhong}`}
  >
    <Form form={form} layout="vertical" onFinish={onFinish}>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 14, borderRadius: 8, fontSize: 12.5 }}
        message="Quy định giữ cọc phòng"
        description="Thời hạn giữ cọc mặc định 7 ngày (tối đa 30 ngày). Trước hạn 1–2 ngày hệ thống nhắc khách; quá hạn 1–3 ngày cảnh báo hàng ngày; quá hạn > 3 ngày không nhận phòng / không gia hạn sẽ tự động hủy đơn, tính mất cọc và mở lại phòng Trống."
      />
      <Form.Item
        label="Số tiền cọc giữ chỗ (VNĐ)"
        name="tienCoc"
        rules={[{ required: true, message: 'Vui lòng nhập số tiền cọc!' }]}
      >
        <InputNumber
          style={{ width: '100%' }}
          min={1000}
          step={100000}
          formatter={formatMoneyInput}
          parser={(val) => parseMoneyInput(val) as unknown as 1000}
        />
      </Form.Item>
      <Form.Item
        label="Hạn chót giữ cọc (Ngày phải đến ký HĐ & nhận phòng)"
        name="hanGiuCoc"
        rules={[{ required: true, message: 'Vui lòng chọn hạn chót giữ cọc!' }]}
      >
        <DatePicker
          style={{ width: '100%' }}
          format="DD/MM/YYYY"
          disabledDate={(current) => {
            if (!current) return false;
            const today = dayjs(getTodayVNISO());
            return (
              current.isBefore(today, 'day') ||
              current.isAfter(today.add(MAX_DEPOSIT_HOLD_DAYS, 'day'), 'day')
            );
          }}
        />
      </Form.Item>
      <Form.Item label="Ghi chú giữ phòng" name="ghiChu">
        <Input.TextArea rows={2} placeholder="VD: Khách chuyển cọc giữ phòng, hẹn cuối tuần nhận phòng..." />
      </Form.Item>
      <div style={{ textAlign: 'right' }}>
        <Space>
          <Button onClick={onCancel}>Đóng</Button>
          <Button type="primary" htmlType="submit" loading={loading}>
            Xác nhận đặt cọc &amp; Giữ phòng
          </Button>
        </Space>
      </div>
    </Form>
  </Modal>
);
