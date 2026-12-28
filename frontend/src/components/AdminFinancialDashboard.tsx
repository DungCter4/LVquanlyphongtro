import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Modal,
  Segmented,
  Select,
  Space,
  Tooltip,
  message,
} from 'antd';
import {
  DollarOutlined,
  DownloadOutlined,
  HomeOutlined,
  SyncOutlined,
  WarningOutlined,
} from '@ant-design/icons';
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
import { MonthlyRow, RoomComparisonRow } from './dashboard/dashboardTypes';
import {
  CATEGORY_META,
  CategoryKey,
  calcDeltaPct,
  extractMonthYear,
  formatShortVND,
  getInvoiceRepairFee,
} from './dashboard/dashboardCharts';
import {
  buildContractColumns,
  getStatusColor,
  getStatusText,
  monthlyColumns,
  roomColumns,
} from './dashboard/dashboardColumns';
import { DashboardCategoryView } from './dashboard/DashboardCategoryView';
import { DashboardSummaryView } from './dashboard/DashboardSummaryView';
import { DashboardOperationsTab } from './dashboard/DashboardOperationsTab';
import { DashboardDetailModal } from './dashboard/DashboardDetailModal';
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
    let depositDeducted = 0;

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
      let recordedDeposit = 0;
      (inv.lichSuThanhToan || [])
        .filter((tt) => !tt.trangThai || tt.trangThai === 'THANH_CONG')
        .forEach((tt) => {
          if (tt.phuongThuc === 'CHUYEN_KHOAN') recordedBank += Number(tt.soTien || 0);
          else if (tt.phuongThuc === 'KHAU_TRU_COC' || tt.kenhThanhToan === 'KHAU_TRU_COC') {
            recordedDeposit += Number(tt.soTien || 0);
          } else recordedCash += Number(tt.soTien || 0);
        });
      bankPaid += recordedBank;
      depositDeducted += recordedDeposit;
      cashPaid += recordedCash + Math.max(0, paid - (recordedBank + recordedCash + recordedDeposit));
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
        if (!yc.maHoaDon && (yc.trangThai === 'DA_SUA' || yc.trangThai === 'DA_DONG')) {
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
      depositDeducted,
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

  const contractColumns = useMemo(() => buildContractColumns(navigate), [navigate]);

  return (
    <div>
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
          <DashboardCategoryView
            categoryCards={categoryCards}
            selectedCategory={selectedCategory}
            activeCategoryMeta={activeCategoryMeta}
            categoryViewMode={categoryViewMode}
            activeTrendYear={activeTrendYear}
            tenantRepairPending={kpi.tenantRepairPending}
            categoryMonthlyChartData={categoryMonthlyChartData}
            categoryRoomChartData={categoryRoomChartData}
            onSelectCategory={setSelectedCategory}
            onChangeViewMode={setCategoryViewMode}
          />

          <DashboardSummaryView
            kpi={kpi}
            scopedInvoiceCount={scopedInvoices.length}
            monthlyPeriodCount={monthlyTableDesc.length}
            roomCount={roomComparisonRows.length}
            chartMonthlyRowsAsc={chartMonthlyRowsAsc}
            revenueBreakdownData={revenueBreakdownData}
            totalBreakdown={totalBreakdown}
            topPaidRooms={topPaidRooms}
            debtRooms={debtRooms}
            khuChartData={khuChartData}
            summaryMode={summaryMode}
            rankingTab={rankingTab}
            onChangeSummaryMode={setSummaryMode}
            onChangeRankingTab={setRankingTab}
            onOpenDetailModal={() => setDetailModalOpen(true)}
            onNavigate={navigate}
          />
        </div>
      ) : (
        <DashboardOperationsTab
          kpi={kpi}
          scopedPhongs={scopedPhongs}
          attentionContracts={attentionContracts}
          contractColumns={contractColumns}
          getStatusColor={getStatusColor}
          getStatusText={getStatusText}
          onNavigate={navigate}
        />
      )}

      <DashboardDetailModal
        open={detailModalOpen}
        monthlyTableDesc={monthlyTableDesc}
        monthlyColumns={monthlyColumns}
        roomComparisonRows={roomComparisonRows}
        roomColumns={roomColumns}
        onClose={() => setDetailModalOpen(false)}
        onExportCSV={handleExportCSV}
      />
    </div>
  );
};
