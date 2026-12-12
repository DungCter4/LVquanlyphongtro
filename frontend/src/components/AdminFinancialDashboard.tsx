import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Progress,
  Row,
  Segmented,
  Select,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  BankOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  DownloadOutlined,
  FundOutlined,
  HomeOutlined,
  InfoCircleOutlined,
  SafetyOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  WalletOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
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
import { DashboardThongKe } from '../api/services';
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
        borderRadius: 10,
        padding: '10px 14px',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
        minWidth: 210,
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
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: entry.color || '#3b82f6',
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
  dienNuoc: number;
  tienDichVu: number;
  tienSuaChuaKhach: number;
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
  const { phongList, hopDongList, hoaDonList, yeuCauList } = useData();

  const [periodFilter, setPeriodFilter] = useState<string>('ALL');
  const [khuFilter, setKhuFilter] = useState<string>('ALL');
  const [compareMode, setCompareMode] = useState<'PHONG' | 'KHU' | 'KENH_THU'>('PHONG');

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

  // Tập các tùy chọn kỳ tháng & năm từ Hóa đơn + Yêu cầu sửa chữa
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

  // KPI tổng hợp theo phạm vi đang lọc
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
      (inv.lichSuThanhToan || []).forEach((tt) => {
        if (tt.phuongThuc === 'CHUYEN_KHOAN') recordedBank += Number(tt.soTien || 0);
        else recordedCash += Number(tt.soTien || 0);
      });
      bankPaid += recordedBank;
      cashPaid += recordedCash + Math.max(0, paid - (recordedBank + recordedCash));
    });

    let landlordRepairCost = 0;
    let landlordRepairCount = 0;
    let tenantRepairReported = 0;
    let tenantRepairPending = 0;

    scopedRepairs.forEach((yc: YeuCauSuaChuaItem) => {
      const cost = Number(yc.chiPhi || 0);
      if (cost <= 0) return;
      if (yc.benChiTra === 'KHACH_THUE') {
        tenantRepairReported += cost;
        if (!yc.maHoaDon && yc.trangThai === 'DA_SUA') {
          tenantRepairPending += cost;
        }
      } else {
        landlordRepairCost += cost;
        landlordRepairCount++;
      }
    });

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

    // So sánh % với tháng trước nếu đang lọc theo 1 tháng cụ thể
    let prevMonthBilledDelta: number | null = null;
    if (periodFilter.startsWith('MONTH:')) {
      const [fy, fm] = periodFilter.slice(6).split('-').map(Number);
      const prevDate = new Date(fy, fm - 2, 1);
      const py = prevDate.getFullYear();
      const pm = prevDate.getMonth() + 1;
      const prevBilled = validInvoicesAll
        .filter(
          (h) => matchesKhu(h.phongId, h.maPhong, h.tenKhu) && h.thang === pm && h.nam === py
        )
        .reduce((sum, h) => sum + Number(h.tongTien || 0), 0);
      if (prevBilled > 0) {
        prevMonthBilledDelta = Math.round(((totalBilled - prevBilled) / prevBilled) * 1000) / 10;
      }
    }

    return {
      tienPhong,
      tienDien,
      tienNuoc,
      tienDichVu,
      tienSuaChuaKhach,
      totalBilled,
      totalCollected,
      totalDebt,
      debtCount,
      overdueCount,
      bankPaid,
      cashPaid,
      landlordRepairCost,
      landlordRepairCount,
      tenantRepairReported,
      tenantRepairPending,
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
      prevMonthBilledDelta,
    };
  }, [
    scopedInvoices,
    scopedRepairs,
    scopedContracts,
    scopedPhongs,
    validInvoicesAll,
    khuFilter,
    periodFilter,
    dashboardStats,
  ]);

  // Chuỗi dữ liệu theo từng tháng cho Biểu đồ 1, Biểu đồ 3 và Bảng 1
  // Khi đang lọc 1 tháng cụ thể, timeline giữ toàn bộ các tháng cùng năm đó (theo khu) để vẫn thấy được đường xu hướng
  const monthlyRowsAsc: MonthlyRow[] = useMemo(() => {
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

    // Bổ sung tháng rỗng trong sortedPeriodsAsc cùng năm nếu có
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

    return Array.from(bucket.values())
      .map((r) => ({
        ...r,
        dongTienRong: r.daThu - r.chiBaoTriChuTro,
        tyLeThu: r.tongPhaiThu > 0 ? Math.round((r.daThu / r.tongPhaiThu) * 1000) / 10 : 0,
      }))
      .sort((a, b) => a.key.localeCompare(b.key));
  }, [validInvoicesAll, yeuCauList, sortedPeriodsAsc, khuFilter, periodFilter, roomById, roomByCode]);

  const monthlyTableDesc = useMemo(() => [...monthlyRowsAsc].reverse(), [monthlyRowsAsc]);

  // Cơ cấu 5 khoản thu (Biểu đồ Donut)
  const revenueBreakdownData = useMemo(() => {
    const items = [
      { name: 'Tiền thuê phòng', value: kpi.tienPhong, color: '#2563eb' },
      { name: 'Tiền điện', value: kpi.tienDien, color: '#f59e0b' },
      { name: 'Tiền nước', value: kpi.tienNuoc, color: '#06b6d4' },
      { name: 'Tiền dịch vụ', value: kpi.tienDichVu, color: '#8b5cf6' },
      { name: 'Sửa chữa (Khách chịu)', value: kpi.tienSuaChuaKhach, color: '#f97316' },
    ];
    return items;
  }, [kpi]);

  const totalBreakdown = revenueBreakdownData.reduce((s, i) => s + i.value, 0);

  // Bảng & Biểu đồ so sánh theo từng phòng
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
        dienNuoc: 0,
        tienDichVu: 0,
        tienSuaChuaKhach: 0,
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
      target.tienPhong += Number(inv.tienPhong || 0);
      target.dienNuoc += Number(inv.tienDien || 0) + Number(inv.tienNuoc || 0);
      target.tienDichVu += Number(inv.tienDichVu || 0);
      target.tienSuaChuaKhach += getInvoiceRepairFee(inv);
      target.tongPhaiThu += Number(inv.tongTien || 0);
      target.daThu += Number(inv.daThanhToan || 0);
      target.conNo += Number(inv.conLai || 0);
      target.soHoaDon += 1;
    });

    scopedRepairs.forEach((yc) => {
      if (yc.benChiTra === 'KHACH_THUE') return;
      const target = map.get(yc.phongId);
      if (target) {
        target.chiBaoTriChuTro += Number(yc.chiPhi || 0);
      }
    });

    return Array.from(map.values()).sort((a, b) => a.maPhong.localeCompare(b.maPhong, 'vi'));
  }, [scopedPhongs, scopedInvoices, scopedRepairs]);

  const roomChartData = useMemo(
    () =>
      roomComparisonRows.filter(
        (r) => r.tongPhaiThu > 0 || r.chiBaoTriChuTro > 0 || r.trangThai === TrangThaiPhong.DANG_THUE
      ),
    [roomComparisonRows]
  );

  // So sánh theo khu nhà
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

    return Array.from(map.values()).sort((a, b) => a.tenKhu.localeCompare(b.tenKhu, 'vi'));
  }, [phongList, validInvoicesAll, periodFilter, roomById, roomByCode]);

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
      title: 'Chi bảo trì (Chủ trọ)',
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
      title: 'Dòng tiền ròng',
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
      title: 'Điện + Nước',
      dataIndex: 'dienNuoc',
      key: 'dienNuoc',
      align: 'right',
      render: (v: number) => formatVND(v),
    },
    {
      title: 'Dịch vụ',
      dataIndex: 'tienDichVu',
      key: 'tienDichVu',
      align: 'right',
      render: (v: number) => formatVND(v),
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
      title: 'Chi bảo trì (Chủ trọ)',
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

  return (
    <div>
      {/* Header & Thanh lọc đồng bộ */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#0f172a', fontSize: 22 }}>
            Tổng Quan Tài Chính & Vận Hành Nhà Trọ
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: 13 }}>
            Theo dõi đầy đủ doanh thu phát sinh, thực thu, công nợ, chi phí bảo trì và dòng tiền ròng từ dữ liệu thực tế
          </p>
        </div>

        <Space wrap size={10}>
          <Select
            style={{ width: 190 }}
            value={periodFilter}
            onChange={(val) => setPeriodFilter(val)}
            options={periodOptions}
          />
          <Select
            style={{ width: 170 }}
            value={khuFilter}
            onChange={(val) => setKhuFilter(val)}
            options={[
              { value: 'ALL', label: 'Tất cả khu nhà' },
              ...khuOptions.map((k) => ({ value: k, label: k })),
            ]}
          />
          <Button icon={<DownloadOutlined />} onClick={handleExportCSV} disabled={monthlyTableDesc.length === 0}>
            Xuất báo cáo CSV
          </Button>
        </Space>
      </div>

      {/* Cảnh báo hợp đồng sắp/đã hết hạn */}
      {attentionContracts.length > 0 && (
        <Alert
          message={`Có ${attentionContracts.length} hợp đồng cần xử lý gia hạn hoặc thanh lý`}
          description="Kiểm tra các hợp đồng sắp hết hạn hoặc đã quá hạn chưa làm thủ tục hoàn cọc để cập nhật kịp thời."
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 20, borderRadius: 12 }}
          action={
            <Button size="small" type="primary" ghost onClick={() => navigate('/hop-dong')}>
              Xử lý ngay
            </Button>
          }
        />
      )}

      {/* Tầng 2: 6 Thẻ KPI Tài chính & Vận hành */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* KPI 1: Tổng doanh thu phát sinh */}
        <Col xs={24} md={8}>
          <Card
            bordered={false}
            style={{
              borderRadius: 14,
              borderTop: '4px solid #2563eb',
              boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
              height: '100%',
            }}
          >
            <Statistic
              title={
                <span style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>
                  TỔNG DOANH THU PHÁT SINH (PHẢI THU)
                </span>
              }
              value={kpi.totalBilled}
              formatter={(v) => formatVND(Number(v))}
              valueStyle={{ color: '#1d4ed8', fontWeight: 700, fontSize: 24 }}
              prefix={<DollarOutlined />}
            />
            <div
              style={{
                marginTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 12,
                color: '#64748b',
              }}
            >
              <span>Từ {scopedInvoices.length} hóa đơn hợp lệ</span>
              {kpi.prevMonthBilledDelta != null ? (
                <Tag color={kpi.prevMonthBilledDelta >= 0 ? 'success' : 'error'} style={{ margin: 0 }}>
                  {kpi.prevMonthBilledDelta >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}{' '}
                  {Math.abs(kpi.prevMonthBilledDelta)}% so với tháng trước
                </Tag>
              ) : (
                <span>Dự kiến/tháng: {formatShortVND(kpi.estimatedMonthlyRent)}</span>
              )}
            </div>
          </Card>
        </Col>

        {/* KPI 2: Thực thu */}
        <Col xs={24} md={8}>
          <Card
            bordered={false}
            style={{
              borderRadius: 14,
              borderTop: '4px solid #059669',
              boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
              height: '100%',
            }}
          >
            <Statistic
              title={
                <span style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>
                  THỰC THU (TIỀN ĐÃ VÀO TÚI)
                </span>
              }
              value={kpi.totalCollected}
              formatter={(v) => formatVND(Number(v))}
              valueStyle={{ color: '#059669', fontWeight: 700, fontSize: 24 }}
              prefix={<CheckCircleOutlined />}
            />
            <Progress
              percent={kpi.collectionRate}
              size="small"
              strokeColor="#059669"
              style={{ marginTop: 6, marginBottom: 4 }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748b' }}>
              <span>CK: {formatShortVND(kpi.bankPaid)}</span>
              <span>Tiền mặt: {formatShortVND(kpi.cashPaid)}</span>
            </div>
          </Card>
        </Col>

        {/* KPI 3: Tổng công nợ */}
        <Col xs={24} md={8}>
          <Card
            bordered={false}
            onClick={() => navigate('/cong-no')}
            style={{
              borderRadius: 14,
              borderTop: '4px solid #dc2626',
              boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
              cursor: 'pointer',
              height: '100%',
            }}
          >
            <Statistic
              title={
                <span style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>
                  TỔNG CÔNG NỢ CHƯA THU
                </span>
              }
              value={kpi.totalDebt}
              formatter={(v) => formatVND(Number(v))}
              valueStyle={{ color: '#dc2626', fontWeight: 700, fontSize: 24 }}
              prefix={<WarningOutlined />}
            />
            <div
              style={{
                marginTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                color: '#dc2626',
              }}
            >
              <span>
                {kpi.debtCount} hóa đơn nợ {kpi.overdueCount > 0 ? `(${kpi.overdueCount} quá hạn)` : ''}
              </span>
              <span style={{ fontWeight: 600 }}>Xem công nợ →</span>
            </div>
          </Card>
        </Col>

        {/* KPI 4: Chi phí bảo trì (Chủ trọ chi) */}
        <Col xs={24} md={8}>
          <Card
            bordered={false}
            onClick={() => navigate('/sua-chua')}
            style={{
              borderRadius: 14,
              borderTop: '4px solid #ea580c',
              boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
              cursor: 'pointer',
              height: '100%',
            }}
          >
            <Statistic
              title={
                <span style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>
                  CHI PHÍ BẢO TRÌ (CHỦ TRỌ CHI)
                </span>
              }
              value={kpi.landlordRepairCost}
              formatter={(v) => formatVND(Number(v))}
              valueStyle={{ color: '#ea580c', fontWeight: 700, fontSize: 24 }}
              prefix={<ToolOutlined />}
            />
            <div
              style={{
                marginTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                color: '#64748b',
              }}
            >
              <span>{kpi.landlordRepairCount} phiếu chủ trọ chịu</span>
              <span style={{ color: '#b45309' }}>
                Khách chịu: {formatVND(kpi.tenantRepairReported)}
              </span>
            </div>
          </Card>
        </Col>

        {/* KPI 5: Dòng tiền ròng */}
        <Col xs={24} md={8}>
          <Card
            bordered={false}
            style={{
              borderRadius: 14,
              borderTop: '4px solid #7c3aed',
              boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
              height: '100%',
            }}
          >
            <Statistic
              title={
                <span style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>
                  DÒNG TIỀN RÒNG (THỰC THU − BẢO TRÌ){' '}
                  <Tooltip title="Bằng Thực thu (tiền đã vào) trừ Chi phí bảo trì do Chủ trọ chi trả">
                    <InfoCircleOutlined style={{ color: '#94a3b8' }} />
                  </Tooltip>
                </span>
              }
              value={kpi.netCashFlow}
              formatter={(v) => formatVND(Number(v))}
              valueStyle={{
                color: kpi.netCashFlow >= 0 ? '#7c3aed' : '#dc2626',
                fontWeight: 700,
                fontSize: 24,
              }}
              prefix={<FundOutlined />}
            />
            <div
              style={{
                marginTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                color: '#64748b',
              }}
            >
              <span>Biên dòng tiền ròng:</span>
              <Tag color="purple" style={{ margin: 0 }}>
                {kpi.netMargin}% trên thực thu
              </Tag>
            </div>
          </Card>
        </Col>

        {/* KPI 6: Quỹ tiền cọc & Tình trạng phòng */}
        <Col xs={24} md={8}>
          <Card
            bordered={false}
            onClick={() => navigate('/phong')}
            style={{
              borderRadius: 14,
              borderTop: '4px solid #0891b2',
              boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
              cursor: 'pointer',
              height: '100%',
            }}
          >
            <Statistic
              title={
                <span style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>
                  QUỸ TIỀN CỌC ĐANG GIỮ ({kpi.occupancyRate}% LẤP ĐẦY)
                </span>
              }
              value={kpi.activeDepositPool}
              formatter={(v) => formatVND(Number(v))}
              valueStyle={{ color: '#0e7490', fontWeight: 700, fontSize: 24 }}
              prefix={<SafetyOutlined />}
            />
            <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <Tag color="blue" style={{ margin: 0 }}>
                Thuê: {kpi.occupiedRooms}/{kpi.totalRooms}
              </Tag>
              <Tag color="green" style={{ margin: 0 }}>
                Trống: {kpi.vacantRooms}
              </Tag>
              {kpi.reservedRooms > 0 && (
                <Tag color="purple" style={{ margin: 0 }}>
                  Đặt cọc: {kpi.reservedRooms}
                </Tag>
              )}
              {kpi.repairingRooms > 0 && (
                <Tag color="orange" style={{ margin: 0 }}>
                  Bảo trì: {kpi.repairingRooms}
                </Tag>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Tầng 3: 4 Biểu đồ phân tích tài chính (Recharts) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* Biểu đồ 1: Xu hướng Thu - Chi - Công nợ theo tháng */}
        <Col xs={24} xl={15}>
          <Card
            bordered={false}
            style={{ borderRadius: 14, boxShadow: '0 2px 8px rgba(15,23,42,0.05)', height: '100%' }}
            title={
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>
                  Xu Hướng Thu – Chi – Công Nợ Theo Tháng
                </div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>
                  So sánh tổng phải thu, thực thu, công nợ tồn đọng, chi bảo trì chủ trọ và dòng tiền ròng
                </div>
              </div>
            }
          >
            {monthlyRowsAsc.length === 0 ? (
              <Empty description="Chưa có dữ liệu hóa đơn / bảo trì trong phạm vi đã chọn" />
            ) : (
              <div style={{ width: '100%', height: 310 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthlyRowsAsc} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} />
                    <YAxis tickFormatter={formatShortVND} tick={{ fill: '#64748b', fontSize: 11 }} width={58} />
                    <RechartsTooltip content={<VndChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="tongPhaiThu" name="Tổng phải thu" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="daThu" name="Thực thu" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="conNo" name="Còn nợ" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="chiBaoTriChuTro" name="Chi bảo trì (Chủ trọ)" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Line
                      type="monotone"
                      dataKey="dongTienRong"
                      name="Dòng tiền ròng"
                      stroke="#7c3aed"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#7c3aed' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Biểu đồ 2: Cơ cấu 5 khoản thu (Donut) */}
        <Col xs={24} xl={9}>
          <Card
            bordered={false}
            style={{ borderRadius: 14, boxShadow: '0 2px 8px rgba(15,23,42,0.05)', height: '100%' }}
            title={
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>Cơ Cấu 5 Khoản Thu</div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>
                  Tỷ trọng Tiền phòng, Điện, Nước, Dịch vụ & Sửa chữa khách chịu
                </div>
              </div>
            }
          >
            {totalBreakdown <= 0 ? (
              <Empty description="Chưa có dữ liệu doanh thu trong kỳ đã chọn" />
            ) : (
              <div>
                <div style={{ width: '100%', height: 195 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={revenueBreakdownData.filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={2}
                      >
                        {revenueBreakdownData
                          .filter((d) => d.value > 0)
                          .map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                      </Pie>
                      <RechartsTooltip content={<PieVndTooltip total={totalBreakdown} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {revenueBreakdownData.map((item) => {
                    const pct = totalBreakdown > 0 ? ((item.value / totalBreakdown) * 100).toFixed(1) : '0.0';
                    return (
                      <div
                        key={item.name}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: 12,
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#334155' }}>
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 3,
                              background: item.color,
                              display: 'inline-block',
                            }}
                          />
                          {item.name}
                        </span>
                        <span>
                          <strong style={{ color: '#0f172a' }}>{formatVND(item.value)}</strong>{' '}
                          <span style={{ color: '#64748b' }}>({pct}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        </Col>

        {/* Biểu đồ 3: Chi tiết 5 khoản thu qua từng tháng (Cột chồng) */}
        <Col xs={24} xl={12}>
          <Card
            bordered={false}
            style={{ borderRadius: 14, boxShadow: '0 2px 8px rgba(15,23,42,0.05)', height: '100%' }}
            title={
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>
                  So Sánh Mức Chi Tiêu Từng Khoản Theo Tháng
                </div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>
                  Phân tách mức tăng/giảm của Tiền phòng, Điện, Nước, Dịch vụ và Phí sửa chữa
                </div>
              </div>
            }
          >
            {monthlyRowsAsc.length === 0 ? (
              <Empty description="Chưa có dữ liệu hóa đơn theo tháng" />
            ) : (
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyRowsAsc} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} />
                    <YAxis tickFormatter={formatShortVND} tick={{ fill: '#64748b', fontSize: 11 }} width={58} />
                    <RechartsTooltip content={<VndChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="tienPhong" name="Tiền phòng" stackId="rev" fill="#2563eb" maxBarSize={44} />
                    <Bar dataKey="tienDien" name="Tiền điện" stackId="rev" fill="#f59e0b" maxBarSize={44} />
                    <Bar dataKey="tienNuoc" name="Tiền nước" stackId="rev" fill="#06b6d4" maxBarSize={44} />
                    <Bar dataKey="tienDichVu" name="Tiền dịch vụ" stackId="rev" fill="#8b5cf6" maxBarSize={44} />
                    <Bar
                      dataKey="tienSuaChuaKhach"
                      name="Sửa chữa (Khách)"
                      stackId="rev"
                      fill="#f97316"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={44}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Biểu đồ 4: So sánh đa chiều (Theo phòng / Theo khu nhà / Thu & Sửa chữa) */}
        <Col xs={24} xl={12}>
          <Card
            bordered={false}
            style={{ borderRadius: 14, boxShadow: '0 2px 8px rgba(15,23,42,0.05)', height: '100%' }}
            title={<span style={{ fontWeight: 700, color: '#0f172a' }}>So Sánh Đa Chiều</span>}
            extra={
              <Segmented
                size="small"
                value={compareMode}
                onChange={(val) => setCompareMode(val as 'PHONG' | 'KHU' | 'KENH_THU')}
                options={[
                  { label: 'Theo phòng', value: 'PHONG' },
                  { label: 'Theo khu', value: 'KHU' },
                  { label: 'Thu & Sửa chữa', value: 'KENH_THU' },
                ]}
              />
            }
          >
            {compareMode === 'PHONG' &&
              (roomChartData.length === 0 ? (
                <Empty description="Chưa có dữ liệu tài chính theo phòng" />
              ) : (
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={roomChartData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="maPhong" tick={{ fill: '#475569', fontSize: 12 }} />
                      <YAxis tickFormatter={formatShortVND} tick={{ fill: '#64748b', fontSize: 11 }} width={58} />
                      <RechartsTooltip content={<VndChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="daThu" name="Đã thu" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      <Bar dataKey="conNo" name="Còn nợ" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      <Bar dataKey="chiBaoTriChuTro" name="Chi bảo trì (Chủ trọ)" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ))}

            {compareMode === 'KHU' &&
              (khuChartData.length === 0 ? (
                <Empty description="Chưa có dữ liệu theo khu nhà" />
              ) : (
                <div>
                  <div style={{ width: '100%', height: 225 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={khuChartData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="tenKhu" tick={{ fill: '#475569', fontSize: 12 }} />
                        <YAxis tickFormatter={formatShortVND} tick={{ fill: '#64748b', fontSize: 11 }} width={58} />
                        <RechartsTooltip content={<VndChartTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="tongPhaiThu" name="Tổng phải thu" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={36} />
                        <Bar dataKey="daThu" name="Đã thu" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={36} />
                        <Bar dataKey="conNo" name="Còn nợ" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={36} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <Row gutter={[12, 12]} style={{ marginTop: 8 }}>
                    {khuChartData.map((k) => {
                      const fillPct = k.totalRooms > 0 ? Math.round((k.occupiedRooms / k.totalRooms) * 100) : 0;
                      return (
                        <Col span={12} key={k.tenKhu}>
                          <div
                            style={{
                              padding: '8px 12px',
                              borderRadius: 8,
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              fontSize: 12,
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <strong>{k.tenKhu}</strong>
                              <span style={{ color: '#2563eb', fontWeight: 600 }}>
                                {k.occupiedRooms}/{k.totalRooms} phòng ({fillPct}%)
                              </span>
                            </div>
                          </div>
                        </Col>
                      );
                    })}
                  </Row>
                </div>
              ))}

            {compareMode === 'KENH_THU' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 4 }}>
                {/* Kênh thanh toán */}
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <BankOutlined style={{ color: '#2563eb' }} /> Tỷ lệ hình thức thanh toán (Thực thu)
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>Chuyển khoản / VietQR</span>
                    <strong style={{ color: '#2563eb' }}>{formatVND(kpi.bankPaid)}</strong>
                  </div>
                  <Progress
                    percent={
                      kpi.totalCollected > 0 ? Math.round((kpi.bankPaid / kpi.totalCollected) * 100) : 0
                    }
                    strokeColor="#2563eb"
                    size="small"
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 8, marginBottom: 4 }}>
                    <span>Tiền mặt</span>
                    <strong style={{ color: '#059669' }}>{formatVND(kpi.cashPaid)}</strong>
                  </div>
                  <Progress
                    percent={
                      kpi.totalCollected > 0 ? Math.round((kpi.cashPaid / kpi.totalCollected) * 100) : 0
                    }
                    strokeColor="#059669"
                    size="small"
                  />
                </div>

                {/* Cơ cấu chi phí sửa chữa */}
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: '#fff7ed',
                    border: '1px solid #fed7aa',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#9a3412', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <WalletOutlined /> Phân bổ chi phí sửa chữa ({formatVND(kpi.landlordRepairCost + kpi.tenantRepairReported)})
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>Chủ trọ tự chi (hao mòn / bảo trì)</span>
                    <strong style={{ color: '#ea580c' }}>{formatVND(kpi.landlordRepairCost)}</strong>
                  </div>
                  <Progress
                    percent={
                      kpi.landlordRepairCost + kpi.tenantRepairReported > 0
                        ? Math.round(
                            (kpi.landlordRepairCost / (kpi.landlordRepairCost + kpi.tenantRepairReported)) *
                              100
                          )
                        : 0
                    }
                    strokeColor="#ea580c"
                    size="small"
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 8, marginBottom: 4 }}>
                    <span>Khách thuê chịu (đã/chờ cộng HĐ)</span>
                    <strong style={{ color: '#059669' }}>{formatVND(kpi.tenantRepairReported)}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: '#9a3412', marginTop: 4 }}>
                    Đã cộng hóa đơn trong kỳ: <strong>{formatVND(kpi.tienSuaChuaKhach)}</strong> • Chờ cộng hóa đơn tiếp theo:{' '}
                    <strong>{formatVND(kpi.tenantRepairPending)}</strong>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Tầng 4: Bảng So sánh & Đối chiếu Chi tiết Thu - Chi */}
      <Card
        bordered={false}
        style={{ borderRadius: 14, boxShadow: '0 2px 8px rgba(15,23,42,0.05)', marginBottom: 24 }}
        title={<span style={{ fontWeight: 700, color: '#0f172a' }}>Bảng Đối Chiếu Chi Tiết Từng Mức Thu – Chi</span>}
      >
        <Tabs
          items={[
            {
              key: 'MONTHLY',
              label: `Đối chiếu theo Tháng (${monthlyTableDesc.length} kỳ)`,
              children: (
                <Table
                  columns={monthlyColumns}
                  dataSource={monthlyTableDesc}
                  rowKey="key"
                  pagination={false}
                  scroll={{ x: 'max-content' }}
                  size="small"
                  summary={(rows) => {
                    const sum = rows.reduce(
                      (acc, r) => ({
                        phong: acc.phong + r.tienPhong,
                        dien: acc.dien + r.tienDien,
                        nuoc: acc.nuoc + r.tienNuoc,
                        dv: acc.dv + r.tienDichVu,
                        scKhach: acc.scKhach + r.tienSuaChuaKhach,
                        phaiThu: acc.phaiThu + r.tongPhaiThu,
                        daThu: acc.daThu + r.daThu,
                        conNo: acc.conNo + r.conNo,
                        baoTri: acc.baoTri + r.chiBaoTriChuTro,
                        rong: acc.rong + r.dongTienRong,
                      }),
                      {
                        phong: 0,
                        dien: 0,
                        nuoc: 0,
                        dv: 0,
                        scKhach: 0,
                        phaiThu: 0,
                        daThu: 0,
                        conNo: 0,
                        baoTri: 0,
                        rong: 0,
                      }
                    );
                    const rate = sum.phaiThu > 0 ? Math.round((sum.daThu / sum.phaiThu) * 1000) / 10 : 0;
                    return (
                      <Table.Summary.Row style={{ background: '#f8fafc', fontWeight: 700 }}>
                        <Table.Summary.Cell index={0}>Tổng cộng</Table.Summary.Cell>
                        <Table.Summary.Cell index={1} align="right">{formatVND(sum.phong)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={2} align="right">{formatVND(sum.dien)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={3} align="right">{formatVND(sum.nuoc)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={4} align="right">{formatVND(sum.dv)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={5} align="right">{formatVND(sum.scKhach)}</Table.Summary.Cell>
                        <Table.Summary.Cell index={6} align="right">
                          <span style={{ color: '#1d4ed8' }}>{formatVND(sum.phaiThu)}</span>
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
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 'max-content' }}
                  size="small"
                />
              ),
            },
          ]}
        />
      </Card>

      {/* Tầng 5: Thao tác nhanh + Sơ đồ phòng + Hợp đồng cần chú ý */}
      <Card style={{ borderRadius: 12, marginBottom: 24 }} title="Thao Tác Nghiệp Vụ Nhanh">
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
              icon={<DollarOutlined style={{ color: '#059669' }} />}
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
        style={{ borderRadius: 12, marginBottom: 24 }}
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
                  borderRadius: 10,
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
        title="Hợp Đồng Cần Chú Ý (Sắp Hết Hạn / Quá Hạn Chưa Thanh Lý)"
        style={{ borderRadius: 12 }}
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
  );
};
