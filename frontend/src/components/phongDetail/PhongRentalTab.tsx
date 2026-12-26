import React from 'react';
import { Button, Col, Row, Space, Tag } from 'antd';
import {
  AppstoreOutlined,
  CalendarOutlined,
  CrownOutlined,
  FileTextOutlined,
  IdcardOutlined,
  MailOutlined,
  PhoneOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { DichVuPhongItem, HopDongHienTaiItem, PhongItem, ThanhVienPhongItem } from '../../api/mockData';
import { TrangThaiHopDong } from '../../types';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const getContractStatusBadge = (st: TrangThaiHopDong) => {
  switch (st) {
    case TrangThaiHopDong.DANG_HIEU_LUC:
      return <Tag color="success" style={{ margin: 0 }}>Đang hiệu lực</Tag>;
    case TrangThaiHopDong.SAP_HET_HAN:
      return <Tag color="warning" style={{ margin: 0 }}>Sắp hết hạn</Tag>;
    case TrangThaiHopDong.DA_HET_HAN:
      return <Tag color="error" style={{ margin: 0 }}>Đã hết hạn</Tag>;
    case TrangThaiHopDong.CHO_HIEU_LUC:
      return <Tag color="purple" style={{ margin: 0 }}>Chờ hiệu lực</Tag>;
    case TrangThaiHopDong.DA_THANH_LY:
      return <Tag style={{ margin: 0 }}>Đã thanh lý</Tag>;
    case TrangThaiHopDong.DA_HUY:
      return <Tag style={{ margin: 0 }}>Đã hủy</Tag>;
    default:
      return <Tag style={{ margin: 0 }}>{st}</Tag>;
  }
};

interface PhongRentalTabProps {
  phong: PhongItem;
  effectiveContract: HopDongHienTaiItem | null;
  members: ThanhVienPhongItem[];
  representative: ThanhVienPhongItem | null;
  coResidents: ThanhVienPhongItem[];
  currentResidentCount: number;
  maxCapacity: number;
  remainingSlots: number;
  servicesList: DichVuPhongItem[];
  activeServicesTotal: number;
  showQuickNav: boolean;
  onGoToContracts: () => void;
  onOpenServicesTab: () => void;
}

const renderResidentCard = (member: ThanhVienPhongItem, isRep: boolean) => (
  <div
    key={member.nguoiThueId}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 10,
      padding: '10px 14px',
      borderRadius: 10,
      background: isRep ? '#fffbeb' : '#ffffff',
      border: isRep ? '1px solid #fde68a' : '1px solid #e2e8f0',
    }}
  >
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <strong style={{ color: '#0f172a', fontSize: 14 }}>{member.hoTen}</strong>
        {isRep ? (
          <Tag color="gold" icon={<CrownOutlined />} style={{ margin: 0, fontWeight: 600 }}>
            Người đại diện hợp đồng
          </Tag>
        ) : (
          <Tag color="cyan" icon={<TeamOutlined />} style={{ margin: 0 }}>
            Khách ở ghép
          </Tag>
        )}
        <Tag color={member.coTaiKhoan ? 'success' : 'default'} style={{ margin: 0, fontSize: 11 }}>
          {member.coTaiKhoan ? 'Đã có TK' : 'Chưa có TK'}
        </Tag>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#475569' }}>
        {member.soDienThoai && (
          <span>
            <PhoneOutlined style={{ marginRight: 4, color: '#2563eb' }} />
            {member.soDienThoai}
          </span>
        )}
        {member.cccd && (
          <span>
            <IdcardOutlined style={{ marginRight: 4, color: '#64748b' }} />
            CCCD: {member.cccd}
          </span>
        )}
        {member.email && (
          <span>
            <MailOutlined style={{ marginRight: 4, color: '#059669' }} />
            {member.email}
          </span>
        )}
      </div>
    </div>
  </div>
);

export const PhongRentalTab: React.FC<PhongRentalTabProps> = ({
  phong,
  effectiveContract,
  members,
  representative,
  coResidents,
  currentResidentCount,
  maxCapacity,
  remainingSlots,
  servicesList,
  activeServicesTotal,
  showQuickNav,
  onGoToContracts,
  onOpenServicesTab,
}) => {
  const daysLeft = effectiveContract
    ? dayjs(effectiveContract.ngayKetThuc).diff(dayjs(getTodayVNISO()).startOf('day'), 'day')
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: '14px 16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <Space size={8}>
            <FileTextOutlined style={{ color: '#1d4ed8', fontSize: 16 }} />
            <strong style={{ fontSize: 15, color: '#0f172a' }}>Chi tiết hợp đồng thuê</strong>
            {effectiveContract && (
              <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
                {effectiveContract.maHopDong}
              </Tag>
            )}
            {effectiveContract && getContractStatusBadge(effectiveContract.trangThai)}
          </Space>
          {daysLeft !== null && (
            <Tag color={daysLeft < 0 ? 'error' : daysLeft <= 30 ? 'warning' : 'green'} style={{ margin: 0 }}>
              {daysLeft < 0 ? `Quá hạn ${Math.abs(daysLeft)} ngày` : `Còn ${daysLeft} ngày`}
            </Tag>
          )}
        </div>

        {effectiveContract ? (
          <>
            <Row gutter={[12, 10]}>
              <Col xs={12} sm={6}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Thời hạn thuê</div>
                <div style={{ fontWeight: 600, color: '#0f172a', marginTop: 2, fontSize: 13 }}>
                  <CalendarOutlined style={{ marginRight: 5, color: '#2563eb' }} />
                  {formatDateVN(effectiveContract.ngayBatDau)} → {formatDateVN(effectiveContract.ngayKetThuc)}
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Giá thuê hợp đồng</div>
                <div style={{ fontWeight: 700, color: '#1d4ed8', marginTop: 2, fontSize: 14 }}>
                  {formatCurrencyVND(effectiveContract.tienThue)}/tháng
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Tiền cọc giữ chỗ</div>
                <div style={{ fontWeight: 700, color: '#059669', marginTop: 2, fontSize: 14 }}>
                  {formatCurrencyVND(effectiveContract.tienCoc)}
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Lịch đóng tiền</div>
                <div style={{ fontWeight: 600, color: '#0f172a', marginTop: 2, fontSize: 13 }}>
                  Ngày {effectiveContract.ngayThanhToanHangThang || 5} • Chu kỳ{' '}
                  {effectiveContract.chuKyThanhToan || 1} tháng
                </div>
              </Col>
            </Row>
            {effectiveContract.quyDinh && (
              <div
                style={{
                  marginTop: 10,
                  padding: '8px 12px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#475569',
                }}
              >
                <strong>Quy định &amp; Ghi chú:</strong> {effectiveContract.quyDinh}
              </div>
            )}
          </>
        ) : (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              padding: '6px 0',
              color: '#64748b',
              fontSize: 13,
            }}
          >
            <span>Phòng hiện chưa có hợp đồng thuê hiệu lực.</span>
            {showQuickNav && (
              <Button type="primary" size="small" onClick={onGoToContracts}>
                Đi tới lập hợp đồng
              </Button>
            )}
          </div>
        )}
      </div>

      <div
        style={{
          background: '#f0f9ff',
          border: '1px solid #bae6fd',
          borderRadius: 12,
          padding: '14px 16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <Space size={8}>
            <UserOutlined style={{ color: '#0369a1', fontSize: 16 }} />
            <strong style={{ fontSize: 15, color: '#0369a1' }}>
              Người đại diện &amp; Khách ở ghép
            </strong>
            <Tag color={currentResidentCount >= maxCapacity ? 'orange' : 'blue'} style={{ margin: 0 }}>
              {currentResidentCount} / {maxCapacity} người
            </Tag>
          </Space>
          <span style={{ fontSize: 12, color: remainingSlots > 0 ? '#0369a1' : '#b45309', fontWeight: 500 }}>
            {remainingSlots > 0 ? `Còn trống ${remainingSlots} chỗ` : 'Đã đủ số người tối đa'}
          </span>
        </div>

        {members.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {representative && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#b45309', marginBottom: 6 }}>
                  NGƯỜI ĐẠI DIỆN KÝ HỢP ĐỒNG
                </div>
                {renderResidentCard(representative, true)}
              </div>
            )}

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#0e7490', marginBottom: 6 }}>
                KHÁCH Ở GHÉP CHUNG ({coResidents.length})
              </div>
              {coResidents.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {coResidents.map((co) => renderResidentCard(co, false))}
                </div>
              ) : (
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px dashed #cbd5e1',
                    borderRadius: 8,
                    padding: '8px 12px',
                    fontSize: 12,
                    color: '#64748b',
                  }}
                >
                  Hiện chỉ có Người đại diện đang ở — chưa có khách ở ghép thêm.
                </div>
              )}
            </div>
          </div>
        ) : phong.nguoiDangO && phong.nguoiDangO.length > 0 ? (
          <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, fontSize: 13 }}>
            {phong.nguoiDangO.join(', ')}
          </div>
        ) : (
          <div
            style={{
              background: '#ffffff',
              border: '1px dashed #bae6fd',
              borderRadius: 8,
              padding: '12px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: 13,
            }}
          >
            Chưa có cư dân nào đang ở trong phòng này.
          </div>
        )}
      </div>

      <div
        style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: 12,
          padding: '12px 16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: servicesList.length > 0 ? 10 : 0,
          }}
        >
          <Space size={8}>
            <AppstoreOutlined style={{ color: '#15803d', fontSize: 16 }} />
            <strong style={{ fontSize: 14, color: '#166534' }}>
              Dịch vụ đang sử dụng ({servicesList.length})
            </strong>
            <Tag color="green" style={{ margin: 0, fontWeight: 700 }}>
              Tổng: {formatCurrencyVND(activeServicesTotal)}/tháng
            </Tag>
          </Space>
          <Button type="link" size="small" onClick={onOpenServicesTab} style={{ padding: 0, fontWeight: 600 }}>
            Xem &amp; quản lý dịch vụ →
          </Button>
        </div>

        {servicesList.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {servicesList.map((sv) => (
              <Tag
                key={sv.id}
                color={sv.trangThaiDichVu ? 'blue' : 'default'}
                style={{ margin: 0, padding: '4px 10px', fontSize: 12, borderRadius: 8 }}
              >
                <strong>{sv.tenDichVu}</strong>
                {sv.soLuong > 1 ? ` ×${sv.soLuong}` : ''}: {formatCurrencyVND(sv.thanhTien)}
                {!sv.trangThaiDichVu && ' (Tạm ngưng)'}
              </Tag>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
            Phòng chưa đăng ký dịch vụ cố định hàng tháng.
          </div>
        )}
      </div>
    </div>
  );
};
