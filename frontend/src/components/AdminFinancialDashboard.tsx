import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Modal,
  Progress,
  Row,
  Segmented,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  AppstoreOutlined,
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  DownloadOutlined,
  HomeOutlined,
  InfoCircleOutlined,
  SafetyOutlined,
  SyncOutlined,
  TableOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  WalletOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import {
  HoaDonItem,
  HopDongItem,
  PhongItem,
  YeuCauSuaChuaItem,
} from '../api/mockData';
import { DashboardThongKe, dashboardApi } from '../api/services';
import { useData } from '../contexts/DataContext';
import { TrangThaiHoaDon, TrangThaiHopDong, TrangThaiPhong } from '../types';
import { formatDateVN } from '../utils/formatDate';

const formatVND = (val: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(val || 0))} đ`;

const formatShortVND = (val: number) => {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${Math.round(val)}`;
};

function extractMonthYear(dateStr?: string): { thang: number; nam: number } | null {
  if (!dateStr) return null;
  const vnMatch = dateStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (vnMatch) {
    return { thang: Number(vnMatch[2]), nam: Number(vnMatch[3]) };
  }
  const isoMatch = dateStr.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    return { thang: Number(isoMatch[2]), nam: Number(isoMatch[1]) };
  }
  return null;
}

function getInvoiceRepairFee(inv: HoaDonItem): number {
  if (typeof inv.tienSuaChua === 'number' && inv.tienSuaChua > 0) {
    return inv.tienSuaChua;
  }
  return (inv.chiTiet || [])
    .filter((ct) => ct.loai === 'SUA_CHUA')
    .reduce((sum, ct) => sum + Number(ct.thanhTien || 0), 0);
}

function calcDeltaPct(curr: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((curr - prev) / prev) * 1000) / 10;
}

const WaterDropIcon: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="currentColor"
    aria-hidden="true"
    style={{ display: 'inline-block', verticalAlign: '-0.125em', ...style }}
  >
    <path d="M12 2.5C12 2.5 5.5 10.2 5.5 14.5C5.5 18.09 8.41 21 12 21C15.59 21 18.5 18.09 18.5 14.5C18.5 10.2 12 2.5 12 2.5ZM9.6 16.5C8.9 15.8 8.6 14.7 8.8 13.5C8.9 12.95 9.65 13 9.75 13.55C9.9 14.4 10.2 15.1 10.8 15.6C11.2 15.95 10.05 16.9 9.6 16.5Z" />
  </svg>
);

const cardSurfaceStyle: React.CSSProperties = {
  background: '#ffffff',
  borderRadius: 16,
  border: '1px solid #eef2f6',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
};

type CategoryKey = 'TIEN_PHONG' | 'TIEN_DIEN' | 'TIEN_NUOC' | 'TIEN_DICH_VU' | 'SUA_CHUA';

interface CategoryMeta {
  key: CategoryKey;
  label: string;
  color: string;
  tintBg: string;
  ringColor: string;
  icon: React.ReactNode;
}

const CATEGORY_META: Record<CategoryKey, CategoryMeta> = {
  TIEN_PHONG: {
    key: 'TIEN_PHONG',
    label: 'Tiền phòng',
    color: '#2563eb',
    tintBg: '#eff6ff',
    ringColor: 'rgba(37, 99, 235, 0.14)',
    icon: <HomeOutlined />,
  },
  TIEN_DIEN: {
    key: 'TIEN_DIEN',
    label: 'Tiền điện',
    color: '#f59e0b',
    tintBg: '#fffbeb',
    ringColor: 'rgba(245, 158, 11, 0.16)',
    icon: <ThunderboltOutlined />,
  },
  TIEN_NUOC: {
    key: 'TIEN_NUOC',
    label: 'Tiền nước',
    color: '#06b6d4',
    tintBg: '#ecfeff',
    ringColor: 'rgba(6, 182, 212, 0.16)',
    icon: <WaterDropIcon />,
  },
  TIEN_DICH_VU: {
    key: 'TIEN_DICH_VU',
    label: 'Dịch vụ',
    color: '#8b5cf6',
    tintBg: '#f5f3ff',
    ringColor: 'rgba(139, 92, 246, 0.16)',
    icon: <AppstoreOutlined />,
  },
  SUA_CHUA: {
    key: 'SUA_CHUA',
    label: 'Sửa chữa',
    color: '#f97316',
    tintBg: '#fff7ed',
    ringColor: 'rgba(249, 115, 22, 0.16)',
    icon: <ToolOutlined />,
  },
};

interface TooltipEntry {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

const VndChartTooltip: React.FC<{
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: '10px 14px',
        boxShadow: '0 10px 28px rgba(15, 23, 42, 0.12)',
        minWidth: 200,
      }}
    >
      {label && (
        <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 6, fontSize: 13 }}>
          {label}
        </div>
      )}
      {payload.map((entry, idx) => (
        <div
          key={idx}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            fontSize: 12,
            marginBottom: idx === payload.length - 1 ? 0 : 4,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#475569' }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: entry.color || '#2563eb',
                display: 'inline-block',
              }}
            />
            {entry.name}
          </span>
          <strong style={{ color: '#0f172a' }}>{formatVND(Number(entry.value || 0))}</strong>
        </div>
      ))}
    </div>
  );
};

const PieVndTooltip: React.FC<{
  active?: boolean;
  payload?: TooltipEntry[];
  total: number;
}> = ({ active, payload, total }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const val = Number(item.value || 0);
  const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
        padding: '8px 12px',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
      }}
    >
      <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 12 }}>{item.name}</div>
      <div style={{ fontWeight: 700, color: '#1d4ed8', fontSize: 13, marginTop: 2 }}>
        {formatVND(val)} <span style={{ color: '#64748b', fontWeight: 500 }}>({pct}%)</span>
      </div>
    </div>
  );
};

/** Đồng hồ bán nguyệt kiểu TailAdmin hiển thị Tỷ lệ thu tiền (%) */
const CollectionSemiGauge: React.FC<{ percent: number; hasInvoices: boolean }> = ({
  percent,
  hasInvoices,
}) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const radius = 86;
  const halfCircumference = Math.PI * radius;
  const dashOffset = halfCircumference * (1 - clamped / 100);
  const strokeColor =
    clamped >= 85 ? '#10b981' : clamped >= 50 ? '#2563eb' : clamped > 0 ? '#f97316' : '#cbd5e1';

  const statusTag = !hasInvoices
    ? { label: 'Chưa có HĐ', bg: '#f1f5f9', color: '#64748b' }
    : clamped >= 85
      ? { label: 'Thu tốt', bg: '#dcfce7', color: '#15803d' }
      : clamped >= 50
        ? { label: 'Đang thu', bg: '#dbeafe', color: '#1d4ed8' }
        : { label: 'Cần nhắc nợ', bg: '#ffedd5', color: '#c2410c' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '4px 0 8px' }}>
      <div style={{ position: 'relative', width: 224, height: 124 }}>
        <svg viewBox="0 0 240 132" width="100%" height="100%" style={{ overflow: 'visible' }}>
          <path
            d="M 34 114 A 86 86 0 0 1 206 114"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={16}
            strokeLinecap="round"
          />
          {clamped > 0 && (
            <path
              d="M 34 114 A 86 86 0 0 1 206 114"
              fill="none"
              stroke={strokeColor}
              strokeWidth={16}
              strokeLinecap="round"
              strokeDasharray={halfCircumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s ease' }}
            />
          )}
        </svg>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
            {clamped}%
          </div>
          <span
            style={{
              marginTop: 6,
              padding: '2px 10px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 600,
              background: statusTag.bg,
              color: statusTag.color,
            }}
          >
            {statusTag.label}
          </span>
        </div>
      </div>
    </div>
  );
};

interface MonthlyRow {
  key: string;
  label: string;
  thang: number;
  nam: number;
  tienPhong: number;
  tienDien: number;
  tienNuoc: number;
  tienDichVu: number;
  tienSuaChuaKhach: number;
  tongPhaiThu: number;
  daThu: number;
  conNo: number;
  chiBaoTriChuTro: number;
  dongTienRong: number;
  tyLeThu: number;
  soHoaDon: number;
}

interface RoomComparisonRow {
  key: number;
  phongId: number;
  maPhong: string;
  tenKhu: string;
  trangThai: TrangThaiPhong;
  tienPhong: number;
  tienDien: number;
  tienNuoc: number;
  dienNuoc: number;
  tienDichVu: number;
  tienSuaChuaKhach: number;
  tongSuaChua: number;
  tongPhaiThu: number;
  daThu: number;
  conNo: number;
  chiBaoTriChuTro: number;
  soHoaDon: number;
}

export const AdminFinancialDashboard: React.FC<{
  dashboardStats: DashboardThongKe | null;
}> = ({ dashboardStats }) => {
  const navigate = useNavigate();
  const { phongList, hopDongList, hoaDonList, yeuCauList, refreshAllData } = useData();
  const [automationLoading, setAutomationLoading] = useState(false);

  const handleRunAutomation = async () => {
    try {
      setAutomationLoading(true);
      const res = await dashboardApi.runAutomation();
      await refreshAllData();
      Modal.info({
        title: 'Kết quả quét tự động hóa hệ thống',
        content: (
          <div style={{ lineHeight: 1.8 }}>
            <div>• Nhắc trước hạn thanh toán (≤ 5 ngày): <strong>{res.upcomingRemindersSent ?? 0}</strong></div>
            <div>• Hóa đơn tự động lập mới: <strong>{res.autoInvoicesCreated ?? 0}</strong></div>
            <div>• Hóa đơn chuyển Quá hạn: <strong>{res.overdueInvoicesUpdated}</strong></div>
            <div>• Hợp đồng chuyển Sắp hết hạn (≤ 30 ngày): <strong>{res.expiringContractsUpdated}</strong></div>
            <div>• Hợp đồng chuyển Đã hết hạn: <strong>{res.expiredContractsUpdated}</strong></div>
            <div>• Cọc sắp hết hạn (≤ 2 ngày): <strong>{res.expiringDepositsCount ?? 0}</strong></div>
            <div>• Cọc quá hạn (1–3 ngày): <strong>{res.overdueDepositsCount ?? 0}</strong></div>
            <div>• Cọc tự động hủy (mất cọc &gt; 3 ngày): <strong>{res.autoForfeitedDepositsCount ?? 0}</strong></div>
            <div>• Thông báo nhắc nhở đã phát hành: <strong>{res.notificationsSent}</strong></div>
            <div style={{ marginTop: 8, color: '#059669' }}>{res.message}</div>
          </div>
        ),
      });
    } catch {
      message.error('Không thể chạy quét tự động lúc này!');
    } finally {
      setAutomationLoading(false);
    }
  };

  const [activeMainTab, setActiveMainTab] = useState<'TAI_CHINH' | 'VAN_HANH'>('TAI_CHINH');
  const [periodFilter, setPeriodFilter] = useState<string>('ALL');
  const [khuFilter, setKhuFilter] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('TIEN_PHONG');
  const [categoryViewMode, setCategoryViewMode] = useState<'THANG' | 'PHONG'>('THANG');
  const [summaryMode, setSummaryMode] = useState<'COLLECTED_VS_BILLED' | 'NET_CASHFLOW'>(
    'COLLECTED_VS_BILLED'
  );
  const [rankingTab, setRankingTab] = useState<'TOP_PAID' | 'DEBT' | 'BY_KHU'>('TOP_PAID');
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const roomById = useMemo(() => {
    const map = new Map<number, PhongItem>();
    phongList.forEach((p) => map.set(p.id, p));
    return map;
  }, [phongList]);

  const roomByCode = useMemo(() => {
    const map = new Map<string, PhongItem>();
    phongList.forEach((p) => map.set(p.maPhong, p));
    return map;
  }, [phongList]);

  const khuOptions = useMemo(() => {
    const set = new Set<string>();
    phongList.forEach((p) => {
      if (p.tenKhu) set.add(p.tenKhu);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [phongList]);

  const matchesKhu = (phongId?: number, maPhong?: string, tenKhuDirect?: string): boolean => {
    if (khuFilter === 'ALL') return true;
    if (tenKhuDirect && tenKhuDirect === khuFilter) return true;
    const room =
      (phongId != null ? roomById.get(phongId) : undefined) ||
      (maPhong ? roomByCode.get(maPhong) : undefined);
    return room?.tenKhu === khuFilter;
  };

  const validInvoicesAll = useMemo(
    () => hoaDonList.filter((h) => h.trangThai !== TrangThaiHoaDon.DA_HUY),
    [hoaDonList]
  );

  // Tập kỳ tháng & năm từ Hóa đơn + Yêu cầu sửa chữa
  const { periodOptions, sortedPeriodsAsc } = useMemo(() => {
    const periodMap = new Map<string, { thang: number; nam: number }>();
    const yearSet = new Set<number>();

    validInvoicesAll.forEach((h) => {
      const key = `${h.nam}-${String(h.thang).padStart(2, '0')}`;
      periodMap.set(key, { thang: h.thang, nam: h.nam });
      yearSet.add(h.nam);
    });
    yeuCauList.forEach((yc) => {
      const ym = extractMonthYear(yc.ngayGui);
      if (ym) {
        const key = `${ym.nam}-${String(ym.thang).padStart(2, '0')}`;
        periodMap.set(key, ym);
        yearSet.add(ym.nam);
      }
    });

    const ascKeys = Array.from(periodMap.keys()).sort((a, b) => a.localeCompare(b));
    const descKeys = [...ascKeys].reverse();
    const yearsDesc = Array.from(yearSet).sort((a, b) => b - a);

    const opts: Array<{ value: string; label: string }> = [
      { value: 'ALL', label: 'Tất cả các kỳ' },
      ...yearsDesc.map((y) => ({ value: `YEAR:${y}`, label: `Cả năm ${y}` })),
      ...descKeys.map((k) => {
        const item = periodMap.get(k)!;
        return {
          value: `MONTH:${k}`,
          label: `Tháng ${String(item.thang).padStart(2, '0')}/${item.nam}`,
        };
      }),
    ];

    return {
      periodOptions: opts,
      sortedPeriodsAsc: ascKeys.map((k) => ({ key: k, ...periodMap.get(k)! })),
    };
  }, [validInvoicesAll, yeuCauList]);

  const matchesPeriod = (thang?: number, nam?: number, dateFallback?: string): boolean => {
    if (periodFilter === 'ALL') return true;
    let t = thang;
    let y = nam;
    if (t == null || y == null) {
      const parsed = extractMonthYear(dateFallback);
      if (!parsed) return false;
      t = parsed.thang;
      y = parsed.nam;
    }
    if (periodFilter.startsWith('YEAR:')) {
      return y === Number(periodFilter.slice(5));
    }
    if (periodFilter.startsWith('MONTH:')) {
      const [fy, fm] = periodFilter.slice(6).split('-').map(Number);
      return y === fy && t === fm;
    }
    return true;
  };

  // Dữ liệu đã lọc theo Khu + Thời gian
  const scopedInvoices = useMemo(
    () =>
      validInvoicesAll.filter(
        (h) => matchesKhu(h.phongId, h.maPhong, h.tenKhu) && matchesPeriod(h.thang, h.nam)
      ),
    [validInvoicesAll, khuFilter, periodFilter, roomById, roomByCode]
  );

  const scopedRepairs = useMemo(
    () =>
      yeuCauList.filter(
        (yc) =>
          matchesKhu(yc.phongId, yc.maPhong) &&
          (periodFilter === 'ALL' || matchesPeriod(undefined, undefined, yc.ngayGui))
      ),
    [yeuCauList, khuFilter, periodFilter, roomById, roomByCode]
  );

  const scopedPhongs = useMemo(
    () => (khuFilter === 'ALL' ? phongList : phongList.filter((p) => p.tenKhu === khuFilter)),
    [phongList, khuFilter]
  );

  const scopedContracts = useMemo(
    () =>
      hopDongList.filter((hd) => {
        const room = roomById.get(hd.phongId) || roomByCode.get(hd.maPhong);
        return khuFilter === 'ALL' || room?.tenKhu === khuFilter;
      }),
    [hopDongList, khuFilter, roomById, roomByCode]
  );

  // KPI tổng hợp & phân tách theo phạm vi đang lọc
  const kpi = useMemo(() => {
    let tienPhong = 0;
    let tienDien = 0;
    let tienNuoc = 0;
    let tienDichVu = 0;
    let tienSuaChuaKhach = 0;
    let totalBilled = 0;
    let totalCollected = 0;
    let totalDebt = 0;
    let debtCount = 0;
    let overdueCount = 0;
    let bankPaid = 0;
    let cashPaid = 0;

    scopedInvoices.forEach((inv) => {
      const repairFee = getInvoiceRepairFee(inv);
      tienPhong += Number(inv.tienPhong || 0);
      tienDien += Number(inv.tienDien || 0);
      tienNuoc += Number(inv.tienNuoc || 0);
      tienDichVu += Number(inv.tienDichVu || 0);
      tienSuaChuaKhach += repairFee;
      totalBilled += Number(inv.tongTien || 0);
      const paid = Number(inv.daThanhToan || 0);
      const remain = Number(inv.conLai || 0);
      totalCollected += paid;
      totalDebt += remain;
      if (remain > 0) {
        debtCount++;
        if (inv.trangThai === TrangThaiHoaDon.QUA_HAN) overdueCount++;
      }

      let recordedBank = 0;
      let recordedCash = 0;
      (inv.lichSuThanhToan || [])
        .filter((tt) => !tt.trangThai || tt.trangThai === 'THANH_CONG')
        .forEach((tt) => {
          if (tt.phuongThuc === 'CHUYEN_KHOAN') recordedBank += Number(tt.soTien || 0);
          else recordedCash += Number(tt.soTien || 0);
        });
      bankPaid += recordedBank;
      cashPaid += recordedCash + Math.max(0, paid - (recordedBank + recordedCash));
    });

    let landlordRepairCost = 0;
    let landlordRepairCount = 0;
    let tenantRepairPending = 0;
    let repairWithCostCount = 0;

    scopedRepairs.forEach((yc: YeuCauSuaChuaItem) => {
      const cost = Number(yc.chiPhi || 0);
      if (cost <= 0) return;
      repairWithCostCount++;
      if (yc.benChiTra === 'KHACH_THUE') {
        if (!yc.maHoaDon && yc.trangThai === 'DA_SUA') {
          tenantRepairPending += cost;
        }
      } else {
        landlordRepairCost += cost;
        landlordRepairCount++;
      }
    });

    const suaChuaTotal = landlordRepairCost + tienSuaChuaKhach;
    const netCashFlow = totalCollected - landlordRepairCost;
    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 1000) / 10 : 0;
    const netMargin = totalCollected > 0 ? Math.round((netCashFlow / totalCollected) * 1000) / 10 : 0;

    const activeDepositPool = scopedContracts
      .filter((hd) =>
        [
          TrangThaiHopDong.DANG_HIEU_LUC,
          TrangThaiHopDong.SAP_HET_HAN,
          TrangThaiHopDong.CHO_HIEU_LUC,
        ].includes(hd.trangThai)
      )
      .reduce((sum, hd) => sum + Number(hd.tienCoc || 0), 0);

    const totalRooms =
      khuFilter === 'ALL' && dashboardStats ? dashboardStats.tongSoPhong : scopedPhongs.length;
    const occupiedRooms =
      khuFilter === 'ALL' && dashboardStats
        ? dashboardStats.phongDangThue
        : scopedPhongs.filter((p) => p.trangThai === TrangThaiPhong.DANG_THUE).length;
    const vacantRooms =
      khuFilter === 'ALL' && dashboardStats
        ? dashboardStats.phongTrong
        : scopedPhongs.filter((p) => p.trangThai === TrangThaiPhong.TRONG).length;
    const reservedRooms =
      khuFilter === 'ALL' && dashboardStats
        ? dashboardStats.phongDaDat
        : scopedPhongs.filter((p) => p.trangThai === TrangThaiPhong.DA_DAT).length;
    const repairingRooms =
      khuFilter === 'ALL' && dashboardStats
        ? dashboardStats.phongDangSuaChua
        : scopedPhongs.filter((p) => p.trangThai === TrangThaiPhong.DANG_SUA_CHUA).length;
    const occupancyRate =
      khuFilter === 'ALL' && dashboardStats
        ? dashboardStats.tyLeLapDay
        : totalRooms > 0
          ? Math.round((occupiedRooms / totalRooms) * 1000) / 10
          : 0;

    const estimatedMonthlyRent =
      khuFilter === 'ALL' && dashboardStats
        ? dashboardStats.doanhThuDuKienThang
        : scopedPhongs
            .filter((p) => p.trangThai === TrangThaiPhong.DANG_THUE)
            .reduce((sum, p) => sum + Number(p.giaThue || 0), 0);

    // So sánh % với tháng liền trước cho từng khoản khi đang lọc theo 1 tháng cụ thể
    const prevMonthDeltas: Record<CategoryKey | 'TOTAL_BILLED', number | null> = {
      TIEN_PHONG: null,
      TIEN_DIEN: null,
      TIEN_NUOC: null,
      TIEN_DICH_VU: null,
      SUA_CHUA: null,
      TOTAL_BILLED: null,
    };

    if (periodFilter.startsWith('MONTH:')) {
      const [fy, fm] = periodFilter.slice(6).split('-').map(Number);
      const prevDate = new Date(fy, fm - 2, 1);
      const py = prevDate.getFullYear();
      const pm = prevDate.getMonth() + 1;

      let prevPhong = 0;
      let prevDien = 0;
      let prevNuoc = 0;
      let prevDichVu = 0;
      let prevSuaChuaKhach = 0;
      let prevBilled = 0;

      validInvoicesAll
        .filter((h) => matchesKhu(h.phongId, h.maPhong, h.tenKhu) && h.thang === pm && h.nam === py)
        .forEach((h) => {
          prevPhong += Number(h.tienPhong || 0);
          prevDien += Number(h.tienDien || 0);
          prevNuoc += Number(h.tienNuoc || 0);
          prevDichVu += Number(h.tienDichVu || 0);
          prevSuaChuaKhach += getInvoiceRepairFee(h);
          prevBilled += Number(h.tongTien || 0);
        });

      const prevChuTroRepair = yeuCauList
        .filter((yc) => {
          if (!matchesKhu(yc.phongId, yc.maPhong) || yc.benChiTra === 'KHACH_THUE') return false;
          const ym = extractMonthYear(yc.ngayGui);
          return ym != null && ym.nam === py && ym.thang === pm;
        })
        .reduce((s, yc) => s + Number(yc.chiPhi || 0), 0);

      prevMonthDeltas.TIEN_PHONG = calcDeltaPct(tienPhong, prevPhong);
      prevMonthDeltas.TIEN_DIEN = calcDeltaPct(tienDien, prevDien);
      prevMonthDeltas.TIEN_NUOC = calcDeltaPct(tienNuoc, prevNuoc);
      prevMonthDeltas.TIEN_DICH_VU = calcDeltaPct(tienDichVu, prevDichVu);
      prevMonthDeltas.SUA_CHUA = calcDeltaPct(suaChuaTotal, prevChuTroRepair + prevSuaChuaKhach);
      prevMonthDeltas.TOTAL_BILLED = calcDeltaPct(totalBilled, prevBilled);
    }

    return {
      tienPhong,
      tienDien,
      tienNuoc,
      tienDichVu,
      tienSuaChuaKhach,
      suaChuaTotal,
      totalBilled,
      totalCollected,
      totalDebt,
      debtCount,
      overdueCount,
      bankPaid,
      cashPaid,
      landlordRepairCost,
      landlordRepairCount,
      tenantRepairPending,
      repairWithCostCount,
      netCashFlow,
      collectionRate,
      netMargin,
      activeDepositPool,
      totalRooms,
      occupiedRooms,
      vacantRooms,
      reservedRooms,
      repairingRooms,
      occupancyRate,
      estimatedMonthlyRent,
      prevMonthDeltas,
    };
  }, [
    scopedInvoices,
    scopedRepairs,
    scopedContracts,
    scopedPhongs,
    validInvoicesAll,
    yeuCauList,
    khuFilter,
    periodFilter,
    dashboardStats,
    roomById,
    roomByCode,
  ]);

  // Chuỗi dữ liệu theo từng tháng cho cả Phần 1 (từng khoản) và Phần 2 (tổng hợp)
  // Khi đang lọc 1 tháng cụ thể, timeline giữ toàn bộ các tháng cùng năm đó để vẫn thấy xu hướng
  const { monthlyRowsAsc, activeTrendYear } = useMemo(() => {
    const filterYear = periodFilter.startsWith('YEAR:')
      ? Number(periodFilter.slice(5))
      : periodFilter.startsWith('MONTH:')
        ? Number(periodFilter.slice(6).split('-')[0])
        : null;

    const bucket = new Map<string, MonthlyRow>();
    const ensureRow = (thang: number, nam: number): MonthlyRow => {
      const key = `${nam}-${String(thang).padStart(2, '0')}`;
      const exist = bucket.get(key);
      if (exist) return exist;
      const created: MonthlyRow = {
        key,
        label: `T${String(thang).padStart(2, '0')}/${nam}`,
        thang,
        nam,
        tienPhong: 0,
        tienDien: 0,
        tienNuoc: 0,
        tienDichVu: 0,
        tienSuaChuaKhach: 0,
        tongPhaiThu: 0,
        daThu: 0,
        conNo: 0,
        chiBaoTriChuTro: 0,
        dongTienRong: 0,
        tyLeThu: 0,
        soHoaDon: 0,
      };
      bucket.set(key, created);
      return created;
    };

    validInvoicesAll.forEach((inv) => {
      if (!matchesKhu(inv.phongId, inv.maPhong, inv.tenKhu)) return;
      if (filterYear != null && inv.nam !== filterYear) return;
      const row = ensureRow(inv.thang, inv.nam);
      row.tienPhong += Number(inv.tienPhong || 0);
      row.tienDien += Number(inv.tienDien || 0);
      row.tienNuoc += Number(inv.tienNuoc || 0);
      row.tienDichVu += Number(inv.tienDichVu || 0);
      row.tienSuaChuaKhach += getInvoiceRepairFee(inv);
      row.tongPhaiThu += Number(inv.tongTien || 0);
      row.daThu += Number(inv.daThanhToan || 0);
      row.conNo += Number(inv.conLai || 0);
      row.soHoaDon += 1;
    });

    yeuCauList.forEach((yc) => {
      if (!matchesKhu(yc.phongId, yc.maPhong)) return;
      const cost = Number(yc.chiPhi || 0);
      if (cost <= 0 || yc.benChiTra === 'KHACH_THUE') return;
      const ym = extractMonthYear(yc.ngayGui);
      if (!ym) return;
      if (filterYear != null && ym.nam !== filterYear) return;
      const row = ensureRow(ym.thang, ym.nam);
      row.chiBaoTriChuTro += cost;
    });

    sortedPeriodsAsc.forEach((p) => {
      if (filterYear == null || p.nam === filterYear) {
        const key = `${p.nam}-${String(p.thang).padStart(2, '0')}`;
        if (bucket.has(key)) {
          const r = bucket.get(key)!;
          r.dongTienRong = r.daThu - r.chiBaoTriChuTro;
          r.tyLeThu = r.tongPhaiThu > 0 ? Math.round((r.daThu / r.tongPhaiThu) * 1000) / 10 : 0;
        }
      }
    });

    const rows = Array.from(bucket.values())
      .map((r) => ({
        ...r,
        dongTienRong: r.daThu - r.chiBaoTriChuTro,
        tyLeThu: r.tongPhaiThu > 0 ? Math.round((r.daThu / r.tongPhaiThu) * 1000) / 10 : 0,
      }))
      .sort((a, b) => a.key.localeCompare(b.key));

    return { monthlyRowsAsc: rows, activeTrendYear: filterYear };
  }, [validInvoicesAll, yeuCauList, sortedPeriodsAsc, khuFilter, periodFilter, roomById, roomByCode]);

  const monthlyTableDesc = useMemo(() => [...monthlyRowsAsc].reverse(), [monthlyRowsAsc]);

  // Chỉ hiển thị tối đa 5 tháng gần nhất trên biểu đồ xu hướng để dễ so sánh khách quan, không bị rối trục X
  const chartMonthlyRowsAsc = useMemo(() => monthlyRowsAsc.slice(-5), [monthlyRowsAsc]);

  // Cơ cấu 5 khoản thu trên Hóa đơn (Biểu đồ Donut mỏng)
  const revenueBreakdownData = useMemo(
    () => [
      { name: 'Tiền phòng', value: kpi.tienPhong, color: '#2563eb' },
      { name: 'Tiền điện', value: kpi.tienDien, color: '#f59e0b' },
      { name: 'Tiền nước', value: kpi.tienNuoc, color: '#06b6d4' },
      { name: 'Dịch vụ', value: kpi.tienDichVu, color: '#8b5cf6' },
      { name: 'Sửa chữa (Khách)', value: kpi.tienSuaChuaKhach, color: '#f97316' },
    ],
    [kpi]
  );

  const totalBreakdown = revenueBreakdownData.reduce((s, i) => s + i.value, 0);

  // Dữ liệu 5 thẻ chọn khoản tiền ở Phần 1
  const categoryCards = useMemo(() => {
    const shareOf = (val: number) =>
      kpi.totalBilled > 0 ? `${Math.round((val / kpi.totalBilled) * 1000) / 10}%` : '0%';
    const isMonthMode = periodFilter.startsWith('MONTH:');

    return [
      {
        ...CATEGORY_META.TIEN_PHONG,
        amount: kpi.tienPhong,
        delta: kpi.prevMonthDeltas.TIEN_PHONG,
        badgeText: isMonthMode ? null : `${shareOf(kpi.tienPhong)} thu`,
        subtext:
          kpi.totalBilled > 0
            ? `Chiếm ${shareOf(kpi.tienPhong)} tổng phải thu`
            : 'Chưa có phát sinh',
      },
      {
        ...CATEGORY_META.TIEN_DIEN,
        amount: kpi.tienDien,
        delta: kpi.prevMonthDeltas.TIEN_DIEN,
        badgeText: isMonthMode ? null : `${shareOf(kpi.tienDien)} thu`,
        subtext:
          kpi.totalBilled > 0
            ? `Chiếm ${shareOf(kpi.tienDien)} tổng phải thu`
            : 'Chưa có phát sinh',
      },
      {
        ...CATEGORY_META.TIEN_NUOC,
        amount: kpi.tienNuoc,
        delta: kpi.prevMonthDeltas.TIEN_NUOC,
        badgeText: isMonthMode ? null : `${shareOf(kpi.tienNuoc)} thu`,
        subtext:
          kpi.totalBilled > 0
            ? `Chiếm ${shareOf(kpi.tienNuoc)} tổng phải thu`
            : 'Chưa có phát sinh',
      },
      {
        ...CATEGORY_META.TIEN_DICH_VU,
        amount: kpi.tienDichVu,
        delta: kpi.prevMonthDeltas.TIEN_DICH_VU,
        badgeText: isMonthMode ? null : `${shareOf(kpi.tienDichVu)} thu`,
        subtext:
          kpi.totalBilled > 0
            ? `Chiếm ${shareOf(kpi.tienDichVu)} tổng phải thu`
            : 'Chưa có phát sinh',
      },
      {
        ...CATEGORY_META.SUA_CHUA,
        amount: kpi.suaChuaTotal,
        delta: kpi.prevMonthDeltas.SUA_CHUA,
        badgeText: isMonthMode ? null : `${kpi.repairWithCostCount} ca chi`,
        subtext: `Chủ: ${formatShortVND(kpi.landlordRepairCost)} • Khách: ${formatShortVND(
          kpi.tienSuaChuaKhach
        )}`,
      },
    ];
  }, [kpi, periodFilter]);

  const activeCategoryMeta = categoryCards.find((c) => c.key === selectedCategory) || categoryCards[0];

  // Bảng & Dữ liệu so sánh từng phòng (tách riêng Điện & Nước)
  const roomComparisonRows: RoomComparisonRow[] = useMemo(() => {
    const map = new Map<number, RoomComparisonRow>();
    scopedPhongs.forEach((p) => {
      map.set(p.id, {
        key: p.id,
        phongId: p.id,
        maPhong: p.maPhong,
        tenKhu: p.tenKhu,
        trangThai: p.trangThai,
        tienPhong: 0,
        tienDien: 0,
        tienNuoc: 0,
        dienNuoc: 0,
        tienDichVu: 0,
        tienSuaChuaKhach: 0,
        tongSuaChua: 0,
        tongPhaiThu: 0,
        daThu: 0,
        conNo: 0,
        chiBaoTriChuTro: 0,
        soHoaDon: 0,
      });
    });

    scopedInvoices.forEach((inv) => {
      const target = map.get(inv.phongId);
      if (!target) return;
      const dien = Number(inv.tienDien || 0);
      const nuoc = Number(inv.tienNuoc || 0);
      const suaKhach = getInvoiceRepairFee(inv);
      target.tienPhong += Number(inv.tienPhong || 0);
      target.tienDien += dien;
      target.tienNuoc += nuoc;
      target.dienNuoc += dien + nuoc;
      target.tienDichVu += Number(inv.tienDichVu || 0);
      target.tienSuaChuaKhach += suaKhach;
      target.tongSuaChua += suaKhach;
      target.tongPhaiThu += Number(inv.tongTien || 0);
      target.daThu += Number(inv.daThanhToan || 0);
      target.conNo += Number(inv.conLai || 0);
      target.soHoaDon += 1;
    });

    scopedRepairs.forEach((yc) => {
      if (yc.benChiTra === 'KHACH_THUE') return;
      const cost = Number(yc.chiPhi || 0);
      if (cost <= 0) return;
      const target = map.get(yc.phongId);
      if (target) {
        target.chiBaoTriChuTro += cost;
        target.tongSuaChua += cost;
      }
    });

    return Array.from(map.values()).sort((a, b) => a.maPhong.localeCompare(b.maPhong, 'vi'));
  }, [scopedPhongs, scopedInvoices, scopedRepairs]);

  // Chuỗi dữ liệu cho Biểu đồ So sánh 1 khoản (Theo tháng / Theo phòng) — tối đa 5 tháng gần nhất
  const categoryMonthlyChartData = useMemo(
    () =>
      chartMonthlyRowsAsc.map((r) => ({
        label: r.label,
        value:
          selectedCategory === 'TIEN_PHONG'
            ? r.tienPhong
            : selectedCategory === 'TIEN_DIEN'
              ? r.tienDien
              : selectedCategory === 'TIEN_NUOC'
                ? r.tienNuoc
                : selectedCategory === 'TIEN_DICH_VU'
                  ? r.tienDichVu
                  : r.chiBaoTriChuTro + r.tienSuaChuaKhach,
        chuChiu: r.chiBaoTriChuTro,
        khachChiu: r.tienSuaChuaKhach,
      })),
    [chartMonthlyRowsAsc, selectedCategory]
  );

  const categoryRoomChartData = useMemo(() => {
    const getVal = (r: RoomComparisonRow) => {
      switch (selectedCategory) {
        case 'TIEN_PHONG':
          return r.tienPhong;
        case 'TIEN_DIEN':
          return r.tienDien;
        case 'TIEN_NUOC':
          return r.tienNuoc;
        case 'TIEN_DICH_VU':
          return r.tienDichVu;
        case 'SUA_CHUA':
          return r.tongSuaChua;
      }
    };

    return roomComparisonRows
      .filter((r) => {
        const val = getVal(r);
        if (selectedCategory === 'SUA_CHUA') return val > 0;
        return val > 0 || r.tongPhaiThu > 0 || r.trangThai === TrangThaiPhong.DANG_THUE;
      })
      .map((r) => ({
        maPhong: r.maPhong,
        value: getVal(r),
        chuChiu: r.chiBaoTriChuTro,
        khachChiu: r.tienSuaChuaKhach,
      }))
      .sort((a, b) => b.value - a.value);
  }, [roomComparisonRows, selectedCategory]);

  // So sánh theo khu nhà cho Ranking card
  const khuChartData = useMemo(() => {
    const map = new Map<
      string,
      {
        tenKhu: string;
        tongPhaiThu: number;
        daThu: number;
        conNo: number;
        totalRooms: number;
        occupiedRooms: number;
      }
    >();

    phongList.forEach((p) => {
      const khu = p.tenKhu || 'Khác';
      if (!map.has(khu)) {
        map.set(khu, {
          tenKhu: khu,
          tongPhaiThu: 0,
          daThu: 0,
          conNo: 0,
          totalRooms: 0,
          occupiedRooms: 0,
        });
      }
      const entry = map.get(khu)!;
      entry.totalRooms += 1;
      if (p.trangThai === TrangThaiPhong.DANG_THUE) entry.occupiedRooms += 1;
    });

    validInvoicesAll
      .filter((inv) => matchesPeriod(inv.thang, inv.nam))
      .forEach((inv) => {
        const room = roomById.get(inv.phongId) || roomByCode.get(inv.maPhong);
        const khu = inv.tenKhu || room?.tenKhu || 'Khác';
        const entry = map.get(khu);
        if (entry) {
          entry.tongPhaiThu += Number(inv.tongTien || 0);
          entry.daThu += Number(inv.daThanhToan || 0);
          entry.conNo += Number(inv.conLai || 0);
        }
      });

    return Array.from(map.values()).sort((a, b) => b.daThu - a.daThu);
  }, [phongList, validInvoicesAll, periodFilter, roomById, roomByCode]);

  const topPaidRooms = useMemo(
    () =>
      roomComparisonRows
        .filter((r) => r.daThu > 0 || r.tongPhaiThu > 0)
        .sort((a, b) => b.daThu - a.daThu || b.tongPhaiThu - a.tongPhaiThu),
    [roomComparisonRows]
  );

  const debtRooms = useMemo(
    () =>
      roomComparisonRows
        .filter((r) => r.conNo > 0)
        .sort((a, b) => b.conNo - a.conNo),
    [roomComparisonRows]
  );

  // Hợp đồng cần chú ý: CHỈ SAP_HET_HAN hoặc DA_HET_HAN
  const attentionContracts = useMemo(
    () =>
      scopedContracts.filter(
        (h) =>
          h.trangThai === TrangThaiHopDong.SAP_HET_HAN || h.trangThai === TrangThaiHopDong.DA_HET_HAN
      ),
    [scopedContracts]
  );

  const handleExportCSV = () => {
    const headers = [
      'Kỳ tháng',
      'Tiền phòng',
      'Tiền điện',
      'Tiền nước',
      'Tiền dịch vụ',
      'Sửa chữa (Khách chịu)',
      'Tổng phải thu',
      'Đã thực thu',
      'Còn nợ',
      'Chi bảo trì (Chủ trọ)',
      'Dòng tiền ròng',
      'Tỷ lệ thu (%)',
    ];
    const rows = monthlyTableDesc.map((r) => [
      r.label,
      r.tienPhong,
      r.tienDien,
      r.tienNuoc,
      r.tienDichVu,
      r.tienSuaChuaKhach,
      r.tongPhaiThu,
      r.daThu,
      r.conNo,
      r.chiBaoTriChuTro,
      r.dongTienRong,
      `${r.tyLeThu}%`,
    ]);
    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bao-cao-tai-chinh-phong-tro.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (st: TrangThaiPhong) => {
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
        return '#6b7280';
    }
  };

  const getStatusText = (st: TrangThaiPhong) => {
    switch (st) {
      case TrangThaiPhong.TRONG:
        return 'Trống';
      case TrangThaiPhong.DANG_THUE:
        return 'Đang thuê';
      case TrangThaiPhong.DA_DAT:
        return 'Đã đặt';
      case TrangThaiPhong.DANG_SUA_CHUA:
        return 'Sửa chữa';
      case TrangThaiPhong.CHO_THANH_LY:
        return 'Chờ thanh lý';
      case TrangThaiPhong.NGUNG_SU_DUNG:
        return 'Ngưng dùng';
      default:
        return st;
    }
  };

  const monthlyColumns: ColumnsType<MonthlyRow> = [
    {
      title: 'Kỳ tháng',
      dataIndex: 'label',
      key: 'label',
      fixed: 'left',
      render: (t: string, r) => (
        <div>
          <strong style={{ color: '#0f172a' }}>{t}</strong>
          <div style={{ fontSize: 11, color: '#64748b' }}>{r.soHoaDon} hóa đơn</div>
        </div>
      ),
    },
    {
      title: 'Tiền phòng',
      dataIndex: 'tienPhong',
      key: 'tienPhong',
      align: 'right',
      render: (v: number) => formatVND(v),
    },
    {
      title: 'Tiền điện',
      dataIndex: 'tienDien',
      key: 'tienDien',
      align: 'right',
      render: (v: number) => <span style={{ color: '#b45309' }}>{formatVND(v)}</span>,
    },
    {
      title: 'Tiền nước',
      dataIndex: 'tienNuoc',
      key: 'tienNuoc',
      align: 'right',
      render: (v: number) => <span style={{ color: '#0e7490' }}>{formatVND(v)}</span>,
    },
    {
      title: 'Dịch vụ',
      dataIndex: 'tienDichVu',
      key: 'tienDichVu',
      align: 'right',
      render: (v: number) => <span style={{ color: '#6d28d9' }}>{formatVND(v)}</span>,
    },
    {
      title: 'Sửa chữa (Khách)',
      dataIndex: 'tienSuaChuaKhach',
      key: 'tienSuaChuaKhach',
      align: 'right',
      render: (v: number) => (
        <span style={{ color: v > 0 ? '#ea580c' : '#94a3b8' }}>{formatVND(v)}</span>
      ),
    },
    {
      title: 'Tổng phải thu',
      dataIndex: 'tongPhaiThu',
      key: 'tongPhaiThu',
      align: 'right',
      render: (v: number) => <strong style={{ color: '#1d4ed8' }}>{formatVND(v)}</strong>,
    },
    {
      title: 'Thực thu',
      dataIndex: 'daThu',
      key: 'daThu',
      align: 'right',
      render: (v: number) => <strong style={{ color: '#059669' }}>{formatVND(v)}</strong>,
    },
    {
      title: 'Còn nợ',
      dataIndex: 'conNo',
      key: 'conNo',
      align: 'right',
      render: (v: number) => (
        <strong style={{ color: v > 0 ? '#dc2626' : '#94a3b8' }}>{formatVND(v)}</strong>
      ),
    },
    {
      title: 'Chi bảo trì (Chủ)',
      dataIndex: 'chiBaoTriChuTro',
      key: 'chiBaoTriChuTro',
      align: 'right',
      render: (v: number) => (
        <span style={{ color: v > 0 ? '#ea580c' : '#94a3b8', fontWeight: v > 0 ? 600 : 400 }}>
          {formatVND(v)}
        </span>
      ),
    },
    {
      title: 'Thực nhận ròng',
      dataIndex: 'dongTienRong',
      key: 'dongTienRong',
      align: 'right',
      render: (v: number) => (
        <strong style={{ color: v >= 0 ? '#7c3aed' : '#dc2626' }}>{formatVND(v)}</strong>
      ),
    },
    {
      title: 'Tỷ lệ thu',
      dataIndex: 'tyLeThu',
      key: 'tyLeThu',
      align: 'center',
      render: (pct: number) => (
        <Tag color={pct >= 99.9 ? 'success' : pct >= 50 ? 'warning' : 'error'}>{pct}%</Tag>
      ),
    },
  ];

  const roomColumns: ColumnsType<RoomComparisonRow> = [
    {
      title: 'Phòng',
      key: 'maPhong',
      fixed: 'left',
      render: (_: unknown, r) => (
        <div>
          <strong style={{ color: '#0f172a' }}>{r.maPhong}</strong>
          <div style={{ fontSize: 11, color: '#64748b' }}>{r.tenKhu}</div>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (st: TrangThaiPhong) => <Tag color={getStatusColor(st)}>{getStatusText(st)}</Tag>,
    },
    {
      title: 'Tiền phòng',
      dataIndex: 'tienPhong',
      key: 'tienPhong',
      align: 'right',
      render: (v: number) => formatVND(v),
    },
    {
      title: 'Tiền điện',
      dataIndex: 'tienDien',
      key: 'tienDien',
      align: 'right',
      render: (v: number) => <span style={{ color: '#b45309' }}>{formatVND(v)}</span>,
    },
    {
      title: 'Tiền nước',
      dataIndex: 'tienNuoc',
      key: 'tienNuoc',
      align: 'right',
      render: (v: number) => <span style={{ color: '#0e7490' }}>{formatVND(v)}</span>,
    },
    {
      title: 'Dịch vụ',
      dataIndex: 'tienDichVu',
      key: 'tienDichVu',
      align: 'right',
      render: (v: number) => <span style={{ color: '#6d28d9' }}>{formatVND(v)}</span>,
    },
    {
      title: 'Sửa chữa (Khách)',
      dataIndex: 'tienSuaChuaKhach',
      key: 'tienSuaChuaKhach',
      align: 'right',
      render: (v: number) => (
        <span style={{ color: v > 0 ? '#ea580c' : '#94a3b8' }}>{formatVND(v)}</span>
      ),
    },
    {
      title: 'Tổng phải thu',
      dataIndex: 'tongPhaiThu',
      key: 'tongPhaiThu',
      align: 'right',
      render: (v: number) => <strong style={{ color: '#1d4ed8' }}>{formatVND(v)}</strong>,
    },
    {
      title: 'Đã thu',
      dataIndex: 'daThu',
      key: 'daThu',
      align: 'right',
      render: (v: number) => <strong style={{ color: '#059669' }}>{formatVND(v)}</strong>,
    },
    {
      title: 'Còn nợ',
      dataIndex: 'conNo',
      key: 'conNo',
      align: 'right',
      render: (v: number) => (
        <strong style={{ color: v > 0 ? '#dc2626' : '#94a3b8' }}>{formatVND(v)}</strong>
      ),
    },
    {
      title: 'Chi bảo trì (Chủ)',
      dataIndex: 'chiBaoTriChuTro',
      key: 'chiBaoTriChuTro',
      align: 'right',
      render: (v: number) => (
        <span style={{ color: v > 0 ? '#ea580c' : '#94a3b8' }}>{formatVND(v)}</span>
      ),
    },
    {
      title: 'Đánh giá',
      key: 'eval',
      align: 'center',
      render: (_: unknown, r) => {
        if (r.trangThai === TrangThaiPhong.TRONG) return <Tag>Phòng trống</Tag>;
        if (r.conNo > 0) return <Tag color="error">Đang nợ</Tag>;
        if (r.tongPhaiThu > 0) return <Tag color="success">Đóng đủ</Tag>;
        return <Tag color="default">Chưa xuất HĐ</Tag>;
      },
    },
  ];

  const contractColumns: ColumnsType<HopDongItem> = [
    {
      title: 'Mã HĐ',
      dataIndex: 'maHopDong',
      key: 'maHopDong',
      render: (text: string) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: 'Phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (text: string) => <strong>{text}</strong>,
    },
    {
      title: 'Người đại diện',
      dataIndex: 'tenNguoiDaiDien',
      key: 'tenNguoiDaiDien',
    },
    {
      title: 'Ngày hết hạn',
      dataIndex: 'ngayKetThuc',
      key: 'ngayKetThuc',
      render: (text: string) => (
        <span style={{ color: '#ef4444', fontWeight: 600, whiteSpace: 'nowrap' }}>
          {formatDateVN(text)}
        </span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (st: TrangThaiHopDong) =>
        st === TrangThaiHopDong.DA_HET_HAN ? (
          <Tag color="error">Đã hết hạn</Tag>
        ) : (
          <Tag color="warning">Sắp hết hạn</Tag>
        ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: () => (
        <Button size="small" type="primary" onClick={() => navigate('/hop-dong')}>
          Gia hạn / Thanh lý
        </Button>
      ),
    },
  ];

  // Nội dung Biểu đồ Phần 1: So sánh 1 khoản đang chọn (Theo tháng hoặc Theo phòng)
  const renderSingleCategoryChart = () => {
    if (categoryViewMode === 'THANG') {
      if (categoryMonthlyChartData.length === 0) {
        return <Empty description="Chưa có dữ liệu phát sinh theo tháng" />;
      }

      const hasAnyValue = categoryMonthlyChartData.some(
        (d) => d.value > 0 || d.chuChiu > 0 || d.khachChiu > 0
      );
      if (!hasAnyValue) {
        return <Empty description={`Chưa có phát sinh ${activeCategoryMeta.label.toLowerCase()} trong giai đoạn này`} />;
      }

      // Khi chỉ có 1 tháng: tự động vẽ cột bo tròn mảnh thay cho 1 chấm lẻ
      if (categoryMonthlyChartData.length === 1) {
        return (
          <div>
            <ResponsiveContainer width="100%" height={270}>
              <BarChart data={categoryMonthlyChartData} margin={{ top: 14, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={formatShortVND}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <RechartsTooltip content={<VndChartTooltip />} />
                {selectedCategory === 'SUA_CHUA' ? (
                  <>
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="chuChiu"
                      name="Chủ trọ chịu"
                      fill="#f97316"
                      barSize={34}
                      radius={[8, 8, 0, 0]}
                    />
                    <Bar
                      dataKey="khachChiu"
                      name="Khách thuê chịu"
                      fill="#2563eb"
                      barSize={34}
                      radius={[8, 8, 0, 0]}
                    />
                  </>
                ) : (
                  <Bar
                    dataKey="value"
                    name={activeCategoryMeta.label}
                    fill={activeCategoryMeta.color}
                    barSize={40}
                    radius={[8, 8, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
            <div style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
              Hiện mới có dữ liệu của 1 tháng — đường cong xu hướng sẽ tự hiển thị khi có từ 2 tháng trở lên.
            </div>
          </div>
        );
      }

      return (
        <ResponsiveContainer width="100%" height={285}>
          <AreaChart data={categoryMonthlyChartData} margin={{ top: 14, right: 16, left: 0, bottom: 4 }}>
            <defs>
              <linearGradient id="catAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={activeCategoryMeta.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={activeCategoryMeta.color} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="catAreaRepairTenantGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#2563eb" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatShortVND}
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <RechartsTooltip content={<VndChartTooltip />} />
            {selectedCategory === 'SUA_CHUA' ? (
              <>
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="chuChiu"
                  name="Chủ trọ chịu"
                  stroke="#f97316"
                  strokeWidth={3}
                  fill="url(#catAreaGrad)"
                  dot={{ r: 3, fill: '#ffffff', stroke: '#f97316', strokeWidth: 2 }}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="khachChiu"
                  name="Khách thuê chịu"
                  stroke="#2563eb"
                  strokeWidth={3}
                  fill="url(#catAreaRepairTenantGrad)"
                  dot={{ r: 3, fill: '#ffffff', stroke: '#2563eb', strokeWidth: 2 }}
                  activeDot={{ r: 5 }}
                />
              </>
            ) : (
              <Area
                type="monotone"
                dataKey="value"
                name={activeCategoryMeta.label}
                stroke={activeCategoryMeta.color}
                strokeWidth={3}
                fill="url(#catAreaGrad)"
                dot={{ r: 3.5, fill: '#ffffff', stroke: activeCategoryMeta.color, strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      );
    }

    // Chế độ Theo phòng (cột bo tròn mảnh kiểu TailAdmin, sắp xếp từ cao xuống thấp)
    const hasRoomValue = categoryRoomChartData.some(
      (r) => r.value > 0 || r.chuChiu > 0 || r.khachChiu > 0
    );
    if (categoryRoomChartData.length === 0 || !hasRoomValue) {
      return (
        <Empty
          description={`Chưa có phòng nào phát sinh ${activeCategoryMeta.label.toLowerCase()} trong kỳ đang chọn`}
        />
      );
    }

    return (
      <ResponsiveContainer width="100%" height={285}>
        <BarChart data={categoryRoomChartData} margin={{ top: 14, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
          <XAxis
            dataKey="maPhong"
            tick={{ fontSize: 12, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatShortVND}
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <RechartsTooltip content={<VndChartTooltip />} />
          {selectedCategory === 'SUA_CHUA' ? (
            <>
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="chuChiu"
                name="Chủ trọ chịu"
                fill="#f97316"
                barSize={18}
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="khachChiu"
                name="Khách thuê chịu"
                fill="#2563eb"
                barSize={18}
                radius={[6, 6, 0, 0]}
              />
            </>
          ) : (
            <Bar
              dataKey="value"
              name={activeCategoryMeta.label}
              fill={activeCategoryMeta.color}
              barSize={24}
              radius={[8, 8, 0, 0]}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    );
  };

  // Nội dung Biểu đồ Tổng hợp 2 đường cong mượt kiểu Hope UI (5 tháng gần nhất)
  const renderSummaryTrendChart = () => {
    if (chartMonthlyRowsAsc.length === 0) {
      return <Empty description="Chưa có dữ liệu hóa đơn trong kỳ đang lọc" />;
    }

    const isBilledMode = summaryMode === 'COLLECTED_VS_BILLED';

    if (chartMonthlyRowsAsc.length === 1) {
      return (
        <div>
          <ResponsiveContainer width="100%" height={255}>
            <BarChart data={chartMonthlyRowsAsc} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={formatShortVND}
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={56}
              />
              <RechartsTooltip content={<VndChartTooltip />} />
              {isBilledMode ? (
                <>
                  <Bar
                    dataKey="tongPhaiThu"
                    name="Tổng phải thu"
                    fill="#2563eb"
                    barSize={32}
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="daThu"
                    name="Thực thu"
                    fill="#10b981"
                    barSize={32}
                    radius={[8, 8, 0, 0]}
                  />
                </>
              ) : (
                <>
                  <Bar
                    dataKey="daThu"
                    name="Thực thu"
                    fill="#10b981"
                    barSize={32}
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="chiBaoTriChuTro"
                    name="Chi bảo trì (Chủ)"
                    fill="#f97316"
                    barSize={32}
                    radius={[8, 8, 0, 0]}
                  />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
          <div style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
            Đang có 1 kỳ tháng — biểu đồ đường sẽ tự nối mượt khi có thêm kỳ tiếp theo.
          </div>
        </div>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={275}>
        <AreaChart data={chartMonthlyRowsAsc} margin={{ top: 12, right: 14, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="sumBilledGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="sumCollectedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={0.26} />
              <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="sumRepairGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f97316" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#f97316" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatShortVND}
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <RechartsTooltip content={<VndChartTooltip />} />
          {isBilledMode ? (
            <>
              <Area
                type="monotone"
                dataKey="tongPhaiThu"
                name="Tổng phải thu"
                stroke="#2563eb"
                strokeWidth={3}
                fill="url(#sumBilledGrad)"
                dot={{ r: 3, fill: '#ffffff', stroke: '#2563eb', strokeWidth: 2 }}
                activeDot={{ r: 5 }}
              />
              <Area
                type="monotone"
                dataKey="daThu"
                name="Thực thu"
                stroke="#10b981"
                strokeWidth={3}
                fill="url(#sumCollectedGrad)"
                dot={{ r: 3, fill: '#ffffff', stroke: '#10b981', strokeWidth: 2 }}
                activeDot={{ r: 5 }}
              />
            </>
          ) : (
            <>
              <Area
                type="monotone"
                dataKey="daThu"
                name="Thực thu"
                stroke="#10b981"
                strokeWidth={3}
                fill="url(#sumCollectedGrad)"
                dot={{ r: 3, fill: '#ffffff', stroke: '#10b981', strokeWidth: 2 }}
                activeDot={{ r: 5 }}
              />
              <Area
                type="monotone"
                dataKey="chiBaoTriChuTro"
                name="Chi bảo trì (Chủ)"
                stroke="#f97316"
                strokeWidth={3}
                fill="url(#sumRepairGrad)"
                dot={{ r: 3, fill: '#ffffff', stroke: '#f97316', strokeWidth: 2 }}
                activeDot={{ r: 5 }}
              />
            </>
          )}
        </AreaChart>
      </ResponsiveContainer>
    );
  };

  // Nội dung Xếp hạng ngang kiểu Flowbite + FreeDash
  const renderRankingList = () => {
    if (rankingTab === 'TOP_PAID') {
      const items = topPaidRooms.slice(0, 6);
      if (items.length === 0) {
        return <Empty description="Chưa có dữ liệu thu tiền theo phòng" />;
      }
      const maxVal = Math.max(...items.map((r) => Math.max(r.daThu, r.tongPhaiThu)), 1);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {items.map((r, idx) => {
            const pctOfMax = Math.round((r.daThu / maxVal) * 100);
            const rate =
              r.tongPhaiThu > 0 ? Math.round((r.daThu / r.tongPhaiThu) * 100) : 0;
            return (
              <div key={r.phongId}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 4,
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        background: idx === 0 ? '#eff6ff' : '#f1f5f9',
                        color: idx === 0 ? '#1d4ed8' : '#64748b',
                        fontSize: 11,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </span>
                    <strong style={{ color: '#0f172a', fontSize: 13 }}>{r.maPhong}</strong>
                    <span style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r.tenKhu}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <strong style={{ color: '#0f172a', fontSize: 13 }}>{formatVND(r.daThu)}</strong>
                    <Tag
                      color={r.conNo > 0 ? 'warning' : 'success'}
                      style={{ margin: 0, fontSize: 11, borderRadius: 999 }}
                    >
                      {rate}%
                    </Tag>
                  </div>
                </div>
                <Progress
                  percent={pctOfMax}
                  showInfo={false}
                  size="small"
                  strokeColor={r.conNo > 0 ? '#f59e0b' : '#2563eb'}
                  trailColor="#f1f5f9"
                />
              </div>
            );
          })}
        </div>
      );
    }

    if (rankingTab === 'DEBT') {
      const items = debtRooms.slice(0, 6);
      if (items.length === 0) {
        return (
          <div style={{ padding: '28px 0', textAlign: 'center' }}>
            <CheckCircleOutlined style={{ fontSize: 32, color: '#10b981', marginBottom: 8 }} />
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>
              Tuyệt vời! Không có phòng nào còn nợ trong kỳ
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
              Tất cả hóa đơn đang lọc đều đã hoàn tất thanh toán.
            </div>
          </div>
        );
      }
      const maxDebt = Math.max(...items.map((r) => r.conNo), 1);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {items.map((r) => {
            const barPct = Math.round((r.conNo / maxDebt) * 100);
            const shareDebt =
              kpi.totalDebt > 0 ? Math.round((r.conNo / kpi.totalDebt) * 1000) / 10 : 0;
            return (
              <div key={r.phongId}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 4,
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ color: '#0f172a', fontSize: 13 }}>{r.maPhong}</strong>
                    <span style={{ fontSize: 12, color: '#64748b' }}>{r.tenKhu}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ color: '#dc2626', fontSize: 13 }}>{formatVND(r.conNo)}</strong>
                    <span style={{ fontSize: 11, color: '#64748b' }}>({shareDebt}% nợ)</span>
                  </div>
                </div>
                <Progress
                  percent={barPct}
                  showInfo={false}
                  size="small"
                  strokeColor="#ef4444"
                  trailColor="#fee2e2"
                />
              </div>
            );
          })}
        </div>
      );
    }

    // BY_KHU
    if (khuChartData.length === 0) {
      return <Empty description="Chưa có dữ liệu khu nhà" />;
    }
    const maxKhu = Math.max(...khuChartData.map((k) => Math.max(k.daThu, k.tongPhaiThu)), 1);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {khuChartData.map((k) => {
          const barPct = Math.round((k.daThu / maxKhu) * 100);
          const collectPct =
            k.tongPhaiThu > 0 ? Math.round((k.daThu / k.tongPhaiThu) * 100) : 0;
          return (
            <div key={k.tenKhu}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 5,
                  gap: 8,
                }}
              >
                <div>
                  <strong style={{ color: '#0f172a', fontSize: 13 }}>{k.tenKhu}</strong>
                  <span style={{ fontSize: 12, color: '#64748b', marginLeft: 8 }}>
                    {k.occupiedRooms}/{k.totalRooms} phòng ở
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ color: '#059669', fontSize: 13 }}>{formatVND(k.daThu)}</strong>
                  <Tag color={collectPct >= 85 ? 'success' : 'processing'} style={{ margin: 0, fontSize: 11 }}>
                    Thu {collectPct}%
                  </Tag>
                </div>
              </div>
              <Progress
                percent={barPct}
                showInfo={false}
                size="small"
                strokeColor="#10b981"
                trailColor="#f1f5f9"
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div>
      {/* Header gọn + Bộ lọc đồng bộ */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          marginBottom: 18,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#0f172a', fontSize: 22, fontWeight: 700 }}>
            Tổng Quan Nhà Trọ
          </h2>
          <p style={{ margin: '3px 0 0 0', color: '#64748b', fontSize: 13 }}>
            Phân tích từng khoản thu chi trước, sau đó tổng hợp dòng tiền và tỷ lệ thu toàn khu
          </p>
        </div>

        <Space wrap size={10}>
          <Select
            style={{ width: 175 }}
            value={periodFilter}
            onChange={(val) => setPeriodFilter(val)}
            options={periodOptions}
          />
          <Select
            style={{ width: 165 }}
            value={khuFilter}
            onChange={(val) => setKhuFilter(val)}
            options={[
              { value: 'ALL', label: 'Tất cả khu nhà' },
              ...khuOptions.map((k) => ({ value: k, label: k })),
            ]}
          />
          <Tooltip title="Quét ngay hóa đơn quá hạn & hợp đồng sắp/đã hết hạn (tương đương tác vụ chạy tự động 08:00 mỗi ngày)">
            <Button
              icon={<SyncOutlined spin={automationLoading} />}
              loading={automationLoading}
              onClick={handleRunAutomation}
            >
              Quét tự động
            </Button>
          </Tooltip>
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExportCSV}
            disabled={monthlyTableDesc.length === 0}
          >
            Xuất CSV
          </Button>
        </Space>
      </div>

      {/* Cảnh báo hợp đồng sắp/đã hết hạn */}
      {attentionContracts.length > 0 && (
        <Alert
          message={`Có ${attentionContracts.length} hợp đồng sắp hết hạn hoặc đã quá hạn chưa thanh lý`}
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 18, borderRadius: 12 }}
          action={
            <Button size="small" type="primary" ghost onClick={() => navigate('/hop-dong')}>
              Xử lý ngay
            </Button>
          }
        />
      )}

      {/* Thanh chuyển 2 Tab chính gọn kiểu Pill */}
      <div style={{ marginBottom: 20, maxWidth: '100%' }}>
        <Segmented
          size="large"
          style={{ maxWidth: '100%' }}
          value={activeMainTab}
          onChange={(val) => setActiveMainTab(val as 'TAI_CHINH' | 'VAN_HANH')}
          options={[
            {
              value: 'TAI_CHINH',
              label: (
                <span style={{ fontWeight: 600 }}>
                  <DollarOutlined style={{ marginRight: 5 }} />
                  Tài chính
                </span>
              ),
            },
            {
              value: 'VAN_HANH',
              label: (
                <span style={{ fontWeight: 600 }}>
                  <HomeOutlined style={{ marginRight: 5 }} />
                  Vận hành &amp; Phòng trọ ({kpi.occupiedRooms}/{kpi.totalRooms})
                </span>
              ),
            },
          ]}
        />
      </div>

      {activeMainTab === 'TAI_CHINH' ? (
        <div>
          {/* ===============================================================
              PHẦN 1: PHÂN TÁCH TỪNG KHOẢN TIỀN & SO SÁNH RIÊNG
              =============================================================== */}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Phần 1
              </span>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>
                Từng khoản tiền & So sánh riêng
              </strong>
            </div>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Bấm chọn 1 thẻ bên dưới để phóng to biểu đồ riêng của khoản đó
            </span>
          </div>

          {/* 5 Thẻ Khoản Tiền (kiểu FreeDash + TailAdmin) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
              gap: 14,
              marginBottom: 18,
            }}
          >
            {categoryCards.map((cat) => {
              const isSelected = cat.key === selectedCategory;
              return (
                <div
                  key={cat.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedCategory(cat.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedCategory(cat.key);
                    }
                  }}
                  style={{
                    background: '#ffffff',
                    borderRadius: 16,
                    padding: '16px 18px',
                    cursor: 'pointer',
                    border: isSelected ? `2px solid ${cat.color}` : '1px solid #eef2f6',
                    boxShadow: isSelected
                      ? `0 8px 22px ${cat.ringColor}`
                      : '0 2px 8px rgba(15, 23, 42, 0.03)',
                    transition: 'all 0.2s ease',
                    outline: 'none',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 12,
                    }}
                  >
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 11,
                        background: cat.tintBg,
                        color: cat.color,
                        fontSize: 18,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {cat.icon}
                    </div>

                    {cat.delta != null ? (
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: cat.delta >= 0 ? '#dcfce7' : '#fee2e2',
                          color: cat.delta >= 0 ? '#15803d' : '#dc2626',
                        }}
                      >
                        {cat.delta >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}{' '}
                        {Math.abs(cat.delta)}%
                      </span>
                    ) : (
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: isSelected ? cat.tintBg : '#f8fafc',
                          color: isSelected ? cat.color : '#64748b',
                        }}
                      >
                        {cat.badgeText}
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>{cat.label}</div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      color: '#0f172a',
                      marginTop: 2,
                      lineHeight: 1.25,
                    }}
                  >
                    {formatVND(cat.amount)}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 11,
                      color: '#64748b',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {cat.subtext}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Biểu đồ so sánh 1 khoản đang chọn */}
          <Card bordered={false} style={{ ...cardSurfaceStyle, marginBottom: 26 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>
                    {formatVND(activeCategoryMeta.amount)}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '3px 10px',
                      borderRadius: 999,
                      background: activeCategoryMeta.tintBg,
                      color: activeCategoryMeta.color,
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: activeCategoryMeta.color,
                      }}
                    />
                    {activeCategoryMeta.label}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                  {categoryViewMode === 'THANG'
                    ? activeTrendYear != null
                      ? `Xu hướng ${activeCategoryMeta.label.toLowerCase()} (tối đa 5 tháng gần nhất năm ${activeTrendYear})`
                      : `Xu hướng ${activeCategoryMeta.label.toLowerCase()} (5 tháng gần nhất)`
                    : `So sánh ${activeCategoryMeta.label.toLowerCase()} giữa các phòng (từ cao đến thấp)`}
                  {selectedCategory === 'SUA_CHUA' && kpi.tenantRepairPending > 0 && (
                    <span style={{ color: '#ea580c', marginLeft: 8 }}>
                      • Khách chịu chưa lên hóa đơn: {formatVND(kpi.tenantRepairPending)}
                    </span>
                  )}
                </div>
              </div>

              <Segmented
                value={categoryViewMode}
                onChange={(val) => setCategoryViewMode(val as 'THANG' | 'PHONG')}
                options={[
                  { value: 'THANG', label: 'Theo tháng' },
                  { value: 'PHONG', label: 'Theo phòng' },
                ]}
              />
            </div>

            {renderSingleCategoryChart()}
          </Card>

          {/* ===============================================================
              PHẦN 2: TỔNG HỢP CHỐT SỔ TOÀN KHU
              =============================================================== */}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: '#ecfdf5',
                  color: '#047857',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Phần 2
              </span>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>Tổng hợp chốt sổ toàn khu</strong>
            </div>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Tổng từ {scopedInvoices.length} hóa đơn hợp lệ • Quỹ cọc tách riêng
            </span>
          </div>

          {/* Hàng A Tổng hợp: Biểu đồ 2 đường cong mượt Hope UI + Gauge bán nguyệt TailAdmin */}
          <Row gutter={[18, 18]} style={{ marginBottom: 18 }}>
            <Col xs={24} lg={15}>
              <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                      {summaryMode === 'COLLECTED_VS_BILLED'
                        ? formatVND(kpi.totalCollected)
                        : formatVND(kpi.netCashFlow)}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                      {summaryMode === 'COLLECTED_VS_BILLED'
                        ? `Thực thu trong kỳ • Tổng phải thu ${formatShortVND(kpi.totalBilled)} • Biểu đồ 5 tháng gần nhất`
                        : `Thực nhận sau chi bảo trì • Biên dòng tiền ${kpi.netMargin}% • Biểu đồ 5 tháng gần nhất`}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#475569' }}>
                      {summaryMode === 'COLLECTED_VS_BILLED' ? (
                        <>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#2563eb' }} />
                            Phải thu
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
                            Thực thu
                          </span>
                        </>
                      ) : (
                        <>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
                            Thực thu
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f97316' }} />
                            Chi bảo trì (Chủ)
                          </span>
                        </>
                      )}
                    </div>

                    <Segmented
                      size="small"
                      value={summaryMode}
                      onChange={(val) =>
                        setSummaryMode(val as 'COLLECTED_VS_BILLED' | 'NET_CASHFLOW')
                      }
                      options={[
                        { value: 'COLLECTED_VS_BILLED', label: 'Phải thu vs Thực thu' },
                        { value: 'NET_CASHFLOW', label: 'Dòng tiền ròng' },
                      ]}
                    />
                  </div>
                </div>

                {renderSummaryTrendChart()}
              </Card>
            </Col>

            {/* Cột phải: Đồng hồ bán nguyệt Tỷ lệ thu tiền kiểu TailAdmin */}
            <Col xs={24} lg={9}>
              <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                      Tỷ lệ thu tiền
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      Tổng hợp tiến độ thanh toán hóa đơn
                    </div>
                  </div>
                  <Tooltip title="Tỷ lệ = Thực thu / Tổng phải thu trên các hóa đơn hợp lệ">
                    <InfoCircleOutlined style={{ color: '#94a3b8' }} />
                  </Tooltip>
                </div>

                <CollectionSemiGauge
                  percent={kpi.collectionRate}
                  hasInvoices={scopedInvoices.length > 0}
                />

                <div
                  style={{
                    textAlign: 'center',
                    fontSize: 12,
                    color: '#64748b',
                    marginBottom: 14,
                  }}
                >
                  CK: <strong style={{ color: '#0f172a' }}>{formatShortVND(kpi.bankPaid)}</strong>
                  {' • '}
                  Tiền mặt: <strong style={{ color: '#0f172a' }}>{formatShortVND(kpi.cashPaid)}</strong>
                </div>

                {/* 3 số chốt kiểu TailAdmin chia vạch dọc */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    borderTop: '1px solid #eef2f6',
                    borderBottom: '1px solid #eef2f6',
                    padding: '12px 0',
                    marginBottom: 12,
                    textAlign: 'center',
                  }}
                >
                  <Tooltip title={formatVND(kpi.totalBilled)}>
                    <div style={{ padding: '0 6px' }}>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Phải thu</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#1d4ed8', marginTop: 3 }}>
                        {formatShortVND(kpi.totalBilled)}
                      </div>
                    </div>
                  </Tooltip>

                  <Tooltip title={formatVND(kpi.totalDebt)}>
                    <div
                      style={{
                        padding: '0 6px',
                        borderLeft: '1px solid #eef2f6',
                        borderRight: '1px solid #eef2f6',
                      }}
                    >
                      <div style={{ fontSize: 11, color: '#64748b' }}>Còn nợ</div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: kpi.totalDebt > 0 ? '#dc2626' : '#64748b',
                          marginTop: 3,
                        }}
                      >
                        {formatShortVND(kpi.totalDebt)}
                      </div>
                    </div>
                  </Tooltip>

                  <Tooltip
                    title={`Thực thu (${formatVND(kpi.totalCollected)}) − Chi bảo trì chủ trọ (${formatVND(
                      kpi.landlordRepairCost
                    )}) = ${formatVND(kpi.netCashFlow)}`}
                  >
                    <div style={{ padding: '0 6px' }}>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Thực nhận ròng</div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: kpi.netCashFlow >= 0 ? '#059669' : '#dc2626',
                          marginTop: 3,
                        }}
                      >
                        {formatShortVND(kpi.netCashFlow)}
                      </div>
                    </div>
                  </Tooltip>
                </div>

                {/* Dòng nhỏ Quỹ cọc & Nút Thu nợ */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: 12,
                    color: '#475569',
                  }}
                >
                  <Tooltip title="Tiền cọc hợp đồng đang hiệu lực (tách riêng, không tính vào doanh thu)">
                    <span>
                      <SafetyOutlined style={{ color: '#0284c7', marginRight: 5 }} />
                      Quỹ cọc giữ hộ: <strong>{formatVND(kpi.activeDepositPool)}</strong>
                    </span>
                  </Tooltip>

                  {kpi.totalDebt > 0 && (
                    <Button
                      type="link"
                      size="small"
                      style={{ padding: 0, fontWeight: 600 }}
                      onClick={() => navigate('/cong-no')}
                    >
                      Thu nợ ({kpi.debtCount} HĐ) <ArrowRightOutlined />
                    </Button>
                  )}
                </div>
              </Card>
            </Col>
          </Row>

          {/* Hàng B Tổng hợp: Donut mỏng (FreeDash) + Xếp hạng Phòng/Khu (Flowbite + FreeDash) */}
          <Row gutter={[18, 18]}>
            <Col xs={24} lg={10}>
              <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                    Cơ cấu 5 khoản thu
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Tỷ trọng từng khoản cấu thành hóa đơn
                  </div>
                </div>

                {totalBreakdown > 0 ? (
                  <>
                    <div style={{ position: 'relative', height: 210 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={revenueBreakdownData.filter((d) => d.value > 0)}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={64}
                            outerRadius={86}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {revenueBreakdownData
                              .filter((d) => d.value > 0)
                              .map((entry, idx) => (
                                <Cell key={idx} fill={entry.color} />
                              ))}
                          </Pie>
                          <RechartsTooltip content={<PieVndTooltip total={totalBreakdown} />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          pointerEvents: 'none',
                        }}
                      >
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                          {formatShortVND(totalBreakdown)}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Tổng phải thu</div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        marginTop: 8,
                      }}
                    >
                      {revenueBreakdownData.map((item) => {
                        const pct =
                          totalBreakdown > 0
                            ? Math.round((item.value / totalBreakdown) * 1000) / 10
                            : 0;
                        return (
                          <div
                            key={item.name}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: 13,
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569' }}>
                              <span
                                style={{
                                  width: 9,
                                  height: 9,
                                  borderRadius: '50%',
                                  background: item.color,
                                }}
                              />
                              {item.name}
                            </span>
                            <span>
                              <span style={{ fontSize: 12, color: '#94a3b8', marginRight: 8 }}>
                                {pct}%
                              </span>
                              <strong style={{ color: '#0f172a' }}>{formatVND(item.value)}</strong>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <Empty description="Chưa có doanh thu hóa đơn trong kỳ" />
                )}
              </Card>
            </Col>

            <Col xs={24} lg={14}>
              <Card
                bordered={false}
                style={{
                  ...cardSurfaceStyle,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                }}
                styles={{
                  body: {
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    flex: 1,
                  },
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      marginBottom: 16,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                        Xếp hạng Phòng & Khu nhà
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Đối chiếu nhanh tình hình đóng tiền theo từng phòng
                      </div>
                    </div>

                    <Segmented
                      size="small"
                      value={rankingTab}
                      onChange={(val) => setRankingTab(val as 'TOP_PAID' | 'DEBT' | 'BY_KHU')}
                      options={[
                        { value: 'TOP_PAID', label: 'Top thu cao' },
                        { value: 'DEBT', label: `Đang nợ (${debtRooms.length})` },
                        { value: 'BY_KHU', label: 'Theo khu' },
                      ]}
                    />
                  </div>

                  {renderRankingList()}
                </div>

                <div
                  style={{
                    marginTop: 18,
                    paddingTop: 12,
                    borderTop: '1px solid #eef2f6',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>
                    {monthlyTableDesc.length} kỳ tháng • {roomComparisonRows.length} phòng trong phạm vi lọc
                  </span>
                  <Button
                    type="primary"
                    ghost
                    icon={<TableOutlined />}
                    onClick={() => setDetailModalOpen(true)}
                  >
                    Xem bảng đối chiếu chi tiết <ArrowRightOutlined />
                  </Button>
                </div>
              </Card>
            </Col>
          </Row>
        </div>
      ) : (
        /* ===============================================================
           TAB 2: VẬN HÀNH & PHÒNG TRỌ
           =============================================================== */
        <div>
          <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
            <Col xs={24} sm={12} lg={6}>
              <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>TỔNG SỐ PHÒNG</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 6 }}>
                  {kpi.totalRooms} phòng
                </div>
                <Progress percent={kpi.occupancyRate} size="small" strokeColor="#2563eb" style={{ marginTop: 8 }} />
                <div style={{ fontSize: 12, color: '#64748b' }}>Tỷ lệ lấp đầy: {kpi.occupancyRate}%</div>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>PHÒNG ĐANG THUÊ</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#2563eb', marginTop: 6 }}>
                  {kpi.occupiedRooms} phòng
                </div>
                <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
                  Đã cọc chờ nhận: <Tag color="purple">{kpi.reservedRooms} phòng</Tag>
                </div>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>PHÒNG ĐANG TRỐNG</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#10b981', marginTop: 6 }}>
                  {kpi.vacantRooms} phòng
                </div>
                <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
                  Sẵn sàng đón khách vào ở ngay
                </div>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>ĐANG SỬA CHỮA / BẢO TRÌ</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#f97316', marginTop: 6 }}>
                  {kpi.repairingRooms} phòng
                </div>
                <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
                  Cần nghiệm thu trước khi mở thuê
                </div>
              </Card>
            </Col>
          </Row>

          <Card bordered={false} style={{ ...cardSurfaceStyle, marginBottom: 20 }} title="Thao Tác Nghiệp Vụ Nhanh">
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={6}>
                <Button
                  block
                  size="large"
                  icon={<HomeOutlined style={{ color: '#2563eb' }} />}
                  onClick={() => navigate('/phong')}
                  style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
                >
                  Xem phòng trọ
                </Button>
              </Col>
              <Col xs={12} sm={6}>
                <Button
                  block
                  size="large"
                  icon={<WalletOutlined style={{ color: '#059669' }} />}
                  onClick={() => navigate('/hoa-don')}
                  style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
                >
                  Hóa đơn & Thu tiền
                </Button>
              </Col>
              <Col xs={12} sm={6}>
                <Button
                  block
                  size="large"
                  icon={<ThunderboltOutlined style={{ color: '#d97706' }} />}
                  onClick={() => navigate('/dien-nuoc')}
                  style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
                >
                  Ghi chỉ số điện nước
                </Button>
              </Col>
              <Col xs={12} sm={6}>
                <Button
                  block
                  size="large"
                  icon={<ToolOutlined style={{ color: '#dc2626' }} />}
                  onClick={() => navigate('/sua-chua')}
                  style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
                >
                  Báo hỏng & Sửa chữa
                </Button>
              </Col>
            </Row>
          </Card>

          <Card
            bordered={false}
            title={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span>Sơ Đồ Trạng Thái Phòng Trọ Trực Quan</span>
                <Space size="middle" wrap>
                  <span style={{ fontSize: 12 }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#10b981', marginRight: 4 }} />
                    Trống
                  </span>
                  <span style={{ fontSize: 12 }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#3b82f6', marginRight: 4 }} />
                    Đang thuê
                  </span>
                  <span style={{ fontSize: 12 }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#8b5cf6', marginRight: 4 }} />
                    Đã đặt
                  </span>
                  <span style={{ fontSize: 12 }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#f97316', marginRight: 4 }} />
                    Sửa chữa
                  </span>
                  <span style={{ fontSize: 12 }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#eab308', marginRight: 4 }} />
                    Chờ thanh lý
                  </span>
                  <span style={{ fontSize: 12 }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#ef4444', marginRight: 4 }} />
                    Ngưng dùng
                  </span>
                </Space>
              </div>
            }
            style={{ ...cardSurfaceStyle, marginBottom: 20 }}
            extra={
              <Button type="link" onClick={() => navigate('/phong')}>
                Xem danh sách phòng <ArrowRightOutlined />
              </Button>
            }
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
              {scopedPhongs.map((p) => {
                const color = getStatusColor(p.trangThai);
                return (
                  <div
                    key={p.id}
                    onClick={() => navigate('/phong')}
                    style={{
                      border: `2px solid ${color}`,
                      borderRadius: 12,
                      padding: '12px 14px',
                      background: '#fff',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 16, color: '#1e293b' }}>{p.maPhong}</strong>
                      <Tag color={color} style={{ margin: 0, fontWeight: 500, fontSize: 11 }}>
                        {getStatusText(p.trangThai)}
                      </Tag>
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                      {p.tenKhu} - Tầng {p.tang}
                    </div>
                    <div style={{ marginTop: 4, fontWeight: 600, color: '#0f172a', fontSize: 13 }}>
                      {formatVND(p.giaThue)}/tháng
                    </div>
                    {(p.danhSachNguoiO && p.danhSachNguoiO.length > 0) ||
                    (p.nguoiDangO && p.nguoiDangO.length > 0) ? (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 11,
                          color: '#3b82f6',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {p.nguoiDaiDienTen
                          ? `👑 ${p.nguoiDaiDienTen} (${p.danhSachNguoiO?.length || p.nguoiDangO?.length || 1}/${p.soNguoiToiDa})`
                          : `👤 ${p.nguoiDangO?.join(', ')}`}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Card>

          <Card
            bordered={false}
            title="Hợp Đồng Cần Chú Ý (Sắp Hết Hạn / Quá Hạn Chưa Thanh Lý)"
            style={cardSurfaceStyle}
            extra={
              <Button type="link" onClick={() => navigate('/hop-dong')}>
                Xem tất cả hợp đồng <ArrowRightOutlined />
              </Button>
            }
          >
            <Table
              dataSource={attentionContracts}
              columns={contractColumns}
              rowKey="id"
              pagination={false}
              size="middle"
              locale={{
                emptyText: 'Hiện không có hợp đồng nào sắp hết hạn hoặc quá hạn cần thanh lý',
              }}
            />
          </Card>
        </div>
      )}

      {/* Modal Bảng đối chiếu tài chính chi tiết theo Tháng & Phòng */}
      <Modal
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={null}
        width="min(1160px, 94vw)"
        centered
        styles={{ body: { maxHeight: '78vh', overflowY: 'auto' } }}
        title={
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              paddingRight: 28,
            }}
          >
            <span>Bảng Đối Chiếu Thu – Chi – Công Nợ Chi Tiết</span>
            <Button
              size="small"
              icon={<DownloadOutlined />}
              onClick={handleExportCSV}
              disabled={monthlyTableDesc.length === 0}
            >
              Xuất báo cáo CSV
            </Button>
          </div>
        }
      >
        <Tabs
          defaultActiveKey="MONTH"
          items={[
            {
              key: 'MONTH',
              label: `Tổng hợp theo Tháng (${monthlyTableDesc.length} kỳ)`,
              children: (
                <Table
                  columns={monthlyColumns}
                  dataSource={monthlyTableDesc}
                  rowKey="key"
                  pagination={{
                    defaultPageSize: 5,
                    showSizeChanger: true,
                    pageSizeOptions: ['5', '8', '10', '20'],
                    size: 'small',
                    showTotal: (total, range) => `${range[0]}–${range[1]} / ${total} kỳ`,
                  }}
                  scroll={{ x: 'max-content' }}
                  size="small"
                  summary={(pageData) => {
                    if (pageData.length === 0) return null;
                    const sum = monthlyTableDesc.reduce(
                      (acc, r) => ({
                        tienPhong: acc.tienPhong + r.tienPhong,
                        tienDien: acc.tienDien + r.tienDien,
                        tienNuoc: acc.tienNuoc + r.tienNuoc,
                        tienDichVu: acc.tienDichVu + r.tienDichVu,
                        suaChuaKhach: acc.suaChuaKhach + r.tienSuaChuaKhach,
                        tongPhaiThu: acc.tongPhaiThu + r.tongPhaiThu,
                        daThu: acc.daThu + r.daThu,
                        conNo: acc.conNo + r.conNo,
                        baoTri: acc.baoTri + r.chiBaoTriChuTro,
                        rong: acc.rong + r.dongTienRong,
                      }),
                      {
                        tienPhong: 0,
                        tienDien: 0,
                        tienNuoc: 0,
                        tienDichVu: 0,
                        suaChuaKhach: 0,
                        tongPhaiThu: 0,
                        daThu: 0,
                        conNo: 0,
                        baoTri: 0,
                        rong: 0,
                      }
                    );
                    const rate =
                      sum.tongPhaiThu > 0 ? Math.round((sum.daThu / sum.tongPhaiThu) * 1000) / 10 : 0;
                    return (
                      <Table.Summary.Row style={{ background: '#f8fafc', fontWeight: 700 }}>
                        <Table.Summary.Cell index={0}>Tổng cộng</Table.Summary.Cell>
                        <Table.Summary.Cell index={1} align="right">{formatVND(sum.tienPhong)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={2} align="right">{formatVND(sum.tienDien)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={3} align="right">{formatVND(sum.tienNuoc)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={4} align="right">{formatVND(sum.tienDichVu)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={5} align="right">{formatVND(sum.suaChuaKhach)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={6} align="right">
                          <span style={{ color: '#1d4ed8' }}>{formatVND(sum.tongPhaiThu)}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={7} align="right">
                          <span style={{ color: '#059669' }}>{formatVND(sum.daThu)}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={8} align="right">
                          <span style={{ color: '#dc2626' }}>{formatVND(sum.conNo)}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={9} align="right">
                          <span style={{ color: '#ea580c' }}>{formatVND(sum.baoTri)}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={10} align="right">
                          <span style={{ color: '#7c3aed' }}>{formatVND(sum.rong)}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={11} align="center">{rate}%</Table.Summary.Cell>
                      </Table.Summary.Row>
                    );
                  }}
                />
              ),
            },
            {
              key: 'ROOM',
              label: `Đối chiếu theo Phòng (${roomComparisonRows.length} phòng)`,
              children: (
                <Table
                  columns={roomColumns}
                  dataSource={roomComparisonRows}
                  rowKey="key"
                  pagination={{
                    defaultPageSize: 5,
                    showSizeChanger: true,
                    pageSizeOptions: ['5', '8', '10', '20'],
                    size: 'small',
                    showTotal: (total, range) => `${range[0]}–${range[1]} / ${total} phòng`,
                  }}
                  scroll={{ x: 'max-content' }}
                  size="small"
                />
              ),
            },
          ]}
        />
      </Modal>
    </div>
  );
};
