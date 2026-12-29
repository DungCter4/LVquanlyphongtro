import React from 'react';
import { Badge, Button, Dropdown, Image, Popover, Space, Tag, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import {
  BellOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CreditCardOutlined,
  DollarOutlined,
  EyeOutlined,
  MoreOutlined,
  StopOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { ChiSoDienNuocItem, HoaDonItem } from '../../api/mockData';
import { LoaiDienNuoc, TrangThaiHoaDon } from '../../types';
import { formatDateTimeVN, formatDateVN } from '../../utils/formatDate';
import {
  MAX_PAYMENT_INSTALLMENTS,
  fmtVnd,
  getConfirmedPaymentsChrono,
  getOverdueDays,
  getShortPaymentMethod,
} from './hoaDonHelpers';

interface BuildHoaDonColumnsParams {
  isTenant: boolean;
  isManagerOrAdmin: boolean;
  chiSoList: ChiSoDienNuocItem[];
  remindingInvoiceId: number | null;
  cancellingInvoiceId: number | null;
  getStatusTag: (record: HoaDonItem) => React.ReactNode;
  onOpenDetail: (invoice: HoaDonItem) => void;
  onOpenPay: (invoice: HoaDonItem) => void;
  onOpenApproval: () => void;
  onOpenUpdateUtility: (invoice: HoaDonItem) => void;
  onQuickRemindDebt: (invoice: HoaDonItem) => void;
  onCancelInvoice: (invoice: HoaDonItem) => void;
}

export function buildHoaDonColumns({
  isTenant,
  isManagerOrAdmin,
  chiSoList,
  remindingInvoiceId,
  cancellingInvoiceId,
  getStatusTag,
  onOpenDetail,
  onOpenPay,
  onOpenApproval,
  onOpenUpdateUtility,
  onQuickRemindDebt,
  onCancelInvoice,
}: BuildHoaDonColumnsParams) {
  return [
    {
      title: 'Hóa đơn / Kỳ',
      key: 'maHoaDonKy',
      render: (_: any, r: HoaDonItem) => {
        const overdueDays = getOverdueDays(r);
        return (
          <div style={{ whiteSpace: 'nowrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Button
                type="link"
                size="small"
                onClick={() => onOpenDetail(r)}
                style={{ padding: 0, fontWeight: 700, color: '#1d4ed8', height: 'auto' }}
              >
                {r.maHoaDon}
              </Button>
              <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>
                T{r.thang}/{r.nam}
              </Tag>
            </div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
              Hạn nộp: {formatDateVN(r.hanThanhToan)}
              {overdueDays > 0 && (
                <span style={{ color: '#dc2626', fontWeight: 700 }}>
                  {' '}• Quá hạn {overdueDays} ngày
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Phòng & Khách thuê',
      key: 'phongKhach',
      render: (_: any, r: HoaDonItem) => (
        <div>
          <Space size={6}>
            <Tag color="geekblue" style={{ margin: 0, fontWeight: 700 }}>
              {r.maPhong}
            </Tag>
            <span style={{ fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap' }}>
              {r.tenNguoiThue}
            </span>
          </Space>
        </div>
      ),
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'tongTien',
      key: 'tongTien',
      render: (val: number) => (
        <span style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
          {fmtVnd(val)}
        </span>
      ),
    },
    {
      title: 'Thanh toán / Còn nợ',
      key: 'thanhToanNo',
      render: (_: any, r: HoaDonItem) => {
        if (r.trangThai === TrangThaiHoaDon.DA_HUY) {
          return <span style={{ color: '#94a3b8', fontSize: 12 }}>Đã hủy</span>;
        }
        if (r.conLai <= 0) {
          return (
            <span style={{ color: '#059669', fontWeight: 600, whiteSpace: 'nowrap', fontSize: 13 }}>
              <CheckCircleOutlined style={{ marginRight: 4 }} />
              Đã thu đủ
            </span>
          );
        }
        if (r.daThanhToan === 0) {
          return (
            <span style={{ color: '#dc2626', fontWeight: 700, whiteSpace: 'nowrap' }}>
              Nợ: {fmtVnd(r.conLai)}
            </span>
          );
        }
        return (
          <div style={{ fontSize: 12, lineHeight: 1.5, whiteSpace: 'nowrap' }}>
            <div>
              Đã thu: <span style={{ color: '#059669', fontWeight: 600 }}>{fmtVnd(r.daThanhToan)}</span>
            </div>
            <div>
              Còn nợ: <span style={{ color: '#dc2626', fontWeight: 700 }}>{fmtVnd(r.conLai)}</span>
            </div>
          </div>
        );
      },
    },
    {
      title: 'Thông tin thu tiền',
      key: 'lichSuThanhToan',
      render: (_: any, r: HoaDonItem) => {
        const payments = r.lichSuThanhToan || [];
        const confirmedPayments = getConfirmedPaymentsChrono(r);
        const pendingCount =
          r.soPhieuChoDuyet ||
          payments.filter((tt) => tt.trangThai === 'CHO_XAC_NHAN').length;
        const rejectedCount = payments.filter((tt) => tt.trangThai === 'TU_CHOI').length;

        const maxDot = r.soDotToiDa || MAX_PAYMENT_INSTALLMENTS;
        const historyPopover = (
          <Popover
            title={`Thanh toán Tháng ${r.thang}/${r.nam} (${confirmedPayments.length}/${maxDot} đợt)`}
            trigger="click"
            content={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 250, maxWidth: 330 }}>
                {confirmedPayments.map((tt, idx) => {
                  const methodMeta = getShortPaymentMethod(tt);
                  return (
                    <div
                      key={tt.id || idx}
                      style={{
                        fontSize: 12,
                        paddingTop: idx > 0 ? 8 : 0,
                        borderTop: idx > 0 ? '1px dashed #e2e8f0' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span>
                          <strong>Đợt {idx + 1}/{maxDot}:</strong>{' '}
                          <strong style={{ color: '#059669' }}>{fmtVnd(tt.soTien)}</strong>
                        </span>
                        <Tag color={methodMeta.color} style={{ margin: 0, fontSize: 11 }}>
                          {methodMeta.label}
                        </Tag>
                      </div>
                      <div style={{ color: '#64748b', marginTop: 2 }}>
                        {formatDateTimeVN(tt.ngayThanhToan)} •{' '}
                        {tt.kenhThanhToan === 'VNPAY' ? 'VNPay' : tt.nguoiXacNhan || 'Quản lý'}
                      </div>
                      {tt.anhBienLai && (
                        <div style={{ marginTop: 4 }}>
                          <Image
                            src={tt.anhBienLai}
                            width={56}
                            height={56}
                            style={{ objectFit: 'cover', borderRadius: 6 }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            }
          >
            <Tag color="blue" style={{ margin: 0, fontSize: 11, cursor: 'pointer' }}>
              {r.conLai <= 0 && confirmedPayments.length === 1
                ? 'Đủ 1 đợt'
                : `Đợt ${confirmedPayments.length}/${maxDot}`}
            </Tag>
          </Popover>
        );

        if (confirmedPayments.length === 0) {
          return (
            <div style={{ fontSize: 12, lineHeight: 1.5 }}>
              {pendingCount > 0 ? (
                <Tag
                  color="gold"
                  icon={<ClockCircleOutlined />}
                  style={{ margin: 0, cursor: !isTenant ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (!isTenant) onOpenApproval();
                  }}
                >
                  Chờ duyệt ({pendingCount})
                </Tag>
              ) : rejectedCount > 0 ? (
                <Tag color="error" style={{ margin: 0 }}>
                  Biên lai bị từ chối ({rejectedCount})
                </Tag>
              ) : (
                <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Chưa thu tiền</span>
              )}
            </div>
          );
        }

        const latest = confirmedPayments[confirmedPayments.length - 1];
        const latestMethod = getShortPaymentMethod(latest);
        return (
          <div style={{ fontSize: 12, lineHeight: 1.45, minWidth: 195 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <strong style={{ color: '#059669', whiteSpace: 'nowrap' }}>
                +{fmtVnd(latest.soTien)}
              </strong>
              <Tag
                color={latestMethod.color}
                style={{ margin: 0, fontSize: 11, lineHeight: '16px', padding: '0 5px' }}
              >
                {latestMethod.label}
              </Tag>
              {confirmedPayments.length > 1 && historyPopover}
            </div>
            {pendingCount > 0 && (
              <div style={{ marginTop: 3 }}>
                <Tag
                  color="gold"
                  icon={<ClockCircleOutlined />}
                  style={{ margin: 0, fontSize: 11, cursor: !isTenant ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (!isTenant) onOpenApproval();
                  }}
                >
                  +{pendingCount} phiếu chờ duyệt
                </Tag>
              </div>
            )}
            <div style={{ color: '#1e293b', whiteSpace: 'nowrap', marginTop: 2 }}>
              <UserOutlined style={{ color: '#2563eb', marginRight: 4 }} />
              <strong>
                {latest.kenhThanhToan === 'VNPAY' ? 'VNPay' : latest.nguoiXacNhan || 'Quản lý / Nhân viên'}
              </strong>
            </div>
            <div style={{ color: '#64748b', whiteSpace: 'nowrap' }}>
              <CalendarOutlined style={{ marginRight: 4 }} />
              {formatDateTimeVN(latest.ngayThanhToan)}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (_: TrangThaiHoaDon, record: HoaDonItem) => getStatusTag(record),
    },
    {
      title: 'Thao tác',
      key: 'action',
      fixed: 'right' as const,
      render: (_: any, record: HoaDonItem) => {
        const canUpdateUtility =
          !isTenant &&
          record.trangThai !== TrangThaiHoaDon.DA_HUY &&
          (record.daThanhToan || 0) === 0 &&
          (record.soPhieuChoDuyet || 0) === 0 &&
          (record.tienDien === 0 || record.tienNuoc === 0);
        const hasRecordedPendingMeter =
          canUpdateUtility &&
          chiSoList.some(
            (c) =>
              c.phongId === record.phongId &&
              c.thang === record.thang &&
              c.nam === record.nam &&
              !c.hoaDonId &&
              ((c.loai === LoaiDienNuoc.DIEN && record.tienDien === 0) ||
                (c.loai === LoaiDienNuoc.NUOC && record.tienNuoc === 0))
          );

        const moreMenuItems: MenuProps['items'] = [];
        if (canUpdateUtility) {
          moreMenuItems.push({
            key: 'utility',
            icon: <ThunderboltOutlined style={{ color: hasRecordedPendingMeter ? '#d97706' : '#2563eb' }} />,
            label: hasRecordedPendingMeter ? 'Đồng bộ Đ/N đã chốt' : 'Cập nhật Đ/N kỳ này',
            onClick: () => onOpenUpdateUtility(record),
          });
        }
        if (!isTenant && record.conLai > 0 && record.trangThai !== TrangThaiHoaDon.DA_HUY) {
          moreMenuItems.push({
            key: 'remind',
            icon: <BellOutlined style={{ color: '#ea580c' }} />,
            label: remindingInvoiceId === record.id ? 'Đang gửi nhắc nợ...' : 'Gửi nhắc nợ (Chuông & Gmail)',
            onClick: () => onQuickRemindDebt(record),
          });
        }
        moreMenuItems.push({
          key: 'detail',
          icon: <EyeOutlined style={{ color: '#0f172a' }} />,
          label: 'Xem chi tiết / In phiếu A4',
          onClick: () => onOpenDetail(record),
        });
        const canCancelInvoice =
          isManagerOrAdmin &&
          record.trangThai !== TrangThaiHoaDon.DA_HUY &&
          (record.daThanhToan || 0) === 0 &&
          (record.soPhieuChoDuyet || 0) === 0 &&
          (record.lichSuThanhToan?.length || 0) === 0;
        if (canCancelInvoice) {
          moreMenuItems.push({ type: 'divider' });
          moreMenuItems.push({
            key: 'cancel',
            danger: true,
            icon: <StopOutlined />,
            label: cancellingInvoiceId === record.id ? 'Đang hủy hóa đơn...' : 'Hủy hóa đơn',
            onClick: () => onCancelInvoice(record),
          });
        }

        const hasUnpaidPrimary = record.conLai > 0 && record.trangThai !== TrangThaiHoaDon.DA_HUY;

        return (
          <Space size={6}>
            {hasUnpaidPrimary ? (
              <>
                <Button
                  size="small"
                  type="primary"
                  icon={isTenant ? <CreditCardOutlined /> : <DollarOutlined />}
                  onClick={() => onOpenPay(record)}
                  style={{
                    background: isTenant ? '#2563eb' : '#059669',
                    borderColor: isTenant ? '#2563eb' : '#059669',
                  }}
                >
                  {isTenant ? 'Thanh toán' : 'Thu tiền'}
                </Button>
                {isTenant ? (
                  <Tooltip title="Xem chi tiết / In A4">
                    <Button size="small" icon={<EyeOutlined />} onClick={() => onOpenDetail(record)} />
                  </Tooltip>
                ) : (
                  <Dropdown menu={{ items: moreMenuItems }} trigger={['click']} placement="bottomRight">
                    <Badge dot={hasRecordedPendingMeter} offset={[-2, 2]}>
                      <Button
                        size="small"
                        icon={<MoreOutlined />}
                        loading={remindingInvoiceId === record.id || cancellingInvoiceId === record.id}
                      />
                    </Badge>
                  </Dropdown>
                )}
              </>
            ) : (
              <Button size="small" icon={<EyeOutlined />} onClick={() => onOpenDetail(record)}>
                Chi tiết
              </Button>
            )}
          </Space>
        );
      },
    },
  ];
}
