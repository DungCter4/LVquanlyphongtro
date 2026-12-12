import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Row,
  Col,
  Divider,
  Radio,
  Typography,
  message,
  Statistic,
  Alert,
  Popover,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  PrinterOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  QrcodeOutlined,
  EyeOutlined,
  FileTextOutlined,
  UserOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import {
  HoaDonItem,
  ChiTietKhoanThu,
} from '../../api/mockData';
import { TrangThaiHoaDon, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateVN, formatDateTimeVN, getTodayVNISO, getCurrentTimeVN } from '../../utils/formatDate';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export const DanhSachHoaDon: React.FC = () => {
  const { user, role } = useAuth();
  const { hoaDonList, phongList, yeuCauList, createHoaDon, payHoaDon } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchText, setSearchText] = useState('');
  const [filterTrangThai, setFilterTrangThai] = useState<string>('ALL');
  const [filterPeriod, setFilterPeriod] = useState<string>('ALL');
  const urlPhongIdRaw = searchParams.get('phongId');
  const parsedUrlPhongId =
    urlPhongIdRaw && !Number.isNaN(Number(urlPhongIdRaw)) ? Number(urlPhongIdRaw) : 'ALL';
  const [filterPhongId, setFilterPhongId] = useState<number | 'ALL'>(parsedUrlPhongId);

  useEffect(() => {
    setFilterPhongId(parsedUrlPhongId);
  }, [parsedUrlPhongId]);

  const handlePhongFilterChange = (val: number | 'ALL') => {
    setFilterPhongId(val);
    if (val === 'ALL') {
      setSearchParams({}, { replace: true });
    } else {
      const target = phongList.find((p) => p.id === val);
      setSearchParams(
        {
          phongId: String(val),
          ...(target?.maPhong ? { maPhong: target.maPhong } : {}),
        },
        { replace: true }
      );
    }
  };

  const activeFilterRoomName =
    (filterPhongId !== 'ALL' && phongList.find((p) => p.id === filterPhongId)?.maPhong) ||
    searchParams.get('maPhong') ||
    (filterPhongId !== 'ALL' ? `#${filterPhongId}` : '');

  const isTenant = role === VaiTro.NGUOI_THUE;
  const isStaff = role === VaiTro.NHAN_VIEN;
  const isManagerOrAdmin = role === VaiTro.QUAN_LY || role === VaiTro.ADMIN;

  // Modal State: Lập hóa đơn tự động
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [selectedCreatePhongId, setSelectedCreatePhongId] = useState<number | undefined>(undefined);

  const pendingRepairFees = yeuCauList.filter(
    (yc) =>
      yc.phongId === selectedCreatePhongId &&
      yc.benChiTra === 'KHACH_THUE' &&
      yc.trangThai === 'DA_SUA' &&
      !yc.maHoaDon &&
      (yc.chiPhi || 0) > 0
  );
  const totalPendingRepairFee = pendingRepairFees.reduce(
    (sum, yc) => sum + Number(yc.chiPhi || 0),
    0
  );

  // Modal State: Xem chi tiết / In hóa đơn
  const [selectedInvoice, setSelectedInvoice] = useState<HoaDonItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Modal State: Thanh toán / Thu tiền
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payForm] = Form.useForm();
  const [payMethod, setPayMethod] = useState<'TIEN_MAT' | 'CHUYEN_KHOAN'>('CHUYEN_KHOAN');

  // Đồng bộ hóa đơn đang xem với danh sách mới nhất từ CSDL
  const activeInvoice = selectedInvoice
    ? hoaDonList.find((i) => i.id === selectedInvoice.id) || selectedInvoice
    : null;

  // Fallback chi tiết khoản thu nếu hóa đơn mẫu chưa có bản ghi chi_tiet_hoa_don
  const getDisplayChiTiet = (inv: HoaDonItem): ChiTietKhoanThu[] => {
    if (inv.chiTiet && inv.chiTiet.length > 0) return inv.chiTiet;
    const rows: ChiTietKhoanThu[] = [];
    if (inv.tienPhong > 0) {
      rows.push({
        loai: 'TIEN_PHONG',
        moTa: `Tiền thuê phòng tháng ${inv.thang}/${inv.nam}`,
        soLuong: 1,
        donGia: inv.tienPhong,
        thanhTien: inv.tienPhong,
      });
    }
    if (inv.tienDien > 0) {
      rows.push({
        loai: 'DIEN',
        moTa: `Tiền điện tháng ${inv.thang}/${inv.nam}`,
        soLuong: 1,
        donGia: inv.tienDien,
        thanhTien: inv.tienDien,
      });
    }
    if (inv.tienNuoc > 0) {
      rows.push({
        loai: 'NUOC',
        moTa: `Tiền nước tháng ${inv.thang}/${inv.nam}`,
        soLuong: 1,
        donGia: inv.tienNuoc,
        thanhTien: inv.tienNuoc,
      });
    }
    if (inv.tienDichVu > 0) {
      rows.push({
        loai: 'DICH_VU',
        moTa: `Phí dịch vụ tháng ${inv.thang}/${inv.nam}`,
        soLuong: 1,
        donGia: inv.tienDichVu,
        thanhTien: inv.tienDichVu,
      });
    }
    if (inv.tienSuaChua && inv.tienSuaChua > 0) {
      rows.push({
        loai: 'SUA_CHUA',
        moTa: 'Chi phí sửa chữa sự cố (Khách thuê chịu)',
        soLuong: 1,
        donGia: inv.tienSuaChua,
        thanhTien: inv.tienSuaChua,
      });
    }
    return rows;
  };

  const getStatusTag = (st: TrangThaiHoaDon) => {
    switch (st) {
      case TrangThaiHoaDon.DA_THANH_TOAN:
        return <Tag color="success">Đã thanh toán</Tag>;
      case TrangThaiHoaDon.THANH_TOAN_MOT_PHAN:
        return <Tag color="warning">Thanh toán 1 phần</Tag>;
      case TrangThaiHoaDon.CHUA_THANH_TOAN:
        return <Tag color="error">Chưa thanh toán</Tag>;
      case TrangThaiHoaDon.QUA_HAN:
        return <Tag color="magenta">Quá hạn</Tag>;
      case TrangThaiHoaDon.DA_HUY:
        return <Tag color="default">Đã hủy</Tag>;
      default:
        return <Tag>{st}</Tag>;
    }
  };

  // Mở modal lập hóa đơn mới
  const handleOpenCreate = () => {
    createForm.resetFields();
    const filteredRoom =
      filterPhongId !== 'ALL'
        ? phongList.find((p) => p.id === filterPhongId && p.trangThai === 'DANG_THUE')
        : undefined;
    const firstOccupied = filteredRoom || phongList.find((p) => p.trangThai === 'DANG_THUE');
    const now = new Date();
    setSelectedCreatePhongId(firstOccupied?.id);
    createForm.setFieldsValue({
      phongId: firstOccupied?.id,
      thang: now.getMonth() + 1,
      nam: now.getFullYear(),
      soKwhDien: 75,
      donGiaDien: 3500,
      soM3Nuoc: 10,
      donGiaNuoc: 20000,
      hanThanhToan: dayjs().add(1, 'month').date(5).format('YYYY-MM-DD'),
    });
    setIsCreateModalOpen(true);
  };

  // Tính và tạo hóa đơn tự động trên Backend Spring Boot
  const handleCreateInvoice = async (values: any) => {
    const res = await createHoaDon({
      phongId: values.phongId,
      thang: values.thang,
      nam: values.nam,
      soKwhDien: values.soKwhDien,
      donGiaDien: values.donGiaDien,
      soM3Nuoc: values.soM3Nuoc,
      donGiaNuoc: values.donGiaNuoc,
      hanThanhToan: values.hanThanhToan,
      ghiChu: `Hóa đơn tự động tháng ${values.thang}/${values.nam}`,
    });

    if (res.success) {
      message.success(`Đã lập hóa đơn tháng ${values.thang}/${values.nam} và lưu vào CSDL thành công!`);
      setIsCreateModalOpen(false);
    } else {
      message.error(res.message);
    }
  };

  // Mở modal thu tiền
  const handleOpenPay = (inv: HoaDonItem) => {
    setSelectedInvoice(inv);
    setPayMethod('CHUYEN_KHOAN');
    payForm.resetFields();
    const defaultCollector = isTenant
      ? `Khách tự chuyển khoản (${user?.hoTen || inv.tenNguoiThue})`
      : user?.hoTen || 'Quản lý / Nhân viên';
    payForm.setFieldsValue({
      soTienTra: inv.conLai,
      phuongThuc: 'CHUYEN_KHOAN',
      nguoiXacNhan: defaultCollector,
      ngayThu: getTodayVNISO(),
      nganHang: 'MB Bank',
      maGiaoDich: `MB${Math.floor(100000 + Math.random() * 900000)}`,
      ghiChu: '',
    });
    setIsPayModalOpen(true);
  };

  // Xử lý xác nhận thanh toán (hỗ trợ thanh toán một phần) -> lưu thẳng xuống MySQL
  const handleConfirmPayment = async (values: any) => {
    if (!activeInvoice) return;

    const soTienTra = Number(values.soTienTra);
    const ngayThuDate = values.ngayThu || getTodayVNISO();
    const ngayThanhToanISO = `${ngayThuDate}T${getCurrentTimeVN()}`;
    const nguoiThu =
      (values.nguoiXacNhan && String(values.nguoiXacNhan).trim()) ||
      user?.hoTen ||
      'Quản lý / Nhân viên';

    const res = await payHoaDon(
      activeInvoice.id,
      soTienTra,
      values.phuongThuc,
      values.ghiChu,
      values.phuongThuc === 'CHUYEN_KHOAN' ? (values.nganHang || payForm.getFieldValue('nganHang') || 'MB Bank') : undefined,
      values.phuongThuc === 'CHUYEN_KHOAN' ? (values.maGiaoDich || payForm.getFieldValue('maGiaoDich')) : undefined,
      nguoiThu,
      ngayThanhToanISO
    );
    if (res.success) {
      const conLaiMoi = res.data ? res.data.conLai : Math.max(0, activeInvoice.conLai - soTienTra);
      const formattedPaid = new Intl.NumberFormat('vi-VN').format(soTienTra);
      message.success(
        conLaiMoi <= 0
          ? `Đã thu đủ ${formattedPaid} đ (Người thu: ${nguoiThu} - Ngày ${formatDateVN(ngayThuDate)})!`
          : `Đã thu ${formattedPaid} đ (Người thu: ${nguoiThu} - Ngày ${formatDateVN(ngayThuDate)}). Còn nợ: ${new Intl.NumberFormat('vi-VN').format(conLaiMoi)} đ`
      );
      setIsPayModalOpen(false);
    } else {
      message.error(res.message);
    }
  };

  const toPeriodKey = (nam: number, thang: number) =>
    `${nam}-${String(thang).padStart(2, '0')}`;

  const sortedInvoices = useMemo(() => {
    const base = isTenant
      ? !user?.phongId && !user?.maPhong
        ? []
        : hoaDonList.filter(
            (i) =>
              (user?.phongId != null && i.phongId === user.phongId) ||
              (user?.maPhong != null && i.maPhong === user.maPhong)
          )
      : hoaDonList;

    return [...base].sort((a, b) => {
      if (b.nam !== a.nam) return b.nam - a.nam;
      if (b.thang !== a.thang) return b.thang - a.thang;
      const roomCmp = (a.maPhong || '').localeCompare(b.maPhong || '', 'vi', { numeric: true });
      if (roomCmp !== 0) return roomCmp;
      return b.id - a.id;
    });
  }, [hoaDonList, isTenant, user?.phongId, user?.maPhong]);

  const periodOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const inv of sortedInvoices) {
      const key = toPeriodKey(inv.nam, inv.thang);
      if (!seen.has(key)) {
        seen.set(key, `Tháng ${String(inv.thang).padStart(2, '0')}/${inv.nam}`);
      }
    }
    return Array.from(seen.entries()).map(([value, label]) => ({ value, label }));
  }, [sortedInvoices]);

  const filteredData = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return sortedInvoices.filter((inv) => {
      if (filterPhongId !== 'ALL' && inv.phongId !== filterPhongId) {
        return false;
      }
      if (filterPeriod !== 'ALL' && toPeriodKey(inv.nam, inv.thang) !== filterPeriod) {
        return false;
      }
      const matchCollector = (inv.lichSuThanhToan || []).some((tt) =>
        (tt.nguoiXacNhan || '').toLowerCase().includes(keyword)
      );
      const matchSearch =
        !keyword ||
        inv.maHoaDon.toLowerCase().includes(keyword) ||
        inv.maPhong.toLowerCase().includes(keyword) ||
        inv.tenNguoiThue.toLowerCase().includes(keyword) ||
        matchCollector;

      const matchStatus =
        filterTrangThai === 'ALL'
          ? true
          : filterTrangThai === 'CAN_THU'
            ? inv.trangThai === TrangThaiHoaDon.CHUA_THANH_TOAN ||
              inv.trangThai === TrangThaiHoaDon.THANH_TOAN_MOT_PHAN ||
              inv.trangThai === TrangThaiHoaDon.QUA_HAN
            : inv.trangThai === filterTrangThai;

      return matchSearch && matchStatus;
    });
  }, [sortedInvoices, filterPhongId, filterPeriod, searchText, filterTrangThai]);

  const fmtVnd = (v: number) => `${new Intl.NumberFormat('vi-VN').format(Number(v || 0))} đ`;

  const totalAmount = filteredData.reduce((sum: number, i) => sum + i.tongTien, 0);
  const totalPaid = filteredData.reduce((sum: number, i) => sum + i.daThanhToan, 0);
  const totalDebt = filteredData.reduce((sum: number, i) => sum + i.conLai, 0);

  const columns = [
    {
      title: 'Hóa đơn / Kỳ',
      key: 'maHoaDonKy',
      render: (_: any, r: HoaDonItem) => (
        <div style={{ whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Button
              type="link"
              size="small"
              onClick={() => {
                setSelectedInvoice(r);
                setIsDetailModalOpen(true);
              }}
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
          </div>
        </div>
      ),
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
        if (payments.length === 0) {
          return <span style={{ color: '#94a3b8', fontSize: 12, fontStyle: 'italic' }}>Chưa thu tiền</span>;
        }
        const latest = payments[0];
        const extraCount = payments.length - 1;
        return (
          <div style={{ fontSize: 12, lineHeight: 1.45, minWidth: 185 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <strong style={{ color: '#059669', whiteSpace: 'nowrap' }}>
                +{fmtVnd(latest.soTien)}
              </strong>
              <Tag
                color={latest.phuongThuc === 'CHUYEN_KHOAN' ? 'geekblue' : 'green'}
                style={{ margin: 0, fontSize: 11, lineHeight: '16px', padding: '0 5px' }}
              >
                {latest.phuongThuc === 'CHUYEN_KHOAN' ? 'CK' : 'Tiền mặt'}
              </Tag>
              {extraCount > 0 && (
                <Popover
                  title={`Lịch sử thu tiền (${payments.length} đợt)`}
                  trigger="click"
                  content={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 220 }}>
                      {payments.map((tt, idx) => (
                        <div
                          key={tt.id || idx}
                          style={{
                            fontSize: 12,
                            paddingTop: idx > 0 ? 6 : 0,
                            borderTop: idx > 0 ? '1px dashed #e2e8f0' : 'none',
                          }}
                        >
                          <div>
                            <strong style={{ color: '#059669' }}>+{fmtVnd(tt.soTien)}</strong> (
                            {tt.phuongThuc === 'CHUYEN_KHOAN' ? 'Chuyển khoản' : 'Tiền mặt'})
                          </div>
                          <div style={{ color: '#1e293b' }}>
                            Người thu: <strong>{tt.nguoiXacNhan || 'Quản lý / Nhân viên'}</strong>
                          </div>
                          <div style={{ color: '#64748b' }}>
                            Thời gian: {formatDateTimeVN(tt.ngayThanhToan)}
                          </div>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <Tag color="blue" style={{ margin: 0, fontSize: 11, cursor: 'pointer' }}>
                    +{extraCount} đợt
                  </Tag>
                </Popover>
              )}
            </div>
            <div style={{ color: '#1e293b', whiteSpace: 'nowrap' }}>
              <UserOutlined style={{ color: '#2563eb', marginRight: 4 }} />
              <strong>{latest.nguoiXacNhan || 'Quản lý / Nhân viên'}</strong>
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
      render: (st: TrangThaiHoaDon) => getStatusTag(st),
    },
    {
      title: 'Thao tác',
      key: 'action',
      fixed: 'right' as const,
      render: (_: any, record: HoaDonItem) => (
        <Space size={6}>
          {record.conLai > 0 && (
            <Button
              size="small"
              type="primary"
              icon={isTenant ? <QrcodeOutlined /> : <DollarOutlined />}
              onClick={() => handleOpenPay(record)}
              style={{
                background: isTenant ? '#2563eb' : '#059669',
                borderColor: isTenant ? '#2563eb' : '#059669',
              }}
            >
              {isTenant ? 'VietQR' : 'Thu tiền'}
            </Button>
          )}
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => {
              setSelectedInvoice(record);
              setIsDetailModalOpen(true);
            }}
          >
            Chi tiết
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Thông báo nếu khách thuê chưa có phòng */}
      {isTenant && !user?.maPhong && (
        <Alert
          type="info"
          showIcon
          message="Bạn chưa thuê phòng nào nên hiện chưa phát sinh hóa đơn tiền phòng."
          style={{ marginBottom: 16, borderRadius: 8 }}
        />
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>
            {isTenant ? 'Hóa Đơn Tiền Phòng Của Tôi' : 'Quản Lý Hóa Đơn & Thu Tiền Phòng'}
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isTenant
              ? 'Chi tiết các khoản tiền phòng, điện nước, dịch vụ và hỗ trợ quét mã VietQR thanh toán'
              : 'Tự động tổng hợp tiền phòng, điện nước, dịch vụ hàng tháng và theo dõi công nợ chi tiết'}
          </p>
        </div>
        {/* Chỉ Quản lý / Admin mới có nút Lập hóa đơn */}
        {isManagerOrAdmin && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={handleOpenCreate}
            style={{ borderRadius: 8, fontWeight: 600 }}
          >
            Lập hóa đơn tháng
          </Button>
        )}
      </div>

      {/* 3 Thẻ thống kê tài chính nhanh */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <Statistic
              title={isTenant ? "Tổng tiền phòng kỳ này" : "Tổng tiền xuất hóa đơn kỳ này"}
              value={totalAmount}
              formatter={(v) => `${new Intl.NumberFormat('vi-VN').format(Number(v))} đ`}
              valueStyle={{ color: '#1e40af', fontWeight: 700 }}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ borderRadius: 12, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <Statistic
              title="Tổng số tiền đã thanh toán"
              value={totalPaid}
              formatter={(v) => `${new Intl.NumberFormat('vi-VN').format(Number(v))} đ`}
              valueStyle={{ color: '#15803d', fontWeight: 700 }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ borderRadius: 12, background: '#fef2f2', border: '1px solid #fecaca' }}>
            <Statistic
              title={isTenant ? "Số tiền còn phải thanh toán" : "Công nợ chưa thu (Còn nợ)"}
              value={totalDebt}
              formatter={(v) => `${new Intl.NumberFormat('vi-VN').format(Number(v))} đ`}
              valueStyle={{ color: '#b91c1c', fontWeight: 700 }}
              prefix={<DollarOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {!isTenant && filterPhongId !== 'ALL' && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16, borderRadius: 10 }}
          message={
            <span>
              Đang lọc riêng hóa đơn của <strong>Phòng {activeFilterRoomName}</strong>
            </span>
          }
          action={
            <Button size="small" type="primary" ghost onClick={() => handlePhongFilterChange('ALL')}>
              Xem tất cả phòng
            </Button>
          }
        />
      )}

      <Card style={{ marginBottom: 20, borderRadius: 12 }}>
        <Row gutter={[12, 12]}>
          <Col xs={24} md={isTenant ? 10 : 8}>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm mã HĐ, phòng, khách thuê, người thu..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={12} md={isTenant ? 7 : 5}>
            <Select
              style={{ width: '100%' }}
              value={filterPeriod}
              onChange={(val) => setFilterPeriod(val)}
              options={[{ value: 'ALL', label: 'Tất cả kỳ tháng' }, ...periodOptions]}
            />
          </Col>
          {!isTenant && (
            <Col xs={12} md={5}>
              <Select
                style={{ width: '100%' }}
                value={filterPhongId}
                onChange={handlePhongFilterChange}
                options={[
                  { value: 'ALL', label: 'Tất cả phòng' },
                  ...phongList.map((p) => ({
                    value: p.id,
                    label: `Phòng ${p.maPhong} (${p.tenKhu})`,
                  })),
                ]}
              />
            </Col>
          )}
          <Col xs={24} md={isTenant ? 7 : 6}>
            <Select
              style={{ width: '100%' }}
              value={filterTrangThai}
              onChange={(val) => setFilterTrangThai(val)}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'CAN_THU', label: 'Còn nợ (Cần thu)' },
                { value: TrangThaiHoaDon.DA_THANH_TOAN, label: 'Đã thanh toán' },
                { value: TrangThaiHoaDon.THANH_TOAN_MOT_PHAN, label: 'Thanh toán 1 phần' },
                { value: TrangThaiHoaDon.CHUA_THANH_TOAN, label: 'Chưa thanh toán' },
                { value: TrangThaiHoaDon.QUA_HAN, label: 'Quá hạn' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Table
          columns={columns}
          dataSource={filteredData}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 'max-content' }}
        />
      </Card>

      {/* ==================== MODAL LẬP HÓA ĐƠN TỰ ĐỘNG ==================== */}
      <Modal
        title="Lập Hóa Đơn Hàng Tháng Tự Động"
        open={isCreateModalOpen}
        onCancel={() => setIsCreateModalOpen(false)}
        footer={null}
        width={650}
        destroyOnClose
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreateInvoice}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Chọn phòng xuất hóa đơn"
                name="phongId"
                rules={[{ required: true, message: 'Vui lòng chọn phòng' }]}
              >
                <Select
                  onChange={(val) => setSelectedCreatePhongId(val)}
                  options={phongList.filter((p) => p.trangThai === 'DANG_THUE').map((p) => ({
                    value: p.id,
                    label: `Phòng ${p.maPhong} - ${new Intl.NumberFormat('vi-VN').format(p.giaThue)} đ/tháng`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Tháng" name="thang" rules={[{ required: true }]}>
                <InputNumber min={1} max={12} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Năm" name="nam" rules={[{ required: true }]}>
                <InputNumber min={2020} max={2030} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" style={{ fontSize: 13, color: '#2563eb' }}>
            ⚡ Điện & Nước tiêu thụ trong tháng
          </Divider>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Số điện tiêu thụ (kWh)" name="soKwhDien" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Đơn giá điện (VNĐ/kWh)" name="donGiaDien">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Số nước tiêu thụ (m³)" name="soM3Nuoc" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Đơn giá nước (VNĐ/m³)" name="donGiaNuoc">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Hạn chót thanh toán"
            name="hanThanhToan"
            rules={[
              { required: true, message: 'Vui lòng chọn hạn thanh toán' },
              {
                validator: (_, value) => {
                  if (!value) return Promise.resolve();
                  if (dayjs(value).isBefore(dayjs(getTodayVNISO()), 'day')) {
                    return Promise.reject(new Error('Hạn thanh toán không được nằm trong quá khứ!'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Input type="date" min={getTodayVNISO()} />
          </Form.Item>

          {pendingRepairFees.length > 0 && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 14 }}
              message={`Phòng có ${pendingRepairFees.length} khoản sửa chữa do khách thuê chịu sẽ tự động cộng thêm (${new Intl.NumberFormat('vi-VN').format(totalPendingRepairFee)} đ)`}
              description={
                <ul style={{ margin: '4px 0 0 16px', padding: 0, fontSize: 12 }}>
                  {pendingRepairFees.map((yc) => (
                    <li key={yc.id}>
                      <strong>{yc.maYeuCau}</strong> ({yc.tenThietBi || yc.tieuDe}):{' '}
                      {new Intl.NumberFormat('vi-VN').format(yc.chiPhi || 0)} đ
                    </li>
                  ))}
                </ul>
              }
            />
          )}

          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsCreateModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit">
                Tạo hóa đơn
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ==================== MODAL XEM CHI TIẾT & IN PHIẾU THU ==================== */}
      <Modal
        title="Chi Tiết Hóa Đơn & Phiếu Thu"
        open={isDetailModalOpen}
        onCancel={() => setIsDetailModalOpen(false)}
        width={760}
        footer={[
          <Button
            key="print"
            icon={<PrinterOutlined />}
            onClick={() => window.print()}
          >
            In phiếu thu
          </Button>,
          <Button key="close" type="primary" onClick={() => setIsDetailModalOpen(false)}>
            Đóng
          </Button>,
        ]}
      >
        {activeInvoice && (
          <div
            style={{
              background: '#fff',
              padding: '16px',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              fontFamily: 'system-ui, sans-serif',
            }}
          >
            {/* Header Hóa đơn */}
            <div style={{ textAlign: 'center', borderBottom: '2px dashed #cbd5e1', paddingBottom: 16, marginBottom: 16 }}>
              <Title level={4} style={{ margin: 0, color: '#1e3a8a' }}>
                HỆ THỐNG PHÒNG TRỌ XANH
              </Title>
              <Text type="secondary" style={{ fontSize: 13 }}>
                Địa chỉ: 123 Nguyễn Văn Cừ, P.4, Q.5, TP. Hồ Chí Minh - Hotline: 0901.234.567
              </Text>
              <div style={{ marginTop: 8, fontWeight: 700, fontSize: 18, color: '#0f172a' }}>
                PHIẾU BÁO TIỀN PHÒNG & DỊCH VỤ THÁNG {activeInvoice.thang}/{activeInvoice.nam}
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Mã phiếu: {activeInvoice.maHoaDon}</div>
            </div>

            {/* Thông tin phòng & khách thuê */}
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <div><strong>Phòng:</strong> <Tag color="blue">{activeInvoice.maPhong}</Tag> ({activeInvoice.tenKhu})</div>
                <div style={{ marginTop: 4 }}><strong>Khách thuê:</strong> {activeInvoice.tenNguoiThue}</div>
              </Col>
              <Col span={12} style={{ textAlign: 'right' }}>
                <div><strong>Ngày xuất phiếu:</strong> {formatDateVN(activeInvoice.ngayTao)}</div>
                <div style={{ marginTop: 4, color: '#dc2626' }}><strong>Hạn đóng tiền:</strong> {formatDateVN(activeInvoice.hanThanhToan)}</div>
              </Col>
            </Row>

            {/* Bảng chi tiết từng khoản */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                  <th style={{ padding: '8px', textAlign: 'left', fontSize: 13 }}>STT</th>
                  <th style={{ padding: '8px', textAlign: 'left', fontSize: 13 }}>Khoản mục thu</th>
                  <th style={{ padding: '8px', textAlign: 'center', fontSize: 13 }}>Số lượng</th>
                  <th style={{ padding: '8px', textAlign: 'right', fontSize: 13 }}>Đơn giá</th>
                  <th style={{ padding: '8px', textAlign: 'right', fontSize: 13 }}>Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {getDisplayChiTiet(activeInvoice).map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px', textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                    <td style={{ padding: '8px' }}>
                      {item.moTa}
                      {item.loai === 'SUA_CHUA' && (
                        <Tag color="orange" style={{ marginLeft: 8, fontSize: 11 }}>
                          Sửa chữa
                        </Tag>
                      )}
                    </td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>{item.soLuong}</td>
                    <td style={{ padding: '8px', textAlign: 'right', whiteSpace: 'nowrap' }}>{new Intl.NumberFormat('vi-VN').format(item.donGia)} đ</td>
                    <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>{new Intl.NumberFormat('vi-VN').format(item.thanhTien)} đ</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Tổng cộng & Tình trạng thanh toán */}
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 600 }}>Tổng tiền phát sinh trong kỳ:</span>
                <span style={{ fontWeight: 700, fontSize: 16, color: '#1e3a8a' }}>
                  {new Intl.NumberFormat('vi-VN').format(activeInvoice.tongTien)} VNĐ
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span>Tổng tiền đã thu:</span>
                <span style={{ color: '#059669', fontWeight: 600 }}>
                  - {new Intl.NumberFormat('vi-VN').format(activeInvoice.daThanhToan)} VNĐ
                </span>
              </div>
              <Divider style={{ margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 15, color: activeInvoice.conLai > 0 ? '#dc2626' : '#16a34a' }}>
                  SỐ TIỀN CÒN PHẢI THANH TOÁN:
                </strong>
                <strong style={{ fontSize: 18, color: activeInvoice.conLai > 0 ? '#dc2626' : '#16a34a' }}>
                  {new Intl.NumberFormat('vi-VN').format(activeInvoice.conLai)} VNĐ
                </strong>
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                <em>Ghi chú: {activeInvoice.ghiChu || 'Vui lòng thanh toán trước hạn để tránh phát sinh phí trễ hạn.'}</em>
              </div>
            </div>

            {/* Lịch sử thu tiền chi tiết (Người thu - Ngày giờ thu - Số tiền thu) */}
            <div style={{ marginTop: 18 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 8 }}>
                🧾 LỊCH SỬ THU TIỀN &amp; NGƯỜI XÁC NHẬN
              </div>
              {activeInvoice.lichSuThanhToan && activeInvoice.lichSuThanhToan.length > 0 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f0fdf4', borderBottom: '2px solid #bbf7d0' }}>
                      <th style={{ padding: '7px 8px', textAlign: 'center' }}>Lần</th>
                      <th style={{ padding: '7px 8px', textAlign: 'left' }}>Ngày giờ thu</th>
                      <th style={{ padding: '7px 8px', textAlign: 'left' }}>Người thu tiền</th>
                      <th style={{ padding: '7px 8px', textAlign: 'left' }}>Hình thức</th>
                      <th style={{ padding: '7px 8px', textAlign: 'right' }}>Số tiền thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeInvoice.lichSuThanhToan.map((tt, idx) => (
                      <tr key={tt.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '7px 8px', textAlign: 'center', color: '#64748b' }}>
                          {activeInvoice.lichSuThanhToan!.length - idx}
                        </td>
                        <td style={{ padding: '7px 8px', whiteSpace: 'nowrap' }}>
                          {formatDateTimeVN(tt.ngayThanhToan)}
                        </td>
                        <td style={{ padding: '7px 8px', fontWeight: 600, color: '#0f172a' }}>
                          {tt.nguoiXacNhan || 'Quản lý / Nhân viên'}
                        </td>
                        <td style={{ padding: '7px 8px' }}>
                          <Tag color={tt.phuongThuc === 'CHUYEN_KHOAN' ? 'geekblue' : 'green'} style={{ margin: 0 }}>
                            {tt.phuongThuc === 'CHUYEN_KHOAN' ? 'Chuyển khoản' : 'Tiền mặt'}
                          </Tag>
                          {tt.nganHang && (
                            <span style={{ marginLeft: 6, fontSize: 12, color: '#64748b' }}>
                              ({tt.nganHang}{tt.maGiaoDich ? ` - ${tt.maGiaoDich}` : ''})
                            </span>
                          )}
                          {tt.ghiChu && (
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{tt.ghiChu}</div>
                          )}
                        </td>
                        <td style={{ padding: '7px 8px', textAlign: 'right', fontWeight: 700, color: '#059669', whiteSpace: 'nowrap' }}>
                          +{new Intl.NumberFormat('vi-VN').format(tt.soTien)} đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div
                  style={{
                    padding: '10px 14px',
                    background: '#f8fafc',
                    borderRadius: 6,
                    color: '#64748b',
                    fontSize: 13,
                    fontStyle: 'italic',
                  }}
                >
                  Chưa có giao dịch thu tiền cho hóa đơn này.
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ==================== MODAL XÁC NHẬN THANH TOÁN (VIETQR MẪU) ==================== */}
      <Modal
        title={`Xác Nhận Thu Tiền: ${activeInvoice?.maPhong} (${activeInvoice?.maHoaDon})`}
        open={isPayModalOpen}
        onCancel={() => setIsPayModalOpen(false)}
        footer={null}
        width={620}
        destroyOnClose
      >
        {activeInvoice && (
          <Form form={payForm} layout="vertical" onFinish={handleConfirmPayment}>
            <div
              style={{
                background: '#f8fafc',
                padding: '12px 16px',
                borderRadius: 8,
                marginBottom: 16,
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Khách thuê / Phòng:</span>
                <strong>{activeInvoice.tenNguoiThue} (Phòng {activeInvoice.maPhong})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Tổng nợ hóa đơn hiện tại:</span>
                <strong style={{ color: '#dc2626', fontSize: 16 }}>
                  {new Intl.NumberFormat('vi-VN').format(activeInvoice.conLai)} đ
                </strong>
              </div>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Người thu tiền / Xác nhận"
                  name="nguoiXacNhan"
                  rules={[{ required: true, message: 'Vui lòng nhập tên người thu tiền' }]}
                >
                  <Input
                    prefix={<UserOutlined style={{ color: '#2563eb' }} />}
                    placeholder="Tên người thu tiền"
                    disabled={!isManagerOrAdmin}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Ngày thu tiền"
                  name="ngayThu"
                  rules={[{ required: true, message: 'Vui lòng chọn ngày thu tiền' }]}
                >
                  <Input type="date" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Số tiền thu lần này (VNĐ)"
              name="soTienTra"
              rules={[
                { required: true, message: 'Vui lòng nhập số tiền thanh toán' },
                { type: 'number', min: 1000, message: 'Số tiền thu tối thiểu là 1.000 đ' },
              ]}
              extra="Hỗ trợ thanh toán toàn bộ hoặc thanh toán một phần (trả góp/ghi nợ)"
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1000}
                max={activeInvoice.conLai}
                step={100000}
                formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              />
            </Form.Item>

            <Form.Item label="Phương thức thanh toán" name="phuongThuc">
              <Radio.Group
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                buttonStyle="solid"
              >
                <Radio.Button value="CHUYEN_KHOAN">💳 Chuyển Khoản Ngân Hàng (QR Code)</Radio.Button>
                <Radio.Button value="TIEN_MAT">💵 Tiền Mặt</Radio.Button>
              </Radio.Group>
            </Form.Item>

            {payMethod === 'CHUYEN_KHOAN' && (
              <div
                style={{
                  background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                  padding: 16,
                  borderRadius: 12,
                  marginBottom: 16,
                  border: '1px solid #bfdbfe',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontWeight: 700, color: '#1e40af', marginBottom: 8 }}>
                  MÃ VIETQR CHUYỂN KHOẢN TỰ ĐỘNG
                </div>

                <div
                  style={{
                    background: '#fff',
                    display: 'inline-block',
                    padding: 12,
                    borderRadius: 12,
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                  }}
                >
                  <QrcodeOutlined style={{ fontSize: 120, color: '#1e40af' }} />
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#2563eb', marginTop: 4 }}>
                    MB BANK - 0901234567
                  </div>
                </div>

                <div style={{ marginTop: 10, fontSize: 13, color: '#1e3a8a', textAlign: 'left', lineHeight: 1.8 }}>
                  <div>🏦 Ngân hàng: <strong>MB BANK (Quân Đội)</strong></div>
                  <div>👤 Chủ tài khoản: <strong>CHU TRO NGUYEN VAN QUAN</strong></div>
                  <div>🔢 Số tài khoản: <strong>0901234567</strong></div>
                  <div>📝 Nội dung chuyển khoản: <strong style={{ color: '#2563eb' }}>{activeInvoice.maHoaDon}</strong></div>
                </div>
              </div>
            )}

            <Form.Item label="Ghi chú thu tiền (không bắt buộc)" name="ghiChu">
              <Input placeholder="VD: Khách đóng tiền mặt tại phòng, đã kiểm đếm đủ..." />
            </Form.Item>

            <div style={{ textAlign: 'right', marginTop: 20 }}>
              <Space>
                <Button onClick={() => setIsPayModalOpen(false)}>Đóng</Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  style={{
                    background: isTenant ? '#2563eb' : '#059669',
                    borderColor: isTenant ? '#2563eb' : '#059669',
                  }}
                >
                  {isTenant ? 'Tôi đã chuyển khoản xong' : 'Xác nhận đã thu tiền'}
                </Button>
              </Space>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );
};
