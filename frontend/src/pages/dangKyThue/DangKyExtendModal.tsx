import React from 'react';
import { Button, DatePicker, Form, Input, Modal, Space } from 'antd';
import type { FormInstance } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { DangKyThueItem } from '../../api/services';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { formatCurrencyVND } from '../../utils/formatCurrency';

export const MAX_EXTEND_HOLD_DAYS = 60;

interface DangKyExtendModalProps {
  extendItem: DangKyThueItem | null;
  form: FormInstance;
  loading: boolean;
  onCancel: () => void;
  onFinish: (values: { hanGiuCocMoi: Dayjs; ghiChu?: string }) => void;
}

export const DangKyExtendModal: React.FC<DangKyExtendModalProps> = ({
  extendItem,
  form,
  loading,
  onCancel,
  onFinish,
}) => (
  <Modal
    open={!!extendItem}
    onCancel={onCancel}
    footer={null}
    destroyOnClose
    title={`Gia Hạn Giữ Cọc — Phòng ${extendItem?.maPhong}`}
  >
    <Form form={form} layout="vertical" onFinish={onFinish}>
      <div
        style={{
          background: '#fffbeb',
          border: '1px solid #fde68a',
          borderRadius: 8,
          padding: '10px 12px',
          marginBottom: 14,
          fontSize: 13,
        }}
      >
        <div>
          Khách hàng: <strong>{extendItem?.hoTen}</strong> ({extendItem?.soDienThoai})
        </div>
        <div>
          Tiền cọc đang giữ: <strong style={{ color: '#7c3aed' }}>{formatCurrencyVND(extendItem?.tienCoc)}</strong> • Hạn cũ:{' '}
          <strong>{extendItem?.hanGiuCoc ? formatDateVN(extendItem.hanGiuCoc) : 'Chưa đặt'}</strong>
        </div>
      </div>
      <Form.Item
        label="Hạn giữ cọc mới (tối đa 60 ngày kể từ hôm nay)"
        name="hanGiuCocMoi"
        rules={[{ required: true, message: 'Vui lòng chọn hạn giữ cọc mới!' }]}
      >
        <DatePicker
          style={{ width: '100%' }}
          format="DD/MM/YYYY"
          disabledDate={(current) => {
            if (!current) return false;
            const today = dayjs(getTodayVNISO());
            const oldDeadline = extendItem?.hanGiuCoc ? dayjs(extendItem.hanGiuCoc) : null;
            const maxDate = today.add(MAX_EXTEND_HOLD_DAYS, 'day');
            if (current.isBefore(today, 'day') || current.isAfter(maxDate, 'day')) return true;
            if (oldDeadline && !current.isAfter(oldDeadline, 'day')) return true;
            return false;
          }}
        />
      </Form.Item>
      <Form.Item label="Ghi chú gia hạn" name="ghiChu">
        <Input.TextArea rows={2} placeholder="VD: Khách bận công tác xin lùi ngày nhận phòng thêm 5 ngày..." />
      </Form.Item>
      <div style={{ textAlign: 'right' }}>
        <Space>
          <Button onClick={onCancel}>Đóng</Button>
          <Button type="primary" htmlType="submit" loading={loading}>
            Xác nhận gia hạn
          </Button>
        </Space>
      </div>
    </Form>
  </Modal>
);
