import React from 'react';
import { Alert, Button, Col, Form, Input, Modal, Radio, Row, Select, Space, Switch } from 'antd';
import type { FormInstance } from 'antd';
import { CrownOutlined, FileAddOutlined, KeyOutlined, TeamOutlined } from '@ant-design/icons';
import { HopDongItem, NguoiThueItem, PhongItem } from '../../api/mockData';

interface NguoiThueFormModalProps {
  open: boolean;
  editingTenant: NguoiThueItem | null;
  form: FormInstance;
  isStaff: boolean;
  isManagerOrAdmin: boolean;
  phongList: PhongItem[];
  activeContractByPhongId: Map<number, HopDongItem>;
  onClose: () => void;
  onSave: (values: any) => void;
  onCreateContract: (tenantId: number) => void;
}

export const NguoiThueFormModal: React.FC<NguoiThueFormModalProps> = ({
  open,
  editingTenant,
  form,
  isStaff,
  isManagerOrAdmin,
  phongList,
  activeContractByPhongId,
  onClose,
  onSave,
  onCreateContract,
}) => {
  const capTaiKhoan = Form.useWatch('capTaiKhoan', form);
  const watchedPhongId = Form.useWatch('phongId', form) as number | undefined;
  const watchedLaDaiDien = Form.useWatch('laNguoiDaiDien', form) as boolean | undefined;

  const selectedRoomObj = watchedPhongId != null ? phongList.find((p) => p.id === watchedPhongId) : undefined;
  const selectedRoomContract = watchedPhongId != null ? activeContractByPhongId.get(watchedPhongId) : undefined;
  const selectedRoomOccupants =
    selectedRoomObj?.danhSachNguoiO || selectedRoomContract?.danhSachNguoiO || [];
  const selectedRoomCount =
    selectedRoomOccupants.length || (selectedRoomObj?.soNguoiHienTai ?? (selectedRoomContract ? 1 : 0));

  return (
    <Modal
      title={
        isStaff
          ? 'Chi Tiết Người Thuê'
          : editingTenant
            ? 'Cập Nhật Người Thuê'
            : 'Thêm Người Thuê Mới'
      }
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
      width={600}
    >
      <Form form={form} layout="vertical" onFinish={onSave} disabled={isStaff}>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="Họ và tên"
              name="hoTen"
              rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
            >
              <Input placeholder="Nguyễn Văn A" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Số CCCD / CMND"
              name="cccd"
              rules={[{ required: true, message: 'Vui lòng nhập CCCD' }]}
            >
              <Input placeholder="079..." />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="Số điện thoại"
              name="soDienThoai"
              rules={[{ required: true, message: 'Vui lòng nhập SĐT' }]}
            >
              <Input placeholder="090..." />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Email"
              name="email"
              rules={[
                ...(capTaiKhoan
                  ? [{ required: true, message: 'Vui lòng nhập Email để cấp tài khoản' }]
                  : []),
                { type: 'email', message: 'Email không đúng định dạng' },
              ]}
            >
              <Input placeholder="email@gmail.com" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={10}>
            <Form.Item label="Giới tính" name="gioiTinh">
              <Select
                options={[
                  { value: 'NAM', label: 'Nam' },
                  { value: 'NU', label: 'Nữ' },
                  { value: 'KHAC', label: 'Khác' },
                ]}
              />
            </Form.Item>
          </Col>
          <Col span={14}>
            <Form.Item label="Gán vào phòng (đang có hợp đồng)" name="phongId">
              <Select
                placeholder="Chọn phòng để ghép ở chung / đại diện"
                allowClear
                options={phongList.map((p) => {
                  const contract = activeContractByPhongId.get(p.id);
                  if (contract) {
                    const occupants = p.danhSachNguoiO || contract.danhSachNguoiO || [];
                    const currentCount = occupants.length || (p.soNguoiHienTai ?? 1);
                    const maxCount = p.soNguoiToiDa || 2;
                    const isAlreadyMember = editingTenant?.phongId === p.id;
                    const isFull = currentCount >= maxCount && !isAlreadyMember;
                    return {
                      value: p.id,
                      disabled: isFull,
                      label: `Phòng ${p.maPhong} (${currentCount}/${maxCount} người • ĐD: ${contract.tenNguoiDaiDien})${isFull ? ' [Đủ người]' : ''}`,
                    };
                  }
                  return {
                    value: p.id,
                    disabled: true,
                    label: `Phòng ${p.maPhong} - ${p.tenKhu} [Chưa có hợp đồng]`,
                  };
                })}
              />
            </Form.Item>
          </Col>
        </Row>

        {watchedPhongId != null && selectedRoomObj && (
          <div
            style={{
              background: '#f0f9ff',
              border: '1px solid #bae6fd',
              borderRadius: 10,
              padding: '12px 14px',
              marginBottom: 16,
            }}
          >
            <Form.Item
              label="Vai trò tại phòng"
              name="laNguoiDaiDien"
              style={{ marginBottom: 8 }}
            >
              <Radio.Group optionType="button" buttonStyle="solid" size="small">
                <Radio.Button value={false}>
                  <TeamOutlined /> Người ở chung
                </Radio.Button>
                <Radio.Button value={true}>
                  <CrownOutlined /> Người đại diện hợp đồng
                </Radio.Button>
              </Radio.Group>
            </Form.Item>

            <div style={{ fontSize: 12, color: '#0369a1', lineHeight: 1.6 }}>
              <div>
                • <strong>Phòng {selectedRoomObj.maPhong}:</strong> Đang ở{' '}
                <strong>
                  {selectedRoomCount} / {selectedRoomObj.soNguoiToiDa} người
                </strong>{' '}
                cho phép
                {selectedRoomContract ? ` (Đại diện hiện tại: ${selectedRoomContract.tenNguoiDaiDien})` : ''}.
              </div>
              {watchedLaDaiDien &&
                selectedRoomContract &&
                selectedRoomContract.nguoiDaiDienId !== editingTenant?.id && (
                  <div style={{ color: '#b45309', marginTop: 2 }}>
                    ⚠️ Khi lưu, khách này sẽ trở thành <strong>Người đại diện mới</strong> của hợp đồng{' '}
                    {selectedRoomContract.maHopDong}.
                  </div>
                )}
              {editingTenant?.laNguoiDaiDien &&
                editingTenant?.phongId === watchedPhongId &&
                watchedLaDaiDien === false && (
                  <div style={{ color: '#dc2626', marginTop: 2 }}>
                    ⚠️ Khách này đang là Người đại diện hợp đồng. Để chuyển sang Ở chung, hãy chỉ định người khác làm Đại diện trước.
                  </div>
                )}
            </div>
          </div>
        )}

        {watchedPhongId == null && isManagerOrAdmin && (
          <div
            style={{
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
              borderRadius: 10,
              padding: '10px 14px',
              marginBottom: 16,
              fontSize: 12,
              color: '#475569',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span>
              💡 Chỉ phòng đang có hợp đồng mới nhận thêm người ở chung. Để xếp khách vào <strong>phòng trống</strong>, hãy lập Hợp đồng mới (làm Người đại diện).
            </span>
            {editingTenant && (
              <Button
                size="small"
                type="link"
                icon={<FileAddOutlined />}
                style={{ padding: 0, fontWeight: 600 }}
                onClick={() => onCreateContract(editingTenant.id)}
              >
                Lập hợp đồng ngay
              </Button>
            )}
          </div>
        )}

        <Form.Item label="Địa chỉ thường trú" name="diaChiThuongTru">
          <Input.TextArea rows={2} placeholder="Xã/Huyện/Tỉnh thường trú" />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="Người liên hệ khẩn cấp" name="nguoiLienHeKhanCap">
              <Input placeholder="Bố/Mẹ/Người thân" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="SĐT khẩn cấp" name="sdtKhanCap">
              <Input placeholder="090..." />
            </Form.Item>
          </Col>
        </Row>

        {isManagerOrAdmin && (
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: '12px 16px',
              marginBottom: 16,
            }}
          >
            {editingTenant?.coTaiKhoan ? (
              <Alert
                type="success"
                showIcon
                message="Khách thuê này đã có tài khoản đăng nhập hệ thống"
                description="Bạn có thể đặt lại mật khẩu hoặc khóa/mở khóa tài khoản tại mục Quản lý tài khoản."
              />
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>
                      <KeyOutlined style={{ color: '#2563eb', marginRight: 6 }} />
                      Cấp tài khoản đăng nhập hệ thống ngay
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Tự động tạo tài khoản vai trò Khách thuê bằng Email ở trên để khách xem hóa đơn &amp; báo hỏng
                    </div>
                  </div>
                  <Form.Item name="capTaiKhoan" valuePropName="checked" style={{ margin: 0 }}>
                    <Switch />
                  </Form.Item>
                </div>

                {capTaiKhoan && (
                  <Form.Item
                    label="Mật khẩu khởi tạo cho khách thuê"
                    name="matKhau"
                    style={{ marginTop: 12, marginBottom: 0 }}
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu' },
                      { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
                    ]}
                    extra="Mặc định: 123456 (mã hóa BCrypt an toàn trong CSDL)"
                  >
                    <Input.Password placeholder="Nhập mật khẩu tối thiểu 6 ký tự" />
                  </Form.Item>
                )}
              </>
            )}
          </div>
        )}

        <div style={{ textAlign: 'right', marginTop: 16 }}>
          <Space>
            <Button disabled={false} onClick={onClose}>
              {isStaff ? 'Đóng' : 'Hủy'}
            </Button>
            {isManagerOrAdmin && (
              <Button type="primary" htmlType="submit">
                Lưu thông tin
              </Button>
            )}
          </Space>
        </div>
      </Form>
    </Modal>
  );
};
