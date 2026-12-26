import React from 'react';
import { Alert, Button, Col, Form, InputNumber, Modal, Row, Space, Tag, Typography } from 'antd';
import type { FormInstance } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import { HoaDonItem } from '../../api/mockData';
import { fmtVnd } from './hoaDonHelpers';
import type { MeterPeriodInfo } from './HoaDonCreateModal';

const { Text } = Typography;

interface HoaDonUtilityModalProps {
  invoice: HoaDonItem | null;
  form: FormInstance;
  saving: boolean;
  dienInfo: MeterPeriodInfo | null;
  nuocInfo: MeterPeriodInfo | null;
  onCancel: () => void;
  onFinish: (values: any) => void;
}

export const HoaDonUtilityModal: React.FC<HoaDonUtilityModalProps> = ({
  invoice,
  form,
  saving,
  dienInfo,
  nuocInfo,
  onCancel,
  onFinish,
}) => (
  <Modal
    title={
      invoice
        ? `Cập nhật Điện & Nước — ${invoice.maHoaDon} (Phòng ${invoice.maPhong}, T${invoice.thang}/${invoice.nam})`
        : 'Cập nhật Điện & Nước'
    }
    open={Boolean(invoice)}
    onCancel={onCancel}
    footer={null}
    width={620}
    destroyOnClose
  >
    {invoice && dienInfo && nuocInfo && (
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 14 }}
          message={`Tổng tiền hóa đơn hiện tại: ${fmtVnd(invoice.tongTien)}`}
          description="Chỉ số mới sẽ được lưu vào sổ Ghi chỉ số điện nước và cộng trực tiếp vào hóa đơn này. (Nếu khách đã thanh toán tiền phòng trước khi cập nhật, điện nước sẽ tự động cộng dồn vào hóa đơn tháng sau.)"
        />

        <div
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: 12,
            background: invoice.tienDien > 0 ? '#f0fdf4' : '#ffffff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ color: '#0f172a' }}>
              ⚡ Tiền Điện kỳ {invoice.thang}/{invoice.nam}
            </strong>
            {invoice.tienDien > 0 ? (
              <Tag color="success">Đã tính: {fmtVnd(invoice.tienDien)}</Tag>
            ) : dienInfo.current ? (
              <Tag color="gold">Đã có chỉ số chốt sẵn — sẵn sàng đồng bộ</Tag>
            ) : (
              <Tag color="blue">Chỉ số cũ: {dienInfo.chiSoCu} kWh</Tag>
            )}
          </div>

          {invoice.tienDien > 0 ? (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Hóa đơn đã bao gồm tiền điện kỳ này.
            </Text>
          ) : dienInfo.current ? (
            <div style={{ fontSize: 13, color: '#15803d' }}>
              Chỉ số <strong>{dienInfo.chiSoCu}</strong> → <strong>{dienInfo.chiSoMoi}</strong> (
              {dienInfo.soTieuThu} kWh × {fmtVnd(dienInfo.donGia)}) ={' '}
              <strong>{fmtVnd(dienInfo.current.thanhTien)}</strong>
            </div>
          ) : (
            <Row gutter={12}>
              <Col span={8}>
                <Form.Item label="Chỉ số cũ (khóa)">
                  <InputNumber value={dienInfo.chiSoCu} disabled style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  label="Chỉ số mới (kWh)"
                  name="chiSoDienMoi"
                  rules={[
                    {
                      validator: (_, val) => {
                        if (val === undefined || val === null || val === '') return Promise.resolve();
                        if (Number(val) < dienInfo.chiSoCu) {
                          return Promise.reject(new Error(`Phải >= ${dienInfo.chiSoCu}`));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <InputNumber
                    min={dienInfo.chiSoCu}
                    placeholder={`>= ${dienInfo.chiSoCu}`}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="Đơn giá (đ/kWh)" name="donGiaDien">
                  <InputNumber min={1} step={100} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          )}
        </div>

        <div
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: 16,
            background: invoice.tienNuoc > 0 ? '#f0fdf4' : '#ffffff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ color: '#0f172a' }}>
              💧 Tiền Nước kỳ {invoice.thang}/{invoice.nam}
            </strong>
            {invoice.tienNuoc > 0 ? (
              <Tag color="success">Đã tính: {fmtVnd(invoice.tienNuoc)}</Tag>
            ) : nuocInfo.current ? (
              <Tag color="gold">Đã có chỉ số chốt sẵn — sẵn sàng đồng bộ</Tag>
            ) : (
              <Tag color="blue">Chỉ số cũ: {nuocInfo.chiSoCu} m³</Tag>
            )}
          </div>

          {invoice.tienNuoc > 0 ? (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Hóa đơn đã bao gồm tiền nước kỳ này.
            </Text>
          ) : nuocInfo.current ? (
            <div style={{ fontSize: 13, color: '#15803d' }}>
              Chỉ số <strong>{nuocInfo.chiSoCu}</strong> → <strong>{nuocInfo.chiSoMoi}</strong> (
              {nuocInfo.soTieuThu} m³ × {fmtVnd(nuocInfo.donGia)}) ={' '}
              <strong>{fmtVnd(nuocInfo.current.thanhTien)}</strong>
            </div>
          ) : (
            <Row gutter={12}>
              <Col span={8}>
                <Form.Item label="Chỉ số cũ (khóa)">
                  <InputNumber value={nuocInfo.chiSoCu} disabled style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  label="Chỉ số mới (m³)"
                  name="chiSoNuocMoi"
                  rules={[
                    {
                      validator: (_, val) => {
                        if (val === undefined || val === null || val === '') return Promise.resolve();
                        if (Number(val) < nuocInfo.chiSoCu) {
                          return Promise.reject(new Error(`Phải >= ${nuocInfo.chiSoCu}`));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <InputNumber
                    min={nuocInfo.chiSoCu}
                    placeholder={`>= ${nuocInfo.chiSoCu}`}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="Đơn giá (đ/m³)" name="donGiaNuoc">
                  <InputNumber min={1} step={1000} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          )}
        </div>

        <div style={{ textAlign: 'right' }}>
          <Space>
            <Button onClick={onCancel}>Hủy</Button>
            <Button type="primary" htmlType="submit" loading={saving} icon={<ThunderboltOutlined />}>
              Cập nhật vào hóa đơn
            </Button>
          </Space>
        </div>
      </Form>
    )}
  </Modal>
);
