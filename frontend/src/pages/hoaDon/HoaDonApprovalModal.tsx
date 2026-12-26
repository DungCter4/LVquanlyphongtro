import React from 'react';
import { Button, Empty, Image, Input, Modal, Popconfirm, Space, Table, Tag } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { LichSuThanhToanItem } from '../../api/mockData';
import { formatDateTimeVN } from '../../utils/formatDate';
import { fmtVnd } from './hoaDonHelpers';

interface HoaDonApprovalModalProps {
  open: boolean;
  pendingPayments: LichSuThanhToanItem[];
  reviewLoadingId: number | null;
  rejectTarget: LichSuThanhToanItem | null;
  rejectReason: string;
  onClose: () => void;
  onApprove: (r: LichSuThanhToanItem) => void;
  onOpenReject: (r: LichSuThanhToanItem) => void;
  onCloseReject: () => void;
  onChangeRejectReason: (val: string) => void;
  onConfirmReject: () => void;
}

export const HoaDonApprovalModal: React.FC<HoaDonApprovalModalProps> = ({
  open,
  pendingPayments,
  reviewLoadingId,
  rejectTarget,
  rejectReason,
  onClose,
  onApprove,
  onOpenReject,
  onCloseReject,
  onChangeRejectReason,
  onConfirmReject,
}) => (
  <>
    <Modal
      title={`Duyệt Biên Lai Chuyển Khoản VietQR (${pendingPayments.length} phiếu chờ)`}
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>,
      ]}
      width={980}
    >
      {pendingPayments.length === 0 ? (
        <Empty
          description="Hiện không có biên lai chuyển khoản nào đang chờ duyệt"
          style={{ padding: '24px 0' }}
        />
      ) : (
        <Table
          dataSource={pendingPayments}
          rowKey="id"
          pagination={{ pageSize: 6 }}
          scroll={{ x: 'max-content' }}
          size="small"
          columns={[
            {
              title: 'Hóa đơn / Phòng',
              key: 'hd',
              render: (_: any, r: LichSuThanhToanItem) => (
                <div>
                  <strong style={{ color: '#1d4ed8' }}>{r.maHoaDon}</strong>
                  <div style={{ fontSize: 12, color: '#475569' }}>
                    <Tag color="geekblue" style={{ margin: '2px 4px 0 0' }}>{r.maPhong}</Tag>
                    {r.tenNguoiThue}
                  </div>
                </div>
              ),
            },
            {
              title: 'Số tiền gửi / Nợ HĐ',
              key: 'amount',
              render: (_: any, r: LichSuThanhToanItem) => (
                <div style={{ whiteSpace: 'nowrap' }}>
                  <div style={{ fontWeight: 700, color: '#059669' }}>{fmtVnd(r.soTien)}</div>
                  {r.conLaiHoaDon != null && (
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Nợ HĐ: {fmtVnd(r.conLaiHoaDon)}
                    </div>
                  )}
                </div>
              ),
            },
            {
              title: 'Ảnh biên lai',
              dataIndex: 'anhBienLai',
              key: 'anhBienLai',
              align: 'center' as const,
              render: (url: string) =>
                url ? (
                  <Image
                    src={url}
                    width={72}
                    height={72}
                    style={{ objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }}
                  />
                ) : (
                  <span style={{ color: '#94a3b8' }}>Không có ảnh</span>
                ),
            },
            {
              title: 'Thông tin & Thời gian gửi',
              key: 'meta',
              render: (_: any, r: LichSuThanhToanItem) => (
                <div style={{ fontSize: 12, maxWidth: 230 }}>
                  <div>{formatDateTimeVN(r.ngayThanhToan)}</div>
                  {r.maGiaoDich && (
                    <div style={{ color: '#1d4ed8' }}>Mã GD: <strong>{r.maGiaoDich}</strong></div>
                  )}
                  {r.ghiChu && <div style={{ color: '#475569' }}>{r.ghiChu}</div>}
                </div>
              ),
            },
            {
              title: 'Thao tác duyệt',
              key: 'actions',
              align: 'right' as const,
              render: (_: any, r: LichSuThanhToanItem) => (
                <Space>
                  <Popconfirm
                    title="Xác nhận đã nhận được tiền?"
                    description={`Duyệt khoản ${fmtVnd(r.soTien)} sẽ tự động trừ công nợ hóa đơn ${r.maHoaDon}.`}
                    okText="Duyệt & Gạch nợ"
                    cancelText="Hủy"
                    onConfirm={() => onApprove(r)}
                  >
                    <Button
                      size="small"
                      type="primary"
                      loading={reviewLoadingId === r.id}
                      icon={<CheckCircleOutlined />}
                      style={{ background: '#059669', borderColor: '#059669' }}
                    >
                      Duyệt
                    </Button>
                  </Popconfirm>
                  <Button
                    size="small"
                    danger
                    loading={reviewLoadingId === r.id}
                    icon={<CloseCircleOutlined />}
                    onClick={() => onOpenReject(r)}
                  >
                    Từ chối
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      )}
    </Modal>

    <Modal
      title={`Từ chối biên lai - ${rejectTarget?.maHoaDon || ''}`}
      open={Boolean(rejectTarget)}
      onCancel={onCloseReject}
      onOk={onConfirmReject}
      okText="Xác nhận từ chối"
      okButtonProps={{ danger: true, loading: reviewLoadingId === rejectTarget?.id }}
      cancelText="Hủy"
    >
      <p style={{ marginBottom: 8, color: '#475569' }}>
        Nhập lý do từ chối để hệ thống gửi thông báo và email cho khách thuê:
      </p>
      <Input.TextArea
        rows={3}
        placeholder="VD: Ảnh biên lai bị mờ số tiền / Chưa thấy tiền vào tài khoản MB Bank..."
        value={rejectReason}
        onChange={(e) => onChangeRejectReason(e.target.value)}
      />
    </Modal>
  </>
);
