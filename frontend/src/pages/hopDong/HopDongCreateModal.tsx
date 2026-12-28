import React from 'react';
import { Alert, Button, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select, Space } from 'antd';
import type { FormInstance } from 'antd';
import dayjs from 'dayjs';
import { NguoiThueItem, PhongItem } from '../../api/mockData';
import { TrangThaiPhong } from '../../types';
import { getTodayVNISO } from '../../utils/formatDate';
import { formatCurrencyVND, formatMoneyInput } from '../../utils/formatCurrency';

interface HopDongCreateModalProps {
  open: boolean;
  form: FormInstance;
  availableRooms: PhongItem[];
  phongList: PhongItem[];
  nguoiThueList: NguoiThueItem[];
  bookingDepositHint: number | null;
  onCancel: () => void;
  onFinish: (values: any) => void;
  onRoomChange: (phongId: number) => void;
  onCreateRentChange: (val: number | null) => void;
  onDepositEdited: () => void;
}

export const HopDongCreateModal: React.FC<HopDongCreateModalProps> = ({
  open,
  form,
  availableRooms,
  phongList,
  nguoiThueList,
  bookingDepositHint,
  onCancel,
  onFinish,
  onRoomChange,
  onCreateRentChange,
  onDepositEdited,
}) => {
  const watchedCreatePhongId = Form.useWatch('phongId', form) as number | undefined;
  const watchedCreateRepId = Form.useWatch('nguoiDaiDienId', form) as number | undefined;
  const watchedCreateMembers = (Form.useWatch('thanhVienIds', form) as number[] | undefined) || [];

  const selectedRoom = phongList.find((p) => p.id === watchedCreatePhongId);
  const maxAllowed = selectedRoom?.soNguoiToiDa || 2;
  const filteredMembers = watchedCreateMembers.filter((id) => id !== watchedCreateRepId);
  const totalPeople = (watchedCreateRepId ? 1 : 0) + filteredMembers.length;
  const overLimit = totalPeople > maxAllowed;

  return (
    <Modal
      title={
        <div>
          <span>Lập Hợp Đồng Thuê Trọ Mới</span>
          <div style={{ fontSize: 13, fontWeight: 400, color: '#059669', marginTop: 4 }}>
            ✓ Hệ thống cho phép tạo hợp đồng với phòng đang TRỐNG hoặc ĐÃ ĐẶT CỌC giữ chỗ ({availableRooms.length} phòng khả dụng)
          </div>
        </div>
      }
      open={open}
      onCancel={onCancel}
      footer={null}
      width={680}
      destroyOnClose
    >
      {availableRooms.length === 0 ? (
        <Alert
          type="warning"
          showIcon
          message="Hiện không có phòng nào đang Trống hoặc Đã đặt cọc"
          description="Tất cả các phòng đều đang có người thuê hoặc đang bảo trì. Vui lòng thanh lý hợp đồng cũ hoặc cập nhật trạng thái phòng trước khi tạo hợp đồng mới."
          style={{ marginBottom: 16 }}
        />
      ) : (
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Chọn phòng thuê (Phòng Trống / Đã cọc)"
                name="phongId"
                rules={[{ required: true, message: 'Vui lòng chọn phòng trống' }]}
              >
                <Select
                  placeholder="Chọn phòng còn trống"
                  onChange={onRoomChange}
                  options={phongList.map((p) => {
                    const isSelectable =
                      p.trangThai === TrangThaiPhong.TRONG ||
                      p.trangThai === TrangThaiPhong.DA_DAT;
                    const statusLabels: Record<TrangThaiPhong, string> = {
                      [TrangThaiPhong.TRONG]: 'Trống - Sẵn sàng',
                      [TrangThaiPhong.DANG_THUE]: 'Đang thuê',
                      [TrangThaiPhong.DA_DAT]: 'Đã đặt cọc giữ chỗ',
                      [TrangThaiPhong.DANG_SUA_CHUA]: 'Đang sửa chữa',
                      [TrangThaiPhong.CHO_THANH_LY]: 'Chờ thanh lý',
                      [TrangThaiPhong.NGUNG_SU_DUNG]: 'Ngưng sử dụng',
                    };
                    return {
                      value: p.id,
                      disabled: !isSelectable,
                      label: `Phòng ${p.maPhong} - ${formatCurrencyVND(p.giaThue)}/tháng (Tối đa ${p.soNguoiToiDa} người) [${statusLabels[p.trangThai]}]`,
                    };
                  })}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Người đại diện thuê (Đứng tên hợp đồng)"
                name="nguoiDaiDienId"
                rules={[{ required: true, message: 'Vui lòng chọn người đại diện' }]}
              >
                <Select
                  placeholder="Chọn người đại diện"
                  showSearch
                  optionFilterProp="label"
                  onChange={(repId: number) => {
                    const curMembers: number[] = form.getFieldValue('thanhVienIds') || [];
                    if (curMembers.includes(repId)) {
                      form.setFieldValue('thanhVienIds', curMembers.filter((id) => id !== repId));
                    }
                  }}
                  options={nguoiThueList.map((t) => ({
                    value: t.id,
                    disabled: Boolean(t.maPhong),
                    label: `${t.hoTen} (${t.soDienThoai}) - ${t.maPhong ? `Đang ở Phòng ${t.maPhong}` : 'Chưa có phòng'}`,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label={
              <span>
                Thành viên ở chung (Không bắt buộc — Phòng {selectedRoom?.maPhong || ''} cho phép tối đa{' '}
                <strong>{maxAllowed} người</strong>)
              </span>
            }
            name="thanhVienIds"
            extra={
              <span style={{ color: overLimit ? '#dc2626' : '#0369a1', fontWeight: overLimit ? 600 : 400 }}>
                Hiện chọn: {totalPeople}/{maxAllowed} người (gồm 1 đại diện + {filteredMembers.length} người ở chung).
                {maxAllowed <= 1 ? ' Phòng này chỉ ở tối đa 1 người.' : ''}
              </span>
            }
            rules={[
              {
                validator: (_, value: number[] | undefined) => {
                  const coCount = (value || []).filter((id) => id !== watchedCreateRepId).length;
                  const total = 1 + coCount;
                  if (total > maxAllowed) {
                    return Promise.reject(
                      new Error(
                        `Tổng số người ở (${total} người) vượt quá sức chứa tối đa của phòng (${maxAllowed} người)!`
                      )
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Select
              mode="multiple"
              allowClear
              disabled={maxAllowed <= 1}
              placeholder={
                maxAllowed <= 1
                  ? 'Phòng đơn chỉ cho phép 1 người ở'
                  : `Chọn tối đa ${Math.max(0, maxAllowed - 1)} người ở chung`
              }
              optionFilterProp="label"
              options={nguoiThueList
                .filter((t) => t.id !== watchedCreateRepId)
                .map((t) => ({
                  value: t.id,
                  disabled: Boolean(t.maPhong),
                  label: `${t.hoTen} (${t.soDienThoai})${t.maPhong ? ` - Đang ở Phòng ${t.maPhong}` : ''}`,
                }))}
            />
          </Form.Item>

          <Form.Item
            label="Thời hạn hợp đồng (Ngày bắt đầu - Ngày kết thúc)"
            name="dates"
            rules={[
              { required: true, message: 'Vui lòng chọn khoảng thời gian hợp đồng' },
              {
                validator: (_, value) => {
                  if (!value || value.length !== 2) return Promise.resolve();
                  const today = dayjs(getTodayVNISO()).startOf('day');
                  if (value[0].isBefore(today, 'day') || value[1].isBefore(today, 'day')) {
                    return Promise.reject(new Error('Không được chọn ngày trong quá khứ!'));
                  }
                  if (!value[1].isAfter(value[0], 'day')) {
                    return Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu!'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              disabledDate={(current) =>
                !!current && current.isBefore(dayjs(getTodayVNISO()), 'day')
              }
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Giá thuê phòng (VNĐ/tháng)"
                name="tienThue"
                rules={[{ required: true, message: 'Vui lòng nhập tiền thuê' }]}
              >
                <InputNumber<number>
                  style={{ width: '100%' }}
                  min={0}
                  step={100000}
                  formatter={formatMoneyInput}
                  parser={(val) => Number((val || '').replace(/[^\d]/g, ''))}
                  onChange={(val) => onCreateRentChange(typeof val === 'number' ? val : null)}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Tiền cọc giữ chân (VNĐ)"
                name="tienCoc"
                rules={[{ required: true, message: 'Vui lòng nhập tiền cọc' }]}
                extra={
                  bookingDepositHint
                    ? `Mặc định 2× giá thuê (khách đã cọc giữ chỗ ${formatCurrencyVND(bookingDepositHint)} — có thể sửa)`
                    : 'Mặc định 2× giá thuê phòng (Admin/Quản lý có thể sửa)'
                }
              >
                <InputNumber<number>
                  style={{ width: '100%' }}
                  min={0}
                  step={100000}
                  formatter={formatMoneyInput}
                  parser={(val) => Number((val || '').replace(/[^\d]/g, ''))}
                  onChange={onDepositEdited}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Chu kỳ thanh toán (cố định)"
                name="chuKyThanhToan"
                extra="Cố định 1 tháng/lần để đồng bộ với lập hóa đơn & chốt điện nước hàng tháng"
              >
                <InputNumber min={1} max={1} disabled addonAfter="tháng / lần" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Ngày thanh toán hàng tháng" name="ngayThanhToanHangThang">
                <InputNumber min={1} max={28} style={{ width: '100%' }} addonBefore="Ngày" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Điều khoản & Quy định riêng" name="quyDinh">
            <Input.TextArea rows={3} placeholder="Quy định giờ giấc, vệ sinh, giữ gìn tài sản..." />
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={onCancel}>Hủy</Button>
              <Button type="primary" htmlType="submit">
                Tạo hợp đồng & Cập nhật phòng
              </Button>
            </Space>
          </div>
        </Form>
      )}
    </Modal>
  );
};
