import React from 'react';
import { Alert, Button, Col, Divider, Form, Input, InputNumber, Modal, Row, Select, Space, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { ChiSoDienNuocItem, PhongItem, YeuCauSuaChuaItem } from '../../api/mockData';
import { LoaiDienNuoc } from '../../types';
import { fmtVnd } from './hoaDonHelpers';

export interface MeterPeriodInfo {
  current?: ChiSoDienNuocItem;
  previous?: ChiSoDienNuocItem;
  chiSoCu: number;
  chiSoMoi: number | null;
  soTieuThu: number;
  donGia: number;
}

interface HoaDonCreateModalProps {
  open: boolean;
  form: FormInstance;
  phongList: PhongItem[];
  selectedPhongId: number | undefined;
  selectedThang: number;
  selectedNam: number;
  createDienInfo: MeterPeriodInfo;
  createNuocInfo: MeterPeriodInfo;
  carryoverMeters: ChiSoDienNuocItem[];
  totalCarryoverAmount: number;
  pendingRepairFees: YeuCauSuaChuaItem[];
  totalPendingRepairFee: number;
  onCancel: () => void;
  onFinish: (values: any) => void;
  onChangePhong: (phongId: number) => void;
  onChangeThang: (thang: number) => void;
  onChangeNam: (nam: number) => void;
}

export const HoaDonCreateModal: React.FC<HoaDonCreateModalProps> = ({
  open,
  form,
  phongList,
  selectedThang,
  selectedNam,
  createDienInfo,
  createNuocInfo,
  carryoverMeters,
  totalCarryoverAmount,
  pendingRepairFees,
  totalPendingRepairFee,
  onCancel,
  onFinish,
  onChangePhong,
  onChangeThang,
  onChangeNam,
}) => (
  <Modal
    title="Lập Hóa Đơn Hàng Tháng Tự Động"
    open={open}
    onCancel={onCancel}
    footer={null}
    width={650}
    destroyOnClose
  >
    <Form form={form} layout="vertical" onFinish={onFinish}>
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            label="Chọn phòng xuất hóa đơn"
            name="phongId"
            rules={[{ required: true, message: 'Vui lòng chọn phòng' }]}
          >
            <Select
              onChange={onChangePhong}
              options={phongList
                .filter((p) => p.trangThai === 'DANG_THUE')
                .map((p) => ({
                  value: p.id,
                  label: `Phòng ${p.maPhong} - ${fmtVnd(p.giaThue)}/tháng`,
                }))}
            />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item label="Tháng" name="thang" rules={[{ required: true }]}>
            <InputNumber
              min={1}
              max={12}
              style={{ width: '100%' }}
              onChange={(val) => {
                if (typeof val === 'number' && val >= 1 && val <= 12) {
                  onChangeThang(val);
                }
              }}
            />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item label="Năm" name="nam" rules={[{ required: true }]}>
            <InputNumber
              min={2020}
              max={2030}
              style={{ width: '100%' }}
              onChange={(val) => {
                if (typeof val === 'number' && val >= 2020 && val <= 2030) {
                  onChangeNam(val);
                }
              }}
            />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" style={{ fontSize: 13, color: '#2563eb' }}>
        ⚡ Điện & Nước tiêu thụ trong tháng ({selectedThang}/{selectedNam})
      </Divider>

      <Row gutter={12} style={{ marginBottom: 14 }}>
        <Col span={12}>
          <div
            style={{
              background: createDienInfo.current ? '#f0fdf4' : '#f8fafc',
              border: `1px solid ${createDienInfo.current ? '#bbf7d0' : '#e2e8f0'}`,
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <strong style={{ color: '#0f172a' }}>⚡ Đồng hồ Điện</strong>
              {createDienInfo.current ? (
                <Tag color="success" style={{ margin: 0, fontSize: 11 }}>
                  Đã chốt kỳ {selectedThang}/{selectedNam}
                </Tag>
              ) : (
                <Tag style={{ margin: 0, fontSize: 11 }}>Chưa ghi kỳ này</Tag>
              )}
            </div>
            <div style={{ color: '#475569' }}>
              Chỉ số cũ: <strong>{createDienInfo.chiSoCu}</strong> kWh
              {createDienInfo.current ? (
                <> → Mới: <strong>{createDienInfo.chiSoMoi}</strong> kWh</>
              ) : (
                <> • Kỳ này mặc định <strong>0 kWh</strong></>
              )}
            </div>
          </div>
        </Col>
        <Col span={12}>
          <div
            style={{
              background: createNuocInfo.current ? '#f0fdf4' : '#f8fafc',
              border: `1px solid ${createNuocInfo.current ? '#bbf7d0' : '#e2e8f0'}`,
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <strong style={{ color: '#0f172a' }}>💧 Đồng hồ Nước</strong>
              {createNuocInfo.current ? (
                <Tag color="success" style={{ margin: 0, fontSize: 11 }}>
                  Đã chốt kỳ {selectedThang}/{selectedNam}
                </Tag>
              ) : (
                <Tag style={{ margin: 0, fontSize: 11 }}>Chưa ghi kỳ này</Tag>
              )}
            </div>
            <div style={{ color: '#475569' }}>
              Chỉ số cũ: <strong>{createNuocInfo.chiSoCu}</strong> m³
              {createNuocInfo.current ? (
                <> → Mới: <strong>{createNuocInfo.chiSoMoi}</strong> m³</>
              ) : (
                <> • Kỳ này mặc định <strong>0 m³</strong></>
              )}
            </div>
          </div>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            label="Số điện tiêu thụ (kWh)"
            name="soKwhDien"
            rules={[{ required: true }]}
            extra={
              createDienInfo.current
                ? 'Tự động lấy từ bảng Ghi chỉ số điện nước đã chốt'
                : 'Chưa chốt chỉ số kỳ này → mặc định 0 (có thể tự nhập)'
            }
          >
            <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createDienInfo.current)} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item label="Đơn giá điện (VNĐ/kWh)" name="donGiaDien">
            <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createDienInfo.current)} />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            label="Số nước tiêu thụ (m³)"
            name="soM3Nuoc"
            rules={[{ required: true }]}
            extra={
              createNuocInfo.current
                ? 'Tự động lấy từ bảng Ghi chỉ số điện nước đã chốt'
                : 'Chưa chốt chỉ số kỳ này → mặc định 0 (có thể tự nhập)'
            }
          >
            <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createNuocInfo.current)} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item label="Đơn giá nước (VNĐ/m³)" name="donGiaNuoc">
            <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createNuocInfo.current)} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        label="Hạn chót thanh toán"
        name="hanThanhToan"
        rules={[{ required: true, message: 'Vui lòng chọn hạn thanh toán' }]}
        extra="Mặc định lấy đúng ngày đóng tiền hàng tháng theo hợp đồng (có thể chọn ngày quá khứ khi lập bù kỳ cũ)"
      >
        <Input type="date" />
      </Form.Item>

      {carryoverMeters.length > 0 && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 14 }}
          message={`Tự động cộng dồn ${carryoverMeters.length} khoản điện/nước kỳ trước chưa tính (+${fmtVnd(totalCarryoverAmount)})`}
          description={
            <ul style={{ margin: '4px 0 0 16px', padding: 0, fontSize: 12 }}>
              {carryoverMeters.map((c) => (
                <li key={c.id}>
                  <strong>
                    {c.loai === LoaiDienNuoc.DIEN ? '⚡ Điện' : '💧 Nước'} kỳ {c.thang}/{c.nam}
                  </strong>
                  : {c.chiSoCu} → {c.chiSoMoi} ({c.soTieuThu}{' '}
                  {c.loai === LoaiDienNuoc.DIEN ? 'kWh' : 'm³'}) ={' '}
                  <strong>{fmtVnd(c.thanhTien)}</strong>
                </li>
              ))}
            </ul>
          }
        />
      )}

      {pendingRepairFees.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 14 }}
          message={`Phòng có ${pendingRepairFees.length} khoản sửa chữa do khách thuê chịu sẽ tự động cộng thêm (${fmtVnd(totalPendingRepairFee)})`}
          description={
            <ul style={{ margin: '4px 0 0 16px', padding: 0, fontSize: 12 }}>
              {pendingRepairFees.map((yc) => (
                <li key={yc.id}>
                  <strong>{yc.maYeuCau}</strong> ({yc.tenThietBi || yc.tieuDe}): {fmtVnd(yc.chiPhi || 0)}
                </li>
              ))}
            </ul>
          }
        />
      )}

      <div style={{ textAlign: 'right', marginTop: 16 }}>
        <Space>
          <Button onClick={onCancel}>Hủy</Button>
          <Button type="primary" htmlType="submit">
            Tạo hóa đơn
          </Button>
        </Space>
      </div>
    </Form>
  </Modal>
);
