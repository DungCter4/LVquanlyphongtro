import React, { useEffect, useMemo, useState } from 'react';
import {
  Layout,
  Menu,
  Button,
  Dropdown,
  Avatar,
  Tag,
  Space,
  Input,
  Badge,
  Popover,
  Modal,
  Empty,
  Typography,
  message,
  Alert,
  Tabs,
  Form,
  Drawer,
  Grid,
  Tooltip,
  Popconfirm,
  Spin,
} from 'antd';
import {
  DashboardOutlined,
  HomeOutlined,
  TeamOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  AppstoreOutlined,
  DollarOutlined,
  CreditCardOutlined,
  ToolOutlined,
  LogoutOutlined,
  UserOutlined,
  SwapOutlined,
  SearchOutlined,
  BellOutlined,
  CheckOutlined,
  ArrowRightOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SafetyCertificateOutlined,
  LockOutlined,
  PhoneOutlined,
  MailOutlined,
  CalendarOutlined,
  DesktopOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { authApi, PhienDangNhapItem, ThongBaoItem } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { formatDateTimeVN } from '../../utils/formatDate';
import { VaiTro } from '../../types';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const screens = Grid.useBreakpoint();
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (screens.md === true) {
      setIsMobile(false);
      setMobileDrawerOpen(false);
    } else if (screens.md === false) {
      setIsMobile(true);
    }
  }, [screens.md]);
  const [selectedNotif, setSelectedNotif] = useState<ThongBaoItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'PROFILE' | 'PASSWORD' | 'SESSIONS'>('PROFILE');
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [sessions, setSessions] = useState<PhienDangNhapItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  const { user, role, logout, logoutAll, quickLoginAsRole, updateCurrentUser } = useAuth();
  const {
    backendError,
    refreshAllData,
    phongList,
    nguoiThueList,
    hopDongList,
    hoaDonList,
    yeuCauList,
    thongBaoList,
    unreadThongBaoCount,
    markThongBaoRead,
    markAllThongBaoRead,
    realtimeStatus,
  } = useData();
  const navigate = useNavigate();
  const location = useLocation();

  const quickSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return { rooms: [], tenants: [], contracts: [], invoices: [], total: 0 };
    }
    const isTenant = role === VaiTro.NGUOI_THUE;
    const matchTenantRoom = (phongId?: number, maPhong?: string) =>
      (user?.phongId != null && phongId === user.phongId) ||
      (user?.maPhong != null && maPhong === user.maPhong);

    const roomsPool = isTenant
      ? phongList.filter((p) => matchTenantRoom(p.id, p.maPhong))
      : phongList;
    const tenantsPool = isTenant ? [] : nguoiThueList;
    const contractsPool = isTenant
      ? hopDongList.filter((hd) => matchTenantRoom(hd.phongId, hd.maPhong))
      : hopDongList;
    const invoicesPool = isTenant
      ? hoaDonList.filter((inv) => matchTenantRoom(inv.phongId, inv.maPhong))
      : hoaDonList;

    const rooms = roomsPool
      .filter(
        (p) =>
          p.maPhong.toLowerCase().includes(q) ||
          (p.tenPhong || '').toLowerCase().includes(q) ||
          (p.tenKhu || '').toLowerCase().includes(q) ||
          (p.nguoiDaiDienTen || '').toLowerCase().includes(q)
      )
      .slice(0, 4);

    const tenants = tenantsPool
      .filter(
        (nt) =>
          nt.hoTen.toLowerCase().includes(q) ||
          (nt.soDienThoai || '').toLowerCase().includes(q) ||
          (nt.cccd || '').toLowerCase().includes(q) ||
          (nt.maPhong || '').toLowerCase().includes(q)
      )
      .slice(0, 4);

    const contracts = contractsPool
      .filter(
        (hd) =>
          hd.maHopDong.toLowerCase().includes(q) ||
          hd.maPhong.toLowerCase().includes(q) ||
          (hd.tenNguoiDaiDien || '').toLowerCase().includes(q)
      )
      .slice(0, 4);

    const invoices = invoicesPool
      .filter(
        (inv) =>
          inv.maHoaDon.toLowerCase().includes(q) ||
          inv.maPhong.toLowerCase().includes(q) ||
          (inv.tenNguoiThue || '').toLowerCase().includes(q)
      )
      .slice(0, 4);

    return {
      rooms,
      tenants,
      contracts,
      invoices,
      total: rooms.length + tenants.length + contracts.length + invoices.length,
    };
  }, [searchQuery, role, user?.phongId, user?.maPhong, phongList, nguoiThueList, hopDongList, hoaDonList]);

  const loadMySessions = async () => {
    try {
      setSessionsLoading(true);
      const data = await authApi.getSessions();
      setSessions(data);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể tải danh sách phiên đăng nhập!'));
    } finally {
      setSessionsLoading(false);
    }
  };

  const openProfileModal = (tab: 'PROFILE' | 'PASSWORD' | 'SESSIONS') => {
    setProfileModalTab(tab);
    profileForm.setFieldsValue({
      email: user?.email || '',
      hoTen: user?.hoTen || '',
      soDienThoai: user?.soDienThoai || '',
    });
    passwordForm.resetFields();
    setProfileModalOpen(true);
    if (tab === 'SESSIONS') {
      void loadMySessions();
    }
  };

  const handleRevokeSession = async (sessionId: number) => {
    try {
      setRevokingId(sessionId);
      await authApi.revokeSession(sessionId);
      message.success('Đã thu hồi phiên đăng nhập!');
      await loadMySessions();
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể thu hồi phiên đăng nhập!'));
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAllDevices = async () => {
    try {
      setLoggingOutAll(true);
      await logoutAll();
      message.success('Đã đăng xuất khỏi tất cả thiết bị!');
      setProfileModalOpen(false);
      navigate('/login');
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể đăng xuất tất cả thiết bị!'));
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleSaveProfile = async (values: { hoTen: string; soDienThoai?: string }) => {
    try {
      setProfileSaving(true);
      const updated = await authApi.updateProfile({
        hoTen: values.hoTen,
        soDienThoai: values.soDienThoai,
      });
      updateCurrentUser(updated);
      await refreshAllData();
      message.success('Đã cập nhật thông tin hồ sơ tài khoản!');
      setProfileModalOpen(false);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể cập nhật thông tin tài khoản!'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (values: { matKhauCu: string; matKhauMoi: string }) => {
    try {
      setPasswordSaving(true);
      const res = await authApi.changePassword({
        matKhauCu: values.matKhauCu,
        matKhauMoi: values.matKhauMoi,
      });
      message.success(res.message || 'Đổi mật khẩu thành công!');
      passwordForm.resetFields();
      setProfileModalOpen(false);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể đổi mật khẩu!'));
    } finally {
      setPasswordSaving(false);
    }
  };

  const renderSearchPopoverContent = () => (
    <div style={{ width: 'min(420px, 90vw)', maxHeight: 400, overflowY: 'auto' }}>
      {quickSearchResults.total === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={`Không tìm thấy kết quả cho "${searchQuery.trim()}"`}
          style={{ margin: '14px 0' }}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {quickSearchResults.rooms.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                PHÒNG TRỌ
              </div>
              {quickSearchResults.rooms.map((p) => (
                <div
                  key={`room-${p.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate('/phong');
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <Tag color="blue" style={{ marginRight: 6 }}>{p.maPhong}</Tag>
                    <strong style={{ fontSize: 13 }}>{p.tenPhong || p.maPhong}</strong>
                    <span style={{ fontSize: 12, color: '#64748b', marginLeft: 6 }}>({p.tenKhu})</span>
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Xem →</span>
                </div>
              ))}
            </div>
          )}

          {quickSearchResults.tenants.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                NGƯỜI THUÊ
              </div>
              {quickSearchResults.tenants.map((nt) => (
                <div
                  key={`tenant-${nt.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate('/nguoi-thue');
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <strong style={{ fontSize: 13 }}>{nt.hoTen}</strong>
                    {nt.soDienThoai && (
                      <span style={{ fontSize: 12, color: '#64748b', marginLeft: 6 }}>
                        • {nt.soDienThoai}
                      </span>
                    )}
                    {nt.maPhong && (
                      <Tag color="geekblue" style={{ marginLeft: 6 }}>{nt.maPhong}</Tag>
                    )}
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Xem →</span>
                </div>
              ))}
            </div>
          )}

          {quickSearchResults.contracts.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                HỢP ĐỒNG THUÊ
              </div>
              {quickSearchResults.contracts.map((hd) => (
                <div
                  key={`hd-${hd.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate('/hop-dong');
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <Tag color="purple" style={{ marginRight: 6 }}>{hd.maHopDong}</Tag>
                    <strong style={{ fontSize: 13 }}>Phòng {hd.maPhong}</strong>
                    <span style={{ fontSize: 12, color: '#64748b', marginLeft: 6 }}>
                      • {hd.tenNguoiDaiDien}
                    </span>
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Xem →</span>
                </div>
              ))}
            </div>
          )}

          {quickSearchResults.invoices.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                HÓA ĐƠN &amp; CÔNG NỢ
              </div>
              {quickSearchResults.invoices.map((inv) => (
                <div
                  key={`inv-${inv.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/hoa-don?phongId=${inv.phongId}&maPhong=${encodeURIComponent(inv.maPhong)}`);
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <strong style={{ fontSize: 13, color: '#1d4ed8' }}>{inv.maHoaDon}</strong>
                    <Tag color="blue" style={{ marginLeft: 6 }}>{inv.maPhong}</Tag>
                    {inv.conLai > 0 && (
                      <Tag color="error" style={{ marginLeft: 4 }}>
                        Nợ {new Intl.NumberFormat('vi-VN').format(inv.conLai)} đ
                      </Tag>
                    )}
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Mở →</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
  const pendingNotifCount = yeuCauList.filter(
    (r) => r.trangThai !== 'DA_SUA' && r.trangThai !== 'DA_DONG'
  ).length;
  const totalBellBadge =
    role === VaiTro.NGUOI_THUE
      ? unreadThongBaoCount
      : unreadThongBaoCount + pendingNotifCount;

  const getNotifTypeMeta = (loai: string) => {
    switch (loai) {
      case 'HOP_DONG_THAY_DOI':
        return { color: 'orange', label: 'Thay đổi hợp đồng' };
      case 'HOP_DONG_GIA_HAN':
        return { color: 'blue', label: 'Gia hạn hợp đồng' };
      case 'HOP_DONG_THANH_VIEN':
        return { color: 'purple', label: 'Thành viên phòng' };
      case 'HOP_DONG_THANH_LY':
        return { color: 'red', label: 'Quyết toán thanh lý' };
      case 'THANH_TOAN_THANH_CONG':
        return { color: 'green', label: 'Thanh toán thành công' };
      case 'THANH_TOAN_CHO_DUYET':
        return { color: 'gold', label: 'Biên lai chờ duyệt' };
      case 'THANH_TOAN_TU_CHOI':
        return { color: 'red', label: 'Biên lai bị từ chối' };
      case 'NHAC_NO_HOA_DON':
        return { color: 'red', label: 'Nhắc nợ tiền phòng' };
      case 'NHAC_SAP_DEN_HAN':
        return { color: 'gold', label: 'Sắp tới ngày đóng tiền' };
      case 'HOA_DON_MOI':
        return { color: 'blue', label: 'Hóa đơn tháng mới' };
      case 'HOA_DON_DEN_HAN':
        return { color: 'orange', label: 'Đến hạn thanh toán' };
      case 'CAP_NHAT_DIEN_NUOC_HOA_DON':
        return { color: 'cyan', label: 'Cập nhật điện nước' };
      case 'CANH_BAO_THU_TIEN':
        return { color: 'volcano', label: 'Cảnh báo thu tiền' };
      case 'HOA_DON_QUA_HAN':
        return { color: 'red', label: 'Hóa đơn quá hạn' };
      case 'HOP_DONG_SAP_HET_HAN':
        return { color: 'orange', label: 'Hợp đồng sắp hết hạn' };
      case 'HOP_DONG_HET_HAN':
        return { color: 'red', label: 'Hợp đồng đã hết hạn' };
      case 'DANG_KY_THUE_MOI':
        return { color: 'volcano', label: 'Đăng ký thuê mới' };
      case 'DANG_KY_THUE_CAP_NHAT':
        return { color: 'blue', label: 'Cập nhật đăng ký thuê' };
      case 'HE_THONG_TU_DONG':
        return { color: 'geekblue', label: 'Tác vụ tự động' };
      default:
        return { color: 'cyan', label: 'Thông báo' };
    }
  };

  const extractDiffPreview = (noiDung: string): string[] => {
    const lines = noiDung
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const diffLines = lines.filter((l) => l.includes('→'));
    if (diffLines.length > 0) {
      return diffLines.slice(0, 2);
    }
    return lines.slice(0, 2);
  };

  const handleOpenNotifDetail = async (item: ThongBaoItem) => {
    setNotifPopoverOpen(false);
    setSelectedNotif(item);
    if (!item.daDoc) {
      await markThongBaoRead(item.id);
    }
  };

  const renderNotifPopoverContent = () => (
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

  const siderWidth = isMobile ? 0 : (collapsed ? 80 : 250);
  const sidebarIsCompact = !isMobile && collapsed;

  const renderSearchInput = (fullWidth = false) => (
    <Input
      prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
      placeholder="Tìm nhanh mã phòng, tên khách, số hóa đơn..."
      value={searchQuery}
      onChange={(e) => {
        setSearchQuery(e.target.value);
        setSearchOpen(true);
      }}
      onFocus={() => {
        if (searchQuery.trim()) setSearchOpen(true);
      }}
      style={{
        width: fullWidth ? '100%' : 320,
        borderRadius: 20,
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
      }}
      allowClear
    />
  );

  const handleSwitchRole = async (targetRole: VaiTro) => {
    const res = await quickLoginAsRole(targetRole);
    if (res.success) {
      message.success('Đã chuyển vai trò và đồng bộ phiên JWT với máy chủ!');
    } else {
      message.error(res.message || 'Không thể chuyển vai trò!');
    }
  };

  const getRoleBadge = (r: VaiTro | null) => {
    switch (r) {
      case VaiTro.ADMIN:
        return <Tag color="magenta" style={{ margin: 0, fontWeight: 600 }}>Quản Trị Viên (Admin)</Tag>;
      case VaiTro.QUAN_LY:
        return <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>Chủ Trọ / Quản Lý</Tag>;
      case VaiTro.NHAN_VIEN:
        return <Tag color="orange" style={{ margin: 0, fontWeight: 600 }}>Nhân Viên</Tag>;
      case VaiTro.NGUOI_THUE:
        return <Tag color="green" style={{ margin: 0, fontWeight: 600 }}>Khách Thuê</Tag>;
      default:
        return null;
    }
  };

  // Menu items được tối ưu theo từng vai trò
  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Tổng quan phòng của tôi' : 'Tổng quan (Dashboard)',
    },
    {
      key: '/phong',
      icon: <HomeOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Phòng của tôi' : 'Quản lý phòng trọ',
    },
    ...(role === VaiTro.NGUOI_THUE
      ? [
          {
            key: '/xem-phong',
            icon: <SearchOutlined style={{ fontSize: 16 }} />,
            label: 'Xem phòng trống',
          },
        ]
      : [
          {
            key: '/dang-ky-thue',
            icon: <CalendarOutlined style={{ fontSize: 16 }} />,
            label: 'Đặt lịch & Đăng ký thuê',
          },
        ]),
    ...(role !== VaiTro.NGUOI_THUE
      ? [
          {
            key: '/nguoi-thue',
            icon: <TeamOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý người thuê',
          },
          {
            key: '/hop-dong',
            icon: <FileTextOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý hợp đồng',
          },
        ]
      : [
          {
            key: '/hop-dong',
            icon: <FileTextOutlined style={{ fontSize: 16 }} />,
            label: 'Hợp đồng của tôi',
          },
        ]),
    {
      key: '/dien-nuoc',
      icon: <ThunderboltOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Chỉ số điện nước phòng' : 'Ghi chỉ số điện nước',
    },
    ...(role !== VaiTro.NGUOI_THUE
      ? [
          {
            key: '/dich-vu',
            icon: <AppstoreOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý dịch vụ',
          },
        ]
      : []),
    {
      key: '/hoa-don',
      icon: <DollarOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Hóa đơn của tôi' : 'Hóa đơn & Thu tiền',
    },
    ...(role !== VaiTro.NGUOI_THUE
      ? [
          {
            key: '/cong-no',
            icon: <CreditCardOutlined style={{ fontSize: 16 }} />,
            label: 'Theo dõi công nợ',
          },
        ]
      : []),
    {
      key: '/sua-chua',
      icon: <ToolOutlined style={{ fontSize: 16 }} />,
      label: role === VaiTro.NGUOI_THUE ? 'Báo hỏng & Sửa chữa' : 'Yêu cầu bảo trì / sự cố',
    },
    ...(role === VaiTro.ADMIN || role === VaiTro.QUAN_LY
      ? [
          {
            key: '/tai-khoan',
            icon: <SafetyCertificateOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý tài khoản',
          },
        ]
      : []),
  ];

  const renderSidebarContent = () => (
    <>
      {/* Brand Logo Header */}
      <div
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: sidebarIsCompact ? 'center' : 'flex-start',
          padding: sidebarIsCompact ? '0' : '0 20px',
          borderBottom: '1px solid #f1f5f9',
          cursor: 'pointer',
          background: 'linear-gradient(to right, #ffffff, #f8fafc)',
        }}
        onClick={() => {
          navigate('/');
          if (isMobile) setMobileDrawerOpen(false);
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: 20,
            fontWeight: 700,
            boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)',
            flexShrink: 0,
          }}
        >
          🏠
        </div>

        {!sidebarIsCompact && (
          <div style={{ marginLeft: 12, lineHeight: 1.2 }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a', letterSpacing: '-0.3px' }}>
              PHÒNG TRỌ XANH
            </div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
              Hệ Thống Quản Lý Trọ
            </div>
          </div>
        )}
      </div>

      {/* Menu Items */}
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => {
          navigate(key);
          if (isMobile) setMobileDrawerOpen(false);
        }}
        style={{
          borderRight: 0,
          marginTop: 12,
          padding: '0 8px',
          fontSize: 14,
          fontWeight: 500,
        }}
      />
    </>
  );

  return (
    <Layout style={{ minHeight: '100vh', background: '#f1f5f9', maxWidth: '100vw', overflowX: 'hidden' }}>
      {/* ==================== SIDEBAR DESKTOP HOẶC DRAWER MOBILE ==================== */}
      {!isMobile ? (
        <Sider
          collapsible
          collapsed={collapsed}
          trigger={null}
          theme="light"
          width={250}
          collapsedWidth={80}
          style={{
            overflow: 'auto',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 1001,
            borderRight: '1px solid #e2e8f0',
            boxShadow: '2px 0 8px 0 rgba(15, 23, 42, 0.04)',
            background: '#ffffff',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {renderSidebarContent()}
        </Sider>
      ) : (
        <Drawer
          placement="left"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          width={260}
          closable={false}
          styles={{ body: { padding: 0, background: '#ffffff' } }}
          zIndex={1002}
        >
          {renderSidebarContent()}
        </Drawer>
      )}

      {/* ==================== KHU VỰC CHÍNH BÊN PHẢI ==================== */}
      <Layout style={{ marginLeft: siderWidth, minWidth: 0, transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}>
        {/* ==================== HEADER CỐ ĐỊNH (FIXED TOP) ==================== */}
        <Header
          style={{
            padding: isMobile ? '0 12px' : '0 24px',
            background: '#ffffff',
            position: 'fixed',
            top: 0,
            right: 0,
            left: siderWidth,
            height: 64,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.04)',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {/* Nút thu gọn Sidebar / Mở Drawer Mobile + Thanh tìm kiếm nhanh */}
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 16 }}>
            <Button
              type="text"
              icon={isMobile || collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => (isMobile ? setMobileDrawerOpen((v) => !v) : setCollapsed(!collapsed))}
              aria-label={isMobile ? 'Mở menu điều hướng' : 'Thu gọn thanh bên'}
              style={{ fontSize: 16, width: 36, height: 36, color: '#475569' }}
            />

            {isMobile ? (
              <Popover
                content={
                  <div style={{ width: 'min(340px, 86vw)' }}>
                    {renderSearchInput(true)}
                    {searchQuery.trim().length > 0 && (
                      <div style={{ marginTop: 10 }}>{renderSearchPopoverContent()}</div>
                    )}
                  </div>
                }
                trigger="click"
                placement="bottomLeft"
                open={searchOpen}
                onOpenChange={(visible) => setSearchOpen(visible)}
              >
                <Button
                  type="text"
                  shape="circle"
                  icon={<SearchOutlined style={{ fontSize: 17, color: '#475569' }} />}
                  aria-label="Tìm kiếm nhanh"
                />
              </Popover>
            ) : (
              <Popover
                content={renderSearchPopoverContent()}
                trigger="click"
                placement="bottomLeft"
                open={searchOpen && searchQuery.trim().length > 0}
                onOpenChange={(visible) => setSearchOpen(visible)}
              >
                {renderSearchInput(false)}
              </Popover>
            )}
          </div>

          {/* Cụm công cụ bên phải Header (Role switcher, Notification, Profile) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 16 }}>
            {/* Quick Demo Role Switcher */}
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'admin',
                    label: '👑 Đổi sang Admin (Quản trị)',
                    onClick: () => handleSwitchRole(VaiTro.ADMIN),
                  },
                  {
                    key: 'quanly',
                    label: '🏢 Đổi sang Chủ trọ / Quản lý',
                    onClick: () => handleSwitchRole(VaiTro.QUAN_LY),
                  },
                  {
                    key: 'nhanvien',
                    label: '👷 Đổi sang Nhân viên thu tiền',
                    onClick: () => handleSwitchRole(VaiTro.NHAN_VIEN),
                  },
                  {
                    key: 'nguoithue',
                    label: '👤 Đổi sang Khách thuê phòng',
                    onClick: () => handleSwitchRole(VaiTro.NGUOI_THUE),
                  },
                ],
              }}
              placement="bottomRight"
            >
              <Button
                type="dashed"
                icon={<SwapOutlined style={{ color: '#2563eb' }} />}
                aria-label="Chuyển vai trò thử nghiệm"
                style={{
                  borderRadius: 20,
                  borderColor: '#93c5fd',
                  color: '#1d4ed8',
                  background: '#eff6ff',
                  fontWeight: 600,
                  fontSize: 13,
                  padding: isMobile ? '0 10px' : undefined,
                }}
              >
                {!isMobile && 'Chuyển vai trò thử nghiệm'}
              </Button>
            </Dropdown>

            {/* Chỉ báo kết nối Realtime SSE */}
            {realtimeStatus !== 'disconnected' && (
              <Tooltip
                title={
                  realtimeStatus === 'connected'
                    ? 'Đồng bộ thời gian thực (SSE) đang hoạt động — dữ liệu và thông báo tự cập nhật không cần F5'
                    : 'Đang tự động kết nối lại luồng dữ liệu thời gian thực (SSE)...'
                }
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: isMobile ? '4px 8px' : '4px 10px',
                    borderRadius: 999,
                    background: realtimeStatus === 'connected' ? '#f0fdf4' : '#fffbeb',
                    border: `1px solid ${realtimeStatus === 'connected' ? '#bbf7d0' : '#fde68a'}`,
                    color: realtimeStatus === 'connected' ? '#15803d' : '#b45309',
                    fontSize: 12,
                    fontWeight: 600,
                    lineHeight: 1,
                    userSelect: 'none',
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: realtimeStatus === 'connected' ? '#22c55e' : '#f59e0b',
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  {!isMobile && (
                    <span>
                      {realtimeStatus === 'connected' ? 'Trực tiếp' : 'Đang nối lại...'}
                    </span>
                  )}
                </div>
              </Tooltip>
            )}

            {/* Chuông thông báo */}
            <Popover
              content={renderNotifPopoverContent()}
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

            {/* Profile người dùng */}
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'profile',
                    icon: <UserOutlined />,
                    label: 'Thông tin tài khoản',
                    onClick: () => openProfileModal('PROFILE'),
                  },
                  {
                    key: 'password',
                    icon: <LockOutlined />,
                    label: 'Đổi mật khẩu',
                    onClick: () => openProfileModal('PASSWORD'),
                  },
                  {
                    type: 'divider',
                  },
                  {
                    key: 'logout',
                    icon: <LogoutOutlined />,
                    danger: true,
                    label: 'Đăng xuất',
                    onClick: () => {
                      logout();
                      navigate('/login');
                    },
                  },
                ],
              }}
              placement="bottomRight"
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: isMobile ? 0 : 10,
                  padding: isMobile ? '3px' : '4px 10px',
                  borderRadius: 24,
                  cursor: 'pointer',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <Avatar
                  style={{
                    backgroundColor: '#1d4ed8',
                    color: '#fff',
                    fontWeight: 600,
                  }}
                  icon={<UserOutlined />}
                />
                {!isMobile && (
                  <div style={{ lineHeight: 1.2, textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>
                      {user?.hoTen}
                    </div>
                    <div style={{ fontSize: 11 }}>
                      {getRoleBadge(role)}
                    </div>
                  </div>
                )}
              </div>
            </Dropdown>
          </div>
        </Header>

        {/* ==================== NỘI DUNG CUỘN RIÊNG BIỆT (SCROLLABLE CONTENT) ==================== */}
        <Content
          style={{
            marginTop: 64, // Cách Header cố định 64px
            padding: isMobile ? 12 : 24,
            minHeight: 'calc(100vh - 64px)',
            background: '#f8fafc',
            minWidth: 0,
          }}
        >
          {backendError && (
            <Alert
              type="error"
              showIcon
              message="Mất kết nối tới máy chủ Backend (Spring Boot)"
              description={backendError}
              style={{ marginBottom: 16, borderRadius: 10 }}
              action={
                <Button size="small" type="primary" danger onClick={() => refreshAllData()}>
                  Thử kết nối lại
                </Button>
              }
            />
          )}
          {children}
        </Content>
      </Layout>

      {/* Modal chi tiết thông báo (hỗ trợ hiển thị đối chiếu Cũ → Mới) */}
      <Modal
        open={Boolean(selectedNotif)}
        onCancel={() => setSelectedNotif(null)}
        width={620}
        title={
          selectedNotif ? (
            <Space size={8} wrap>
              <Tag color={getNotifTypeMeta(selectedNotif.loai).color} style={{ margin: 0 }}>
                {getNotifTypeMeta(selectedNotif.loai).label}
              </Tag>
              <span>{selectedNotif.tieuDe}</span>
            </Space>
          ) : null
        }
        footer={[
          selectedNotif?.loai?.startsWith('HOP_DONG_') ? (
            <Button
              key="contract"
              type="primary"
              onClick={() => {
                setSelectedNotif(null);
                navigate('/hop-dong');
              }}
            >
              Xem hợp đồng
            </Button>
          ) : null,
          selectedNotif?.loai?.startsWith('THANH_TOAN_') ||
          selectedNotif?.loai === 'NHAC_NO_HOA_DON' ||
          selectedNotif?.loai === 'NHAC_SAP_DEN_HAN' ||
          selectedNotif?.loai === 'HOA_DON_MOI' ||
          selectedNotif?.loai === 'HOA_DON_DEN_HAN' ||
          selectedNotif?.loai === 'CAP_NHAT_DIEN_NUOC_HOA_DON' ||
          selectedNotif?.loai === 'CANH_BAO_THU_TIEN' ||
          selectedNotif?.loai === 'HOA_DON_QUA_HAN' ? (
            <Button
              key="invoice"
              type="primary"
              onClick={() => {
                setSelectedNotif(null);
                navigate('/hoa-don');
              }}
            >
              Xem &amp; Thanh toán hóa đơn
            </Button>
          ) : null,
          selectedNotif?.loai?.startsWith('DANG_KY_THUE_') ? (
            <Button
              key="booking"
              type="primary"
              onClick={() => {
                setSelectedNotif(null);
                navigate(role === VaiTro.NGUOI_THUE ? '/xem-phong' : '/dang-ky-thue');
              }}
            >
              {role === VaiTro.NGUOI_THUE ? 'Xem phòng trống' : 'Xem đơn đăng ký thuê'}
            </Button>
          ) : null,
          <Button key="close" onClick={() => setSelectedNotif(null)}>
            Đóng
          </Button>,
        ].filter(Boolean)}
      >
        {selectedNotif && (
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
                <strong>Người thực hiện:</strong> {selectedNotif.tenNguoiGui}
              </span>
              <span>
                <strong>Thời gian:</strong> {selectedNotif.ngayGui}
              </span>
            </div>

            {selectedNotif.noiDung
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

      {/* Modal Hồ sơ cá nhân & Đổi mật khẩu */}
      <Modal
        open={profileModalOpen}
        onCancel={() => setProfileModalOpen(false)}
        footer={null}
        width={520}
        destroyOnClose
        title={
          <Space size={8}>
            <UserOutlined style={{ color: '#2563eb' }} />
            <span>Tài Khoản &amp; Bảo Mật</span>
          </Space>
        }
      >
        <Tabs
          activeKey={profileModalTab}
          onChange={(k) => {
            const nextTab = k as 'PROFILE' | 'PASSWORD' | 'SESSIONS';
            setProfileModalTab(nextTab);
            if (nextTab === 'SESSIONS') {
              void loadMySessions();
            }
          }}
          items={[
            {
              key: 'PROFILE',
              label: (
                <span>
                  <UserOutlined style={{ marginRight: 6 }} />
                  Hồ sơ cá nhân
                </span>
              ),
              children: (
                <Form form={profileForm} layout="vertical" onFinish={handleSaveProfile}>
                  <div
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      padding: '10px 14px',
                      marginBottom: 14,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <span>Vai trò hệ thống:</span>
                    <Space>
                      {getRoleBadge(role)}
                      {user?.maPhong && <Tag color="geekblue">Phòng {user.maPhong}</Tag>}
                    </Space>
                  </div>

                  <Form.Item label="Email đăng nhập" name="email">
                    <Input prefix={<MailOutlined />} disabled />
                  </Form.Item>

                  <Form.Item
                    label="Họ và tên"
                    name="hoTen"
                    rules={[{ required: true, message: 'Vui lòng nhập họ và tên!' }]}
                  >
                    <Input prefix={<UserOutlined />} placeholder="Nhập họ và tên hiển thị" />
                  </Form.Item>

                  <Form.Item label="Số điện thoại" name="soDienThoai">
                    <Input prefix={<PhoneOutlined />} placeholder="VD: 0901234567" />
                  </Form.Item>

                  <div style={{ textAlign: 'right', marginTop: 12 }}>
                    <Space>
                      <Button onClick={() => setProfileModalOpen(false)}>Đóng</Button>
                      <Button type="primary" htmlType="submit" loading={profileSaving}>
                        Lưu thông tin
                      </Button>
                    </Space>
                  </div>
                </Form>
              ),
            },
            {
              key: 'PASSWORD',
              label: (
                <span>
                  <LockOutlined style={{ marginRight: 6 }} />
                  Đổi mật khẩu
                </span>
              ),
              children: (
                <Form form={passwordForm} layout="vertical" onFinish={handleChangePassword}>
                  <Form.Item
                    label="Mật khẩu hiện tại"
                    name="matKhauCu"
                    rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại!' }]}
                  >
                    <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu đang dùng" />
                  </Form.Item>

                  <Form.Item
                    label="Mật khẩu mới"
                    name="matKhauMoi"
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
                      { min: 6, message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' },
                    ]}
                  >
                    <Input.Password prefix={<LockOutlined />} placeholder="Ít nhất 6 ký tự" />
                  </Form.Item>

                  <Form.Item
                    label="Xác nhận mật khẩu mới"
                    name="confirmPassword"
                    dependencies={['matKhauMoi']}
                    rules={[
                      { required: true, message: 'Vui lòng xác nhận lại mật khẩu mới!' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('matKhauMoi') === value) {
                            return Promise.resolve();
                          }
                          return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                        },
                      }),
                    ]}
                  >
                    <Input.Password prefix={<LockOutlined />} placeholder="Nhập lại mật khẩu mới" />
                  </Form.Item>

                  <div style={{ textAlign: 'right', marginTop: 12 }}>
                    <Space>
                      <Button onClick={() => setProfileModalOpen(false)}>Đóng</Button>
                      <Button type="primary" htmlType="submit" loading={passwordSaving}>
                        Cập nhật mật khẩu
                      </Button>
                    </Space>
                  </div>
                </Form>
              ),
            },
            {
              key: 'SESSIONS',
              label: (
                <span>
                  <DesktopOutlined style={{ marginRight: 6 }} />
                  Phiên đăng nhập
                </span>
              ),
              children: (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 12,
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Access Token: 15 phút • Refresh Token: 7 ngày
                    </Text>
                    <Popconfirm
                      title="Đăng xuất khỏi tất cả thiết bị?"
                      description="Mọi phiên đăng nhập (bao gồm cả thiết bị hiện tại) sẽ bị thu hồi ngay."
                      okText="Đăng xuất tất cả"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true }}
                      onConfirm={handleLogoutAllDevices}
                    >
                      <Button danger size="small" loading={loggingOutAll}>
                        Đăng xuất tất cả thiết bị
                      </Button>
                    </Popconfirm>
                  </div>

                  {sessionsLoading ? (
                    <div style={{ textAlign: 'center', padding: '24px 0' }}>
                      <Spin />
                    </div>
                  ) : sessions.length === 0 ? (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description="Không tìm thấy phiên đăng nhập nào đang hoạt động"
                    />
                  ) : (
                    <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {sessions.map((s) => (
                        <div
                          key={s.id}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 10,
                            border: s.phienHienTai ? '1px solid #86efac' : '1px solid #e2e8f0',
                            background: s.phienHienTai ? '#f0fdf4' : '#f8fafc',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <DesktopOutlined style={{ color: '#2563eb' }} />
                              <strong style={{ fontSize: 13 }}>{s.thietBi || 'Trình duyệt Web'}</strong>
                              {s.phienHienTai && <Tag color="green" style={{ margin: 0 }}>Phiên hiện tại</Tag>}
                              {s.ghiNho && <Tag color="blue" style={{ margin: 0 }}>Ghi nhớ 7 ngày</Tag>}
                            </div>
                            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                              IP: {s.diaChiIp || '-'} • Hoạt động cuối: {formatDateTimeVN(s.lanDungCuoi)}
                            </div>
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>
                              Hết hạn: {formatDateTimeVN(s.ngayHetHan)}
                            </div>
                          </div>

                          {!s.phienHienTai && (
                            <Popconfirm
                              title="Thu hồi phiên đăng nhập này?"
                              okText="Thu hồi"
                              cancelText="Hủy"
                              onConfirm={() => handleRevokeSession(s.id)}
                            >
                              <Button
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                                loading={revokingId === s.id}
                              >
                                Thu hồi
                              </Button>
                            </Popconfirm>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Modal>
    </Layout>
  );
};
