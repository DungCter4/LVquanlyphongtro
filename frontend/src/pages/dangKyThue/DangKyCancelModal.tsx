import React from 'react';
import { Alert, Button, Form, Input, InputNumber, Modal, Radio, Space } from 'antd';
import type { FormInstance } from 'antd';
import { DangKyThueItem } from '../../api/services';
import { TrangThaiDangKy, XuLyCoc } from '../../types';
import { formatCurrencyVND, formatMoneyInput, parseMoneyInput } from '../../utils/formatCurrency';

interface DangKyCancelModalProps {
  cancelItem: DangKyThueItem | null;
  form: FormInstance;
  loading: boolean;
  onCancel: () => void;
  onFinish: (values: { lyDoHuy: string; xuLyCoc?: XuLyCoc; soTienHoanCoc?: number }) => void;
}

export const DangKyCancelModal: React.FC<DangKyCancelModalProps> = ({
  cancelItem,
  form,
  loading,
  onCancel,
  onFinish,
}) => {
  const watchedXuLyCoc = Form.useWatch('xuLyCoc', form) as XuLyCoc | undefined;
  const watchedHoanCoc = Form.useWatch('soTienHoanCoc', form) as number | undefined;
  const isCancelDeposited = Boolean(
    cancelItem && cancelItem.trangThai === TrangThaiDangKy.DA_COC && cancelItem.tienCoc > 0
  );
  const remainingForfeitPreview =
    isCancelDeposited && cancelItem
      ? Math.max(0, Number(cancelItem.tienCoc || 0) - Number(watchedHoanCoc || 0))
      : 0;

  return (
    <Modal
      open={!!cancelItem}
      onCancel={onCancel}
      footer={null}
      destroyOnClose
      title={
        isCancelDeposited
          ? `Xử Lý Tiền Cọc & Hủy Giữ Phòng ${cancelItem?.maPhong}`
          : `Hủy Đơn Đăng Ký Phòng ${cancelItem?.maPhong}`
      }
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        {isCancelDeposited && cancelItem && (
          <>
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 14, borderRadius: 8 }}
              message={`Phiếu này đang giữ ${formatCurrencyVND(cancelItem.tienCoc)} tiền cọc phòng ${cancelItem.maPhong}`}
              description="Sau khi xác nhận, đơn sẽ chuyển Đã hủy và phòng sẽ tự động mở lại trạng thái TRỐNG để cho khách khác thuê."
            />
            <Form.Item
              label="Phương án xử lý tiền cọc"
              name="xuLyCoc"
              rules={[{ required: true, message: 'Vui lòng chọn phương án xử lý cọc!' }]}
            >
              <Radio.Group style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Radio value={XuLyCoc.MAT_COC}>
                  <strong>Tịch thu toàn bộ cọc ({formatCurrencyVND(cancelItem.tienCoc)})</strong> — Khách tự hủy hoặc quá hạn không nhận phòng
                </Radio>
                <Radio value={XuLyCoc.HOAN_COC}>
                  <strong>Hoàn 100% cọc ({formatCurrencyVND(cancelItem.tienCoc)})</strong> — Chủ trọ đồng ý hoàn trả toàn bộ
                </Radio>
                <Radio value={XuLyCoc.HOAN_MOT_PHAN}>
                  <strong>Hoàn một phần cọc</strong> — Chia phần hoàn khách và phần giữ lại
                </Radio>
              </Radio.Group>
            </Form.Item>
            {watchedXuLyCoc === XuLyCoc.HOAN_MOT_PHAN && (
              <Form.Item
                label="Số tiền hoàn lại cho khách (VNĐ)"
                name="soTienHoanCoc"
                rules={[
                  { required: true, message: 'Vui lòng nhập số tiền hoàn cọc!' },
                  {
                    validator: (_, val) => {
                      const num = Number(val || 0);
                      if (num <= 0 || num >= cancelItem.tienCoc) {
                        return Promise.reject(
                          new Error(`Số tiền hoàn phải lớn hơn 0 và nhỏ hơn ${formatCurrencyVND(cancelItem.tienCoc)}!`)
                        );
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
                extra={
                  <span>
                    Phần giữ lại (mất cọc):{' '}
                    <strong style={{ color: '#dc2626' }}>{formatCurrencyVND(remainingForfeitPreview)}</strong>
                  </span>
                }
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={1000}
                  max={Math.max(1000, cancelItem.tienCoc - 1000)}
                  step={100000}
                  formatter={formatMoneyInput}
                  parser={(val) => parseMoneyInput(val) as unknown as 1000}
                />
              </Form.Item>
            )}
          </>
        )}
        <Form.Item
          label="Lý do hủy / quyết toán cọc"
          name="lyDoHuy"
          rules={[{ required: true, message: 'Vui lòng nhập lý do hủy để thông báo cho khách!' }]}
        >
          <Input.TextArea
            rows={3}
            placeholder={
              isCancelDeposited
                ? 'VD: Khách quá hạn không đến nhận phòng và không liên hệ gia hạn...'
                : 'VD: Khách đổi lịch, hoặc phòng đã được chốt cho khách khác...'
            }
          />
        </Form.Item>
        <div style={{ textAlign: 'right' }}>
          <Space>
            <Button onClick={onCancel}>Đóng</Button>
            <Button danger type="primary" htmlType="submit" loading={loading}>
              {isCancelDeposited ? 'Xác nhận xử lý cọc & Mở phòng' : 'Xác nhận hủy đơn'}
            </Button>
          </Space>
        </div>
      </Form>
    </Modal>
  );
};
