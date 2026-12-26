import React from 'react';
import { Button, Modal, Space, Tag } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import { ThongBaoItem } from '../../api/services';
import { VaiTro } from '../../types';

interface NotificationDetailModalProps {
  notif: ThongBaoItem | null;
  role: VaiTro | null;
  getNotifTypeMeta: (loai: string) => { label: string; color: string };
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export const NotificationDetailModal: React.FC<NotificationDetailModalProps> = ({
  notif,
  role,
  getNotifTypeMeta,
  onClose,
  onNavigate,
}) => (
  <Modal
    open={Boolean(notif)}
    onCancel={onClose}
    width={620}
    title={
      notif ? (
        <Space size={8} wrap>
          <Tag color={getNotifTypeMeta(notif.loai).color} style={{ margin: 0 }}>
            {getNotifTypeMeta(notif.loai).label}
          </Tag>
          <span>{notif.tieuDe}</span>
        </Space>
      ) : null
    }
    footer={[
      notif?.loai?.startsWith('HOP_DONG_') ? (
        <Button
          key="contract"
          type="primary"
          onClick={() => {
            onClose();
            onNavigate('/hop-dong');
          }}
        >
          Xem hợp đồng
        </Button>
      ) : null,
      notif?.loai?.startsWith('THANH_TOAN_') ||
      notif?.loai === 'NHAC_NO_HOA_DON' ||
      notif?.loai === 'NHAC_SAP_DEN_HAN' ||
      notif?.loai === 'HOA_DON_MOI' ||
      notif?.loai === 'HOA_DON_DEN_HAN' ||
      notif?.loai === 'CAP_NHAT_DIEN_NUOC_HOA_DON' ||
      notif?.loai === 'CANH_BAO_THU_TIEN' ||
      notif?.loai === 'HOA_DON_QUA_HAN' ? (
        <Button
          key="invoice"
          type="primary"
          onClick={() => {
            onClose();
            onNavigate('/hoa-don');
          }}
        >
          Xem &amp; Thanh toán hóa đơn
        </Button>
      ) : null,
      notif?.loai?.startsWith('DANG_KY_THUE_') ? (
        <Button
          key="booking"
          type="primary"
          onClick={() => {
            onClose();
            onNavigate(role === VaiTro.NGUOI_THUE ? '/xem-phong' : '/dang-ky-thue');
          }}
        >
          {role === VaiTro.NGUOI_THUE ? 'Xem phòng trống' : 'Xem đơn đăng ký thuê'}
        </Button>
      ) : null,
      <Button key="close" onClick={onClose}>
        Đóng
      </Button>,
    ].filter(Boolean)}
  >
    {notif && (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '10px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            fontSize: 13,
          }}
        >
          <span>
            <strong>Người thực hiện:</strong> {notif.tenNguoiGui}
          </span>
          <span>
            <strong>Thời gian:</strong> {notif.ngayGui}
          </span>
        </div>

        {notif.noiDung
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line, index) => {
            const diffMatch = line.match(/^•\s*(.+?):\s*(.+?)\s*→\s*(.+)$/);
            if (diffMatch) {
              const [, fieldLabel, oldVal, newVal] = diffMatch;
              return (
                <div
                  key={index}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                    padding: '10px 12px',
                    background: '#ffffff',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a', marginBottom: 6 }}>
                    {fieldLabel}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#b91c1c',
                        fontSize: 13,
                      }}
                    >
                      Cũ: {oldVal}
                    </span>
                    <ArrowRightOutlined style={{ color: '#64748b' }} />
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        color: '#047857',
                        fontWeight: 700,
                        fontSize: 13,
                      }}
                    >
                      Mới: {newVal}
                    </span>
                  </div>
                </div>
              );
            }

            const isNote = line.startsWith('Lưu ý:');
            return (
              <div
                key={index}
                style={
                  isNote
                    ? {
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        borderRadius: 8,
                        padding: '8px 12px',
                        color: '#92400e',
                        fontSize: 13,
                      }
                    : {
                        color: '#334155',
                        fontSize: 13,
                        lineHeight: 1.5,
                      }
                }
              >
                {line}
              </div>
            );
          })}
      </div>
    )}
  </Modal>
);
