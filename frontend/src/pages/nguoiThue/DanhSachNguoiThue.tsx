import React, { useMemo, useState } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Table,
  Button,
  Tag,
  Space,
  Card,
  Select,
  Form,
  Popconfirm,
  Row,
  Col,
  message,
  Alert,
  Tooltip,
  Tabs,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  KeyOutlined,
  CheckCircleOutlined,
  CrownOutlined,
  TeamOutlined,
  FileAddOutlined,
  LockOutlined,
  UnlockOutlined,
  HistoryOutlined,
  UserAddOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { NguoiThueItem } from '../../api/mockData';
import { nguoiDungApi } from '../../api/services';
import { TrangThaiHopDong, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useNavigate } from 'react-router-dom';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { NguoiThueFormModal } from './NguoiThueFormModal';

const ACTIVE_CONTRACT_STATUSES = [
  TrangThaiHopDong.DANG_HIEU_LUC,
  TrangThaiHopDong.SAP_HET_HAN,
  TrangThaiHopDong.CHO_HIEU_LUC,
];

type TenantCategory = 'DANG_THUE' | 'KHACH_MOI' | 'KHACH_CU';
type TenantTab = 'HIEN_TAI' | 'DANG_THUE' | 'KHACH_MOI' | 'KHACH_CU';
type TenantSort = 'MOI_NHAT' | 'TEN_AZ' | 'PHONG_AZ';

function getTenantCategory(t: NguoiThueItem): TenantCategory {
  if (t.phanLoai === 'DANG_THUE' || t.phanLoai === 'KHACH_MOI' || t.phanLoai === 'KHACH_CU') {
    return t.phanLoai;
  }
  if (t.maPhong) return 'DANG_THUE';
  return (t.tongSoHopDong ?? 0) > 0 || Boolean(t.maPhongCuGanNhat) ? 'KHACH_CU' : 'KHACH_MOI';
}

function parseTimestamp(dateStr?: string): number {
  if (!dateStr) return 0;
  const ms = Date.parse(dateStr);
  return Number.isNaN(ms) ? 0 : ms;
}

function isWithinRecentDays(dateStr?: string, days = 14): boolean {
  if (!dateStr) return false;
  const ms = Date.parse(dateStr);
  if (Number.isNaN(ms)) return false;
  const diffDays = (Date.now() - ms) / (1000 * 60 * 60 * 24);
  return diffDays >= -7 && diffDays <= days;
}

function getPrimaryTimestamp(t: NguoiThueItem): number {
  const cat = getTenantCategory(t);
  if (cat === 'DANG_THUE') {
    return parseTimestamp(t.ngayBatDauThue) || parseTimestamp(t.ngayTao);
  }
  if (cat === 'KHACH_MOI') {
    return parseTimestamp(t.ngayTao);
  }
  return parseTimestamp(t.ngayTraPhongGanNhat) || parseTimestamp(t.ngayTao);
}

export const DanhSachNguoiThue: React.FC = () => {
  const { role } = useAuth();
  const navigate = useNavigate();
  const { nguoiThueList: tenantList, hopDongList, addNguoiThue, updateNguoiThue, deleteNguoiThue, phongList, refreshAllData } = useData();
  const [activeTab, setActiveTab] = useState<TenantTab>('HIEN_TAI');
  const [searchText, setSearchText] = useState('');
  const [filterPhong, setFilterPhong] = useState<number | 'ALL'>('ALL');
  const [filterVaiTro, setFilterVaiTro] = useState<'ALL' | 'DAI_DIEN' | 'O_CHUNG' | 'CHUA_GAN'>('ALL');
  const [sortBy, setSortBy] = useState<TenantSort>('MOI_NHAT');

  const isTenant = role === VaiTro.NGUOI_THUE;
  const isStaff = role === VaiTro.NHAN_VIEN;
  const isManagerOrAdmin = role === VaiTro.QUAN_LY || role === VaiTro.ADMIN;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<NguoiThueItem | null>(null);
  const [form] = Form.useForm();

  const tenantSuggestions = useMemo(
    () =>
      tenantList.map((t) => ({
        value: t.hoTen,
        label: t.hoTen,
        subLabel: [t.soDienThoai, t.cccd, t.email].filter(Boolean).join(' • '),
        tag: t.maPhong || t.maPhongCuGanNhat || undefined,
        searchText: [t.email, t.maPhong, t.maPhongCuGanNhat].filter(Boolean).join(' '),
      })),
    [tenantList]
  );

  const handleOpenAdd = () => {
    setEditingTenant(null);
    form.resetFields();
    form.setFieldsValue({
      gioiTinh: 'NAM',
      ngayVaoO: getTodayVNISO(),
      laNguoiDaiDien: false,
      capTaiKhoan: false,
      matKhau: '123456',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (t: NguoiThueItem) => {
    setEditingTenant(t);
    form.resetFields();
    form.setFieldsValue({
      ...t,
      laNguoiDaiDien: Boolean(t.laNguoiDaiDien),
      capTaiKhoan: false,
      matKhau: '123456',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const res = await deleteNguoiThue(id);
    if (res.success) {
      message.success('Đã xóa thông tin người thuê!');
    } else {
      message.error(res.message);
    }
  };

  const handleToggleAccountStatus = async (record: NguoiThueItem) => {
    if (!record.nguoiDungId) return;
    try {
      await nguoiDungApi.toggleTrangThai(record.nguoiDungId);
      await refreshAllData();
      message.success(
        record.taiKhoanHoatDong === false
          ? `Đã mở khóa tài khoản đăng nhập của ${record.hoTen}!`
          : `Đã khóa tài khoản đăng nhập của khách cũ ${record.hoTen}!`
      );
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || 'Không thể cập nhật trạng thái tài khoản!');
    }
  };

  const handleSave = async (values: any) => {
    if (!isManagerOrAdmin) {
      setIsModalOpen(false);
      return;
    }
    const targetPhongId = values.phongId ?? null;
    const selectedPhong = targetPhongId != null ? phongList.find((p) => p.id === targetPhongId) : undefined;
    const roleFlag = targetPhongId != null ? Boolean(values.laNguoiDaiDien) : undefined;

    if (editingTenant) {
      const res = await updateNguoiThue({
        ...editingTenant,
        ...values,
        phongId: targetPhongId,
        maPhong: selectedPhong ? selectedPhong.maPhong : undefined,
        laNguoiDaiDien: roleFlag,
        capTaiKhoan: Boolean(values.capTaiKhoan),
        matKhau: values.capTaiKhoan ? values.matKhau : undefined,
      });
      if (res.success) {
        message.success(
          values.capTaiKhoan
            ? `Cập nhật và cấp tài khoản đăng nhập (${values.email}) thành công!`
            : 'Cập nhật thông tin người thuê thành công!'
        );
      } else {
        message.error(res.message);
        return;
      }
    } else {
      const res = await addNguoiThue({
        ...values,
        phongId: targetPhongId,
        maPhong: selectedPhong ? selectedPhong.maPhong : undefined,
        laNguoiDaiDien: roleFlag,
        capTaiKhoan: Boolean(values.capTaiKhoan),
        matKhau: values.capTaiKhoan ? values.matKhau : undefined,
      });
      if (res.success) {
        message.success(
          values.capTaiKhoan
            ? `Thêm người thuê và cấp tài khoản đăng nhập (${values.email}) thành công!`
            : 'Thêm người thuê mới thành công!'
        );
      } else {
        message.error(res.message);
        return;
      }
    }
    setIsModalOpen(false);
  };

  const countDangThue = tenantList.filter((t) => getTenantCategory(t) === 'DANG_THUE').length;
  const countKhachMoi = tenantList.filter((t) => getTenantCategory(t) === 'KHACH_MOI').length;
  const countKhachCu = tenantList.filter((t) => getTenantCategory(t) === 'KHACH_CU').length;
  const countHienTai = countDangThue + countKhachMoi;

  const selectedFilterPhong = filterPhong !== 'ALL' ? phongList.find((p) => p.id === filterPhong) : undefined;

  const filteredData = tenantList
    .filter((t) => {
      const cat = getTenantCategory(t);
      const matchTab =
        activeTab === 'HIEN_TAI'
          ? cat === 'DANG_THUE' || cat === 'KHACH_MOI'
          : cat === activeTab;

      const matchSearch = matchesSearch(
        searchText,
        t.hoTen,
        t.cccd,
        t.soDienThoai,
        t.email,
        t.maPhong,
        t.maPhongCuGanNhat
      );

      const matchPhong =
        filterPhong === 'ALL' ||
        t.phongId === filterPhong ||
        (!t.phongId && Boolean(selectedFilterPhong?.maPhong) && t.maPhongCuGanNhat === selectedFilterPhong?.maPhong);

      const matchVaiTro =
        filterVaiTro === 'ALL' ||
        (filterVaiTro === 'DAI_DIEN' && Boolean(t.maPhong) && t.laNguoiDaiDien === true) ||
        (filterVaiTro === 'O_CHUNG' && Boolean(t.maPhong) && t.laNguoiDaiDien === false) ||
        (filterVaiTro === 'CHUA_GAN' && !t.maPhong);

      return matchTab && matchSearch && matchPhong && matchVaiTro;
    })
    .sort((a, b) => {
      if (sortBy === 'TEN_AZ') {
        return (a.hoTen || '').localeCompare(b.hoTen || '', 'vi');
      }
      if (sortBy === 'PHONG_AZ') {
        const roomA = a.maPhong || a.maPhongCuGanNhat || 'ZZZ';
        const roomB = b.maPhong || b.maPhongCuGanNhat || 'ZZZ';
        return roomA.localeCompare(roomB, 'vi');
      }
      const diffTs = getPrimaryTimestamp(b) - getPrimaryTimestamp(a);
      if (diffTs !== 0) return diffTs;
      return b.id - a.id;
    });

  const activeContractByPhongId = new Map(
    hopDongList
      .filter((h) => ACTIVE_CONTRACT_STATUSES.includes(h.trangThai))
      .map((h) => [h.phongId, h])
  );

  const columns = [
    {
      title: 'Họ và tên',
      dataIndex: 'hoTen',
      key: 'hoTen',
      render: (text: string, r: NguoiThueItem) => {
        const cat = getTenantCategory(r);
        const showJustRented = cat === 'DANG_THUE' && isWithinRecentDays(r.ngayBatDauThue, 14);
        return (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <strong style={{ color: '#0f172a' }}>{text}</strong>
              {showJustRented && (
                <Tag color="lime" style={{ margin: 0, fontSize: 11 }}>
                  Vừa thuê
                </Tag>
              )}
              {cat === 'KHACH_MOI' && (
                <Tag color="geekblue" style={{ margin: 0, fontSize: 11 }}>
                  Mới tạo
                </Tag>
              )}
            </div>
            {cat === 'DANG_THUE' && r.ngayBatDauThue && (
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                Vào ở: {formatDateVN(r.ngayBatDauThue)}
              </div>
            )}
            {cat === 'KHACH_MOI' && r.ngayTao && (
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                Tạo lúc: {formatDateVN(r.ngayTao)}
              </div>
            )}
            {cat === 'KHACH_CU' && (
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                {r.ngayTraPhongGanNhat ? `Trả phòng: ${formatDateVN(r.ngayTraPhongGanNhat)}` : 'Đã kết thúc thuê'}
                {r.tongSoHopDong ? ` • ${r.tongSoHopDong} HĐ cũ` : ''}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'CCCD / CMND',
      dataIndex: 'cccd',
      key: 'cccd',
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'soDienThoai',
      key: 'soDienThoai',
      render: (sdt: string) => <a href={`tel:${sdt}`}>{sdt}</a>,
    },
    {
      title: 'Giới tính',
      dataIndex: 'gioiTinh',
      key: 'gioiTinh',
      render: (gt: string) => (gt === 'NAM' ? 'Nam' : gt === 'NU' ? 'Nữ' : 'Khác'),
    },
    {
      title: 'Phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (mp: string | undefined, r: NguoiThueItem) => {
        const cat = getTenantCategory(r);
        if (mp) return <Tag color="blue">{mp}</Tag>;
        if (cat === 'KHACH_CU') {
          return r.maPhongCuGanNhat ? (
            <Tag color="orange">Từng ở {r.maPhongCuGanNhat}</Tag>
          ) : (
            <Tag>Đã rời trọ</Tag>
          );
        }
        return <Tag>Chưa có phòng</Tag>;
      },
    },
    {
      title: 'Vai trò tại phòng',
      key: 'vaiTroPhong',
      render: (_: any, r: NguoiThueItem) => {
        if (!r.maPhong) {
          return <span style={{ color: '#94a3b8' }}>—</span>;
        }
        return r.laNguoiDaiDien ? (
          <Tag color="gold" icon={<CrownOutlined />}>
            Người đại diện
          </Tag>
        ) : (
          <div>
            <Tag color="cyan" icon={<TeamOutlined />}>
              Ở chung
            </Tag>
            {r.tenNguoiDaiDien && (
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                ĐD: {r.tenNguoiDaiDien}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Người liên hệ khẩn cấp',
      key: 'khanCap',
      render: (_: any, r: NguoiThueItem) => (
        <span style={{ fontSize: 13 }}>
          {r.nguoiLienHeKhanCap ? `${r.nguoiLienHeKhanCap}${r.sdtKhanCap ? ` (${r.sdtKhanCap})` : ''}` : '—'}
        </span>
      ),
    },
    {
      title: 'Tài khoản',
      dataIndex: 'coTaiKhoan',
      key: 'coTaiKhoan',
      render: (coTK: boolean | undefined, r: NguoiThueItem) => {
        if (!coTK) return <Tag color="default">Chưa có TK</Tag>;
        if (r.taiKhoanHoatDong === false) {
          return (
            <Tag color="error" icon={<LockOutlined />}>
              TK đã khóa
            </Tag>
          );
        }
        return (
          <Tag color="success" icon={<CheckCircleOutlined />}>
            Đã có TK
          </Tag>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (_: string, r: NguoiThueItem) => {
        const cat = getTenantCategory(r);
        if (cat === 'DANG_THUE') return <Tag color="success">Đang thuê</Tag>;
        if (cat === 'KHACH_CU') return <Tag color="warning">Khách cũ • Đã trả phòng</Tag>;
        return <Tag color="processing">Mới tạo • Chưa thuê</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: NguoiThueItem) => {
        const cat = getTenantCategory(record);
        const canDelete = record.coTheXoa ?? cat === 'KHACH_MOI';
        const isAccountLocked = record.taiKhoanHoatDong === false;

        return (
          <Space>
            <Tooltip title={isStaff ? 'Xem chi tiết' : 'Sửa / Gán phòng'}>
              <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)}>
                {isStaff ? 'Xem chi tiết' : ''}
              </Button>
            </Tooltip>
            {isManagerOrAdmin && cat !== 'DANG_THUE' && (
              <Tooltip
                title={
                  cat === 'KHACH_CU'
                    ? 'Lập hợp đồng thuê lại cho khách cũ'
                    : 'Lập hợp đồng cho thuê phòng trống (làm Người đại diện)'
                }
              >
                <Button
                  size="small"
                  icon={<FileAddOutlined />}
                  onClick={() => navigate('/hop-dong', { state: { prefillTenantId: record.id } })}
                />
              </Tooltip>
            )}
            {isManagerOrAdmin && cat === 'KHACH_CU' && Boolean(record.nguoiDungId) && (
              <Popconfirm
                title={
                  isAccountLocked
                    ? `Mở khóa tài khoản đăng nhập cho ${record.hoTen}?`
                    : `Khóa tài khoản đăng nhập của khách cũ ${record.hoTen}?`
                }
                okText={isAccountLocked ? 'Mở khóa' : 'Khóa TK'}
                cancelText="Hủy"
                onConfirm={() => handleToggleAccountStatus(record)}
              >
                <Tooltip
                  title={
                    isAccountLocked
                      ? 'Mở khóa tài khoản đăng nhập cho khách cũ'
                      : 'Khóa tài khoản đăng nhập (khách đã rời trọ)'
                  }
                >
                  <Button
                    size="small"
                    icon={isAccountLocked ? <UnlockOutlined /> : <LockOutlined />}
                  />
                </Tooltip>
              </Popconfirm>
            )}
            {isManagerOrAdmin &&
              (canDelete ? (
                <Popconfirm
                  title="Xác nhận xóa người thuê này?"
                  description="Chỉ xóa được khách mới tạo chưa từng phát sinh hợp đồng hay sự cố."
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={() => handleDelete(record.id)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              ) : (
                <Tooltip
                  title={
                    record.lyDoKhongTheXoa ||
                    'Không thể xóa khách thuê đã có lịch sử hợp đồng để bảo toàn dữ liệu DB'
                  }
                >
                  <Button size="small" danger icon={<DeleteOutlined />} disabled />
                </Tooltip>
              ))}
          </Space>
        );
      },
    },
  ];

  if (isTenant) {
    return (
      <Card style={{ borderRadius: 12, textAlign: 'center', padding: '40px 20px' }}>
        <Alert
          type="warning"
          showIcon
          message="Giới Hạn Quyền Riêng Tư (RBAC)"
          description="Khách thuê không có quyền truy cập danh sách thông tin cá nhân và CCCD của các cư dân khác trong tòa nhà."
          style={{ maxWidth: 600, margin: '0 auto 20px auto', textAlign: 'left' }}
        />
        <Button type="primary" onClick={() => navigate('/phong')}>
          Quay lại phòng của tôi
        </Button>
      </Card>
    );
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#1e293b' }}>
            {isStaff ? 'Danh Sách Người Thuê' : 'Quản Lý Danh Sách Người Thuê'}
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isStaff
              ? 'Tra cứu thông tin liên hệ và số điện thoại người thuê để phục vụ liên lạc'
              : 'Lưu trữ thông tin cá nhân, CCCD, số điện thoại và phòng ở của từng khách thuê'}
          </p>
        </div>
        {isManagerOrAdmin && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={handleOpenAdd}>
            Thêm người thuê mới
          </Button>
        )}
      </div>

      <Card style={{ marginBottom: 20, borderRadius: 12 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={9}>
            <SearchSuggestInput
              placeholder="Tìm theo họ tên, CCCD, SĐT, mã phòng..."
              value={searchText}
              onChange={setSearchText}
              suggestions={tenantSuggestions}
            />
          </Col>
          <Col xs={24} sm={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={filterPhong}
              onChange={(val) => setFilterPhong(val)}
              options={[
                { value: 'ALL', label: 'Tất cả các phòng' },
                ...phongList.map((p) => ({
                  value: p.id,
                  label: `Phòng ${p.maPhong} (${p.tenKhu})`,
                })),
              ]}
            />
          </Col>
          <Col xs={24} sm={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={filterVaiTro}
              onChange={(val) => setFilterVaiTro(val)}
              options={[
                { value: 'ALL', label: 'Tất cả vai trò ở phòng' },
                { value: 'DAI_DIEN', label: 'Người đại diện hợp đồng' },
                { value: 'O_CHUNG', label: 'Thành viên ở chung' },
                { value: 'CHUA_GAN', label: 'Chưa gán phòng' },
              ]}
            />
          </Col>
          <Col xs={24} sm={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={sortBy}
              onChange={(val) => setSortBy(val)}
              options={[
                { value: 'MOI_NHAT', label: 'Sắp xếp: Mới nhất lên đầu' },
                { value: 'TEN_AZ', label: 'Sắp xếp: Tên A → Z' },
                { value: 'PHONG_AZ', label: 'Sắp xếp: Mã phòng' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TenantTab)}
          items={[
            {
              key: 'HIEN_TAI',
              label: (
                <span>
                  <HomeOutlined style={{ marginRight: 6 }} />
                  Hiện tại — Đang ở & Mới tạo ({countHienTai})
                </span>
              ),
            },
            {
              key: 'DANG_THUE',
              label: (
                <span>
                  <CheckCircleOutlined style={{ marginRight: 6 }} />
                  Đang thuê ({countDangThue})
                </span>
              ),
            },
            {
              key: 'KHACH_MOI',
              label: (
                <span>
                  <UserAddOutlined style={{ marginRight: 6 }} />
                  Mới tạo chưa thuê ({countKhachMoi})
                </span>
              ),
            },
            {
              key: 'KHACH_CU',
              label: (
                <span>
                  <HistoryOutlined style={{ marginRight: 6 }} />
                  Lịch sử khách cũ ({countKhachCu})
                </span>
              ),
            },
          ]}
        />
        {activeTab === 'KHACH_CU' && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 14 }}
            message="Lưu trữ lịch sử khách thuê cũ (đã tự động ẩn khỏi tab Hiện tại)"
            description="Nhóm này gồm các khách đã thanh lý/kết thúc hợp đồng và không còn phòng đang ở. Hệ thống khóa nút Xóa để bảo toàn dữ liệu hợp đồng, hóa đơn và công nợ trong CSDL; bạn có thể khóa tài khoản đăng nhập hoặc bấm Lập hợp đồng nếu khách quay lại thuê."
          />
        )}
        <Table columns={columns} dataSource={filteredData} rowKey="id" pagination={{ pageSize: 8 }} />
      </Card>

      <NguoiThueFormModal
        open={isModalOpen}
        editingTenant={editingTenant}
        form={form}
        isStaff={isStaff}
        isManagerOrAdmin={isManagerOrAdmin}
        phongList={phongList}
        activeContractByPhongId={activeContractByPhongId}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        onCreateContract={(tenantId) => {
          setIsModalOpen(false);
          navigate('/hop-dong', { state: { prefillTenantId: tenantId } });
        }}
      />
    </div>
  );
};
