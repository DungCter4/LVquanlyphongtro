import React, { useMemo, useState } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Table,
  Button,
  Tag,
  Space,
  Card,
  Input,
  Select,
  Modal,
  Form,
  InputNumber,
  message,
  Popconfirm,
  Row,
  Col,
  Segmented,
  Tooltip,
  Empty,
  Alert,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  AppstoreOutlined,
  BarsOutlined,
  HomeOutlined,
  PictureOutlined,
  CompassOutlined,
  CrownOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { PhongItem } from '../../api/mockData';
import { TrangThaiPhong, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { PhongDetailModal } from '../../components/PhongDetailModal';
import { QuanLyAnhPhongModal } from '../../components/QuanLyAnhPhongModal';

const INTERIOR_PRESETS = [
  'Máy lạnh',
  'Giường 1m6',
  'Tủ quần áo',
  'Máy nước nóng',
  'Gác lửng',
  'Ban công',
  'Tủ lạnh mini',
  'Kệ bếp mini',
  'Bàn học',
  'Wifi tốc độ cao',
];

export const DanhSachPhong: React.FC = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const {
    phongList,
    hopDongList,
    dichVuList,
    addPhong,
    updatePhong,
    updatePhongStatus,
    deletePhong,
    registerRoomService,
    updateRoomServiceQuantity,
    cancelRoomService,
    khuNhaList,
    refreshAllData,
  } = useData();
  const [searchText, setSearchText] = useState('');
  const [filterKhuNha, setFilterKhuNha] = useState<number | 'ALL'>('ALL');
  const [filterTrangThai, setFilterTrangThai] = useState<TrangThaiPhong | 'ALL'>('ALL');
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');

  const isTenant = role === VaiTro.NGUOI_THUE;
  const isStaff = role === VaiTro.NHAN_VIEN;
  const isManagerOrAdmin = role === VaiTro.QUAN_LY || role === VaiTro.ADMIN;
  const tenantHasRoom = Boolean(user?.phongId || user?.maPhong);

  // Modal Thêm / Sửa Phòng
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPhong, setEditingPhong] = useState<PhongItem | null>(null);
  const [form] = Form.useForm();

  // Modal Xem Chi Tiết Phòng (nhiều ảnh + nội thất)
  const [viewPhongId, setViewPhongId] = useState<number | null>(null);

  // Modal Quản Lý Ảnh Phòng (Admin & Quản lý)
  const [photoModalPhongId, setPhotoModalPhongId] = useState<number | null>(null);

  const viewPhong = viewPhongId ? phongList.find((p) => p.id === viewPhongId) || null : null;
  const photoModalPhong = photoModalPhongId ? phongList.find((p) => p.id === photoModalPhongId) || null : null;

  const roomSuggestions = useMemo(
    () =>
      phongList.map((p) => ({
        value: p.maPhong,
        label: `${p.maPhong} — ${p.tenPhong}`,
        subLabel: [p.tenKhu, p.nguoiDaiDienTen].filter(Boolean).join(' • '),
        tag: p.maPhong,
        searchText: [p.noiThat, p.nguoiDaiDienTen, p.tenKhu].filter(Boolean).join(' '),
      })),
    [phongList]
  );

  const getStatusTag = (status: TrangThaiPhong) => {
    switch (status) {
      case TrangThaiPhong.TRONG:
        return <Tag color="success">Trống</Tag>;
      case TrangThaiPhong.DANG_THUE:
        return <Tag color="processing">Đang thuê</Tag>;
      case TrangThaiPhong.DA_DAT:
        return <Tag color="purple">Đã đặt cọc</Tag>;
      case TrangThaiPhong.DANG_SUA_CHUA:
        return <Tag color="warning">Đang sửa chữa</Tag>;
      case TrangThaiPhong.CHO_THANH_LY:
        return <Tag color="gold">Chờ thanh lý</Tag>;
      case TrangThaiPhong.NGUNG_SU_DUNG:
        return <Tag color="error">Ngưng sử dụng</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const getStatusBorderColor = (st: TrangThaiPhong) => {
    switch (st) {
      case TrangThaiPhong.TRONG:
        return '#10b981';
      case TrangThaiPhong.DANG_THUE:
        return '#3b82f6';
      case TrangThaiPhong.DA_DAT:
        return '#8b5cf6';
      case TrangThaiPhong.DANG_SUA_CHUA:
        return '#f97316';
      case TrangThaiPhong.CHO_THANH_LY:
        return '#eab308';
      case TrangThaiPhong.NGUNG_SU_DUNG:
        return '#ef4444';
      default:
        return '#cbd5e1';
    }
  };

  const handleOpenAdd = () => {
    setEditingPhong(null);
    form.resetFields();
    form.setFieldsValue({
      khuNhaId: khuNhaList[0]?.id || 1,
      tang: 1,
      dienTich: 25,
      giaThue: 3500000,
      soNguoiToiDa: 2,
      trangThai: TrangThaiPhong.TRONG,
      noiThat: 'Máy lạnh, Giường 1m6, Tủ quần áo, Máy nước nóng, Wifi tốc độ cao',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: PhongItem) => {
    setEditingPhong(p);
    form.setFieldsValue({
      khuNhaId: p.khuNhaId,
      maPhong: p.maPhong,
      tenPhong: p.tenPhong,
      tang: p.tang,
      dienTich: p.dienTich,
      giaThue: p.giaThue,
      soNguoiToiDa: p.soNguoiToiDa,
      trangThai: p.trangThai,
      moTa: p.moTa,
      noiThat: p.noiThat,
    });
    setIsModalOpen(true);
  };

  const handleToggleInteriorPreset = (preset: string) => {
    const current: string = form.getFieldValue('noiThat') || '';
    const items = current
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = items.some((i) => i.toLowerCase() === preset.toLowerCase());
    const next = exists
      ? items.filter((i) => i.toLowerCase() !== preset.toLowerCase())
      : [...items, preset];
    form.setFieldValue('noiThat', next.join(', '));
  };

  const handleDelete = async (id: number) => {
    const res = await deletePhong(id);
    if (res.success) {
      message.success('Đã xóa phòng thành công!');
    } else {
      message.error(res.message);
    }
  };

  const handleSave = async (values: any) => {
    const selectedKhu = khuNhaList.find((k) => k.id === values.khuNhaId);
    if (editingPhong) {
      if (isStaff) {
        const res = await updatePhongStatus(editingPhong.id, values.trangThai);
        if (res.success) {
          message.success('Cập nhật trạng thái phòng thành công!');
          setIsModalOpen(false);
        } else {
          message.error(res.message);
        }
        return;
      }
      const res = await updatePhong({
        ...editingPhong,
        ...values,
        tenKhu: selectedKhu ? selectedKhu.tenKhu : editingPhong.tenKhu,
      });
      if (res.success) {
        message.success('Cập nhật thông tin phòng thành công!');
      } else {
        message.error(res.message);
        return;
      }
    } else {
      const res = await addPhong({
        ...values,
        tenKhu: selectedKhu ? selectedKhu.tenKhu : 'Khu A',
        nguoiDangO: [],
      });
      if (res.success) {
        message.success('Thêm phòng mới thành công!');
      } else {
        message.error(res.message);
        return;
      }
    }
    setIsModalOpen(false);
  };

  // Nếu khách thuê ĐÃ CÓ TÀI KHOẢN nhưng CHƯA THUÊ PHÒNG -> hiện trạng thái trống rõ ràng + nút đi Xem phòng
  if (isTenant && !tenantHasRoom) {
    return (
      <Card
        style={{
          borderRadius: 16,
          textAlign: 'center',
          padding: '48px 24px',
          border: '1px solid #e2e8f0',
          maxWidth: 680,
          margin: '24px auto',
        }}
      >
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <div style={{ marginTop: 8 }}>
              <h3 style={{ margin: '0 0 8px 0', color: '#0f172a', fontSize: 20 }}>
                Bạn chưa thuê phòng nào
              </h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: 14, maxWidth: 460, marginInline: 'auto' }}>
                Tài khoản <strong>{user?.hoTen}</strong> hiện chưa gắn với hợp đồng thuê phòng nào trong hệ thống.
                Hãy xem danh sách phòng đang trống để chọn căn phòng phù hợp với bạn!
              </p>
            </div>
          }
        >
          <Button
            type="primary"
            size="large"
            icon={<CompassOutlined />}
            onClick={() => navigate('/xem-phong')}
            style={{ borderRadius: 10, fontWeight: 600, height: 44, marginTop: 8 }}
          >
            Xem danh sách phòng đang trống
          </Button>
        </Empty>
      </Card>
    );
  }

  // Filter Data
  const filteredData = phongList.filter((p) => {
    if (isTenant) {
      return (
        (user?.phongId != null && p.id === user.phongId) ||
        (user?.maPhong != null && p.maPhong === user.maPhong)
      );
    }

    const matchSearch = matchesSearch(
      searchText,
      p.maPhong,
      p.tenPhong,
      p.tenKhu,
      p.nguoiDaiDienTen,
      p.noiThat
    );
    const matchKhu = filterKhuNha === 'ALL' || p.khuNhaId === filterKhuNha;
    const matchTrangThai = filterTrangThai === 'ALL' || p.trangThai === filterTrangThai;
    return matchSearch && matchKhu && matchTrangThai;
  });

  const columns = [
    {
      title: 'Ảnh',
      key: 'thumb',
      width: 82,
      render: (_: any, r: PhongItem) => {
        const cover = r.hinhAnh || r.hinhAnhList?.[0]?.url;
        return cover ? (
          <img
            src={cover}
            alt={r.maPhong}
            onClick={() => setViewPhongId(r.id)}
            style={{
              width: 64,
              height: 44,
              objectFit: 'cover',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'block',
            }}
          />
        ) : (
          <div
            style={{
              width: 64,
              height: 44,
              borderRadius: 6,
              background: '#f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
            }}
          >
            <HomeOutlined />
          </div>
        );
      },
    },
    {
      title: 'Mã phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (text: string) => <strong style={{ color: '#1677ff', fontSize: 14 }}>{text}</strong>,
    },
    {
      title: 'Tên phòng',
      dataIndex: 'tenPhong',
      key: 'tenPhong',
    },
    {
      title: 'Khu / Tầng',
      key: 'khuTang',
      render: (_: any, r: PhongItem) => `${r.tenKhu} • T${r.tang}`,
    },
    {
      title: 'Diện tích',
      dataIndex: 'dienTich',
      key: 'dienTich',
      render: (dt: number) => `${dt} m²`,
    },
    {
      title: 'Giá thuê / tháng',
      dataIndex: 'giaThue',
      key: 'giaThue',
      render: (gia: number) => (
        <span style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
          {new Intl.NumberFormat('vi-VN').format(gia)} đ
        </span>
      ),
    },
    {
      title: 'Số ảnh',
      key: 'photoCount',
      render: (_: any, r: PhongItem) => (
        <Tag icon={<PictureOutlined />} color="geekblue">
          {r.hinhAnhList?.length || 0} ảnh
        </Tag>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (st: TrangThaiPhong) => getStatusTag(st),
    },
    {
      title: 'Khách đang ở',
      key: 'nguoiDangO',
      render: (_: any, record: PhongItem) => {
        const list = record.danhSachNguoiO || [];
        const currentCount = list.length || (record.soNguoiHienTai ?? record.nguoiDangO?.length ?? 0);
        if (list.length > 0) {
          const rep = list.find((m) => m.laNguoiDaiDien) || list[0];
          const coList = list.filter((m) => m.nguoiThueId !== rep?.nguoiThueId);
          return (
            <div style={{ fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                <Tag color="gold" icon={<CrownOutlined />} style={{ margin: 0, fontSize: 11 }}>
                  ĐD
                </Tag>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{rep?.hoTen}</span>
                <Tag color={currentCount >= record.soNguoiToiDa ? 'orange' : 'blue'} style={{ margin: 0, fontSize: 11 }}>
                  {currentCount}/{record.soNguoiToiDa} người
                </Tag>
              </div>
              {coList.length > 0 && (
                <div style={{ color: '#0e7490', marginTop: 3 }}>
                  <TeamOutlined style={{ marginRight: 4 }} />
                  Ở chung: {coList.map((m) => m.hoTen).join(', ')}
                </div>
              )}
            </div>
          );
        }
        return record.nguoiDangO && record.nguoiDangO.length > 0 ? (
          <div style={{ color: '#2563eb', fontWeight: 500 }}>{record.nguoiDangO.join(', ')}</div>
        ) : (
          <span style={{ color: '#94a3b8' }}>Chưa có (0/{record.soNguoiToiDa} người)</span>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: PhongItem) => (
        <Space>
          <Tooltip title="Xem chi tiết phòng">
            <Button size="small" icon={<EyeOutlined />} onClick={() => setViewPhongId(record.id)}>
              {isTenant ? 'Xem chi tiết' : ''}
            </Button>
          </Tooltip>
          {isManagerOrAdmin && (
            <Tooltip title="Quản lý hình ảnh phòng">
              <Button
                size="small"
                icon={<PictureOutlined />}
                onClick={() => setPhotoModalPhongId(record.id)}
              />
            </Tooltip>
          )}
          {!isTenant && (
            <Tooltip title={isStaff ? 'Cập nhật trạng thái phòng' : 'Sửa thông tin phòng'}>
              <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)} />
            </Tooltip>
          )}
          {isManagerOrAdmin && (
            <Popconfirm
              title="Xác nhận xóa phòng này?"
              okText="Xóa"
              cancelText="Hủy"
              onConfirm={() => handleDelete(record.id)}
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>

      {/* Tiêu đề & Nút Thêm Mới */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>
            {isTenant ? 'Thông Tin Phòng Của Bạn' : 'Quản Lý Danh Sách Phòng Trọ'}
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isTenant
              ? 'Chi tiết diện tích, giá thuê, hình ảnh và danh sách nội thất bàn giao phòng bạn'
              : 'Quản lý hình ảnh từng phòng, mô tả nội thất và 6 trạng thái phòng (Trống, Đang thuê, Đã cọc, Sửa chữa...)'}
          </p>
        </div>

        <Space>
          {!isTenant && (
            <Button
              icon={<CompassOutlined />}
              size="large"
              onClick={() => navigate('/xem-phong')}
              style={{ borderRadius: 8 }}
            >
              Xem trang khách
            </Button>
          )}
          {isManagerOrAdmin && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              size="large"
              onClick={handleOpenAdd}
              style={{ borderRadius: 8, fontWeight: 600 }}
            >
              Thêm phòng mới
            </Button>
          )}
        </Space>
      </div>

      {/* Bộ Lọc & Chuyển Đổi Dạng Xem (Lưới / Bảng) */}
      {!isTenant && (
        <Card style={{ marginBottom: 20, borderRadius: 12 }}>
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} md={8}>
              <SearchSuggestInput
                placeholder="Tìm theo mã phòng, tên phòng, khu, khách..."
                value={searchText}
                onChange={setSearchText}
                suggestions={roomSuggestions}
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Select
                style={{ width: '100%' }}
                value={filterKhuNha}
                onChange={(val) => setFilterKhuNha(val)}
                options={[
                  { value: 'ALL', label: 'Tất cả khu nhà' },
                  ...khuNhaList.map((k) => ({ value: k.id, label: k.tenKhu })),
                ]}
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Select
                style={{ width: '100%' }}
                value={filterTrangThai}
                onChange={(val) => setFilterTrangThai(val)}
                options={[
                  { value: 'ALL', label: 'Tất cả trạng thái' },
                  { value: TrangThaiPhong.TRONG, label: 'Trống' },
                  { value: TrangThaiPhong.DANG_THUE, label: 'Đang thuê' },
                  { value: TrangThaiPhong.DA_DAT, label: 'Đã đặt' },
                  { value: TrangThaiPhong.DANG_SUA_CHUA, label: 'Đang sửa chữa' },
                  { value: TrangThaiPhong.CHO_THANH_LY, label: 'Chờ thanh lý' },
                  { value: TrangThaiPhong.NGUNG_SU_DUNG, label: 'Ngưng sử dụng' },
                ]}
              />
            </Col>
            <Col xs={24} md={4} style={{ textAlign: 'right' }}>
              <Segmented
                value={viewMode}
                onChange={(val) => setViewMode(val as 'GRID' | 'TABLE')}
                options={[
                  { value: 'GRID', icon: <AppstoreOutlined />, label: 'Thẻ' },
                  { value: 'TABLE', icon: <BarsOutlined />, label: 'Bảng' },
                ]}
              />
            </Col>
          </Row>
        </Card>
      )}

      {/* DẠNG 1: XEM THEO THẺ TRỰC QUAN CÓ ẢNH PHÒNG */}
      {viewMode === 'GRID' && (
        <Row gutter={[18, 18]}>
          {filteredData.map((p) => {
            const borderColor = getStatusBorderColor(p.trangThai);
            const cover = p.hinhAnh || p.hinhAnhList?.[0]?.url || '/images/rooms/room-1.jpg';
            const photoCount = p.hinhAnhList?.length || (p.hinhAnh ? 1 : 0);

            return (
              <Col xs={24} sm={12} md={isTenant ? 12 : 8} lg={isTenant ? 10 : 6} key={p.id}>
                <Card
                  hoverable
                  style={{
                    borderRadius: 14,
                    overflow: 'hidden',
                    borderTop: `3px solid ${borderColor}`,
                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                  bodyStyle={{
                    padding: 16,
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                  cover={
                    <div
                      onClick={() => setViewPhongId(p.id)}
                      style={{
                        position: 'relative',
                        aspectRatio: '16 / 10',
                        overflow: 'hidden',
                        background: '#e2e8f0',
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={cover}
                        alt={p.tenPhong || p.maPhong}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 8,
                          right: 8,
                          background: 'rgba(15, 23, 42, 0.72)',
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 14,
                        }}
                      >
                        <PictureOutlined style={{ marginRight: 4 }} />
                        {photoCount} ảnh
                      </span>
                    </div>
                  }
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{p.maPhong}</span>
                      {getStatusTag(p.trangThai)}
                    </div>

                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      {p.tenKhu} • Tầng {p.tang}
                    </div>

                    <div style={{ marginTop: 10, fontSize: 17, fontWeight: 800, color: '#1d4ed8' }}>
                      {new Intl.NumberFormat('vi-VN').format(p.giaThue)} đ
                      <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}> /tháng</span>
                    </div>

                    <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 12, color: '#475569' }}>
                      <span>📐 {p.dienTich} m²</span>
                      <span>
                        👥 {p.danhSachNguoiO?.length ?? p.soNguoiHienTai ?? p.nguoiDangO?.length ?? 0}/{p.soNguoiToiDa} người
                      </span>
                    </div>

                    <div style={{ marginTop: 10, minHeight: 24, fontSize: 12 }}>
                      {p.danhSachNguoiO && p.danhSachNguoiO.length > 0 ? (
                        (() => {
                          const rep = p.danhSachNguoiO.find((m) => m.laNguoiDaiDien) || p.danhSachNguoiO[0];
                          const coList = p.danhSachNguoiO.filter((m) => m.nguoiThueId !== rep?.nguoiThueId);
                          return (
                            <div>
                              <div style={{ color: '#b45309', fontWeight: 600 }}>
                                <CrownOutlined style={{ marginRight: 4 }} />
                                Đại diện: {rep?.hoTen}
                              </div>
                              {coList.length > 0 && (
                                <div style={{ color: '#0e7490', marginTop: 2 }}>
                                  <TeamOutlined style={{ marginRight: 4 }} />
                                  Ở chung: {coList.map((m) => m.hoTen).join(', ')}
                                </div>
                              )}
                            </div>
                          );
                        })()
                      ) : p.nguoiDangO && p.nguoiDangO.length > 0 ? (
                        <div style={{ color: '#2563eb', fontWeight: 500 }}>👤 {p.nguoiDangO.join(', ')}</div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Chưa có người ở</span>
                      )}
                    </div>
                  </div>

                  {/* Nút hành động */}
                  <div
                    style={{
                      borderTop: '1px solid #f1f5f9',
                      paddingTop: 10,
                      marginTop: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Button
                      size="small"
                      type={isTenant ? 'primary' : 'link'}
                      icon={<EyeOutlined />}
                      onClick={() => setViewPhongId(p.id)}
                      style={{ padding: isTenant ? '0 12px' : 0 }}
                    >
                      {isTenant ? 'Xem chi tiết phòng' : 'Chi tiết'}
                    </Button>
                    {!isTenant && (
                      <Space size={6}>
                        {isManagerOrAdmin && (
                          <Tooltip title="Thêm / xóa ảnh phòng">
                            <Button
                              size="small"
                              icon={<PictureOutlined />}
                              onClick={() => setPhotoModalPhongId(p.id)}
                            />
                          </Tooltip>
                        )}
                        <Tooltip title={isStaff ? 'Cập nhật trạng thái phòng' : 'Sửa phòng'}>
                          <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(p)} />
                        </Tooltip>
                        {isManagerOrAdmin && (
                          <Popconfirm
                            title="Xác nhận xóa phòng này?"
                            okText="Xóa"
                            cancelText="Hủy"
                            onConfirm={() => handleDelete(p.id)}
                          >
                            <Button size="small" danger icon={<DeleteOutlined />} />
                          </Popconfirm>
                        )}
                      </Space>
                    )}
                  </div>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      {/* DẠNG 2: XEM DẠNG BẢNG CHI TIẾT */}
      {viewMode === 'TABLE' && (
        <Card style={{ borderRadius: 12 }}>
          <Table
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            pagination={{ pageSize: 8 }}
            scroll={{ x: 'max-content' }}
          />
        </Card>
      )}

      {/* Modal Thêm / Sửa Phòng */}
      <Modal
        title={
          editingPhong
            ? isStaff
              ? `Cập Nhật Trạng Thái Phòng ${editingPhong.maPhong}`
              : `Cập Nhật Phòng ${editingPhong.maPhong}`
            : 'Thêm Phòng Mới'
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={isStaff ? 460 : 620}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          {isStaff && editingPhong ? (
            <>
              <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                message="Quyền Nhân viên: Chỉ được phép cập nhật trạng thái phòng. Các thông tin chi tiết do Chủ trọ / Quản lý quản trị."
              />
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '12px 14px',
                  marginBottom: 16,
                  fontSize: 13,
                  color: '#334155',
                }}
              >
                <div>
                  <strong>{editingPhong.tenPhong}</strong> ({editingPhong.tenKhu})
                </div>
                <div style={{ marginTop: 4, color: '#64748b' }}>
                  Tầng {editingPhong.tang} • {editingPhong.dienTich} m² •{' '}
                  {new Intl.NumberFormat('vi-VN').format(editingPhong.giaThue)} đ/tháng • Tối đa{' '}
                  {editingPhong.soNguoiToiDa} người
                </div>
              </div>
              <Form.Item label="Trạng thái phòng" name="trangThai" rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}>
                <Select
                  options={[
                    { value: TrangThaiPhong.TRONG, label: 'Trống' },
                    { value: TrangThaiPhong.DANG_THUE, label: 'Đang thuê' },
                    { value: TrangThaiPhong.DA_DAT, label: 'Đã đặt' },
                    { value: TrangThaiPhong.DANG_SUA_CHUA, label: 'Đang sửa chữa' },
                    { value: TrangThaiPhong.CHO_THANH_LY, label: 'Chờ thanh lý' },
                    { value: TrangThaiPhong.NGUNG_SU_DUNG, label: 'Ngưng sử dụng' },
                  ]}
                />
              </Form.Item>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <Space>
                  <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
                  <Button type="primary" htmlType="submit">
                    Cập nhật trạng thái
                  </Button>
                </Space>
              </div>
            </>
          ) : (
            <>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label="Khu nhà"
                    name="khuNhaId"
                    rules={[{ required: true, message: 'Vui lòng chọn khu nhà' }]}
                  >
                    <Select options={khuNhaList.map((k) => ({ value: k.id, label: k.tenKhu }))} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label="Mã phòng"
                    name="maPhong"
                    rules={[{ required: true, message: 'Vui lòng nhập mã phòng (VD: A101)' }]}
                  >
                    <Input placeholder="A101" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label="Tên hiển thị phòng"
                    name="tenPhong"
                    rules={[{ required: true, message: 'Vui lòng nhập tên phòng' }]}
                  >
                    <Input placeholder="Phòng 101" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Tầng" name="tang" rules={[{ required: true, message: 'Vui lòng chọn tầng' }]}>
                    <InputNumber min={1} max={10} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label="Diện tích (m²)"
                    name="dienTich"
                    rules={[{ required: true, message: 'Vui lòng nhập diện tích' }]}
                  >
                    <InputNumber min={10} max={100} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label="Giá thuê (đ/tháng)"
                    name="giaThue"
                    rules={[{ required: true, message: 'Vui lòng nhập giá thuê' }]}
                  >
                    <InputNumber
                      min={500000}
                      step={100000}
                      style={{ width: '100%' }}
                      formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Số người tối đa" name="soNguoiToiDa">
                    <InputNumber min={1} max={10} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Trạng thái" name="trangThai" rules={[{ required: true }]}>
                    <Select
                      options={[
                        { value: TrangThaiPhong.TRONG, label: 'Trống' },
                        { value: TrangThaiPhong.DANG_THUE, label: 'Đang thuê' },
                        { value: TrangThaiPhong.DA_DAT, label: 'Đã đặt' },
                        { value: TrangThaiPhong.DANG_SUA_CHUA, label: 'Đang sửa chữa' },
                        { value: TrangThaiPhong.CHO_THANH_LY, label: 'Chờ thanh lý' },
                        { value: TrangThaiPhong.NGUNG_SU_DUNG, label: 'Ngưng sử dụng' },
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                label="Nội thất & Tiện nghi (ngăn cách bằng dấu phẩy)"
                name="noiThat"
                style={{ marginBottom: 8 }}
              >
                <Input.TextArea rows={2} placeholder="Máy lạnh Daikin, Giường 1m6, Tủ quần áo, Nóng lạnh..." />
              </Form.Item>

              <div style={{ marginBottom: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <span style={{ fontSize: 12, color: '#64748b', marginRight: 4 }}>Chọn nhanh:</span>
                {INTERIOR_PRESETS.map((preset) => (
                  <Tag
                    key={preset}
                    color="blue"
                    style={{ cursor: 'pointer', margin: 0, borderRadius: 12 }}
                    onClick={() => handleToggleInteriorPreset(preset)}
                  >
                    + {preset}
                  </Tag>
                ))}
              </div>

              <Form.Item label="Mô tả phòng" name="moTa">
                <Input.TextArea rows={2} placeholder="Phòng thoáng mát, có ban công, giờ giấc tự do..." />
              </Form.Item>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                {editingPhong && isManagerOrAdmin ? (
                  <Button
                    icon={<PictureOutlined />}
                    onClick={() => {
                      setIsModalOpen(false);
                      setPhotoModalPhongId(editingPhong.id);
                    }}
                  >
                    Quản lý ảnh phòng ({editingPhong.hinhAnhList?.length || 0})
                  </Button>
                ) : (
                  <span />
                )}
                <Space>
                  <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
                  <Button type="primary" htmlType="submit">
                    Lưu thông tin
                  </Button>
                </Space>
              </div>
            </>
          )}
        </Form>
      </Modal>

      {/* Modal Xem Chi Tiết Phòng (thông tin thuê, cư dân, dịch vụ, ảnh & nội thất) */}
      <PhongDetailModal
        phong={viewPhong}
        open={!!viewPhong}
        onClose={() => setViewPhongId(null)}
        showOccupants={!isTenant || tenantHasRoom}
        canManagePhotos={isManagerOrAdmin}
        onManagePhotos={(p) => setPhotoModalPhongId(p.id)}
        hopDongList={hopDongList}
        dichVuCatalog={dichVuList}
        canManageServices={isManagerOrAdmin}
        showQuickNav={!isTenant}
        onRegisterService={registerRoomService}
        onUpdateServiceQuantity={updateRoomServiceQuantity}
        onCancelService={cancelRoomService}
      />

      {/* Modal Quản Lý Ảnh Phòng (Admin & Quản lý thêm/upload/xóa ảnh) */}
      {isManagerOrAdmin && (
        <QuanLyAnhPhongModal
          phong={photoModalPhong}
          open={!!photoModalPhong}
          onClose={() => setPhotoModalPhongId(null)}
          onUpdated={() => {
            refreshAllData();
          }}
        />
      )}
    </div>
  );
};
