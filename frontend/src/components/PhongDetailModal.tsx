import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  Button,
  Tag,
  Row,
  Col,
  Image,
  Empty,
  Space,
  Divider,
  Tabs,
  Table,
  Select,
  InputNumber,
  Popconfirm,
  message,
} from 'antd';
import {
  LeftOutlined,
  RightOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  CheckCircleOutlined,
  PictureOutlined,
  UserOutlined,
  HomeOutlined,
  ExpandOutlined,
  WarningOutlined,
  CrownOutlined,
  TeamOutlined,
  FileTextOutlined,
  AppstoreOutlined,
  PlusOutlined,
  DeleteOutlined,
  ThunderboltOutlined,
  DollarOutlined,
  CalendarOutlined,
  IdcardOutlined,
  MailOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import {
  DichVuItem,
  DichVuPhongItem,
  HopDongHienTaiItem,
  HopDongItem,
  PhongItem,
  ThanhVienPhongItem,
} from '../api/mockData';
import { TrangThaiHopDong, TrangThaiPhong } from '../types';
import { formatDateVN, getTodayVNISO } from '../utils/formatDate';

interface PhongDetailModalProps {
  phong: PhongItem | null;
  open: boolean;
  onClose: () => void;
  showOccupants?: boolean;
  canManagePhotos?: boolean;
  onManagePhotos?: (phong: PhongItem) => void;
  isPublicGuest?: boolean;
  onBookRoom?: (phong: PhongItem) => void;
  hopDongList?: HopDongItem[];
  dichVuCatalog?: DichVuItem[];
  canManageServices?: boolean;
  showQuickNav?: boolean;
  onRegisterService?: (
    phongId: number,
    dichVuId: number,
    soLuong: number
  ) => Promise<{ success: boolean; message?: string }>;
  onUpdateServiceQuantity?: (
    dichVuPhongId: number,
    soLuong: number
  ) => Promise<{ success: boolean; message?: string }>;
  onCancelService?: (dichVuPhongId: number) => Promise<{ success: boolean; message?: string }>;
}

const fmtVnd = (amount?: number | null) =>
  `${new Intl.NumberFormat('vi-VN').format(Number(amount || 0))} đ`;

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

const getUnitLabel = (unit: string) => {
  switch (unit) {
    case 'THANG':
      return 'Theo Tháng';
    case 'NGUOI':
      return 'Theo Người';
    case 'SO_LUONG':
      return 'Theo Số Lượng';
    default:
      return unit || 'Theo Tháng';
  }
};

export const PhongDetailModal: React.FC<PhongDetailModalProps> = ({
  phong,
  open,
  onClose,
  showOccupants = false,
  canManagePhotos = false,
  onManagePhotos,
  isPublicGuest = false,
  onBookRoom,
  hopDongList = [],
  dichVuCatalog = [],
  canManageServices = false,
  showQuickNav = false,
  onRegisterService,
  onUpdateServiceQuantity,
  onCancelService,
}) => {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<string>('rental');
  const [selectedDichVuId, setSelectedDichVuId] = useState<number | undefined>(undefined);
  const [serviceQty, setServiceQty] = useState<number>(1);
  const [serviceLoading, setServiceLoading] = useState<boolean>(false);

  useEffect(() => {
    setActiveIndex(0);
    setActiveTab('rental');
    setSelectedDichVuId(undefined);
    setServiceQty(1);
  }, [phong?.id, open]);

  const fallbackContract = useMemo(() => {
    if (!phong || !showOccupants || phong.hopDongHienTai) return null;
    const blocking = hopDongList.find(
      (h) =>
        h.phongId === phong.id &&
        (h.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
          h.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
          h.trangThai === TrangThaiHopDong.CHO_HIEU_LUC)
    );
    if (blocking) return blocking;
    if (phong.trangThai === TrangThaiPhong.DANG_THUE || phong.trangThai === TrangThaiPhong.CHO_THANH_LY) {
      return hopDongList.find(
        (h) => h.phongId === phong.id && h.trangThai === TrangThaiHopDong.DA_HET_HAN
      ) || null;
    }
    return null;
  }, [phong, showOccupants, hopDongList]);

  if (!phong) return null;

  const effectiveContract: HopDongHienTaiItem | null = phong.hopDongHienTai
    ? phong.hopDongHienTai
    : fallbackContract
      ? {
          id: fallbackContract.id,
          maHopDong: fallbackContract.maHopDong,
          ngayBatDau: fallbackContract.ngayBatDau,
          ngayKetThuc: fallbackContract.ngayKetThuc,
          tienThue: fallbackContract.tienThue,
          tienCoc: fallbackContract.tienCoc,
          chuKyThanhToan: fallbackContract.chuKyThanhToan,
          ngayThanhToanHangThang: fallbackContract.ngayThanhToanHangThang,
          trangThai: fallbackContract.trangThai,
          quyDinh: fallbackContract.quyDinh,
        }
      : null;

  const members: ThanhVienPhongItem[] =
    phong.danhSachNguoiO && phong.danhSachNguoiO.length > 0
      ? phong.danhSachNguoiO
      : fallbackContract?.danhSachNguoiO || [];

  const representative =
    members.length > 0 ? members.find((m) => m.laNguoiDaiDien) || members[0] : null;
  const coResidents = representative
    ? members.filter((m) => m.nguoiThueId !== representative.nguoiThueId)
    : [];

  const currentResidentCount =
    members.length || phong.soNguoiHienTai || phong.nguoiDangO?.length || 0;
  const maxCapacity = phong.soNguoiToiDa || 1;
  const remainingSlots = Math.max(0, maxCapacity - currentResidentCount);

  const servicesList: DichVuPhongItem[] = phong.danhSachDichVu || [];
  const activeServicesTotal = servicesList
    .filter((s) => s.trangThaiDichVu !== false)
    .reduce((sum, s) => sum + Number(s.thanhTien || 0), 0);

  const registeredServiceIds = new Set(servicesList.map((s) => s.dichVuId));
  const availableServicesToAdd = dichVuCatalog.filter(
    (d) => d.trangThai && !registeredServiceIds.has(d.id)
  );
  const selectedCatalogService = availableServicesToAdd.find((d) => d.id === selectedDichVuId);
  const isAddQtyEditable =
    !selectedCatalogService || selectedCatalogService.donViTinh === 'SO_LUONG';
  const effectiveAddQty =
    selectedCatalogService?.donViTinh === 'NGUOI'
      ? Math.max(1, currentResidentCount)
      : selectedCatalogService?.donViTinh === 'THANG'
        ? 1
        : serviceQty || 1;

  const gallery =
    phong.hinhAnhList && phong.hinhAnhList.length > 0
      ? phong.hinhAnhList
      : phong.hinhAnh
        ? [{ id: 0, url: phong.hinhAnh, moTa: phong.tenPhong, laAnhBia: true }]
        : [];

  const safeIdx = Math.min(activeIndex, Math.max(0, gallery.length - 1));
  const currentImg = gallery[safeIdx];

  const handlePrev = () => {
    if (gallery.length <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const handleNext = () => {
    if (gallery.length <= 1) return;
    setActiveIndex((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  const handleAddService = async () => {
    if (!selectedDichVuId || !onRegisterService) return;
    setServiceLoading(true);
    const res = await onRegisterService(phong.id, selectedDichVuId, effectiveAddQty);
    setServiceLoading(false);
    if (res.success) {
      message.success('Đã đăng ký dịch vụ cho phòng thành công!');
      setSelectedDichVuId(undefined);
      setServiceQty(1);
    } else {
      message.error(res.message || 'Không thể đăng ký dịch vụ!');
    }
  };

  const handleChangeServiceQty = async (dichVuPhongId: number, newQty: number) => {
    if (!onUpdateServiceQuantity || newQty < 1) return;
    setServiceLoading(true);
    const res = await onUpdateServiceQuantity(dichVuPhongId, newQty);
    setServiceLoading(false);
    if (res.success) {
      message.success('Đã cập nhật số lượng dịch vụ!');
    } else {
      message.error(res.message || 'Không thể cập nhật số lượng dịch vụ!');
    }
  };

  const handleRemoveService = async (dichVuPhongId: number) => {
    if (!onCancelService) return;
    setServiceLoading(true);
    const res = await onCancelService(dichVuPhongId);
    setServiceLoading(false);
    if (res.success) {
      message.success('Đã ngừng sử dụng dịch vụ cho phòng!');
    } else {
      message.error(res.message || 'Không thể hủy dịch vụ phòng!');
    }
  };

  const getStatusBadge = (st: TrangThaiPhong) => {
    switch (st) {
      case TrangThaiPhong.TRONG:
        return <Tag color="success" style={{ margin: 0, fontWeight: 600 }}>Còn trống</Tag>;
      case TrangThaiPhong.DANG_THUE:
        return <Tag color="processing" style={{ margin: 0, fontWeight: 600 }}>Đang thuê</Tag>;
      case TrangThaiPhong.DA_DAT:
        return <Tag color="purple" style={{ margin: 0, fontWeight: 600 }}>Đã đặt cọc</Tag>;
      case TrangThaiPhong.DANG_SUA_CHUA:
        return <Tag color="warning" style={{ margin: 0, fontWeight: 600 }}>Đang bảo trì</Tag>;
      case TrangThaiPhong.CHO_THANH_LY:
        return <Tag color="gold" style={{ margin: 0, fontWeight: 600 }}>Sắp trống</Tag>;
      default:
        return <Tag style={{ margin: 0 }}>{st}</Tag>;
    }
  };

  const interiorList = phong.danhSachNoiThat || [];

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

  const renderGalleryAndInterior = () => (
    <>
      <div style={{ marginBottom: 20 }}>
        {gallery.length > 0 ? (
          <Image.PreviewGroup items={gallery.map((g) => g.url)}>
            <div
              style={{
                position: 'relative',
                borderRadius: 14,
                overflow: 'hidden',
                background: '#0f172a',
                aspectRatio: '16 / 9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                src={currentImg.url}
                alt={currentImg.moTa || phong.tenPhong}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
                wrapperStyle={{ width: '100%', height: '100%' }}
                preview={{
                  mask: (
                    <Space>
                      <ExpandOutlined /> Phóng to ảnh
                    </Space>
                  ),
                }}
              />

              {gallery.length > 1 && (
                <>
                  <Button
                    shape="circle"
                    icon={<LeftOutlined />}
                    onClick={handlePrev}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#fff',
                      border: 'none',
                      zIndex: 2,
                    }}
                  />
                  <Button
                    shape="circle"
                    icon={<RightOutlined />}
                    onClick={handleNext}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#fff',
                      border: 'none',
                      zIndex: 2,
                    }}
                  />
                </>
              )}

              <div
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: 12,
                  right: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  pointerEvents: 'none',
                  gap: 10,
                }}
              >
                {currentImg.moTa ? (
                  <span
                    style={{
                      background: 'rgba(15, 23, 42, 0.72)',
                      color: '#fff',
                      padding: '4px 12px',
                      borderRadius: 20,
                      fontSize: 12,
                      backdropFilter: 'blur(4px)',
                    }}
                  >
                    {currentImg.moTa}
                  </span>
                ) : (
                  <span />
                )}
                <span
                  style={{
                    background: 'rgba(15, 23, 42, 0.75)',
                    color: '#fff',
                    padding: '4px 10px',
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <PictureOutlined style={{ marginRight: 5 }} />
                  {safeIdx + 1} / {gallery.length}
                </span>
              </div>
            </div>

            {gallery.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  marginTop: 10,
                  overflowX: 'auto',
                  paddingBottom: 4,
                }}
              >
                {gallery.map((img, idx) => (
                  <div
                    key={img.id || idx}
                    onClick={() => setActiveIndex(idx)}
                    style={{
                      width: 96,
                      height: 62,
                      borderRadius: 8,
                      overflow: 'hidden',
                      flexShrink: 0,
                      cursor: 'pointer',
                      border: idx === safeIdx ? '2.5px solid #2563eb' : '2px solid transparent',
                      opacity: idx === safeIdx ? 1 : 0.7,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <img
                      src={img.url}
                      alt={img.moTa || `Ảnh ${idx + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                ))}
              </div>
            )}
          </Image.PreviewGroup>
        ) : (
          <div
            style={{
              background: '#f8fafc',
              borderRadius: 12,
              padding: '32px 16px',
              border: '1px dashed #cbd5e1',
              textAlign: 'center',
            }}
          >
            <Empty description="Phòng này chưa có hình ảnh" />
          </div>
        )}
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 6 }}>
          <HomeOutlined style={{ color: '#2563eb', marginRight: 6 }} />
          Mô tả tổng quan
        </div>
        <p style={{ margin: 0, color: '#475569', lineHeight: 1.65, fontSize: 14 }}>
          {phong.moTa ||
            'Phòng sạch sẽ, thoáng mát, an ninh 24/7, giờ giấc tự do, phù hợp sinh viên và người đi làm.'}
        </p>
      </div>

      <div>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 10 }}>
          <CheckCircleOutlined style={{ color: '#16a34a', marginRight: 6 }} />
          Nội thất &amp; Tiện nghi trang bị sẵn ({interiorList.length})
        </div>
        {interiorList.length > 0 ? (
          <Row gutter={[10, 10]}>
            {interiorList.map((item, idx) => {
              const isBroken = item.tinhTrang === 'HONG' || item.tinhTrang === 'MAT';
              return (
                <Col xs={24} sm={12} key={idx}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: isBroken ? '#fff7ed' : '#f8fafc',
                      border: `1px solid ${isBroken ? '#fed7aa' : '#e2e8f0'}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isBroken ? (
                        <WarningOutlined style={{ color: '#ea580c' }} />
                      ) : (
                        <CheckCircleOutlined style={{ color: '#10b981' }} />
                      )}
                      <div>
                        <span style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>
                          {item.tenTaiSan}
                          {item.soLuong > 1 ? ` (×${item.soLuong})` : ''}
                        </span>
                        {item.ghiChu && item.ghiChu !== 'Trang bị sẵn trong phòng' && (
                          <div style={{ fontSize: 11, color: '#64748b' }}>{item.ghiChu}</div>
                        )}
                      </div>
                    </div>
                    <Tag color={isBroken ? 'orange' : 'success'} style={{ margin: 0, fontSize: 11 }}>
                      {isBroken ? 'Đang bảo trì' : 'Tốt'}
                    </Tag>
                  </div>
                </Col>
              );
            })}
          </Row>
        ) : (
          <div style={{ color: '#94a3b8', fontSize: 13 }}>Đang cập nhật danh sách nội thất.</div>
        )}
      </div>
    </>
  );

  const renderRentalAndResidentsTab = () => {
    const daysLeft = effectiveContract
      ? dayjs(effectiveContract.ngayKetThuc).diff(dayjs(getTodayVNISO()).startOf('day'), 'day')
      : null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 1. CHI TIẾT HỢP ĐỒNG THUÊ */}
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
                    {fmtVnd(effectiveContract.tienThue)}/tháng
                  </div>
                </Col>
                <Col xs={12} sm={6}>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Tiền cọc giữ chỗ</div>
                  <div style={{ fontWeight: 700, color: '#059669', marginTop: 2, fontSize: 14 }}>
                    {fmtVnd(effectiveContract.tienCoc)}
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
                <Button
                  type="primary"
                  size="small"
                  onClick={() => {
                    onClose();
                    navigate(`/hop-dong?phongId=${phong.id}&maPhong=${encodeURIComponent(phong.maPhong)}`);
                  }}
                >
                  Đi tới lập hợp đồng
                </Button>
              )}
            </div>
          )}
        </div>

        {/* 2. NGƯỜI ĐẠI DIỆN & KHÁCH Ở GHÉP CHUNG */}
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

        {/* 3. TÓM TẮT DỊCH VỤ ĐANG SỬ DỤNG */}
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
                Tổng: {fmtVnd(activeServicesTotal)}/tháng
              </Tag>
            </Space>
            <Button
              type="link"
              size="small"
              onClick={() => setActiveTab('services')}
              style={{ padding: 0, fontWeight: 600 }}
            >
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
                  {sv.soLuong > 1 ? ` ×${sv.soLuong}` : ''}: {fmtVnd(sv.thanhTien)}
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

  const renderServicesTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {canManageServices && onRegisterService && (
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>
            Đăng ký thêm dịch vụ:
          </span>
          <Select
            placeholder={
              availableServicesToAdd.length > 0
                ? 'Chọn dịch vụ để gắn cho phòng...'
                : 'Phòng đã đăng ký đủ dịch vụ đang hoạt động'
            }
            value={selectedDichVuId}
            onChange={(val) => {
              setSelectedDichVuId(val);
              setServiceQty(1);
            }}
            disabled={availableServicesToAdd.length === 0}
            style={{ minWidth: 260, flex: 1 }}
            options={availableServicesToAdd.map((dv) => ({
              value: dv.id,
              label: `${dv.tenDichVu} — ${fmtVnd(dv.donGia)} (${getUnitLabel(dv.donViTinh)})`,
            }))}
          />
          <InputNumber
            min={1}
            max={20}
            value={effectiveAddQty}
            disabled={!isAddQtyEditable}
            onChange={(v) => setServiceQty(Number(v || 1))}
            addonBefore="SL"
            style={{ width: 110 }}
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            loading={serviceLoading}
            disabled={!selectedDichVuId}
            onClick={handleAddService}
          >
            Thêm dịch vụ
          </Button>
          {selectedCatalogService && !isAddQtyEditable && (
            <div style={{ width: '100%', fontSize: 12, color: '#0369a1' }}>
              {selectedCatalogService.donViTinh === 'NGUOI'
                ? `Dịch vụ Theo Người sẽ tự động tính theo số cư dân thực tế của phòng (hiện tại: ${currentResidentCount} người).`
                : 'Dịch vụ Theo Tháng áp dụng trọn gói cố định theo phòng (SL = 1).'}
            </div>
          )}
        </div>
      )}

      {servicesList.length === 0 ? (
        <div
          style={{
            padding: '32px 16px',
            background: '#f8fafc',
            borderRadius: 10,
            border: '1px dashed #cbd5e1',
          }}
        >
          <Empty description="Phòng này chưa đăng ký dịch vụ tiện ích nào" />
        </div>
      ) : (
        <>
          <Table
            dataSource={servicesList}
            rowKey="id"
            size="small"
            pagination={false}
            columns={[
              {
                title: 'Dịch vụ',
                dataIndex: 'tenDichVu',
                key: 'tenDichVu',
                render: (name: string, r: DichVuPhongItem) => (
                  <Space size={6}>
                    <strong style={{ color: '#0f172a' }}>{name}</strong>
                    {!r.trangThaiDichVu && <Tag color="default">Tạm ngưng</Tag>}
                  </Space>
                ),
              },
              {
                title: 'Đơn vị tính',
                dataIndex: 'donViTinh',
                key: 'donViTinh',
                render: (u: string) => (
                  <Tag color={u === 'NGUOI' ? 'green' : u === 'SO_LUONG' ? 'orange' : 'blue'}>
                    {getUnitLabel(u)}
                  </Tag>
                ),
              },
              {
                title: 'Số lượng',
                dataIndex: 'soLuong',
                key: 'soLuong',
                align: 'center' as const,
                render: (qty: number, r: DichVuPhongItem) => {
                  if (r.donViTinh === 'NGUOI') {
                    return (
                      <Tag color="cyan" style={{ margin: 0, fontWeight: 600 }}>
                        Tự động ({qty} người)
                      </Tag>
                    );
                  }
                  if (r.donViTinh === 'THANG') {
                    return <span style={{ color: '#475569', fontSize: 12 }}>1 phòng</span>;
                  }
                  if (canManageServices && onUpdateServiceQuantity) {
                    return (
                      <Space size={4}>
                        <Button
                          size="small"
                          disabled={serviceLoading || qty <= 1}
                          onClick={() => handleChangeServiceQty(r.id, qty - 1)}
                          style={{ minWidth: 24, padding: '0 6px' }}
                        >
                          -
                        </Button>
                        <strong style={{ minWidth: 22, display: 'inline-block', textAlign: 'center' }}>
                          {qty}
                        </strong>
                        <Button
                          size="small"
                          disabled={serviceLoading}
                          onClick={() => handleChangeServiceQty(r.id, qty + 1)}
                          style={{ minWidth: 24, padding: '0 6px' }}
                        >
                          +
                        </Button>
                      </Space>
                    );
                  }
                  return <strong>{qty}</strong>;
                },
              },
              {
                title: 'Đơn giá',
                dataIndex: 'donGia',
                key: 'donGia',
                render: (v: number) => fmtVnd(v),
              },
              {
                title: 'Thành tiền / tháng',
                dataIndex: 'thanhTien',
                key: 'thanhTien',
                render: (v: number) => (
                  <strong style={{ color: '#059669' }}>{fmtVnd(v)}</strong>
                ),
              },
              {
                title: 'Ngày bắt đầu',
                dataIndex: 'ngayBatDau',
                key: 'ngayBatDau',
                render: (d?: string) => formatDateVN(d),
              },
              ...(canManageServices && onCancelService
                ? [
                    {
                      title: 'Thao tác',
                      key: 'action',
                      render: (_: unknown, r: DichVuPhongItem) => (
                        <Popconfirm
                          title={`Ngừng dịch vụ "${r.tenDichVu}" cho phòng ${phong.maPhong}?`}
                          okText="Ngừng dùng"
                          cancelText="Hủy"
                          onConfirm={() => handleRemoveService(r.id)}
                        >
                          <Button size="small" danger icon={<DeleteOutlined />} loading={serviceLoading}>
                            Ngừng
                          </Button>
                        </Popconfirm>
                      ),
                    },
                  ]
                : []),
            ]}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: 8,
              padding: '10px 14px',
            }}
          >
            <span style={{ color: '#166534', fontSize: 13 }}>
              Tổng phí dịch vụ cố định hàng tháng (chưa gồm điện nước theo chỉ số):
            </span>
            <strong style={{ color: '#059669', fontSize: 16 }}>
              {fmtVnd(activeServicesTotal)}
            </strong>
          </div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            • <strong>Theo Người:</strong> tự động nhân theo số cư dân thực tế trong phòng |{' '}
            <strong>Theo Số Lượng</strong> (vd: Giữ xe): bấm <strong>+/-</strong> để chỉnh số lượng |{' '}
            <strong>Theo Tháng:</strong> cố định trọn gói theo phòng.
          </div>
        </>
      )}
    </div>
  );

  const footerActions: React.ReactNode[] = [];
  if (showQuickNav) {
    const roomQuery = `?phongId=${phong.id}&maPhong=${encodeURIComponent(phong.maPhong)}`;
    footerActions.push(
      <Button
        key="nav-contract"
        icon={<FileTextOutlined />}
        onClick={() => {
          onClose();
          navigate(`/hop-dong${roomQuery}`);
        }}
      >
        Hợp đồng
      </Button>,
      <Button
        key="nav-meter"
        icon={<ThunderboltOutlined />}
        onClick={() => {
          onClose();
          navigate(`/dien-nuoc${roomQuery}`);
        }}
      >
        Điện nước
      </Button>,
      <Button
        key="nav-invoice"
        icon={<DollarOutlined />}
        onClick={() => {
          onClose();
          navigate(`/hoa-don${roomQuery}`);
        }}
      >
        Hóa đơn
      </Button>
    );
  }
  if (canManagePhotos && onManagePhotos) {
    footerActions.push(
      <Button
        key="photos"
        icon={<PictureOutlined />}
        onClick={() => {
          onClose();
          onManagePhotos(phong);
        }}
      >
        Ảnh phòng ({gallery.length})
      </Button>
    );
  }
  footerActions.push(
    <Button key="close" type="primary" onClick={onClose}>
      Đóng
    </Button>
  );

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={showOccupants ? 920 : 820}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
            {phong.tenPhong || `Phòng ${phong.maPhong}`}
          </span>
          <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
            {phong.maPhong}
          </Tag>
          <Tag style={{ margin: 0 }}>
            {phong.tenKhu} • Tầng {phong.tang}
          </Tag>
          {getStatusBadge(phong.trangThai)}
        </div>
      }
      footer={footerActions}
      styles={{ body: { paddingTop: 12 } }}
    >
      {/* DẢI 4 THẺ CHỈ SỐ TỔNG QUAN */}
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <div style={{ background: '#eff6ff', borderRadius: 10, padding: '10px 14px', border: '1px solid #dbeafe' }}>
            <div style={{ fontSize: 12, color: '#64748b' }}>Giá thuê / tháng</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8', marginTop: 2 }}>
              {fmtVnd(effectiveContract?.tienThue ?? phong.giaThue)}
            </div>
          </div>
        </Col>
        <Col xs={12} sm={6}>
          <div style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 14px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 12, color: '#64748b' }}>Diện tích</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
              {phong.dienTich} m²
            </div>
          </div>
        </Col>
        {showOccupants ? (
          <>
            <Col xs={12} sm={6}>
              <div style={{ background: '#f0f9ff', borderRadius: 10, padding: '10px 14px', border: '1px solid #bae6fd' }}>
                <div style={{ fontSize: 12, color: '#0369a1' }}>Cư dân đang ở</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                  {currentResidentCount} / {maxCapacity} người
                </div>
              </div>
            </Col>
            <Col xs={12} sm={6}>
              <div style={{ background: '#f0fdf4', borderRadius: 10, padding: '10px 14px', border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: 12, color: '#15803d' }}>
                  Dịch vụ ({servicesList.length})
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#059669', marginTop: 2 }}>
                  {fmtVnd(activeServicesTotal)}
                </div>
              </div>
            </Col>
          </>
        ) : (
          <>
            <Col xs={12} sm={6}>
              <div style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 14px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Vị trí</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                  {phong.tenKhu} • Tầng {phong.tang}
                </div>
              </div>
            </Col>
            <Col xs={12} sm={6}>
              <div style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 14px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Sức chứa tối đa</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                  {maxCapacity} người
                </div>
              </div>
            </Col>
          </>
        )}
      </Row>

      {showOccupants ? (
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'rental',
              label: (
                <span>
                  <UserOutlined /> Thông tin thuê &amp; Cư dân ({currentResidentCount})
                </span>
              ),
              children: renderRentalAndResidentsTab(),
            },
            {
              key: 'services',
              label: (
                <span>
                  <AppstoreOutlined /> Dịch vụ đang dùng ({servicesList.length})
                </span>
              ),
              children: renderServicesTab(),
            },
            {
              key: 'media',
              label: (
                <span>
                  <PictureOutlined /> Hình ảnh &amp; Nội thất ({gallery.length})
                </span>
              ),
              children: renderGalleryAndInterior(),
            },
          ]}
        />
      ) : (
        renderGalleryAndInterior()
      )}

      {/* Liên hệ đặt lịch xem phòng (khi ở chế độ khách xem phòng công khai) */}
      {isPublicGuest && (
        <>
          <Divider style={{ margin: '16px 0' }} />
          <div
            style={{
              background: 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%)',
              border: '1px solid #bbf7d0',
              borderRadius: 10,
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>
                Quan tâm phòng {phong.maPhong}? Liên hệ xem phòng trực tiếp
              </div>
              <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                <EnvironmentOutlined style={{ marginRight: 4, color: '#2563eb' }} />
                {phong.diaChiKhu || '123 Nguyễn Văn Cừ, Quận 5, TP.HCM'}
              </div>
            </div>
            <Space wrap>
              <Button
                icon={<PhoneOutlined />}
                href="tel:0901234567"
                style={{ color: '#059669', borderColor: '#86efac', fontWeight: 600 }}
              >
                Hotline: 0901.234.567
              </Button>
              {onBookRoom &&
                (phong.trangThai === TrangThaiPhong.TRONG ||
                  phong.trangThai === TrangThaiPhong.CHO_THANH_LY) && (
                  <Button
                    type="primary"
                    icon={<CalendarOutlined />}
                    onClick={() => onBookRoom(phong)}
                    style={{ fontWeight: 600 }}
                  >
                    Đặt lịch xem / Đăng ký thuê
                  </Button>
                )}
            </Space>
          </div>
        </>
      )}
    </Modal>
  );
};
