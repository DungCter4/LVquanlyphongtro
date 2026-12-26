import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Segmented,
  Tooltip,
  Dropdown,
} from 'antd';
import type { MenuProps } from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import {
  PlusOutlined,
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
  ThunderboltOutlined,
  BellOutlined,
  WarningOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  MoreOutlined,
} from '@ant-design/icons';
import {
  HoaDonItem,
  HopDongItem,
  ChiTietKhoanThu,
  LichSuThanhToanItem,
} from '../../api/mockData';
import { PaymentConfig, hoaDonApi, thanhToanApi } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { LoaiDienNuoc, TrangThaiHoaDon, TrangThaiHopDong, VaiTro } from '../../types';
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

function getShortPaymentMethod(tt: LichSuThanhToanItem): { label: string; color: string } {
  if (tt.kenhThanhToan === 'VNPAY') return { label: 'VNPay', color: 'purple' };
  if (tt.kenhThanhToan === 'VIETQR') return { label: 'VietQR', color: 'geekblue' };
  if (tt.phuongThuc === 'CHUYEN_KHOAN') return { label: 'Chuyển khoản', color: 'geekblue' };
  return { label: 'Tiền mặt', color: 'green' };
}

function getOverdueDays(inv: HoaDonItem): number {
  if (
    !inv ||
    inv.trangThai === TrangThaiHoaDon.DA_THANH_TOAN ||
    inv.trangThai === TrangThaiHoaDon.DA_HUY ||
    (inv.conLai || 0) <= 0
  ) {
    return 0;
  }
  const backendDays = inv.soNgayQuaHan || 0;
  let clientDays = 0;
  if (inv.hanThanhToan) {
    const todayStart = dayjs(getTodayVNISO()).startOf('day');
    const dueStart = dayjs(inv.hanThanhToan.slice(0, 10)).startOf('day');
    if (dueStart.isValid() && todayStart.isAfter(dueStart)) {
      clientDays = todayStart.diff(dueStart, 'day');
    }
  }
  return Math.max(0, backendDays, clientDays);
}

function getConfirmedPaymentsChrono(inv: HoaDonItem): LichSuThanhToanItem[] {
  return (inv.lichSuThanhToan || [])
    .filter((tt) => !tt.trangThai || tt.trangThai === 'THANH_CONG')
    .slice()
    .sort((a, b) => {
      const timeCmp = (a.ngayThanhToan || '').localeCompare(b.ngayThanhToan || '');
      return timeCmp !== 0 ? timeCmp : (a.id || 0) - (b.id || 0);
    });
}

const MAX_PAYMENT_INSTALLMENTS = 2;
const MIN_FIRST_INSTALLMENT_PERCENT = 20;

function getInstallmentMeta(inv: HoaDonItem, includePending: boolean) {
  const maxDot = inv.soDotToiDa || MAX_PAYMENT_INSTALLMENTS;
  const confirmedList = getConfirmedPaymentsChrono(inv);
  const confirmedCount = inv.soDotDaThanhToan ?? confirmedList.length;
  const pendingList = (inv.lichSuThanhToan || []).filter((tt) => tt.trangThai === 'CHO_XAC_NHAN');
  const pendingCount = pendingList.length;
  const pendingAmount = pendingList.reduce((sum, tt) => sum + Number(tt.soTien || 0), 0);

  const usedSlots = confirmedCount + (includePending ? pendingCount : 0);
  const effectiveRemaining = Math.max(0, Number(inv.conLai || 0) - (includePending ? pendingAmount : 0));
  const isBlockedByPending = includePending && pendingCount > 0 && (usedSlots >= maxDot || effectiveRemaining <= 0);
  const isFinalInstallment = usedSlots >= maxDot - 1;
  const currentInstallmentNo = Math.min(maxDot, usedSlots + 1);
  const rawMin20 = Math.floor((Number(inv.tongTien || 0) * (MIN_FIRST_INSTALLMENT_PERCENT / 100)) / 1000) * 1000;
  const minFirstBase = inv.soTienToiThieuDot1 ?? Math.max(1000, rawMin20);

  const minFirstFor = (techMin: number) =>
    Math.min(effectiveRemaining, Math.max(minFirstBase, techMin));

  return {
    maxDot,
    confirmedList,
    confirmedCount,
    pendingList,
    pendingCount,
    pendingAmount,
    usedSlots,
    effectiveRemaining,
    isBlockedByPending,
    isFinalInstallment,
    currentInstallmentNo,
    minFirstBase,
    minFirstFor,
  };
}

export const DanhSachHoaDon: React.FC = () => {
  const { user, role } = useAuth();
  const {
    hoaDonList,
    hopDongList,
    phongList,
    chiSoList,
    yeuCauList,
    createHoaDon,
    capNhatDienNuocHoaDon,
    payHoaDon,
    refreshAllData,
    realtimeVersion,
  } = useData();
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
  }, [loadPaymentMetadata, hoaDonList, realtimeVersion]);

  // Modal State: Lập hóa đơn tự động
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [selectedCreatePhongId, setSelectedCreatePhongId] = useState<number | undefined>(undefined);
  const [selectedCreateThang, setSelectedCreateThang] = useState<number>(() => new Date().getMonth() + 1);
  const [selectedCreateNam, setSelectedCreateNam] = useState<number>(() => new Date().getFullYear());

  const getMeterInfoForPeriod = useCallback(
    (phongId: number | undefined, thang: number, nam: number, loai: LoaiDienNuoc) => {
      const defaultPrice = loai === LoaiDienNuoc.DIEN ? 3500 : 20000;
      if (!phongId) {
        return {
          current: undefined,
          previous: undefined,
          chiSoCu: 0,
          chiSoMoi: null as number | null,
          soTieuThu: 0,
          donGia: defaultPrice,
        };
      }
      const roomMeters = chiSoList.filter((c) => c.phongId === phongId && c.loai === loai);
      const current = roomMeters.find((c) => c.thang === thang && c.nam === nam);
      const previous = roomMeters
        .filter((c) => c.nam < nam || (c.nam === nam && c.thang < thang))
        .sort((a, b) => b.nam - a.nam || b.thang - a.thang || b.id - a.id)[0];

      if (current) {
        return {
          current,
          previous,
          chiSoCu: current.chiSoCu ?? 0,
          chiSoMoi: current.chiSoMoi ?? 0,
          soTieuThu: current.soTieuThu ?? 0,
          donGia: current.donGia || defaultPrice,
        };
      }
      return {
        current: undefined,
        previous,
        chiSoCu: previous ? previous.chiSoMoi : 0,
        chiSoMoi: null as number | null,
        soTieuThu: 0,
        donGia: previous?.donGia || defaultPrice,
      };
    },
    [chiSoList]
  );

  const createDienInfo = useMemo(
    () => getMeterInfoForPeriod(selectedCreatePhongId, selectedCreateThang, selectedCreateNam, LoaiDienNuoc.DIEN),
    [getMeterInfoForPeriod, selectedCreatePhongId, selectedCreateThang, selectedCreateNam]
  );

  const createNuocInfo = useMemo(
    () => getMeterInfoForPeriod(selectedCreatePhongId, selectedCreateThang, selectedCreateNam, LoaiDienNuoc.NUOC),
    [getMeterInfoForPeriod, selectedCreatePhongId, selectedCreateThang, selectedCreateNam]
  );

  // Các bản ghi điện/nước kỳ trước chưa được tính vào hóa đơn nào (sẽ tự động cộng dồn vào hóa đơn kỳ này)
  const carryoverMetersForCreate = useMemo(() => {
    if (!selectedCreatePhongId) return [];
    return chiSoList
      .filter((c) => {
        if (c.phongId !== selectedCreatePhongId) return false;
        if (c.hoaDonId) return false;
        const isPrior =
          c.nam < selectedCreateNam || (c.nam === selectedCreateNam && c.thang < selectedCreateThang);
        if (!isPrior) return false;
        if ((c.thanhTien || 0) <= 0) return false;
        const legacyBilled = hoaDonList.some(
          (hd) =>
            hd.phongId === c.phongId &&
            hd.trangThai !== TrangThaiHoaDon.DA_HUY &&
            hd.thang === c.thang &&
            hd.nam === c.nam &&
            (c.loai === LoaiDienNuoc.DIEN ? hd.tienDien > 0 : hd.tienNuoc > 0)
        );
        return !legacyBilled;
      })
      .sort((a, b) => a.nam - b.nam || a.thang - b.thang || a.loai.localeCompare(b.loai));
  }, [chiSoList, hoaDonList, selectedCreatePhongId, selectedCreateThang, selectedCreateNam]);

  const totalCarryoverAmount = carryoverMetersForCreate.reduce((sum, c) => sum + (c.thanhTien || 0), 0);

  // Modal State: Cập nhật điện nước trực tiếp vào hóa đơn chưa thanh toán
  const [utilityTargetInvoice, setUtilityTargetInvoice] = useState<HoaDonItem | null>(null);
  const [utilityForm] = Form.useForm();
  const [utilitySaving, setUtilitySaving] = useState(false);

  const targetUtilityDienInfo = useMemo(() => {
    if (!utilityTargetInvoice) return null;
    return getMeterInfoForPeriod(
      utilityTargetInvoice.phongId,
      utilityTargetInvoice.thang,
      utilityTargetInvoice.nam,
      LoaiDienNuoc.DIEN
    );
  }, [getMeterInfoForPeriod, utilityTargetInvoice]);

  const targetUtilityNuocInfo = useMemo(() => {
    if (!utilityTargetInvoice) return null;
    return getMeterInfoForPeriod(
      utilityTargetInvoice.phongId,
      utilityTargetInvoice.thang,
      utilityTargetInvoice.nam,
      LoaiDienNuoc.NUOC
    );
  }, [getMeterInfoForPeriod, utilityTargetInvoice]);

  const handleOpenUpdateUtility = (inv: HoaDonItem) => {
    setUtilityTargetInvoice(inv);
    utilityForm.resetFields();
    const dien = getMeterInfoForPeriod(inv.phongId, inv.thang, inv.nam, LoaiDienNuoc.DIEN);
    const nuoc = getMeterInfoForPeriod(inv.phongId, inv.thang, inv.nam, LoaiDienNuoc.NUOC);
    utilityForm.setFieldsValue({
      chiSoDienMoi: dien.current ? dien.chiSoMoi : undefined,
      donGiaDien: dien.donGia,
      chiSoNuocMoi: nuoc.current ? nuoc.chiSoMoi : undefined,
      donGiaNuoc: nuoc.donGia,
    });
  };

  const handleSubmitUpdateUtility = async (values: {
    chiSoDienMoi?: number;
    donGiaDien?: number;
    chiSoNuocMoi?: number;
    donGiaNuoc?: number;
  }) => {
    if (!utilityTargetInvoice) return;
    setUtilitySaving(true);
    try {
      const res = await capNhatDienNuocHoaDon(utilityTargetInvoice.id, {
        chiSoDienMoi: values.chiSoDienMoi,
        donGiaDien: values.donGiaDien,
        chiSoNuocMoi: values.chiSoNuocMoi,
        donGiaNuoc: values.donGiaNuoc,
        nguoiGhi: user?.hoTen,
      });
      if (res.success) {
        message.success(
          `Đã cập nhật điện nước vào hóa đơn ${utilityTargetInvoice.maHoaDon} (Phòng ${utilityTargetInvoice.maPhong}) và gửi thông báo cho khách!`
        );
        setUtilityTargetInvoice(null);
      } else {
        message.error(res.message);
      }
    } finally {
      setUtilitySaving(false);
    }
  };

  const syncCreateUtilityFields = useCallback(
    (phongId: number | undefined, thang: number, nam: number) => {
      const dien = getMeterInfoForPeriod(phongId, thang, nam, LoaiDienNuoc.DIEN);
      const nuoc = getMeterInfoForPeriod(phongId, thang, nam, LoaiDienNuoc.NUOC);
      createForm.setFieldsValue({
        soKwhDien: dien.soTieuThu,
        donGiaDien: dien.donGia,
        soM3Nuoc: nuoc.soTieuThu,
        donGiaNuoc: nuoc.donGia,
      });
    },
    [createForm, getMeterInfoForPeriod]
  );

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

  const getStatusTag = (inv: HoaDonItem) => {
    const overdueDays = getOverdueDays(inv);
    if (overdueDays > 0) {
      return (
        <Space size={4} wrap>
          <Tag color="red" style={{ margin: 0, fontWeight: 600 }}>
            Quá hạn {overdueDays} ngày
          </Tag>
          {inv.trangThai === TrangThaiHoaDon.THANH_TOAN_MOT_PHAN && (
            <Tag color="warning" style={{ margin: 0 }}>
              Đóng 1 phần
            </Tag>
          )}
        </Space>
      );
    }
    switch (inv.trangThai) {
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
        return <Tag>{inv.trangThai}</Tag>;
    }
  };

  // Mở modal lập hóa đơn mới (hỗ trợ truyền sẵn phòng & kỳ bị sót)
  const handleOpenCreate = (prefillPhongId?: number, prefillThang?: number, prefillNam?: number) => {
    createForm.resetFields();
    const filteredRoom =
      prefillPhongId !== undefined
        ? phongList.find((p) => p.id === prefillPhongId)
        : filterPhongId !== 'ALL'
          ? phongList.find((p) => p.id === filterPhongId && p.trangThai === 'DANG_THUE')
          : undefined;
    const firstOccupied = filteredRoom || phongList.find((p) => p.trangThai === 'DANG_THUE');
    const now = new Date();
    const targetThang = prefillThang ?? now.getMonth() + 1;
    const targetNam = prefillNam ?? now.getFullYear();
    const dien = getMeterInfoForPeriod(firstOccupied?.id, targetThang, targetNam, LoaiDienNuoc.DIEN);
    const nuoc = getMeterInfoForPeriod(firstOccupied?.id, targetThang, targetNam, LoaiDienNuoc.NUOC);

    const activeContract = hopDongList.find(
      (hd) =>
        hd.phongId === firstOccupied?.id &&
        (hd.trangThai === TrangThaiHopDong.DANG_HIEU_LUC || hd.trangThai === TrangThaiHopDong.SAP_HET_HAN)
    );
    const payDay = Math.min(28, Math.max(1, activeContract?.ngayThanhToanHangThang || 5));
    let dueDate = dayjs(`${targetNam}-${String(targetThang).padStart(2, '0')}-01`).date(payDay);
    if (activeContract?.ngayBatDau) {
      const start = dayjs(activeContract.ngayBatDau);
      if (start.isValid() && start.year() === targetNam && start.month() + 1 === targetThang && start.isAfter(dueDate, 'day')) {
        dueDate = start;
      }
    }

    setSelectedCreatePhongId(firstOccupied?.id);
    setSelectedCreateThang(targetThang);
    setSelectedCreateNam(targetNam);
    createForm.setFieldsValue({
      phongId: firstOccupied?.id,
      thang: targetThang,
      nam: targetNam,
      soKwhDien: dien.soTieuThu,
      donGiaDien: dien.donGia,
      soM3Nuoc: nuoc.soTieuThu,
      donGiaNuoc: nuoc.donGia,
      hanThanhToan: dueDate.format('YYYY-MM-DD'),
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
    const meta = getInstallmentMeta(inv, isTenant);
    if (isTenant) {
      setTenantPayTab(paymentConfig.vnpayConfigured ? 'VNPAY' : 'VIETQR');
      setVnpayAmount(meta.effectiveRemaining);
      setVietQrAmount(meta.effectiveRemaining);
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
    const meta = getInstallmentMeta(activeInvoice, true);
    if (meta.isBlockedByPending) {
      message.warning('Hóa đơn đang có biên lai VietQR chờ Chủ trọ duyệt (đã dùng đủ số đợt). Vui lòng chờ duyệt trước!');
      return;
    }
    const targetAmount = meta.isFinalInstallment ? meta.effectiveRemaining : vnpayAmount;
    if (targetAmount < 10000) {
      message.warning('Số tiền thanh toán qua VNPay tối thiểu là 10.000 đ.');
      return;
    }
    if (meta.isFinalInstallment && targetAmount < meta.effectiveRemaining) {
      message.warning(`Đây là Đợt ${meta.maxDot}/${meta.maxDot} (đợt cuối), bắt buộc thanh toán đủ ${fmtVnd(meta.effectiveRemaining)}!`);
      return;
    }
    const minFirst = meta.minFirstFor(10000);
    if (!meta.isFinalInstallment && targetAmount < meta.effectiveRemaining && targetAmount < minFirst) {
      message.warning(`Đợt 1/${meta.maxDot} yêu cầu đóng tối thiểu ${MIN_FIRST_INSTALLMENT_PERCENT}% tổng hóa đơn (${fmtVnd(minFirst)}) hoặc đóng đủ ${fmtVnd(meta.effectiveRemaining)}!`);
      return;
    }
    try {
      setVnpayLoading(true);
      const res = await thanhToanApi.createVnpayUrl(activeInvoice.id, targetAmount);
      window.location.href = res.paymentUrl;
    } catch (err) {
      message.error(extractApiErrorMessage(err));
      setVnpayLoading(false);
    }
  };

  // Khách thuê: Gửi ảnh biên lai VietQR chờ Chủ trọ duyệt
  const handleSubmitVietQrReceipt = async () => {
    if (!activeInvoice) return;
    const meta = getInstallmentMeta(activeInvoice, true);
    if (meta.isBlockedByPending) {
      message.warning('Hóa đơn đang có biên lai VietQR chờ Chủ trọ duyệt (đã dùng đủ số đợt). Vui lòng chờ duyệt trước!');
      return;
    }
    const targetAmount = meta.isFinalInstallment ? meta.effectiveRemaining : vietQrAmount;
    if (!targetAmount || targetAmount < 1000) {
      message.warning('Số tiền chuyển khoản tối thiểu là 1.000 đ.');
      return;
    }
    if (meta.isFinalInstallment && targetAmount < meta.effectiveRemaining) {
      message.warning(`Đây là Đợt ${meta.maxDot}/${meta.maxDot} (đợt cuối), bắt buộc chuyển đủ ${fmtVnd(meta.effectiveRemaining)}!`);
      return;
    }
    const minFirst = meta.minFirstFor(1000);
    if (!meta.isFinalInstallment && targetAmount < meta.effectiveRemaining && targetAmount < minFirst) {
      message.warning(`Đợt 1/${meta.maxDot} yêu cầu chuyển tối thiểu ${MIN_FIRST_INSTALLMENT_PERCENT}% tổng hóa đơn (${fmtVnd(minFirst)}) hoặc đóng đủ ${fmtVnd(meta.effectiveRemaining)}!`);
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
        soTien: targetAmount,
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
    const meta = getInstallmentMeta(activeInvoice, false);
    const soTienTra = meta.isFinalInstallment ? activeInvoice.conLai : Number(values.soTienTra);
    if (meta.isFinalInstallment && soTienTra < activeInvoice.conLai) {
      message.warning(`Đây là Đợt ${meta.maxDot}/${meta.maxDot} (đợt cuối), bắt buộc thu đủ 100% số tiền còn nợ (${fmtVnd(activeInvoice.conLai)})!`);
      return;
    }
    const minFirst = meta.minFirstFor(1000);
    if (!meta.isFinalInstallment && soTienTra < activeInvoice.conLai && soTienTra < minFirst) {
      message.warning(`Đợt 1/${meta.maxDot} yêu cầu thu tối thiểu ${MIN_FIRST_INSTALLMENT_PERCENT}% tổng hóa đơn (${fmtVnd(minFirst)}) hoặc thu đủ ${fmtVnd(activeInvoice.conLai)}!`);
      return;
    }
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
  const [cancellingReceiptId, setCancellingReceiptId] = useState<number | null>(null);

  const handleCancelPendingReceipt = async (thanhToanId: number) => {
    try {
      setCancellingReceiptId(thanhToanId);
      await thanhToanApi.cancelPendingReceipt(thanhToanId);
      message.success('Đã thu hồi biên lai VietQR chờ duyệt! Bạn có thể gửi lại biên lai mới hoặc thanh toán qua VNPay.');
      await refreshAllData();
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể thu hồi biên lai lúc này!'));
    } finally {
      setCancellingReceiptId(null);
    }
  };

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
      if (filterPhongId !== 'ALL' && inv.phongId !== filterPhongId) continue;
      const key = toPeriodKey(inv.nam, inv.thang);
      if (!seen.has(key)) {
        seen.set(key, `Tháng ${String(inv.thang).padStart(2, '0')}/${inv.nam}`);
      }
    }
    return Array.from(seen.entries()).map(([value, label]) => ({ value, label }));
  }, [sortedInvoices, filterPhongId]);

  useEffect(() => {
    if (filterPeriod !== 'ALL' && !periodOptions.some((o) => o.value === filterPeriod)) {
      setFilterPeriod('ALL');
    }
  }, [filterPeriod, periodOptions]);

  // Chế độ xem: Ma trận Phòng × Tháng (chống sót kỳ) vs Danh sách hóa đơn
  const [viewMode, setViewMode] = useState<'MATRIX' | 'LIST'>(() => (isTenant ? 'LIST' : 'MATRIX'));
  const [matrixRange, setMatrixRange] = useState<'3M' | '6M' | 'YEAR'>('3M');
  const [matrixYear, setMatrixYear] = useState<number>(() => new Date().getFullYear());
  const [remindingInvoiceId, setRemindingInvoiceId] = useState<number | null>(null);

  useEffect(() => {
    if (isTenant) {
      setViewMode('LIST');
    }
  }, [isTenant]);

  const handleQuickRemindDebt = async (inv: HoaDonItem) => {
    setRemindingInvoiceId(inv.id);
    try {
      const res = await hoaDonApi.nhacNo(inv.id);
      message.success(res.message || `Đã gửi nhắc nợ hóa đơn ${inv.maHoaDon} qua Chuông & Gmail!`);
      await refreshAllData();
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setRemindingInvoiceId(null);
    }
  };

  // Kiểm toán toàn bộ các phòng theo từng tháng (phát hiện sót tháng chưa lập & tháng chưa đóng đủ tiền)
  const monthlyAudit = useMemo(() => {
    const now = dayjs();
    const curYear = now.year();
    const curMonth = now.month() + 1;
    const curDay = now.date();
    const curYmNum = curYear * 12 + curMonth;

    // 1. Gom hợp đồng đại diện mới nhất cho từng phòng đang thuê / có hợp đồng hiệu lực
    const trackedStatuses = new Set<TrangThaiHopDong>([
      TrangThaiHopDong.DANG_HIEU_LUC,
      TrangThaiHopDong.SAP_HET_HAN,
      TrangThaiHopDong.DA_HET_HAN,
    ]);
    const contractByRoom = new Map<number, HopDongItem>();
    for (const hd of hopDongList) {
      if (!trackedStatuses.has(hd.trangThai)) continue;
      const existing = contractByRoom.get(hd.phongId);
      if (!existing) {
        contractByRoom.set(hd.phongId, hd);
      } else {
        const existingIsActive =
          existing.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
          existing.trangThai === TrangThaiHopDong.SAP_HET_HAN;
        const candidateIsActive =
          hd.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
          hd.trangThai === TrangThaiHopDong.SAP_HET_HAN;
        if ((!existingIsActive && candidateIsActive) || (existingIsActive === candidateIsActive && hd.id > existing.id)) {
          contractByRoom.set(hd.phongId, hd);
        }
      }
    }

    // Bảo đảm các phòng có hóa đơn hợp lệ cũng xuất hiện nếu hợp đồng vừa thanh lý
    const roomIds = new Set<number>();
    contractByRoom.forEach((_, pid) => roomIds.add(pid));
    for (const inv of sortedInvoices) {
      if (inv.trangThai !== TrangThaiHoaDon.DA_HUY) {
        roomIds.add(inv.phongId);
      }
    }

    const sortedRoomIds = Array.from(roomIds).sort((idA, idB) => {
      const pA = phongList.find((p) => p.id === idA)?.maPhong || '';
      const pB = phongList.find((p) => p.id === idB)?.maPhong || '';
      return pA.localeCompare(pB, 'vi', { numeric: true });
    });

    // 2. Quét trước toàn bộ kỳ sót & kỳ chưa đóng đủ tiền
    const missingAlerts: Array<{
      phongId: number;
      maPhong: string;
      tenNguoiThue: string;
      thang: number;
      nam: number;
      payDay: number;
    }> = [];

    const roomMetaList = sortedRoomIds.map((pid) => {
      const room = phongList.find((p) => p.id === pid);
      const hd = contractByRoom.get(pid);
      const roomInvoices = sortedInvoices.filter(
        (inv) => inv.phongId === pid && inv.trangThai !== TrangThaiHoaDon.DA_HUY
      );
      const maPhong = room?.maPhong || hd?.maPhong || roomInvoices[0]?.maPhong || `#${pid}`;
      const tenKhu = room?.tenKhu || '';
      const tenNguoiThue = hd?.tenNguoiDaiDien || roomInvoices[0]?.tenNguoiThue || '—';
      const payDay = Math.min(28, Math.max(1, hd?.ngayThanhToanHangThang || 5));

      const hdStart = hd?.ngayBatDau ? dayjs(hd.ngayBatDau) : null;
      const startYmNum = hdStart && hdStart.isValid() ? hdStart.year() * 12 + (hdStart.month() + 1) : curYmNum;
      const isContractActive = Boolean(
        hd &&
          (hd.trangThai === TrangThaiHopDong.DANG_HIEU_LUC || hd.trangThai === TrangThaiHopDong.SAP_HET_HAN)
      );

      if (!isTenant && isContractActive) {
        const floorYm = Math.max(startYmNum, curYmNum - 5);
        const ceilYm = curDay >= payDay ? curYmNum : curYmNum - 1;
        for (let ym = floorYm; ym <= ceilYm; ym++) {
          const y = Math.floor((ym - 1) / 12);
          const m = ((ym - 1) % 12) + 1;
          const exists = roomInvoices.some((inv) => inv.thang === m && inv.nam === y);
          if (!exists) {
            missingAlerts.push({ phongId: pid, maPhong, tenNguoiThue, thang: m, nam: y, payDay });
          }
        }
      }

      return {
        pid,
        roomInvoices,
        maPhong,
        tenKhu,
        tenNguoiThue,
        payDay,
        startYmNum,
        isContractActive,
      };
    });

    const unpaidAlerts = sortedInvoices.filter(
      (inv) =>
        inv.trangThai !== TrangThaiHoaDon.DA_HUY &&
        (inv.conLai || 0) > 0 &&
        (inv.trangThai === TrangThaiHoaDon.QUA_HAN ||
          inv.trangThai === TrangThaiHoaDon.THANH_TOAN_MOT_PHAN ||
          inv.trangThai === TrangThaiHoaDon.CHUA_THANH_TOAN)
    );

    // 3. Tạo trục cột các kỳ tháng cho Ma trận
    const periods: Array<{ thang: number; nam: number; key: string; shortLabel: string }> = [];
    if (matrixRange === '3M') {
      const periodMap = new Map<string, { thang: number; nam: number }>();
      for (let offset = 2; offset >= 0; offset--) {
        const d = now.subtract(offset, 'month');
        const m = d.month() + 1;
        const y = d.year();
        periodMap.set(toPeriodKey(y, m), { thang: m, nam: y });
      }
      for (const mAlert of missingAlerts) {
        periodMap.set(toPeriodKey(mAlert.nam, mAlert.thang), { thang: mAlert.thang, nam: mAlert.nam });
      }
      for (const uInv of unpaidAlerts) {
        if (uInv.nam * 12 + uInv.thang >= curYmNum - 11) {
          periodMap.set(toPeriodKey(uInv.nam, uInv.thang), { thang: uInv.thang, nam: uInv.nam });
        }
      }
      const sortedPeriods = Array.from(periodMap.values()).sort(
        (a, b) => a.nam - b.nam || a.thang - b.thang
      );
      for (const sp of sortedPeriods) {
        periods.push({
          thang: sp.thang,
          nam: sp.nam,
          key: toPeriodKey(sp.nam, sp.thang),
          shortLabel: `T${String(sp.thang).padStart(2, '0')}/${String(sp.nam).slice(-2)}`,
        });
      }
    } else if (matrixRange === '6M') {
      for (let offset = 5; offset >= 0; offset--) {
        const d = now.subtract(offset, 'month');
        const m = d.month() + 1;
        const y = d.year();
        periods.push({
          thang: m,
          nam: y,
          key: toPeriodKey(y, m),
          shortLabel: `T${String(m).padStart(2, '0')}/${String(y).slice(-2)}`,
        });
      }
    } else {
      for (let m = 1; m <= 12; m++) {
        periods.push({
          thang: m,
          nam: matrixYear,
          key: toPeriodKey(matrixYear, m),
          shortLabel: `T${String(m).padStart(2, '0')}`,
        });
      }
    }

    type CellState =
      | { kind: 'PAID'; invoice: HoaDonItem }
      | { kind: 'PARTIAL'; invoice: HoaDonItem; missingUtility: boolean }
      | { kind: 'UNPAID'; invoice: HoaDonItem; missingUtility: boolean }
      | { kind: 'OVERDUE'; invoice: HoaDonItem; missingUtility: boolean; overdueDays: number }
      | { kind: 'MISSING'; thang: number; nam: number; payDay: number }
      | { kind: 'PENDING_DAY'; thang: number; nam: number; payDay: number }
      | { kind: 'NA' };

    const rows: Array<{
      phongId: number;
      maPhong: string;
      tenKhu: string;
      tenNguoiThue: string;
      payDay: number;
      cells: Record<string, CellState>;
      paidCount: number;
      expectedCount: number;
      missingCount: number;
      unpaidCount: number;
      totalDebt: number;
    }> = [];

    for (const meta of roomMetaList) {
      const cells: Record<string, CellState> = {};
      let paidCount = 0;
      let expectedCount = 0;
      let missingCount = 0;
      let unpaidCount = 0;
      let totalDebt = 0;

      for (const p of periods) {
        const inv = meta.roomInvoices.find((i) => i.thang === p.thang && i.nam === p.nam);
        const ymNum = p.nam * 12 + p.thang;
        if (inv) {
          expectedCount++;
          const missingUtility = inv.tienDien === 0 || inv.tienNuoc === 0;
          const overdueDays = getOverdueDays(inv);
          if (inv.trangThai === TrangThaiHoaDon.DA_THANH_TOAN || (inv.conLai || 0) <= 0) {
            paidCount++;
            cells[p.key] = { kind: 'PAID', invoice: inv };
          } else if (overdueDays > 0 || inv.trangThai === TrangThaiHoaDon.QUA_HAN) {
            unpaidCount++;
            totalDebt += inv.conLai || 0;
            cells[p.key] = { kind: 'OVERDUE', invoice: inv, missingUtility, overdueDays };
          } else if (inv.trangThai === TrangThaiHoaDon.THANH_TOAN_MOT_PHAN) {
            unpaidCount++;
            totalDebt += inv.conLai || 0;
            cells[p.key] = { kind: 'PARTIAL', invoice: inv, missingUtility };
          } else {
            unpaidCount++;
            totalDebt += inv.conLai || 0;
            cells[p.key] = { kind: 'UNPAID', invoice: inv, missingUtility };
          }
        } else if (meta.isContractActive && ymNum >= meta.startYmNum && ymNum <= curYmNum) {
          if (ymNum === curYmNum && curDay < meta.payDay) {
            cells[p.key] = { kind: 'PENDING_DAY', thang: p.thang, nam: p.nam, payDay: meta.payDay };
          } else {
            expectedCount++;
            missingCount++;
            cells[p.key] = { kind: 'MISSING', thang: p.thang, nam: p.nam, payDay: meta.payDay };
          }
        } else {
          cells[p.key] = { kind: 'NA' };
        }
      }

      rows.push({
        phongId: meta.pid,
        maPhong: meta.maPhong,
        tenKhu: meta.tenKhu,
        tenNguoiThue: meta.tenNguoiThue,
        payDay: meta.payDay,
        cells,
        paidCount,
        expectedCount,
        missingCount,
        unpaidCount,
        totalDebt,
      });
    }

    const filteredRows = rows.filter((r) => {
      if (filterPhongId !== 'ALL' && r.phongId !== filterPhongId) return false;
      if (
        searchText.trim() &&
        !matchesSearch(searchText, r.maPhong, r.tenNguoiThue, r.tenKhu)
      ) {
        return false;
      }
      if (filterTrangThai === 'CAN_THU') {
        return r.unpaidCount > 0 || r.missingCount > 0;
      }
      return true;
    });

    return {
      periods,
      rows: filteredRows,
      missingAlerts,
      unpaidAlerts,
    };
  }, [hopDongList, phongList, sortedInvoices, matrixRange, matrixYear, filterPhongId, searchText, filterTrangThai, isTenant]);

  const invoiceSuggestions = useMemo(
    () =>
      sortedInvoices.map((inv) => ({
        value: inv.tenNguoiThue || inv.maHoaDon,
        label: `${inv.maHoaDon} — ${inv.tenNguoiThue}`,
        subLabel: `Kỳ ${inv.thang}/${inv.nam} • ${(inv.lichSuThanhToan || []).map((tt) => tt.nguoiXacNhan).filter(Boolean).join(', ')}`.replace(/ • $/, ''),
        tag: inv.maPhong,
        searchText: `${inv.maPhong} T${inv.thang}/${inv.nam}`,
      })),
    [sortedInvoices]
  );

  const filteredData = useMemo(() => {
    return sortedInvoices.filter((inv) => {
      if (filterPhongId !== 'ALL' && inv.phongId !== filterPhongId) {
        return false;
      }
      if (filterPeriod !== 'ALL' && toPeriodKey(inv.nam, inv.thang) !== filterPeriod) {
        return false;
      }
      const collectors = (inv.lichSuThanhToan || [])
        .map((tt) => tt.nguoiXacNhan)
        .filter(Boolean)
        .join(' ');
      const matchSearch = matchesSearch(
        searchText,
        inv.maHoaDon,
        inv.maPhong,
        inv.tenNguoiThue,
        collectors,
        `T${inv.thang}/${inv.nam}`
      );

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
      render: (_: any, r: HoaDonItem) => {
        const overdueDays = getOverdueDays(r);
        return (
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
              {overdueDays > 0 && (
                <span style={{ color: '#dc2626', fontWeight: 700 }}>
                  {' '}• Quá hạn {overdueDays} ngày
                </span>
              )}
            </div>
          </div>
        );
      },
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
        const confirmedPayments = getConfirmedPaymentsChrono(r);
        const pendingCount =
          r.soPhieuChoDuyet ||
          payments.filter((tt) => tt.trangThai === 'CHO_XAC_NHAN').length;
        const rejectedCount = payments.filter((tt) => tt.trangThai === 'TU_CHOI').length;

        const maxDot = r.soDotToiDa || MAX_PAYMENT_INSTALLMENTS;
        const historyPopover = (
          <Popover
            title={`Thanh toán Tháng ${r.thang}/${r.nam} (${confirmedPayments.length}/${maxDot} đợt)`}
            trigger="click"
            content={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 250, maxWidth: 330 }}>
                {confirmedPayments.map((tt, idx) => {
                  const methodMeta = getShortPaymentMethod(tt);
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
                        <span>
                          <strong>Đợt {idx + 1}/{maxDot}:</strong>{' '}
                          <strong style={{ color: '#059669' }}>{fmtVnd(tt.soTien)}</strong>
                        </span>
                        <Tag color={methodMeta.color} style={{ margin: 0, fontSize: 11 }}>
                          {methodMeta.label}
                        </Tag>
                      </div>
                      <div style={{ color: '#64748b', marginTop: 2 }}>
                        {formatDateTimeVN(tt.ngayThanhToan)} • {tt.kenhThanhToan === 'VNPAY' ? 'VNPay' : tt.nguoiXacNhan || 'Quản lý'}
                      </div>
                      {tt.anhBienLai && (
                        <div style={{ marginTop: 4 }}>
                          <Image src={tt.anhBienLai} width={56} height={56} style={{ objectFit: 'cover', borderRadius: 6 }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            }
          >
            <Tag color="blue" style={{ margin: 0, fontSize: 11, cursor: 'pointer' }}>
              {r.conLai <= 0 && confirmedPayments.length === 1
                ? 'Đủ 1 đợt'
                : `Đợt ${confirmedPayments.length}/${maxDot}`}
            </Tag>
          </Popover>
        );

        if (confirmedPayments.length === 0) {
          return (
            <div style={{ fontSize: 12, lineHeight: 1.5 }}>
              {pendingCount > 0 ? (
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
              ) : rejectedCount > 0 ? (
                <Tag color="error" style={{ margin: 0 }}>
                  Biên lai bị từ chối ({rejectedCount})
                </Tag>
              ) : (
                <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Chưa thu tiền</span>
              )}
            </div>
          );
        }

        const latest = confirmedPayments[confirmedPayments.length - 1];
        const latestMethod = getShortPaymentMethod(latest);
        return (
          <div style={{ fontSize: 12, lineHeight: 1.45, minWidth: 195 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <strong style={{ color: '#059669', whiteSpace: 'nowrap' }}>
                +{fmtVnd(latest.soTien)}
              </strong>
              <Tag
                color={latestMethod.color}
                style={{ margin: 0, fontSize: 11, lineHeight: '16px', padding: '0 5px' }}
              >
                {latestMethod.label}
              </Tag>
              {confirmedPayments.length > 1 && historyPopover}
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
              <strong>{latest.kenhThanhToan === 'VNPAY' ? 'VNPay' : latest.nguoiXacNhan || 'Quản lý / Nhân viên'}</strong>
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
      render: (_: TrangThaiHoaDon, record: HoaDonItem) => getStatusTag(record),
    },
    {
      title: 'Thao tác',
      key: 'action',
      fixed: 'right' as const,
      render: (_: any, record: HoaDonItem) => {
        const canUpdateUtility =
          !isTenant &&
          record.trangThai !== TrangThaiHoaDon.DA_HUY &&
          (record.daThanhToan || 0) === 0 &&
          (record.soPhieuChoDuyet || 0) === 0 &&
          (record.tienDien === 0 || record.tienNuoc === 0);
        const hasRecordedPendingMeter =
          canUpdateUtility &&
          chiSoList.some(
            (c) =>
              c.phongId === record.phongId &&
              c.thang === record.thang &&
              c.nam === record.nam &&
              !c.hoaDonId &&
              ((c.loai === LoaiDienNuoc.DIEN && record.tienDien === 0) ||
                (c.loai === LoaiDienNuoc.NUOC && record.tienNuoc === 0))
          );

        const moreMenuItems: MenuProps['items'] = [];
        if (canUpdateUtility) {
          moreMenuItems.push({
            key: 'utility',
            icon: <ThunderboltOutlined style={{ color: hasRecordedPendingMeter ? '#d97706' : '#2563eb' }} />,
            label: hasRecordedPendingMeter ? 'Đồng bộ Đ/N đã chốt' : 'Cập nhật Đ/N kỳ này',
            onClick: () => handleOpenUpdateUtility(record),
          });
        }
        if (!isTenant && record.conLai > 0 && record.trangThai !== TrangThaiHoaDon.DA_HUY) {
          moreMenuItems.push({
            key: 'remind',
            icon: <BellOutlined style={{ color: '#ea580c' }} />,
            label: remindingInvoiceId === record.id ? 'Đang gửi nhắc nợ...' : 'Gửi nhắc nợ (Chuông & Gmail)',
            onClick: () => handleQuickRemindDebt(record),
          });
        }
        moreMenuItems.push({
          key: 'detail',
          icon: <EyeOutlined style={{ color: '#0f172a' }} />,
          label: 'Xem chi tiết / In phiếu A4',
          onClick: () => {
            setSelectedInvoice(record);
            setIsDetailModalOpen(true);
          },
        });

        const hasUnpaidPrimary = record.conLai > 0 && record.trangThai !== TrangThaiHoaDon.DA_HUY;

        return (
          <Space size={6}>
            {hasUnpaidPrimary ? (
              <>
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
                {isTenant ? (
                  <Tooltip title="Xem chi tiết / In A4">
                    <Button
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => {
                        setSelectedInvoice(record);
                        setIsDetailModalOpen(true);
                      }}
                    />
                  </Tooltip>
                ) : (
                  <Dropdown menu={{ items: moreMenuItems }} trigger={['click']} placement="bottomRight">
                    <Badge dot={hasRecordedPendingMeter} offset={[-2, 2]}>
                      <Button size="small" icon={<MoreOutlined />} loading={remindingInvoiceId === record.id} />
                    </Badge>
                  </Dropdown>
                )}
              </>
            ) : (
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
            )}
          </Space>
        );
      },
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

      {/* Cảnh báo tức thì các kỳ SÓT chưa lập hóa đơn hoặc CHƯA ĐÓNG TIỀN */}
      {!isTenant && (monthlyAudit.missingAlerts.length > 0 || monthlyAudit.unpaidAlerts.length > 0) && (
        <Alert
          type="error"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 16, borderRadius: 10, borderColor: '#fca5a5', background: '#fef2f2' }}
          message={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ color: '#991b1b', fontWeight: 700 }}>
                Cảnh báo thu tiền:{' '}
                {monthlyAudit.missingAlerts.length > 0 && `${monthlyAudit.missingAlerts.length} kỳ bị sót chưa lập hóa đơn`}
                {monthlyAudit.missingAlerts.length > 0 && monthlyAudit.unpaidAlerts.length > 0 && ' • '}
                {monthlyAudit.unpaidAlerts.length > 0 && `${monthlyAudit.unpaidAlerts.length} hóa đơn chưa đóng đủ tiền`}
              </span>
              {viewMode !== 'MATRIX' && (
                <Button size="small" danger type="primary" onClick={() => setViewMode('MATRIX')}>
                  Mở Ma trận kiểm soát tháng
                </Button>
              )}
            </div>
          }
          description={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              {monthlyAudit.missingAlerts.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <strong style={{ color: '#991b1b', fontSize: 12 }}>🚨 Sót tháng chưa lập:</strong>
                  {monthlyAudit.missingAlerts.map((m) => (
                    <Tag
                      key={`${m.phongId}-${m.nam}-${m.thang}`}
                      color="red"
                      style={{ margin: 0, cursor: isManagerOrAdmin ? 'pointer' : 'default', fontWeight: 600 }}
                      onClick={() => {
                        if (isManagerOrAdmin) {
                          handleOpenCreate(m.phongId, m.thang, m.nam);
                        }
                      }}
                    >
                      Phòng {m.maPhong} • T{String(m.thang).padStart(2, '0')}/{m.nam}
                      {isManagerOrAdmin ? ' (+ Lập ngay)' : ''}
                    </Tag>
                  ))}
                </div>
              )}
              {monthlyAudit.unpaidAlerts.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <strong style={{ color: '#9a3412', fontSize: 12 }}>💸 Chưa đóng đủ tiền:</strong>
                  {monthlyAudit.unpaidAlerts.slice(0, 6).map((inv) => {
                    const od = getOverdueDays(inv);
                    return (
                      <Tag
                        key={inv.id}
                        color={od > 0 || inv.trangThai === TrangThaiHoaDon.QUA_HAN ? 'red' : 'orange'}
                        style={{ margin: 0, cursor: 'pointer', fontWeight: 600 }}
                        onClick={() => handleOpenPay(inv)}
                      >
                        {inv.maPhong} (T{String(inv.thang).padStart(2, '0')}/{inv.nam}
                        {od > 0 ? ` • Quá hạn ${od} ngày` : ''} • Nợ {fmtVnd(inv.conLai)})
                      </Tag>
                    );
                  })}
                  {monthlyAudit.unpaidAlerts.length > 6 && (
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      và {monthlyAudit.unpaidAlerts.length - 6} hóa đơn khác...
                    </Text>
                  )}
                </div>
              )}
            </div>
          }
        />
      )}

      {isTenant && monthlyAudit.unpaidAlerts.length > 0 && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 16, borderRadius: 10 }}
          message={
            <strong>
              Bạn có {monthlyAudit.unpaidAlerts.length} kỳ hóa đơn chưa hoàn tất thanh toán (Tổng còn nợ:{' '}
              {fmtVnd(monthlyAudit.unpaidAlerts.reduce((s, i) => s + (i.conLai || 0), 0))})
            </strong>
          }
          description={
            <Space wrap size={6} style={{ marginTop: 4 }}>
              {monthlyAudit.unpaidAlerts.map((inv) => {
                const od = getOverdueDays(inv);
                return (
                  <Button
                    key={inv.id}
                    size="small"
                    type="primary"
                    danger={od > 0 || inv.trangThai === TrangThaiHoaDon.QUA_HAN}
                    onClick={() => handleOpenPay(inv)}
                  >
                    Đóng ngay T{String(inv.thang).padStart(2, '0')}/{inv.nam}
                    {od > 0 ? ` (Quá hạn ${od} ngày)` : ''} • {fmtVnd(inv.conLai)}
                  </Button>
                );
              })}
            </Space>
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
              : 'Theo dõi tình trạng đóng tiền từng phòng theo từng tháng, cảnh báo sót kỳ & đối soát chuyển khoản thực tế'}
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
                onClick={() => handleOpenCreate()}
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
        {!isTenant && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 14,
              paddingBottom: 12,
              borderBottom: '1px solid #f1f5f9',
            }}
          >
            <Segmented
              value={viewMode}
              onChange={(val) => setViewMode(val as 'MATRIX' | 'LIST')}
              options={[
                {
                  value: 'MATRIX',
                  icon: <AppstoreOutlined />,
                  label: 'Ma trận Phòng × Tháng (Chống sót kỳ)',
                },
                {
                  value: 'LIST',
                  icon: <UnorderedListOutlined />,
                  label: `Danh sách hóa đơn (${filteredData.length})`,
                },
              ]}
            />
            {viewMode === 'MATRIX' && (
              <Space wrap size={8}>
                <Segmented
                  size="small"
                  value={matrixRange}
                  onChange={(v) => setMatrixRange(v as '3M' | '6M' | 'YEAR')}
                  options={[
                    { value: '3M', label: '3 tháng + kỳ nợ' },
                    { value: '6M', label: '6 tháng' },
                    { value: 'YEAR', label: 'Cả năm' },
                  ]}
                />
                {matrixRange === 'YEAR' && (
                  <Select
                    size="small"
                    style={{ width: 92 }}
                    value={matrixYear}
                    onChange={(y) => setMatrixYear(y)}
                    options={[2025, 2026, 2027].map((y) => ({ value: y, label: `Năm ${y}` }))}
                  />
                )}
              </Space>
            )}
          </div>
        )}

        <Row gutter={[12, 12]}>
          <Col xs={24} md={isTenant ? 10 : 8}>
            <SearchSuggestInput
              placeholder={
                viewMode === 'MATRIX'
                  ? 'Tìm phòng, khách đại diện...'
                  : 'Tìm mã HĐ, phòng, khách thuê, người thu...'
              }
              value={searchText}
              onChange={setSearchText}
              suggestions={invoiceSuggestions}
            />
          </Col>
          {viewMode === 'LIST' && (
            <Col xs={12} md={isTenant ? 7 : 5}>
              <Select
                style={{ width: '100%' }}
                value={filterPeriod}
                onChange={(val) => setFilterPeriod(val)}
                options={[{ value: 'ALL', label: 'Tất cả kỳ tháng' }, ...periodOptions]}
              />
            </Col>
          )}
          {!isTenant && (
            <Col xs={12} md={viewMode === 'MATRIX' ? 8 : 5}>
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
          <Col xs={24} md={isTenant ? 7 : viewMode === 'MATRIX' ? 8 : 6}>
            <Select
              style={{ width: '100%' }}
              value={filterTrangThai}
              onChange={(val) => setFilterTrangThai(val)}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'CAN_THU', label: 'Còn nợ / Sót kỳ (Cần xử lý)' },
                ...(viewMode === 'LIST'
                  ? [
                      { value: TrangThaiHoaDon.DA_THANH_TOAN, label: 'Đã thanh toán' },
                      { value: TrangThaiHoaDon.THANH_TOAN_MOT_PHAN, label: 'Thanh toán 1 phần' },
                      { value: TrangThaiHoaDon.CHUA_THANH_TOAN, label: 'Chưa thanh toán' },
                      { value: TrangThaiHoaDon.QUA_HAN, label: 'Quá hạn' },
                    ]
                  : []),
              ]}
            />
          </Col>
        </Row>
      </Card>

      {!isTenant && viewMode === 'MATRIX' ? (
        <Card style={{ borderRadius: 12 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 14,
            }}
          >
            <Space wrap size={6}>
              <Tag color="success">✓ Đã đóng đủ</Tag>
              <Tag color="gold">◐ Đóng 1 phần</Tag>
              <Tag color="orange">○ Chưa đóng</Tag>
              <Tag color="red">! Quá hạn</Tag>
              <Tag color="magenta">🚨 Sót chưa lập HĐ</Tag>
              <Tag color="default">⏳ Chưa tới ngày đóng</Tag>
            </Space>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Bấm trực tiếp vào từng ô tháng để lập hóa đơn bù, cập nhật Đ/N, thu tiền hoặc xem phiếu chi tiết.
            </Text>
          </div>

          <Table
            rowKey="phongId"
            size="small"
            bordered
            pagination={false}
            scroll={{ x: 'max-content' }}
            dataSource={monthlyAudit.rows}
            columns={[
              {
                title: 'Phòng / Khách đại diện',
                key: 'roomInfo',
                fixed: 'left' as const,
                width: 190,
                render: (_: any, r: (typeof monthlyAudit.rows)[number]) => (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Tag color="blue" style={{ margin: 0, fontWeight: 700 }}>
                        {r.maPhong}
                      </Tag>
                      <span style={{ fontSize: 11, color: '#64748b' }}>Hạn ngày {r.payDay}</span>
                    </div>
                    <div style={{ fontSize: 12, color: '#0f172a', fontWeight: 600, marginTop: 3 }}>
                      {r.tenNguoiThue}
                    </div>
                  </div>
                ),
              },
              ...monthlyAudit.periods.map((p) => ({
                title: <div style={{ textAlign: 'center', fontWeight: 700 }}>{p.shortLabel}</div>,
                key: p.key,
                width: monthlyAudit.periods.length <= 4 ? undefined : 118,
                align: 'center' as const,
                render: (_: any, r: (typeof monthlyAudit.rows)[number]) => {
                  const cell = r.cells[p.key];
                  if (!cell || cell.kind === 'NA') {
                    return <span style={{ color: '#cbd5e1', fontSize: 13 }}>—</span>;
                  }
                  if (cell.kind === 'PENDING_DAY') {
                    return (
                      <Tooltip title={`Hợp đồng thu tiền vào ngày ${cell.payDay}/${cell.thang}/${cell.nam} (chưa tới hạn)`}>
                        <Tag color="default" style={{ margin: 0, fontSize: 11 }}>
                          ⏳ Ngày {cell.payDay}
                        </Tag>
                      </Tooltip>
                    );
                  }
                  if (cell.kind === 'MISSING') {
                    return (
                      <Tooltip
                        title={`Đã qua ngày ${cell.payDay}/${cell.thang}/${cell.nam} nhưng chưa lập hóa đơn! Bấm để lập ngay`}
                      >
                        <Button
                          size="small"
                          danger
                          type="dashed"
                          onClick={() => {
                            if (isManagerOrAdmin) {
                              handleOpenCreate(r.phongId, cell.thang, cell.nam);
                            } else {
                              message.warning(`Phòng ${r.maPhong} bị sót hóa đơn tháng ${cell.thang}/${cell.nam}.`);
                            }
                          }}
                          style={{ fontSize: 11, fontWeight: 700, padding: '0 8px' }}
                        >
                          🚨 Sót HĐ
                        </Button>
                      </Tooltip>
                    );
                  }

                  const inv = cell.invoice;
                  if (cell.kind === 'PAID') {
                    return (
                      <Tooltip title={`${inv.maHoaDon} • Đã thu đủ ${fmtVnd(inv.tongTien)} — Bấm xem chi tiết`}>
                        <div
                          onClick={() => {
                            setSelectedInvoice(inv);
                            setIsDetailModalOpen(true);
                          }}
                          style={{
                            cursor: 'pointer',
                            background: '#f0fdf4',
                            border: '1px solid #bbf7d0',
                            borderRadius: 6,
                            padding: '3px 6px',
                          }}
                        >
                          <div style={{ color: '#15803d', fontWeight: 700, fontSize: 11 }}>✓ Đã đóng</div>
                          <div style={{ color: '#166534', fontSize: 11 }}>{fmtVnd(inv.tongTien)}</div>
                        </div>
                      </Tooltip>
                    );
                  }

                  const isOverdue = cell.kind === 'OVERDUE';
                  const isPartial = cell.kind === 'PARTIAL';
                  const overdueText =
                    isOverdue && cell.overdueDays > 0
                      ? `! Quá hạn ${cell.overdueDays} ngày`
                      : '! Quá hạn';
                  const boxStyle = isOverdue
                    ? { background: '#fef2f2', border: '1px solid #fca5a5', titleColor: '#b91c1c', label: overdueText }
                    : isPartial
                      ? { background: '#fefce8', border: '1px solid #fde047', titleColor: '#a16207', label: '◐ Đóng 1 phần' }
                      : { background: '#fff7ed', border: '1px solid #fdba74', titleColor: '#c2410c', label: '○ Chưa đóng' };

                  return (
                    <div
                      style={{
                        background: boxStyle.background,
                        border: boxStyle.border,
                        borderRadius: 6,
                        padding: '3px 6px',
                      }}
                    >
                      <Tooltip title={`${inv.maHoaDon} • Còn nợ ${fmtVnd(inv.conLai)} — Bấm để thu tiền`}>
                        <div
                          onClick={() => handleOpenPay(inv)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div style={{ color: boxStyle.titleColor, fontWeight: 700, fontSize: 11 }}>
                            {boxStyle.label}
                          </div>
                          <div style={{ color: '#0f172a', fontWeight: 600, fontSize: 11 }}>
                            Nợ {fmtVnd(inv.conLai)}
                          </div>
                        </div>
                      </Tooltip>
                      {cell.missingUtility && (inv.daThanhToan || 0) === 0 && (
                        <Tooltip title="Hóa đơn chưa chốt đủ điện nước — Bấm để cập nhật">
                          <Button
                            type="link"
                            size="small"
                            onClick={() => handleOpenUpdateUtility(inv)}
                            style={{ padding: 0, height: 16, fontSize: 10, color: '#1d4ed8' }}
                          >
                            ⚡ Chưa Đ/N
                          </Button>
                        </Tooltip>
                      )}
                    </div>
                  );
                },
              })),
              {
                title: 'Tổng kết',
                key: 'summary',
                fixed: 'right' as const,
                width: 155,
                render: (_: any, r: (typeof monthlyAudit.rows)[number]) => (
                  <div style={{ fontSize: 12, lineHeight: 1.55 }}>
                    <div>
                      Đóng đủ:{' '}
                      <strong style={{ color: '#15803d' }}>
                        {r.paidCount}/{r.expectedCount} kỳ
                      </strong>
                    </div>
                    {r.missingCount > 0 && (
                      <div style={{ color: '#be123c', fontWeight: 700 }}>
                        🚨 Sót {r.missingCount} tháng
                      </div>
                    )}
                    {r.totalDebt > 0 ? (
                      <div style={{ color: '#dc2626', fontWeight: 700 }}>
                        Nợ: {fmtVnd(r.totalDebt)}
                      </div>
                    ) : (
                      r.missingCount === 0 && (
                        <div style={{ color: '#059669', fontSize: 11 }}>Không còn nợ</div>
                      )
                    )}
                  </div>
                ),
              },
            ]}
          />
        </Card>
      ) : (
        <Card style={{ borderRadius: 12 }}>
          <Table
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            size="small"
            pagination={{
              defaultPageSize: 5,
              showSizeChanger: true,
              pageSizeOptions: ['5', '8', '10', '20'],
              showTotal: (total) => `Tổng ${total} hóa đơn`,
            }}
            scroll={{ x: 'max-content' }}
          />
        </Card>
      )}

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
                  onChange={(val) => {
                    setSelectedCreatePhongId(val);
                    syncCreateUtilityFields(val, selectedCreateThang, selectedCreateNam);
                  }}
                  options={phongList.filter((p) => p.trangThai === 'DANG_THUE').map((p) => ({
                    value: p.id,
                    label: `Phòng ${p.maPhong} - ${new Intl.NumberFormat('vi-VN').format(p.giaThue)} đ/tháng`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Tháng" name="thang" rules={[{ required: true }]}>
                <InputNumber
                  min={1}
                  max={12}
                  style={{ width: '100%' }}
                  onChange={(val) => {
                    if (typeof val === 'number' && val >= 1 && val <= 12) {
                      setSelectedCreateThang(val);
                      syncCreateUtilityFields(selectedCreatePhongId, val, selectedCreateNam);
                    }
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Năm" name="nam" rules={[{ required: true }]}>
                <InputNumber
                  min={2020}
                  max={2030}
                  style={{ width: '100%' }}
                  onChange={(val) => {
                    if (typeof val === 'number' && val >= 2020 && val <= 2030) {
                      setSelectedCreateNam(val);
                      syncCreateUtilityFields(selectedCreatePhongId, selectedCreateThang, val);
                    }
                  }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" style={{ fontSize: 13, color: '#2563eb' }}>
            ⚡ Điện & Nước tiêu thụ trong tháng ({selectedCreateThang}/{selectedCreateNam})
          </Divider>

          <Row gutter={12} style={{ marginBottom: 14 }}>
            <Col span={12}>
              <div
                style={{
                  background: createDienInfo.current ? '#f0fdf4' : '#f8fafc',
                  border: `1px solid ${createDienInfo.current ? '#bbf7d0' : '#e2e8f0'}`,
                  borderRadius: 8,
                  padding: '8px 12px',
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <strong style={{ color: '#0f172a' }}>⚡ Đồng hồ Điện</strong>
                  {createDienInfo.current ? (
                    <Tag color="success" style={{ margin: 0, fontSize: 11 }}>Đã chốt kỳ {selectedCreateThang}/{selectedCreateNam}</Tag>
                  ) : (
                    <Tag style={{ margin: 0, fontSize: 11 }}>Chưa ghi kỳ này</Tag>
                  )}
                </div>
                <div style={{ color: '#475569' }}>
                  Chỉ số cũ: <strong>{createDienInfo.chiSoCu}</strong> kWh
                  {createDienInfo.current ? (
                    <> → Mới: <strong>{createDienInfo.chiSoMoi}</strong> kWh</>
                  ) : (
                    <> • Kỳ này mặc định <strong>0 kWh</strong></>
                  )}
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div
                style={{
                  background: createNuocInfo.current ? '#f0fdf4' : '#f8fafc',
                  border: `1px solid ${createNuocInfo.current ? '#bbf7d0' : '#e2e8f0'}`,
                  borderRadius: 8,
                  padding: '8px 12px',
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <strong style={{ color: '#0f172a' }}>💧 Đồng hồ Nước</strong>
                  {createNuocInfo.current ? (
                    <Tag color="success" style={{ margin: 0, fontSize: 11 }}>Đã chốt kỳ {selectedCreateThang}/{selectedCreateNam}</Tag>
                  ) : (
                    <Tag style={{ margin: 0, fontSize: 11 }}>Chưa ghi kỳ này</Tag>
                  )}
                </div>
                <div style={{ color: '#475569' }}>
                  Chỉ số cũ: <strong>{createNuocInfo.chiSoCu}</strong> m³
                  {createNuocInfo.current ? (
                    <> → Mới: <strong>{createNuocInfo.chiSoMoi}</strong> m³</>
                  ) : (
                    <> • Kỳ này mặc định <strong>0 m³</strong></>
                  )}
                </div>
              </div>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Số điện tiêu thụ (kWh)"
                name="soKwhDien"
                rules={[{ required: true }]}
                extra={
                  createDienInfo.current
                    ? 'Tự động lấy từ bảng Ghi chỉ số điện nước đã chốt'
                    : 'Chưa chốt chỉ số kỳ này → mặc định 0 (có thể tự nhập)'
                }
              >
                <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createDienInfo.current)} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Đơn giá điện (VNĐ/kWh)" name="donGiaDien">
                <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createDienInfo.current)} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Số nước tiêu thụ (m³)"
                name="soM3Nuoc"
                rules={[{ required: true }]}
                extra={
                  createNuocInfo.current
                    ? 'Tự động lấy từ bảng Ghi chỉ số điện nước đã chốt'
                    : 'Chưa chốt chỉ số kỳ này → mặc định 0 (có thể tự nhập)'
                }
              >
                <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createNuocInfo.current)} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Đơn giá nước (VNĐ/m³)" name="donGiaNuoc">
                <InputNumber min={0} style={{ width: '100%' }} disabled={Boolean(createNuocInfo.current)} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Hạn chót thanh toán"
            name="hanThanhToan"
            rules={[{ required: true, message: 'Vui lòng chọn hạn thanh toán' }]}
            extra="Mặc định lấy đúng ngày đóng tiền hàng tháng theo hợp đồng (có thể chọn ngày quá khứ khi lập bù kỳ cũ)"
          >
            <Input type="date" />
          </Form.Item>

          {carryoverMetersForCreate.length > 0 && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 14 }}
              message={`Tự động cộng dồn ${carryoverMetersForCreate.length} khoản điện/nước kỳ trước chưa tính (+${new Intl.NumberFormat('vi-VN').format(totalCarryoverAmount)} đ)`}
              description={
                <ul style={{ margin: '4px 0 0 16px', padding: 0, fontSize: 12 }}>
                  {carryoverMetersForCreate.map((c) => (
                    <li key={c.id}>
                      <strong>
                        {c.loai === LoaiDienNuoc.DIEN ? '⚡ Điện' : '💧 Nước'} kỳ {c.thang}/{c.nam}
                      </strong>
                      : {c.chiSoCu} → {c.chiSoMoi} ({c.soTieuThu}{' '}
                      {c.loai === LoaiDienNuoc.DIEN ? 'kWh' : 'm³'}) ={' '}
                      <strong>{new Intl.NumberFormat('vi-VN').format(c.thanhTien)} đ</strong>
                    </li>
                  ))}
                </ul>
              }
            />
          )}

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
                <div style={{ marginTop: 4, color: '#dc2626' }}>
                  <strong>Hạn đóng tiền:</strong> {formatDateVN(activeInvoice.hanThanhToan)}
                  {getOverdueDays(activeInvoice) > 0 && (
                    <Tag color="red" style={{ marginLeft: 6, marginRight: 0, fontWeight: 600 }}>
                      Quá hạn {getOverdueDays(activeInvoice)} ngày
                    </Tag>
                  )}
                </div>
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

            {(() => {
              const confirmedPayments = getConfirmedPaymentsChrono(activeInvoice);
              const pendingReceipts = (activeInvoice.lichSuThanhToan || []).filter(
                (tt) => tt.trangThai === 'CHO_XAC_NHAN'
              );
              const rejectedReceipts = (activeInvoice.lichSuThanhToan || []).filter(
                (tt) => tt.trangThai === 'TU_CHOI'
              );
              return (
                <div style={{ marginTop: 18 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 8 }}>
                    🧾 LỊCH SỬ THANH TOÁN — TIỀN PHÒNG THÁNG {activeInvoice.thang}/{activeInvoice.nam}
                  </div>

                  {confirmedPayments.length > 0 ? (
                    <>
                      <div
                        style={{
                          background: '#f0fdf4',
                          border: '1px solid #bbf7d0',
                          borderRadius: 8,
                          padding: '10px 14px',
                          marginBottom: 10,
                          fontSize: 13,
                        }}
                      >
                        <div style={{ color: '#0f172a', marginBottom: 4 }}>
                          <strong>Trả cho:</strong> Tiền phòng &amp; dịch vụ{' '}
                          <strong style={{ color: '#1e3a8a' }}>
                            Tháng {activeInvoice.thang}/{activeInvoice.nam}
                          </strong>{' '}
                          — Phòng <strong>{activeInvoice.maPhong}</strong>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <strong>
                            Tiến độ thanh toán:{' '}
                            <span style={{ color: '#15803d' }}>
                              {confirmedPayments.length >= (activeInvoice.soDotToiDa || 2)
                                ? `Chia làm ${confirmedPayments.length}/${activeInvoice.soDotToiDa || 2} đợt`
                                : activeInvoice.conLai <= 0
                                  ? 'Đóng đủ trong 1 đợt'
                                  : `Đã đóng Đợt ${confirmedPayments.length}/${activeInvoice.soDotToiDa || 2} (Đợt cuối đóng 100% còn lại)`}
                            </span>
                          </strong>
                          {confirmedPayments.map((tt, idx) => {
                            const methodMeta = getShortPaymentMethod(tt);
                            return (
                              <Tag key={tt.id || idx} color={methodMeta.color} style={{ margin: 0, fontSize: 12 }}>
                                Đợt {idx + 1}/{activeInvoice.soDotToiDa || 2}: {fmtVnd(tt.soTien)} ({methodMeta.label})
                              </Tag>
                            );
                          })}
                        </div>
                      </div>

                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Đợt</th>
                            <th style={{ padding: '7px 8px', textAlign: 'left' }}>Kỳ thanh toán</th>
                            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Phương thức</th>
                            <th style={{ padding: '7px 8px', textAlign: 'left' }}>Thời gian</th>
                            <th style={{ padding: '7px 8px', textAlign: 'left' }}>Xác nhận</th>
                            <th style={{ padding: '7px 8px', textAlign: 'right' }}>Số tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          {confirmedPayments.map((tt, idx) => {
                            const methodMeta = getShortPaymentMethod(tt);
                            const verifier =
                              tt.kenhThanhToan === 'VNPAY'
                                ? 'VNPay'
                                : tt.nguoiXacNhan || 'Quản lý / Nhân viên';
                            return (
                              <tr key={tt.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 600, color: '#475569' }}>
                                  Đợt {idx + 1}/{activeInvoice.soDotToiDa || 2}
                                </td>
                                <td style={{ padding: '7px 8px', color: '#0f172a' }}>
                                  Tiền phòng <strong>T{activeInvoice.thang}/{activeInvoice.nam}</strong>
                                </td>
                                <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                                  <Tag color={methodMeta.color} style={{ margin: 0 }}>
                                    {methodMeta.label}
                                  </Tag>
                                </td>
                                <td style={{ padding: '7px 8px', whiteSpace: 'nowrap', color: '#475569' }}>
                                  {formatDateTimeVN(tt.ngayThanhToan)}
                                </td>
                                <td style={{ padding: '7px 8px' }}>
                                  <Space size={6}>
                                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{verifier}</span>
                                    {tt.anhBienLai && (
                                      <Image
                                        src={tt.anhBienLai}
                                        width={28}
                                        height={28}
                                        style={{ objectFit: 'cover', borderRadius: 4, border: '1px solid #e2e8f0' }}
                                      />
                                    )}
                                  </Space>
                                </td>
                                <td
                                  style={{
                                    padding: '7px 8px',
                                    textAlign: 'right',
                                    fontWeight: 700,
                                    color: '#059669',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  +{fmtVnd(tt.soTien)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </>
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
                      Chưa có lần thanh toán thành công nào cho hóa đơn này.
                    </div>
                  )}

                  {(pendingReceipts.length > 0 || rejectedReceipts.length > 0) && (
                    <Alert
                      type={pendingReceipts.length > 0 ? 'warning' : 'error'}
                      showIcon
                      style={{ marginTop: 10, borderRadius: 8 }}
                      message={
                        pendingReceipts.length > 0
                          ? `Có ${pendingReceipts.length} biên lai VietQR đang chờ chủ trọ duyệt`
                          : `Có ${rejectedReceipts.length} biên lai VietQR bị từ chối`
                      }
                      description={
                        <div style={{ fontSize: 12 }}>
                          {pendingReceipts.map((tt, i) => (
                            <div
                              key={tt.id || i}
                              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}
                            >
                              <span>
                                • Chờ duyệt: <strong>{fmtVnd(tt.soTien)}</strong> (VietQR •{' '}
                                {formatDateTimeVN(tt.ngayThanhToan)})
                              </span>
                              {isTenant && tt.id && (
                                <Popconfirm
                                  title="Thu hồi biên lai chờ duyệt này?"
                                  description="Biên lai sẽ bị hủy khỏi hàng chờ để bạn gửi lại ảnh đúng hoặc đổi sang thanh toán VNPay."
                                  okText="Thu hồi"
                                  cancelText="Giữ lại"
                                  onConfirm={() => void handleCancelPendingReceipt(tt.id)}
                                >
                                  <Button size="small" danger loading={cancellingReceiptId === tt.id}>
                                    Thu hồi
                                  </Button>
                                </Popconfirm>
                              )}
                            </div>
                          ))}
                          {rejectedReceipts.map((tt, i) => (
                            <div key={tt.id || i} style={{ color: '#dc2626' }}>
                              • Bị từ chối: <strong>{fmtVnd(tt.soTien)}</strong> (VietQR
                              {tt.lyDoTuChoi ? ` — Lý do: ${tt.lyDoTuChoi}` : ''})
                            </div>
                          ))}
                        </div>
                      }
                    />
                  )}
                </div>
              );
            })()}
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
        {activeInvoice && (() => {
          const payMeta = getInstallmentMeta(activeInvoice, isTenant);
          const minVnpayDot1 = payMeta.minFirstFor(10000);
          const minOtherDot1 = payMeta.minFirstFor(1000);
          const displayVnpayAmount = payMeta.isFinalInstallment ? payMeta.effectiveRemaining : vnpayAmount;
          const displayVietQrAmount = payMeta.isFinalInstallment ? payMeta.effectiveRemaining : vietQrAmount;

          return (
          <div>
            {/* Tóm tắt hóa đơn */}
            <div
              style={{
                background: '#f8fafc',
                padding: '12px 16px',
                borderRadius: 10,
                marginBottom: 14,
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Khách thuê / Phòng:</span>
                <strong>
                  {activeInvoice.tenNguoiThue} (Phòng {activeInvoice.maPhong})
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span>Số tiền còn phải thanh toán:</span>
                <strong style={{ color: '#dc2626', fontSize: 17 }}>{fmtVnd(activeInvoice.conLai)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, marginBottom: 4 }}>
                <span>Kỳ hóa đơn &amp; Hạn thanh toán:</span>
                <span>
                  <strong>Tháng {activeInvoice.thang}/{activeInvoice.nam}</strong> •{' '}
                  {formatDateVN(activeInvoice.hanThanhToan)}
                  {getOverdueDays(activeInvoice) > 0 && (
                    <Tag color="red" style={{ marginLeft: 6, marginRight: 0, fontWeight: 600 }}>
                      Quá hạn {getOverdueDays(activeInvoice)} ngày
                    </Tag>
                  )}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <span>Quy định đợt đóng (tối đa {payMeta.maxDot} đợt):</span>
                {payMeta.isFinalInstallment ? (
                  <Tag color="red" style={{ margin: 0, fontWeight: 600 }}>
                    Đợt {payMeta.maxDot}/{payMeta.maxDot} (Đợt cuối — Bắt buộc đóng đủ 100%)
                  </Tag>
                ) : (
                  <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
                    Đợt 1/{payMeta.maxDot} (Đóng đủ 100% hoặc tối thiểu {MIN_FIRST_INSTALLMENT_PERCENT}% = {fmtVnd(minOtherDot1)})
                  </Tag>
                )}
              </div>
            </div>

            {isTenant && payMeta.pendingList.length > 0 && (
              <Alert
                type="warning"
                showIcon
                style={{ marginBottom: 14, borderRadius: 8 }}
                message={
                  payMeta.isBlockedByPending
                    ? 'Hóa đơn đang có biên lai VietQR chờ Chủ trọ duyệt (đã dùng đủ lượt đợt)'
                    : `Đang có ${payMeta.pendingList.length} biên lai VietQR chờ Chủ trọ duyệt`
                }
                description={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                    <div>
                      {payMeta.isBlockedByPending
                        ? `Bạn đã sử dụng ${Math.min(payMeta.usedSlots, payMeta.maxDot)}/${payMeta.maxDot} đợt thanh toán (gồm biên lai chờ duyệt ${fmtVnd(payMeta.pendingAmount)}). Nếu tải nhầm ảnh hoặc muốn chuyển sang VNPay, hãy bấm Thu hồi biên lai bên dưới.`
                        : `Nếu bạn tải nhầm ảnh biên lai hoặc muốn đổi sang VNPay ngay, bạn có thể thu hồi biên lai đang chờ duyệt bên dưới.`}
                    </div>
                    {payMeta.pendingList.map((tt) => (
                      <div
                        key={tt.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: '#fffbeb',
                          border: '1px solid #fde68a',
                          borderRadius: 6,
                          padding: '6px 10px',
                          fontSize: 12,
                        }}
                      >
                        <span>
                          Biên lai VietQR: <strong>{fmtVnd(tt.soTien)}</strong> ({formatDateTimeVN(tt.ngayThanhToan)})
                        </span>
                        <Popconfirm
                          title="Thu hồi biên lai chờ duyệt này?"
                          description="Thao tác này sẽ hủy biên lai khỏi hàng chờ và giải phóng ngay lượt đợt thanh toán."
                          okText="Thu hồi ngay"
                          cancelText="Đóng"
                          onConfirm={() => void handleCancelPendingReceipt(tt.id)}
                        >
                          <Button size="small" danger loading={cancellingReceiptId === tt.id}>
                            Thu hồi biên lai
                          </Button>
                        </Popconfirm>
                      </div>
                    ))}
                  </div>
                }
              />
            )}

            {!payMeta.isBlockedByPending && payMeta.isFinalInstallment && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 14, borderRadius: 8 }}
                message={`Đợt ${payMeta.maxDot}/${payMeta.maxDot} (Đợt cuối) — Bắt buộc tất toán toàn bộ phần còn nợ`}
                description={`Mỗi hóa đơn chỉ được chia tối đa ${payMeta.maxDot} đợt. Ô số tiền đã được khóa cứng đúng bằng ${fmtVnd(isTenant ? payMeta.effectiveRemaining : activeInvoice.conLai)} để hoàn tất hóa đơn.`}
              />
            )}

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

                        {payMeta.effectiveRemaining < 10000 && !payMeta.isBlockedByPending ? (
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
                                min={payMeta.isFinalInstallment ? payMeta.effectiveRemaining : minVnpayDot1}
                                max={payMeta.effectiveRemaining}
                                step={100000}
                                disabled={payMeta.isFinalInstallment || payMeta.isBlockedByPending}
                                value={displayVnpayAmount}
                                onChange={(v) => setVnpayAmount(Number(v || 0))}
                                formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                              />
                              {!payMeta.isFinalInstallment && !payMeta.isBlockedByPending && (
                                <Space size={8} wrap style={{ marginTop: 8 }}>
                                  {minVnpayDot1 < payMeta.effectiveRemaining && (
                                    <Button
                                      size="small"
                                      onClick={() => setVnpayAmount(minVnpayDot1)}
                                    >
                                      Tối thiểu Đợt 1 ({fmtVnd(minVnpayDot1)})
                                    </Button>
                                  )}
                                  <Button
                                    size="small"
                                    type="primary"
                                    ghost
                                    onClick={() => setVnpayAmount(payMeta.effectiveRemaining)}
                                  >
                                    Đóng đủ 100% ({fmtVnd(payMeta.effectiveRemaining)})
                                  </Button>
                                </Space>
                              )}
                              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                                {payMeta.isFinalInstallment
                                  ? `Đợt ${payMeta.maxDot}/${payMeta.maxDot}: Khóa cứng ${fmtVnd(payMeta.effectiveRemaining)} để tất toán dứt điểm.`
                                  : `Đợt 1/${payMeta.maxDot}: Đóng đủ 100% hoặc tối thiểu ${MIN_FIRST_INSTALLMENT_PERCENT}% tổng hóa đơn (${fmtVnd(minVnpayDot1)}). Phần còn lại sẽ đóng đủ trong Đợt 2/2.`}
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
                                  disabled={!paymentConfig.vnpayConfigured || payMeta.isBlockedByPending}
                                  icon={<CreditCardOutlined />}
                                  onClick={handlePayWithVnpay}
                                >
                                  Thanh toán qua VNPay ({fmtVnd(displayVnpayAmount)})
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
                                    displayVietQrAmount,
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
                                  min={payMeta.isFinalInstallment ? payMeta.effectiveRemaining : minOtherDot1}
                                  max={payMeta.effectiveRemaining}
                                  step={100000}
                                  disabled={payMeta.isFinalInstallment || payMeta.isBlockedByPending}
                                  value={displayVietQrAmount}
                                  onChange={(v) => setVietQrAmount(Number(v || 0))}
                                  formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                />
                                {!payMeta.isFinalInstallment && !payMeta.isBlockedByPending && (
                                  <Space size={6} wrap style={{ marginTop: 6 }}>
                                    {minOtherDot1 < payMeta.effectiveRemaining && (
                                      <Button size="small" onClick={() => setVietQrAmount(minOtherDot1)}>
                                        Tối thiểu 20% ({fmtVnd(minOtherDot1)})
                                      </Button>
                                    )}
                                    <Button
                                      size="small"
                                      type="primary"
                                      ghost
                                      onClick={() => setVietQrAmount(payMeta.effectiveRemaining)}
                                    >
                                      Đóng đủ ({fmtVnd(payMeta.effectiveRemaining)})
                                    </Button>
                                  </Space>
                                )}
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
                                  <Button icon={<UploadOutlined />} block disabled={payMeta.isBlockedByPending}>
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
                              disabled={payMeta.isBlockedByPending}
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
                  label={
                    payMeta.isFinalInstallment
                      ? `Số tiền thu Đợt ${payMeta.maxDot}/${payMeta.maxDot} — Đợt cuối (VNĐ)`
                      : `Số tiền thu Đợt 1/${payMeta.maxDot} (VNĐ)`
                  }
                  name="soTienTra"
                  rules={[
                    { required: true, message: 'Vui lòng nhập số tiền thanh toán' },
                    {
                      validator: (_, val) => {
                        const num = Number(val || 0);
                        if (payMeta.isFinalInstallment) {
                          if (num !== activeInvoice.conLai) {
                            return Promise.reject(
                              new Error(`Đợt cuối bắt buộc thu đủ ${fmtVnd(activeInvoice.conLai)}!`)
                            );
                          }
                          return Promise.resolve();
                        }
                        if (num < activeInvoice.conLai && num < minOtherDot1) {
                          return Promise.reject(
                            new Error(
                              `Đợt 1/${payMeta.maxDot} tối thiểu ${MIN_FIRST_INSTALLMENT_PERCENT}% tổng hóa đơn (${fmtVnd(minOtherDot1)}) hoặc thu đủ ${fmtVnd(activeInvoice.conLai)}!`
                            )
                          );
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                  extra={
                    payMeta.isFinalInstallment ? (
                      <span style={{ color: '#dc2626', fontWeight: 500 }}>
                        Khóa cứng 100% số tiền còn nợ ({fmtVnd(activeInvoice.conLai)}) cho đợt cuối.
                      </span>
                    ) : (
                      <Space size={8} wrap style={{ marginTop: 4 }}>
                        <span>
                          Đóng đủ 100% hoặc tối thiểu {MIN_FIRST_INSTALLMENT_PERCENT}% ({fmtVnd(minOtherDot1)}).
                        </span>
                        {minOtherDot1 < activeInvoice.conLai && (
                          <Button
                            size="small"
                            onClick={() => {
                              payForm.setFieldValue('soTienTra', minOtherDot1);
                              setDirectTransferAmount(minOtherDot1);
                            }}
                          >
                            20% ({fmtVnd(minOtherDot1)})
                          </Button>
                        )}
                        <Button
                          size="small"
                          type="link"
                          style={{ padding: 0 }}
                          onClick={() => {
                            payForm.setFieldValue('soTienTra', activeInvoice.conLai);
                            setDirectTransferAmount(activeInvoice.conLai);
                          }}
                        >
                          Thu đủ 100%
                        </Button>
                      </Space>
                    )
                  }
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={payMeta.isFinalInstallment ? activeInvoice.conLai : minOtherDot1}
                    max={activeInvoice.conLai}
                    step={100000}
                    disabled={payMeta.isFinalInstallment}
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
          );
        })()}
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

      {/* Modal cập nhật chỉ số điện nước vào hóa đơn chưa thanh toán */}
      <Modal
        title={
          utilityTargetInvoice
            ? `Cập nhật Điện & Nước — ${utilityTargetInvoice.maHoaDon} (Phòng ${utilityTargetInvoice.maPhong}, T${utilityTargetInvoice.thang}/${utilityTargetInvoice.nam})`
            : 'Cập nhật Điện & Nước'
        }
        open={Boolean(utilityTargetInvoice)}
        onCancel={() => setUtilityTargetInvoice(null)}
        footer={null}
        width={620}
        destroyOnClose
      >
        {utilityTargetInvoice && targetUtilityDienInfo && targetUtilityNuocInfo && (
          <Form form={utilityForm} layout="vertical" onFinish={handleSubmitUpdateUtility}>
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 14 }}
              message={`Tổng tiền hóa đơn hiện tại: ${new Intl.NumberFormat('vi-VN').format(utilityTargetInvoice.tongTien)} đ`}
              description="Chỉ số mới sẽ được lưu vào sổ Ghi chỉ số điện nước và cộng trực tiếp vào hóa đơn này. (Nếu khách đã thanh toán tiền phòng trước khi cập nhật, điện nước sẽ tự động cộng dồn vào hóa đơn tháng sau.)"
            />

            {/* Khối ĐIỆN */}
            <div
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 12,
                background: utilityTargetInvoice.tienDien > 0 ? '#f0fdf4' : '#ffffff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ color: '#0f172a' }}>⚡ Tiền Điện kỳ {utilityTargetInvoice.thang}/{utilityTargetInvoice.nam}</strong>
                {utilityTargetInvoice.tienDien > 0 ? (
                  <Tag color="success">
                    Đã tính: {new Intl.NumberFormat('vi-VN').format(utilityTargetInvoice.tienDien)} đ
                  </Tag>
                ) : targetUtilityDienInfo.current ? (
                  <Tag color="gold">Đã có chỉ số chốt sẵn — sẵn sàng đồng bộ</Tag>
                ) : (
                  <Tag color="blue">Chỉ số cũ: {targetUtilityDienInfo.chiSoCu} kWh</Tag>
                )}
              </div>

              {utilityTargetInvoice.tienDien > 0 ? (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Hóa đơn đã bao gồm tiền điện kỳ này.
                </Text>
              ) : targetUtilityDienInfo.current ? (
                <div style={{ fontSize: 13, color: '#15803d' }}>
                  Chỉ số <strong>{targetUtilityDienInfo.chiSoCu}</strong> →{' '}
                  <strong>{targetUtilityDienInfo.chiSoMoi}</strong> ({targetUtilityDienInfo.soTieuThu} kWh ×{' '}
                  {new Intl.NumberFormat('vi-VN').format(targetUtilityDienInfo.donGia)} đ) ={' '}
                  <strong>
                    {new Intl.NumberFormat('vi-VN').format(targetUtilityDienInfo.current.thanhTien)} đ
                  </strong>
                </div>
              ) : (
                <Row gutter={12}>
                  <Col span={8}>
                    <Form.Item label="Chỉ số cũ (khóa)">
                      <InputNumber value={targetUtilityDienInfo.chiSoCu} disabled style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item
                      label="Chỉ số mới (kWh)"
                      name="chiSoDienMoi"
                      rules={[
                        {
                          validator: (_, val) => {
                            if (val === undefined || val === null || val === '') return Promise.resolve();
                            if (Number(val) < targetUtilityDienInfo.chiSoCu) {
                              return Promise.reject(
                                new Error(`Phải >= ${targetUtilityDienInfo.chiSoCu}`)
                              );
                            }
                            return Promise.resolve();
                          },
                        },
                      ]}
                    >
                      <InputNumber
                        min={targetUtilityDienInfo.chiSoCu}
                        placeholder={`>= ${targetUtilityDienInfo.chiSoCu}`}
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item label="Đơn giá (đ/kWh)" name="donGiaDien">
                      <InputNumber min={1} step={100} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                </Row>
              )}
            </div>

            {/* Khối NƯỚC */}
            <div
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 16,
                background: utilityTargetInvoice.tienNuoc > 0 ? '#f0fdf4' : '#ffffff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ color: '#0f172a' }}>💧 Tiền Nước kỳ {utilityTargetInvoice.thang}/{utilityTargetInvoice.nam}</strong>
                {utilityTargetInvoice.tienNuoc > 0 ? (
                  <Tag color="success">
                    Đã tính: {new Intl.NumberFormat('vi-VN').format(utilityTargetInvoice.tienNuoc)} đ
                  </Tag>
                ) : targetUtilityNuocInfo.current ? (
                  <Tag color="gold">Đã có chỉ số chốt sẵn — sẵn sàng đồng bộ</Tag>
                ) : (
                  <Tag color="blue">Chỉ số cũ: {targetUtilityNuocInfo.chiSoCu} m³</Tag>
                )}
              </div>

              {utilityTargetInvoice.tienNuoc > 0 ? (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Hóa đơn đã bao gồm tiền nước kỳ này.
                </Text>
              ) : targetUtilityNuocInfo.current ? (
                <div style={{ fontSize: 13, color: '#15803d' }}>
                  Chỉ số <strong>{targetUtilityNuocInfo.chiSoCu}</strong> →{' '}
                  <strong>{targetUtilityNuocInfo.chiSoMoi}</strong> ({targetUtilityNuocInfo.soTieuThu} m³ ×{' '}
                  {new Intl.NumberFormat('vi-VN').format(targetUtilityNuocInfo.donGia)} đ) ={' '}
                  <strong>
                    {new Intl.NumberFormat('vi-VN').format(targetUtilityNuocInfo.current.thanhTien)} đ
                  </strong>
                </div>
              ) : (
                <Row gutter={12}>
                  <Col span={8}>
                    <Form.Item label="Chỉ số cũ (khóa)">
                      <InputNumber value={targetUtilityNuocInfo.chiSoCu} disabled style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item
                      label="Chỉ số mới (m³)"
                      name="chiSoNuocMoi"
                      rules={[
                        {
                          validator: (_, val) => {
                            if (val === undefined || val === null || val === '') return Promise.resolve();
                            if (Number(val) < targetUtilityNuocInfo.chiSoCu) {
                              return Promise.reject(
                                new Error(`Phải >= ${targetUtilityNuocInfo.chiSoCu}`)
                              );
                            }
                            return Promise.resolve();
                          },
                        },
                      ]}
                    >
                      <InputNumber
                        min={targetUtilityNuocInfo.chiSoCu}
                        placeholder={`>= ${targetUtilityNuocInfo.chiSoCu}`}
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item label="Đơn giá (đ/m³)" name="donGiaNuoc">
                      <InputNumber min={1} step={1000} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                </Row>
              )}
            </div>

            <div style={{ textAlign: 'right' }}>
              <Space>
                <Button onClick={() => setUtilityTargetInvoice(null)}>Hủy</Button>
                <Button type="primary" htmlType="submit" loading={utilitySaving} icon={<ThunderboltOutlined />}>
                  Cập nhật vào hóa đơn
                </Button>
              </Space>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );
};
