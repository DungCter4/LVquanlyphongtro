import React from 'react';
import { Button, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Space, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { HopDongItem } from '../../api/mockData';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { formatCurrencyVND, formatMoneyInput } from '../../utils/formatCurrency';

interface HopDongRenewModalProps {
  contract: HopDongItem | null;
  form: FormInstance;
  getRenewBaseDate: (ngayKetThuc: string) => Dayjs;
  onCancel: () => void;
  onFinish: (values: any) => void;
}

export const HopDongRenewModal: React.FC<HopDongRenewModalProps> = ({
  contract,
  form,
  getRenewBaseDate,
  onCancel,
  onFinish,
}) => (
  <Modal
    title={`Gia Hạn Hợp Đồng: ${contract?.maHopDong} (Phòng ${contract?.maPhong})`}
    open={!!contract}
    onCancel={onCancel}
    footer={null}
    width={560}
    destroyOnClose
  >
    {contract && (
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '12px 16px',
            marginBottom: 16,
            lineHeight: 1.8,
          }}
        >
          <div>
            <strong>Khách đại diện:</strong> {contract.tenNguoiDaiDien} ({contract.sdtNguoiDaiDien})
          </div>
          <div>
            <strong>Ngày kết thúc hiện tại:</strong>{' '}
            <Tag color="warning">{formatDateVN(contract.ngayKetThuc)}</Tag>
          </div>
          <div>
            <strong>Tiền thuê hiện tại:</strong>{' '}
            <strong>{formatCurrencyVND(contract.tienThue)}/tháng</strong>
          </div>
        </div>

        <div style={{ marginBottom: 12 }}>
          <span style={{ fontSize: 13, color: '#64748b', marginRight: 8 }}>Chọn nhanh thời gian gia hạn:</span>
          <Space size="small">
            {[3, 6, 12].map((months) => (
              <Button
                key={months}
                size="small"
                onClick={() =>
                  form.setFieldValue(
                    'ngayKetThucMoi',
                    getRenewBaseDate(contract.ngayKetThuc).add(months, 'month')
                  )
                }
              >
                +{months} tháng
              </Button>
            ))}
          </Space>
        </div>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="Ngày kết thúc mới"
              name="ngayKetThucMoi"
              rules={[
                { required: true, message: 'Vui lòng chọn ngày kết thúc mới' },
                {
                  validator: (_, value) => {
                    if (!value) return Promise.resolve();
                    const today = dayjs(getTodayVNISO()).startOf('day');
                    const oldEnd = dayjs(contract.ngayKetThuc).startOf('day');
                    if (value.isBefore(today, 'day')) {
                      return Promise.reject(new Error('Không được chọn ngày trong quá khứ!'));
                    }
                    if (!value.isAfter(oldEnd, 'day')) {
                      return Promise.reject(
                        new Error(`Phải sau ngày kết thúc hiện tại (${formatDateVN(contract.ngayKetThuc)})!`)
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <DatePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                disabledDate={(current) => {
                  if (!current) return false;
                  const today = dayjs(getTodayVNISO()).startOf('day');
                  const oldEnd = dayjs(contract.ngayKetThuc).startOf('day');
                  return current.isBefore(today, 'day') || !current.isAfter(oldEnd, 'day');
                }}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Tiền thuê mới (VNĐ/tháng)"
              name="tienThueMoi"
              rules={[{ required: true, message: 'Vui lòng nhập giá thuê' }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1000}
                step={100000}
                formatter={formatMoneyInput}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Ghi chú gia hạn (không bắt buộc)" name="ghiChu">
          <Input.TextArea rows={2} placeholder="VD: Gia hạn thêm 6 tháng, giữ nguyên giá thuê và tiền cọc" />
        </Form.Item>

        <div style={{ textAlign: 'right', marginTop: 16 }}>
          <Space>
            <Button onClick={onCancel}>Hủy</Button>
            <Button type="primary" htmlType="submit" icon={<CalendarOutlined />}>
              Xác nhận gia hạn
            </Button>
          </Space>
        </div>
      </Form>
    )}
  </Modal>
);
