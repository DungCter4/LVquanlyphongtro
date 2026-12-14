import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  Tabs,
  Upload,
  Image,
  Badge,
  Empty,
  Popconfirm,
} from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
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
  CreditCardOutlined,
  UploadOutlined,
  CopyOutlined,
  AuditOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import {
  HoaDonItem,
  ChiTietKhoanThu,
  LichSuThanhToanItem,
  TrangThaiThanhToan,
} from '../../api/mockData';
import { PaymentConfig, thanhToanApi } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { TrangThaiHoaDon, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateVN, formatDateTimeVN, getTodayVNISO, getCurrentTimeVN } from '../../utils/formatDate';
import { printInvoiceA4 } from '../../utils/printDocument';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  bankId: 'MB',
  bankName: 'MB Bank (Quân Đội)',
  accountNo: '3004200499',
  accountName: 'NGUYEN QUANG DUNG',
  vietQrTemplate: 'compact2',
  vnpayConfigured: false,
};

function buildVietQrImageUrl(
  cfg: PaymentConfig,
  amount: number,
  addInfo: string
): string {
  const safeAmount = Math.max(0, Math.round(amount || 0));
  const params = new URLSearchParams({
    amount: String(safeAmount),
    addInfo: addInfo || '',
    accountName: cfg.accountName || '',
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(cfg.bankId)}-${encodeURIComponent(
    cfg.accountNo
  )}-${encodeURIComponent(cfg.vietQrTemplate || 'compact2')}.png?${params.toString()}`;
}

function getChannelLabel(tt: LichSuThanhToanItem): string {
  if (tt.kenhThanhToan === 'VNPAY') return 'VNPay';
  if (tt.kenhThanhToan === 'VIETQR') return 'VietQR';
  return tt.phuongThuc === 'CHUYEN_KHOAN' ? 'Chuyển khoản' : 'Tiền mặt';
}

function getPaymentStatusMeta(status?: TrangThaiThanhToan): { color: string; label: string } {
  switch (status) {
    case 'CHO_XAC_NHAN':
      return { color: 'gold', label: 'Chờ chủ trọ duyệt' };
    case 'CHO_THANH_TOAN':
      return { color: 'processing', label: 'Đang chờ VNPay' };
    case 'TU_CHOI':
      return { color: 'error', label: 'Bị từ chối' };
    case 'THAT_BAI':
      return { color: 'default', label: 'Không thành công' };
    case 'THANH_CONG':
    default:
      return { color: 'success', label: 'Thành công' };
  }
}

export const DanhSachHoaDon: React.FC = () => {
  const { user, role } = useAuth();
  const { hoaDonList, phongList, yeuCauList, createHoaDon, payHoaDon, refreshAllData } = useData();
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
  const isManagerOrAdmin = role === VaiTro.QUAN_LY || role === VaiTro.ADMIN;

  // Cấu hình thanh toán thật (VNPay Sandbox + VietQR) & danh sách biên lai chờ duyệt
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [pendingPayments, setPendingPayments] = useState<LichSuThanhToanItem[]>([]);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [reviewLoadingId, setReviewLoadingId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LichSuThanhToanItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadPaymentMetadata = useCallback(async () => {
    try {
      const cfg = await thanhToanApi.getConfig();
      setPaymentConfig(cfg);
    } catch {
      // Giữ cấu hình mặc định nếu mất kết nối tạm thời
    }
    if (!isTenant) {
      try {
        const pending = await thanhToanApi.getPendingPayments();
        setPendingPayments(pending);
      } catch {
        setPendingPayments([]);
      }
    } else {
      setPendingPayments([]);
    }
  }, [isTenant]);

  useEffect(() => {
    loadPaymentMetadata();
  }, [loadPaymentMetadata, hoaDonList]);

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

  // Modal State: Thu tiền (Chủ trọ / Nhân viên) & Thanh toán 2 Tab (Khách thuê)
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payForm] = Form.useForm();
  const [payMethod, setPayMethod] = useState<'TIEN_MAT' | 'CHUYEN_KHOAN'>('CHUYEN_KHOAN');
  const [directTransferAmount, setDirectTransferAmount] = useState<number>(0);

  // State riêng cho Modal Khách thuê 2 tab (VNPay | VietQR)
  const [tenantPayTab, setTenantPayTab] = useState<'VNPAY' | 'VIETQR'>('VNPAY');
  const [vnpayAmount, setVnpayAmount] = useState<number>(0);
  const [vnpayLoading, setVnpayLoading] = useState(false);
  const [vietQrAmount, setVietQrAmount] = useState<number>(0);
  const [vietQrMaGiaoDich, setVietQrMaGiaoDich] = useState('');
  const [vietQrGhiChu, setVietQrGhiChu] = useState('');
  const [receiptFileList, setReceiptFileList] = useState<UploadFile[]>([]);
  const [vietQrSubmitting, setVietQrSubmitting] = useState(false);

  // Đồng bộ hóa đơn đang xem với danh sách mới nhất từ CSDL
  const activeInvoice = selectedInvoice
    ? hoaDonList.find((i) => i.id === selectedInvoice.id) || selectedInvoice
    : null;

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(`Đã sao chép ${label}: ${text}`);
    } catch {
      message.info(`${label}: ${text}`);
    }
  };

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

  // Mở modal thanh toán (Khách thuê: 2 Tab VNPay & VietQR | Chủ trọ/NV: Thu tiền trực tiếp)
  const handleOpenPay = (inv: HoaDonItem) => {
    setSelectedInvoice(inv);
    if (isTenant) {
      setTenantPayTab(paymentConfig.vnpayConfigured ? 'VNPAY' : 'VIETQR');
      setVnpayAmount(inv.conLai);
      setVietQrAmount(inv.conLai);
      setVietQrMaGiaoDich('');
      setVietQrGhiChu('');
      setReceiptFileList([]);
    } else {
      setPayMethod('CHUYEN_KHOAN');
      setDirectTransferAmount(inv.conLai);
      payForm.resetFields();
      payForm.setFieldsValue({
        soTienTra: inv.conLai,
        phuongThuc: 'CHUYEN_KHOAN',
        nguoiXacNhan: user?.hoTen || 'Quản lý / Nhân viên',
        ngayThu: getTodayVNISO(),
        nganHang: paymentConfig.bankName,
        maGiaoDich: '',
        ghiChu: '',
      });
    }
    setIsPayModalOpen(true);
  };

  // Khách thuê: Khởi tạo thanh toán VNPay Sandbox
  const handlePayWithVnpay = async () => {
    if (!activeInvoice) return;
    if (vnpayAmount < 10000) {
      message.warning('Số tiền thanh toán qua VNPay tối thiểu là 10.000 đ.');
      return;
    }
    try {
      setVnpayLoading(true);
      const res = await thanhToanApi.createVnpayUrl(activeInvoice.id, vnpayAmount);
      window.location.href = res.paymentUrl;
    } catch (err) {
      message.error(extractApiErrorMessage(err));
      setVnpayLoading(false);
    }
  };

  // Khách thuê: Gửi ảnh biên lai VietQR chờ Chủ trọ duyệt
  const handleSubmitVietQrReceipt = async () => {
    if (!activeInvoice) return;
    if (!vietQrAmount || vietQrAmount < 1000) {
      message.warning('Số tiền chuyển khoản tối thiểu là 1.000 đ.');
      return;
    }
    const rawFile = receiptFileList[0]?.originFileObj;
    if (!rawFile) {
      message.warning('Vui lòng tải lên ảnh chụp biên lai / màn hình chuyển khoản thành công!');
      return;
    }
    try {
      setVietQrSubmitting(true);
      await thanhToanApi.submitVietQrReceipt({
        hoaDonId: activeInvoice.id,
        soTien: vietQrAmount,
        maGiaoDich: vietQrMaGiaoDich.trim() || undefined,
        ghiChu: vietQrGhiChu.trim() || undefined,
        file: rawFile,
      });
      message.success(
        'Đã gửi ảnh biên lai chuyển khoản! Hóa đơn sẽ tự động gạch nợ ngay sau khi Chủ trọ xác nhận.'
      );
      setIsPayModalOpen(false);
      await refreshAllData();
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setVietQrSubmitting(false);
    }
  };

  // Chủ trọ / Nhân viên: Thu tiền trực tiếp -> lưu thẳng xuống MySQL
  const handleConfirmDirectPayment = async (values: any) => {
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
      values.phuongThuc === 'CHUYEN_KHOAN' ? values.nganHang || paymentConfig.bankName : undefined,
      values.phuongThuc === 'CHUYEN_KHOAN' ? values.maGiaoDich : undefined,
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

  // Chủ trọ / Nhân viên: Duyệt phiếu VietQR
  const handleApprovePending = async (tt: LichSuThanhToanItem) => {
    try {
      setReviewLoadingId(tt.id);
      await thanhToanApi.approvePayment(tt.id);
      message.success(
        `Đã duyệt khoản chuyển khoản ${fmtVnd(tt.soTien)} cho hóa đơn ${tt.maHoaDon}!`
      );
      await Promise.all([refreshAllData(), loadPaymentMetadata()]);
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setReviewLoadingId(null);
    }
  };

  // Chủ trọ / Nhân viên: Từ chối phiếu VietQR
  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (!reason) {
      message.warning('Vui lòng nhập lý do từ chối biên lai để thông báo cho khách thuê.');
      return;
    }
    try {
      setReviewLoadingId(rejectTarget.id);
      await thanhToanApi.rejectPayment(rejectTarget.id, reason);
      message.info(`Đã từ chối biên lai cho hóa đơn ${rejectTarget.maHoaDon}.`);
      setRejectTarget(null);
      setRejectReason('');
      await Promise.all([refreshAllData(), loadPaymentMetadata()]);
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setReviewLoadingId(null);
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
        const confirmedPayments = payments.filter(
          (tt) => !tt.trangThai || tt.trangThai === 'THANH_CONG'
        );
        const pendingCount =
          r.soPhieuChoDuyet ||
          payments.filter((tt) => tt.trangThai === 'CHO_XAC_NHAN').length;
        const rejectedCount = payments.filter((tt) => tt.trangThai === 'TU_CHOI').length;

        const historyPopover = (
          <Popover
            title={`Lịch sử giao dịch (${payments.length} lượt)`}
            trigger="click"
            content={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 260, maxWidth: 340 }}>
                {payments.map((tt, idx) => {
                  const stMeta = getPaymentStatusMeta(tt.trangThai);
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
                        <strong style={{ color: tt.trangThai === 'TU_CHOI' || tt.trangThai === 'THAT_BAI' ? '#64748b' : '#059669' }}>
                          {fmtVnd(tt.soTien)} ({getChannelLabel(tt)})
                        </strong>
                        <Tag color={stMeta.color} style={{ margin: 0, fontSize: 11 }}>
                          {stMeta.label}
                        </Tag>
                      </div>
                      <div style={{ color: '#1e293b', marginTop: 2 }}>
                        Xác nhận: <strong>{tt.nguoiXacNhan || 'Quản lý / Nhân viên'}</strong>
                      </div>
                      <div style={{ color: '#64748b' }}>
                        Thời gian: {formatDateTimeVN(tt.ngayThanhToan)}
                      </div>
                      {tt.lyDoTuChoi && (
                        <div style={{ color: '#dc2626', marginTop: 2 }}>Lý do từ chối: {tt.lyDoTuChoi}</div>
                      )}
                      {tt.anhBienLai && (
                        <div style={{ marginTop: 4 }}>
                          <Image src={tt.anhBienLai} width={64} height={64} style={{ objectFit: 'cover', borderRadius: 6 }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            }
          >
            <Tag color="blue" style={{ margin: 0, fontSize: 11, cursor: 'pointer' }}>
              {payments.length} giao dịch
            </Tag>
          </Popover>
        );

        if (confirmedPayments.length === 0) {
          return (
            <div style={{ fontSize: 12, lineHeight: 1.5 }}>
              {pendingCount > 0 ? (
                <Space size={6} wrap>
                  <Tag
                    color="gold"
                    icon={<ClockCircleOutlined />}
                    style={{ margin: 0, cursor: !isTenant ? 'pointer' : 'default' }}
                    onClick={() => {
                      if (!isTenant) setIsApprovalModalOpen(true);
                    }}
                  >
                    Chờ duyệt ({pendingCount})
                  </Tag>
                  {historyPopover}
                </Space>
              ) : rejectedCount > 0 ? (
                <Space size={6} wrap>
                  <Tag color="error" style={{ margin: 0 }}>
                    Biên lai bị từ chối ({rejectedCount})
                  </Tag>
                  {historyPopover}
                </Space>
              ) : (
                <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                  {payments.length > 0 ? 'Chưa hoàn tất thanh toán' : 'Chưa thu tiền'}
                </span>
              )}
            </div>
          );
        }

        const latest = confirmedPayments[0];
        return (
          <div style={{ fontSize: 12, lineHeight: 1.45, minWidth: 195 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <strong style={{ color: '#059669', whiteSpace: 'nowrap' }}>
                +{fmtVnd(latest.soTien)}
              </strong>
              <Tag
                color={
                  latest.kenhThanhToan === 'VNPAY'
                    ? 'purple'
                    : latest.phuongThuc === 'CHUYEN_KHOAN'
                      ? 'geekblue'
                      : 'green'
                }
                style={{ margin: 0, fontSize: 11, lineHeight: '16px', padding: '0 5px' }}
              >
                {getChannelLabel(latest)}
              </Tag>
              {payments.length > 1 && historyPopover}
            </div>
            {pendingCount > 0 && (
              <div style={{ marginTop: 3 }}>
                <Tag
                  color="gold"
                  icon={<ClockCircleOutlined />}
                  style={{ margin: 0, fontSize: 11, cursor: !isTenant ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (!isTenant) setIsApprovalModalOpen(true);
                  }}
                >
                  +{pendingCount} phiếu chờ duyệt
                </Tag>
              </div>
            )}
            <div style={{ color: '#1e293b', whiteSpace: 'nowrap', marginTop: 2 }}>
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
          {record.conLai > 0 && record.trangThai !== TrangThaiHoaDon.DA_HUY && (
            <Button
              size="small"
              type="primary"
              icon={isTenant ? <CreditCardOutlined /> : <DollarOutlined />}
              onClick={() => handleOpenPay(record)}
              style={{
                background: isTenant ? '#2563eb' : '#059669',
                borderColor: isTenant ? '#2563eb' : '#059669',
              }}
            >
              {isTenant ? 'Thanh toán' : 'Thu tiền'}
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

      {/* Cảnh báo phiếu VietQR chờ Chủ trọ / Nhân viên duyệt */}
      {!isTenant && pendingPayments.length > 0 && (
        <Alert
          type="warning"
          showIcon
          icon={<AuditOutlined />}
          style={{ marginBottom: 16, borderRadius: 10 }}
          message={
            <span>
              Có <strong>{pendingPayments.length} biên lai chuyển khoản VietQR</strong> do khách thuê tải lên đang chờ xác nhận
            </span>
          }
          description="Kiểm tra biến động số dư tài khoản ngân hàng và ảnh biên lai trước khi duyệt gạch nợ hóa đơn."
          action={
            <Button
              type="primary"
              size="small"
              onClick={() => setIsApprovalModalOpen(true)}
            >
              Kiểm tra & Duyệt ngay
            </Button>
          }
        />
      )}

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
            {isTenant ? 'Hóa Đơn Tiền Phòng Của Tôi' : 'Quản Lý Hóa Đơn & Thu Tiền Phòng'}
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isTenant
              ? 'Chi tiết các khoản tiền phòng, điện nước, dịch vụ — hỗ trợ thanh toán VNPay và chuyển khoản VietQR'
              : 'Tự động tổng hợp tiền phòng, điện nước, dịch vụ hàng tháng và đối soát chuyển khoản thực tế'}
          </p>
        </div>

        {!isTenant && (
          <Space wrap>
            <Badge count={pendingPayments.length} offset={[-4, 4]}>
              <Button
                icon={<AuditOutlined />}
                size="large"
                onClick={() => setIsApprovalModalOpen(true)}
                style={{ borderRadius: 8, fontWeight: 600 }}
              >
                Duyệt biên lai CK
              </Button>
            </Badge>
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
          </Space>
        )}
      </div>

      {/* 3 Thẻ thống kê tài chính nhanh */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <Statistic
              title={isTenant ? 'Tổng tiền phòng kỳ này' : 'Tổng tiền xuất hóa đơn kỳ này'}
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
              title={isTenant ? 'Số tiền còn phải thanh toán' : 'Công nợ chưa thu (Còn nợ)'}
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
        width={800}
        footer={[
          <Button
            key="print"
            icon={<PrinterOutlined />}
            onClick={() => activeInvoice && printInvoiceA4(activeInvoice, getDisplayChiTiet(activeInvoice), paymentConfig)}
          >
            In / Xuất PDF (A4)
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
                    <td style={{ padding: '8px', textAlign: 'right', whiteSpace: 'nowrap' }}>{fmtVnd(item.donGia)}</td>
                    <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>{fmtVnd(item.thanhTien)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 600 }}>Tổng tiền phát sinh trong kỳ:</span>
                <span style={{ fontWeight: 700, fontSize: 16, color: '#1e3a8a' }}>
                  {new Intl.NumberFormat('vi-VN').format(activeInvoice.tongTien)} VNĐ
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span>Tổng tiền đã thu (đã xác nhận):</span>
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

            <div style={{ marginTop: 18 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 8 }}>
                🧾 LỊCH SỬ GIAO DỊCH &amp; BIÊN LAI THANH TOÁN
              </div>
              {activeInvoice.lichSuThanhToan && activeInvoice.lichSuThanhToan.length > 0 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f0fdf4', borderBottom: '2px solid #bbf7d0' }}>
                      <th style={{ padding: '7px 8px', textAlign: 'center' }}>Lần</th>
                      <th style={{ padding: '7px 8px', textAlign: 'left' }}>Thời gian</th>
                      <th style={{ padding: '7px 8px', textAlign: 'left' }}>Xác nhận / Trạng thái</th>
                      <th style={{ padding: '7px 8px', textAlign: 'left' }}>Kênh &amp; Chi tiết</th>
                      <th style={{ padding: '7px 8px', textAlign: 'center' }}>Biên lai</th>
                      <th style={{ padding: '7px 8px', textAlign: 'right' }}>Số tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeInvoice.lichSuThanhToan.map((tt, idx) => {
                      const stMeta = getPaymentStatusMeta(tt.trangThai);
                      const isConfirmed = !tt.trangThai || tt.trangThai === 'THANH_CONG';
                      return (
                        <tr key={tt.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '7px 8px', textAlign: 'center', color: '#64748b' }}>
                            {activeInvoice.lichSuThanhToan!.length - idx}
                          </td>
                          <td style={{ padding: '7px 8px', whiteSpace: 'nowrap' }}>
                            {formatDateTimeVN(tt.ngayThanhToan)}
                          </td>
                          <td style={{ padding: '7px 8px' }}>
                            <div style={{ fontWeight: 600, color: '#0f172a' }}>
                              {tt.nguoiXacNhan || 'Quản lý / Nhân viên'}
                            </div>
                            <Tag color={stMeta.color} style={{ margin: '3px 0 0', fontSize: 11 }}>
                              {stMeta.label}
                            </Tag>
                          </td>
                          <td style={{ padding: '7px 8px' }}>
                            <Tag
                              color={
                                tt.kenhThanhToan === 'VNPAY'
                                  ? 'purple'
                                  : tt.phuongThuc === 'CHUYEN_KHOAN'
                                    ? 'geekblue'
                                    : 'green'
                              }
                              style={{ margin: 0 }}
                            >
                              {getChannelLabel(tt)}
                            </Tag>
                            {tt.nganHang && (
                              <span style={{ marginLeft: 6, fontSize: 12, color: '#64748b' }}>
                                ({tt.nganHang}{tt.maGiaoDich ? ` - ${tt.maGiaoDich}` : ''})
                              </span>
                            )}
                            {tt.ghiChu && (
                              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{tt.ghiChu}</div>
                            )}
                            {tt.lyDoTuChoi && (
                              <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>
                                <strong>Lý do từ chối:</strong> {tt.lyDoTuChoi}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                            {tt.anhBienLai ? (
                              <Image
                                src={tt.anhBienLai}
                                width={44}
                                height={44}
                                style={{ objectFit: 'cover', borderRadius: 6, border: '1px solid #e2e8f0' }}
                              />
                            ) : (
                              <span style={{ color: '#cbd5e1', fontSize: 12 }}>—</span>
                            )}
                          </td>
                          <td
                            style={{
                              padding: '7px 8px',
                              textAlign: 'right',
                              fontWeight: 700,
                              color: isConfirmed ? '#059669' : '#64748b',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isConfirmed ? '+' : ''}
                            {fmtVnd(tt.soTien)}
                          </td>
                        </tr>
                      );
                    })}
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

      {/* ==================== MODAL THANH TOÁN / THU TIỀN ==================== */}
      <Modal
        title={
          isTenant
            ? `Thanh Toán Hóa Đơn: ${activeInvoice?.maPhong} (${activeInvoice?.maHoaDon})`
            : `Xác Nhận Thu Tiền Trực Tiếp: ${activeInvoice?.maPhong} (${activeInvoice?.maHoaDon})`
        }
        open={isPayModalOpen}
        onCancel={() => setIsPayModalOpen(false)}
        footer={null}
        width={680}
        destroyOnClose
      >
        {activeInvoice && (
          <div>
            {/* Tóm tắt hóa đơn */}
            <div
              style={{
                background: '#f8fafc',
                padding: '12px 16px',
                borderRadius: 10,
                marginBottom: 16,
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Khách thuê / Phòng:</span>
                <strong>
                  {activeInvoice.tenNguoiThue} (Phòng {activeInvoice.maPhong})
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Số tiền còn phải thanh toán:</span>
                <strong style={{ color: '#dc2626', fontSize: 17 }}>{fmtVnd(activeInvoice.conLai)}</strong>
              </div>
            </div>

            {isTenant ? (
              /* ========== KHÁCH THUÊ: 2 TAB TÁCH BIỆT (VNPAY SANDBOX | VIETQR GỬI BIÊN LAI) ========== */
              <Tabs
                activeKey={tenantPayTab}
                onChange={(key) => setTenantPayTab(key as 'VNPAY' | 'VIETQR')}
                type="card"
                items={[
                  {
                    key: 'VNPAY',
                    label: (
                      <span>
                        <CreditCardOutlined style={{ marginRight: 6 }} />
                        Cổng VNPay (Tự động gạch nợ)
                      </span>
                    ),
                    children: (
                      <div style={{ paddingTop: 4 }}>
                        {!paymentConfig.vnpayConfigured && (
                          <Alert
                            type="warning"
                            showIcon
                            style={{ marginBottom: 14, borderRadius: 8 }}
                            message="Cổng VNPay Sandbox chưa điền mã kết nối"
                            description="Cần điền vnpay.tmn-code và vnpay.hash-secret trong application.properties (đăng ký miễn phí tại sandbox.vnpayment.vn/devreg). Trong lúc chưa điền, bạn vẫn có thể thanh toán ngay bằng tab Chuyển khoản VietQR bên cạnh."
                          />
                        )}

                        {activeInvoice.conLai < 10000 ? (
                          <Alert
                            type="info"
                            showIcon
                            message="Khoản nợ còn lại dưới 10.000 đ — vui lòng dùng tab Chuyển khoản VietQR để thanh toán."
                          />
                        ) : (
                          <>
                            <div style={{ marginBottom: 14 }}>
                              <div style={{ fontWeight: 600, marginBottom: 6 }}>
                                Số tiền thanh toán qua VNPay (VNĐ)
                              </div>
                              <InputNumber
                                style={{ width: '100%' }}
                                size="large"
                                min={10000}
                                max={activeInvoice.conLai}
                                step={100000}
                                value={vnpayAmount}
                                onChange={(v) => setVnpayAmount(Number(v || 0))}
                                formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                              />
                              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                                Tối thiểu 10.000 đ — hỗ trợ trả đủ hoặc trả một phần. Thanh toán thành công sẽ tự động gạch nợ ngay lập tức.
                              </div>
                            </div>

                            <div
                              style={{
                                background: '#eff6ff',
                                border: '1px solid #bfdbfe',
                                borderRadius: 10,
                                padding: '12px 14px',
                                marginBottom: 16,
                                fontSize: 12,
                                color: '#1e3a8a',
                                lineHeight: 1.75,
                              }}
                            >
                              <div style={{ fontWeight: 700, marginBottom: 4 }}>
                                Thông tin thẻ test VNPay Sandbox (Ngân hàng NCB):
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                                <span>
                                  Số thẻ: <strong>9704198526191432198</strong>
                                </span>
                                <Button
                                  size="small"
                                  type="link"
                                  icon={<CopyOutlined />}
                                  style={{ padding: 0 }}
                                  onClick={() => copyToClipboard('9704198526191432198', 'Số thẻ test NCB')}
                                >
                                  Copy số thẻ
                                </Button>
                              </div>
                              <div>
                                Tên chủ thẻ: <strong>NGUYEN VAN A</strong> &nbsp;|&nbsp; Ngày phát hành: <strong>07/15</strong> &nbsp;|&nbsp; Mã OTP: <strong>123456</strong>
                              </div>
                            </div>

                            <div style={{ textAlign: 'right' }}>
                              <Space>
                                <Button onClick={() => setIsPayModalOpen(false)}>Đóng</Button>
                                <Button
                                  type="primary"
                                  size="large"
                                  loading={vnpayLoading}
                                  disabled={!paymentConfig.vnpayConfigured}
                                  icon={<CreditCardOutlined />}
                                  onClick={handlePayWithVnpay}
                                >
                                  Thanh toán qua VNPay ({fmtVnd(vnpayAmount)})
                                </Button>
                              </Space>
                            </div>
                          </>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: 'VIETQR',
                    label: (
                      <span>
                        <QrcodeOutlined style={{ marginRight: 6 }} />
                        Chuyển khoản VietQR (Gửi biên lai)
                      </span>
                    ),
                    children: (
                      <div style={{ paddingTop: 4 }}>
                        <Row gutter={[16, 16]}>
                          <Col xs={24} sm={11}>
                            <div
                              style={{
                                background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                                padding: 14,
                                borderRadius: 12,
                                border: '1px solid #bfdbfe',
                                textAlign: 'center',
                              }}
                            >
                              <div style={{ fontWeight: 700, color: '#1e40af', fontSize: 13, marginBottom: 8 }}>
                                QUÉT MÃ VIETQR NGÂN HÀNG THẬT
                              </div>
                              <div
                                style={{
                                  background: '#ffffff',
                                  padding: 8,
                                  borderRadius: 10,
                                  display: 'inline-block',
                                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                                }}
                              >
                                <img
                                  src={buildVietQrImageUrl(
                                    paymentConfig,
                                    vietQrAmount,
                                    activeInvoice.maHoaDon
                                  )}
                                  alt="Mã VietQR chuyển khoản"
                                  style={{ width: 205, height: 'auto', display: 'block', borderRadius: 6 }}
                                />
                              </div>
                              <div style={{ marginTop: 10, fontSize: 12, color: '#1e3a8a', textAlign: 'left', lineHeight: 1.7 }}>
                                <div>Ngân hàng: <strong>{paymentConfig.bankName}</strong></div>
                                <div>Chủ TK: <strong>{paymentConfig.accountName}</strong></div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span>STK: <strong>{paymentConfig.accountNo}</strong></span>
                                  <Button
                                    type="link"
                                    size="small"
                                    icon={<CopyOutlined />}
                                    style={{ padding: 0 }}
                                    onClick={() => copyToClipboard(paymentConfig.accountNo, 'Số tài khoản')}
                                  />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span>Nội dung: <strong style={{ color: '#2563eb' }}>{activeInvoice.maHoaDon}</strong></span>
                                  <Button
                                    type="link"
                                    size="small"
                                    icon={<CopyOutlined />}
                                    style={{ padding: 0 }}
                                    onClick={() => copyToClipboard(activeInvoice.maHoaDon, 'Nội dung CK')}
                                  />
                                </div>
                              </div>
                            </div>
                          </Col>

                          <Col xs={24} sm={13}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                              <div>
                                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                  Số tiền chuyển khoản (VNĐ)
                                </div>
                                <InputNumber
                                  style={{ width: '100%' }}
                                  min={1000}
                                  max={activeInvoice.conLai}
                                  step={100000}
                                  value={vietQrAmount}
                                  onChange={(v) => setVietQrAmount(Number(v || 0))}
                                  formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                />
                              </div>

                              <div>
                                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                  Ảnh chụp biên lai chuyển khoản <span style={{ color: '#dc2626' }}>*</span>
                                </div>
                                <Upload
                                  accept="image/*"
                                  listType="picture"
                                  maxCount={1}
                                  fileList={receiptFileList}
                                  beforeUpload={() => false}
                                  onChange={({ fileList }) => setReceiptFileList(fileList)}
                                >
                                  <Button icon={<UploadOutlined />} block>
                                    Chọn ảnh chụp giao dịch thành công
                                  </Button>
                                </Upload>
                                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                                  Hệ thống chỉ gạch nợ sau khi Chủ trọ đối chiếu ảnh biên lai này.
                                </div>
                              </div>

                              <div>
                                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                  Mã giao dịch ngân hàng (nếu có)
                                </div>
                                <Input
                                  placeholder="VD: FT26348123456"
                                  value={vietQrMaGiaoDich}
                                  onChange={(e) => setVietQrMaGiaoDich(e.target.value)}
                                />
                              </div>

                              <div>
                                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                  Ghi chú cho chủ trọ
                                </div>
                                <Input
                                  placeholder="VD: Em vừa chuyển khoản qua app MB Bank..."
                                  value={vietQrGhiChu}
                                  onChange={(e) => setVietQrGhiChu(e.target.value)}
                                />
                              </div>
                            </div>
                          </Col>
                        </Row>

                        <div style={{ textAlign: 'right', marginTop: 18 }}>
                          <Space>
                            <Button onClick={() => setIsPayModalOpen(false)}>Đóng</Button>
                            <Button
                              type="primary"
                              loading={vietQrSubmitting}
                              icon={<UploadOutlined />}
                              onClick={handleSubmitVietQrReceipt}
                            >
                              Gửi biên lai chờ chủ trọ duyệt
                            </Button>
                          </Space>
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            ) : (
              /* ========== CHỦ TRỌ / NHÂN VIÊN: THU TIỀN TRỰC TIẾP (TIỀN MẶT / CK ĐÃ NHẬN) ========== */
              <Form form={payForm} layout="vertical" onFinish={handleConfirmDirectPayment}>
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
                  extra="Hỗ trợ thanh toán toàn bộ hoặc thanh toán một phần (ghi nhận trực tiếp)"
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={1000}
                    max={activeInvoice.conLai}
                    step={100000}
                    onChange={(val) => setDirectTransferAmount(Number(val || 0))}
                    formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  />
                </Form.Item>

                <Form.Item label="Phương thức thu tiền" name="phuongThuc">
                  <Radio.Group
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    buttonStyle="solid"
                  >
                    <Radio.Button value="CHUYEN_KHOAN">📱 Chuyển Khoản (VietQR)</Radio.Button>
                    <Radio.Button value="TIEN_MAT">💵 Tiền Mặt</Radio.Button>
                  </Radio.Group>
                </Form.Item>

                {payMethod === 'CHUYEN_KHOAN' && (
                  <>
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                        padding: 14,
                        borderRadius: 12,
                        marginBottom: 14,
                        border: '1px solid #bfdbfe',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 16,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div
                        style={{
                          background: '#fff',
                          padding: 6,
                          borderRadius: 10,
                          boxShadow: '0 4px 10px rgba(15, 23, 42, 0.08)',
                        }}
                      >
                        <img
                          src={buildVietQrImageUrl(
                            paymentConfig,
                            directTransferAmount || activeInvoice.conLai,
                            activeInvoice.maHoaDon
                          )}
                          alt="VietQR thu tiền"
                          style={{ width: 135, height: 'auto', display: 'block', borderRadius: 6 }}
                        />
                      </div>
                      <div style={{ fontSize: 13, color: '#1e3a8a', lineHeight: 1.8, flex: 1 }}>
                        <div style={{ fontWeight: 700, color: '#1e40af', marginBottom: 4 }}>
                          MÃ VIETQR ĐƯA KHÁCH QUÉT TRỰC TIẾP
                        </div>
                        <div>🏦 Ngân hàng: <strong>{paymentConfig.bankName}</strong></div>
                        <div>👤 Chủ tài khoản: <strong>{paymentConfig.accountName}</strong></div>
                        <div>🔢 Số tài khoản: <strong>{paymentConfig.accountNo}</strong></div>
                        <div>📝 Nội dung CK: <strong style={{ color: '#2563eb' }}>{activeInvoice.maHoaDon}</strong></div>
                      </div>
                    </div>

                    <Row gutter={12}>
                      <Col span={12}>
                        <Form.Item label="Ngân hàng" name="nganHang">
                          <Input placeholder={paymentConfig.bankName} />
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item label="Mã giao dịch ngân hàng (nếu có)" name="maGiaoDich">
                          <Input placeholder="VD: FT2634800123" />
                        </Form.Item>
                      </Col>
                    </Row>
                  </>
                )}

                <Form.Item label="Ghi chú thu tiền (không bắt buộc)" name="ghiChu">
                  <Input placeholder="VD: Khách đóng tiền mặt tại phòng, đã kiểm đếm đủ..." />
                </Form.Item>

                <div style={{ textAlign: 'right', marginTop: 18 }}>
                  <Space>
                    <Button onClick={() => setIsPayModalOpen(false)}>Đóng</Button>
                    <Button
                      type="primary"
                      htmlType="submit"
                      style={{ background: '#059669', borderColor: '#059669' }}
                    >
                      Xác nhận đã thu tiền
                    </Button>
                  </Space>
                </div>
              </Form>
            )}
          </div>
        )}
      </Modal>

      {/* ==================== MODAL DUYỆT BIÊN LAI CHUYỂN KHOẢN VIETQR ==================== */}
      <Modal
        title={`Duyệt Biên Lai Chuyển Khoản VietQR (${pendingPayments.length} phiếu chờ)`}
        open={isApprovalModalOpen}
        onCancel={() => setIsApprovalModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setIsApprovalModalOpen(false)}>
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
                      onConfirm={() => handleApprovePending(r)}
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
                      onClick={() => {
                        setRejectTarget(r);
                        setRejectReason('');
                      }}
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

      {/* Modal nhập lý do từ chối biên lai */}
      <Modal
        title={`Từ chối biên lai - ${rejectTarget?.maHoaDon || ''}`}
        open={Boolean(rejectTarget)}
        onCancel={() => setRejectTarget(null)}
        onOk={handleConfirmReject}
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
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </div>
  );
};
