import React, { useState } from 'react';
import { Badge, Button, Empty, Popover, Space, Tag, Typography } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { ThongBaoItem } from '../../api/services';
import { NotificationDetailModal } from './NotificationDetailModal';
import { VaiTro } from '../../types';

const { Text } = Typography;

const NOTIF_TYPE_META: Record<string, { color: string; label: string }> = {
  HOP_DONG_THAY_DOI: { color: 'orange', label: 'Thay đổi hợp đồng' },
  HOP_DONG_GIA_HAN: { color: 'blue', label: 'Gia hạn hợp đồng' },
  HOP_DONG_THANH_VIEN: { color: 'purple', label: 'Thành viên phòng' },
  HOP_DONG_THANH_LY: { color: 'red', label: 'Quyết toán thanh lý' },
  THANH_TOAN_THANH_CONG: { color: 'green', label: 'Thanh toán thành công' },
  THANH_TOAN_CHO_DUYET: { color: 'gold', label: 'Biên lai chờ duyệt' },
  THANH_TOAN_TU_CHOI: { color: 'red', label: 'Biên lai bị từ chối' },
  NHAC_NO_HOA_DON: { color: 'red', label: 'Nhắc nợ tiền phòng' },
  NHAC_SAP_DEN_HAN: { color: 'gold', label: 'Sắp tới ngày đóng tiền' },
  HOA_DON_MOI: { color: 'blue', label: 'Hóa đơn tháng mới' },
  HOA_DON_DEN_HAN: { color: 'orange', label: 'Đến hạn thanh toán' },
  CAP_NHAT_DIEN_NUOC_HOA_DON: { color: 'cyan', label: 'Cập nhật điện nước' },
  CANH_BAO_THU_TIEN: { color: 'volcano', label: 'Cảnh báo thu tiền' },
  HOA_DON_QUA_HAN: { color: 'red', label: 'Hóa đơn quá hạn' },
  HOP_DONG_SAP_HET_HAN: { color: 'orange', label: 'Hợp đồng sắp hết hạn' },
  HOP_DONG_HET_HAN: { color: 'red', label: 'Hợp đồng đã hết hạn' },
  DANG_KY_THUE_MOI: { color: 'volcano', label: 'Đăng ký thuê mới' },
  DANG_KY_THUE_CAP_NHAT: { color: 'blue', label: 'Cập nhật đăng ký thuê' },
  HE_THONG_TU_DONG: { color: 'geekblue', label: 'Tác vụ tự động' },
};

const getNotifTypeMeta = (loai: string) =>
  NOTIF_TYPE_META[loai] ?? { color: 'cyan', label: 'Thông báo' };

const extractDiffPreview = (noiDung: string): string[] => {
  const lines = noiDung
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const diffLines = lines.filter((l) => l.includes('→'));
  return (diffLines.length > 0 ? diffLines : lines).slice(0, 2);
};

export const HeaderNotificationBell: React.FC = () => {
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState<ThongBaoItem | null>(null);

  const { role } = useAuth();
  const {
    yeuCauList,
    thongBaoList,
    unreadThongBaoCount,
    markThongBaoRead,
    markAllThongBaoRead,
  } = useData();
  const navigate = useNavigate();

  const pendingNotifCount = yeuCauList.filter(
    (r) => r.trangThai !== 'DA_SUA' && r.trangThai !== 'DA_DONG'
  ).length;
  const totalBellBadge =
    role === VaiTro.NGUOI_THUE
      ? unreadThongBaoCount
      : unreadThongBaoCount + pendingNotifCount;

  const handleOpenNotifDetail = async (item: ThongBaoItem) => {
    setNotifPopoverOpen(false);
    setSelectedNotif(item);
    if (!item.daDoc) {
      await markThongBaoRead(item.id);
    }
  };

  const popoverContent = (
    <div style={{ width: 'min(400px, 88vw)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 10,
          borderBottom: '1px solid #f1f5f9',
          marginBottom: 8,
        }}
      >
        <Space size={8}>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
            Thông báo
          </span>
          {unreadThongBaoCount > 0 && (
            <Tag color="blue" style={{ margin: 0, borderRadius: 10 }}>
              {unreadThongBaoCount} chưa đọc
            </Tag>
          )}
        </Space>
        {unreadThongBaoCount > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CheckOutlined />}
            onClick={() => markAllThongBaoRead()}
            style={{ padding: 0, fontSize: 12 }}
          >
            Đánh dấu đã đọc tất cả
          </Button>
        )}
      </div>

      {role !== VaiTro.NGUOI_THUE && pendingNotifCount > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 8,
            padding: '8px 12px',
            marginBottom: 10,
            fontSize: 12,
          }}
        >
          <span style={{ color: '#92400e', fontWeight: 500 }}>
            Có <strong>{pendingNotifCount}</strong> yêu cầu sửa chữa đang chờ xử lý
          </span>
          <Button
            type="link"
            size="small"
            onClick={() => {
              setNotifPopoverOpen(false);
              navigate('/sua-chua');
            }}
            style={{ padding: 0, fontWeight: 600 }}
          >
            Xem
          </Button>
        </div>
      )}

      {thongBaoList.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Chưa có thông báo nào"
          style={{ margin: '20px 0' }}
        />
      ) : (
        <div style={{ maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
          {thongBaoList.map((item) => {
            const typeMeta = getNotifTypeMeta(item.loai);
            const previewLines = extractDiffPreview(item.noiDung);
            return (
              <div
                key={item.id}
                onClick={() => handleOpenNotifDetail(item)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  marginBottom: 6,
                  cursor: 'pointer',
                  border: item.daDoc ? '1px solid #f1f5f9' : '1px solid #bfdbfe',
                  background: item.daDoc ? '#ffffff' : '#eff6ff',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 4,
                  }}
                >
                  <Tag color={typeMeta.color} style={{ margin: 0, fontSize: 11 }}>
                    {typeMeta.label}
                  </Tag>
                  <Space size={6}>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {item.ngayGui}
                    </Text>
                    {!item.daDoc && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: '#2563eb',
                          display: 'inline-block',
                        }}
                      />
                    )}
                  </Space>
                </div>
                <div
                  style={{
                    fontWeight: item.daDoc ? 500 : 700,
                    fontSize: 13,
                    color: '#0f172a',
                    marginBottom: 4,
                  }}
                >
                  {item.tieuDe}
                </div>
                {previewLines.map((line, idx) => (
                  <div
                    key={idx}
                    style={{
                      fontSize: 12,
                      color: line.includes('→') ? '#1d4ed8' : '#475569',
                      lineHeight: 1.45,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {line}
                  </div>
                ))}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Người gửi: {item.tenNguoiGui}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <>
      <Popover
        content={popoverContent}
        trigger="click"
        placement="bottomRight"
        open={notifPopoverOpen}
        onOpenChange={setNotifPopoverOpen}
      >
        <Badge count={totalBellBadge} size="small" offset={[-2, 2]}>
          <Button
            type="text"
            shape="circle"
            icon={<BellOutlined style={{ fontSize: 18, color: '#475569' }} />}
            aria-label="Thông báo hệ thống"
          />
        </Badge>
      </Popover>

      <NotificationDetailModal
        notif={selectedNotif}
        role={role}
        getNotifTypeMeta={getNotifTypeMeta}
        onClose={() => setSelectedNotif(null)}
        onNavigate={navigate}
      />
    </>
  );
};
