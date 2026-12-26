import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Button, Tag, Row, Col, Space, Divider, Tabs, message } from 'antd';
import {
  EnvironmentOutlined,
  PhoneOutlined,
  PictureOutlined,
  UserOutlined,
  AppstoreOutlined,
  ThunderboltOutlined,
  DollarOutlined,
  CalendarOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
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
import { formatCurrencyVND } from '../utils/formatCurrency';
import { PhongRentalTab } from './phongDetail/PhongRentalTab';
import { PhongServicesTab } from './phongDetail/PhongServicesTab';
import { PhongMediaTab } from './phongDetail/PhongMediaTab';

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
      return (
        hopDongList.find(
          (h) => h.phongId === phong.id && h.trangThai === TrangThaiHopDong.DA_HET_HAN
        ) || null
      );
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
  const interiorList = phong.danhSachNoiThat || [];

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

  const mediaNode = (
    <PhongMediaTab
      phong={phong}
      gallery={gallery}
      safeIdx={safeIdx}
      interiorList={interiorList}
      onSelectIndex={setActiveIndex}
      onPrev={handlePrev}
      onNext={handleNext}
    />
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
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <div style={{ background: '#eff6ff', borderRadius: 10, padding: '10px 14px', border: '1px solid #dbeafe' }}>
            <div style={{ fontSize: 12, color: '#64748b' }}>Giá thuê / tháng</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8', marginTop: 2 }}>
              {formatCurrencyVND(effectiveContract?.tienThue ?? phong.giaThue)}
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
                  {formatCurrencyVND(activeServicesTotal)}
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
              children: (
                <PhongRentalTab
                  phong={phong}
                  effectiveContract={effectiveContract}
                  members={members}
                  representative={representative}
                  coResidents={coResidents}
                  currentResidentCount={currentResidentCount}
                  maxCapacity={maxCapacity}
                  remainingSlots={remainingSlots}
                  servicesList={servicesList}
                  activeServicesTotal={activeServicesTotal}
                  showQuickNav={showQuickNav}
                  onGoToContracts={() => {
                    onClose();
                    navigate(`/hop-dong?phongId=${phong.id}&maPhong=${encodeURIComponent(phong.maPhong)}`);
                  }}
                  onOpenServicesTab={() => setActiveTab('services')}
                />
              ),
            },
            {
              key: 'services',
              label: (
                <span>
                  <AppstoreOutlined /> Dịch vụ đang dùng ({servicesList.length})
                </span>
              ),
              children: (
                <PhongServicesTab
                  phong={phong}
                  servicesList={servicesList}
                  activeServicesTotal={activeServicesTotal}
                  availableServicesToAdd={availableServicesToAdd}
                  selectedDichVuId={selectedDichVuId}
                  selectedCatalogService={selectedCatalogService}
                  effectiveAddQty={effectiveAddQty}
                  isAddQtyEditable={isAddQtyEditable}
                  currentResidentCount={currentResidentCount}
                  serviceLoading={serviceLoading}
                  canManageServices={canManageServices}
                  hasRegisterHandler={Boolean(onRegisterService)}
                  hasUpdateQtyHandler={Boolean(onUpdateServiceQuantity)}
                  hasCancelHandler={Boolean(onCancelService)}
                  onSelectDichVu={(val) => {
                    setSelectedDichVuId(val);
                    setServiceQty(1);
                  }}
                  onChangeQty={setServiceQty}
                  onAddService={handleAddService}
                  onChangeServiceQty={handleChangeServiceQty}
                  onRemoveService={handleRemoveService}
                />
              ),
            },
            {
              key: 'media',
              label: (
                <span>
                  <PictureOutlined /> Hình ảnh &amp; Nội thất ({gallery.length})
                </span>
              ),
              children: mediaNode,
            },
          ]}
        />
      ) : (
        mediaNode
      )}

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
