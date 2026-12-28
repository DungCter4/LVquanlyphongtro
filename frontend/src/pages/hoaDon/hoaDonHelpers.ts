import dayjs from 'dayjs';
import { HoaDonItem, LichSuThanhToanItem } from '../../api/mockData';
import { PaymentConfig } from '../../api/services';
import { TrangThaiHoaDon } from '../../types';
import { getTodayVNISO } from '../../utils/formatDate';
import { formatCurrencyVND } from '../../utils/formatCurrency';

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  bankId: 'MB',
  bankName: 'MB Bank (Quân Đội)',
  accountNo: '3004200499',
  accountName: 'NGUYEN QUANG DUNG',
  vietQrTemplate: 'compact2',
  vnpayConfigured: false,
};

export const MAX_PAYMENT_INSTALLMENTS = 2;
export const MIN_FIRST_INSTALLMENT_PERCENT = 20;

export const fmtVnd = (v?: number | null) => formatCurrencyVND(v);

export function buildVietQrImageUrl(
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

export function getShortPaymentMethod(tt: LichSuThanhToanItem): { label: string; color: string } {
  if (tt.phuongThuc === 'KHAU_TRU_COC' || tt.kenhThanhToan === 'KHAU_TRU_COC') {
    return { label: 'Khấu trừ cọc', color: 'cyan' };
  }
  if (tt.kenhThanhToan === 'VNPAY') return { label: 'VNPay', color: 'purple' };
  if (tt.kenhThanhToan === 'VIETQR') return { label: 'VietQR', color: 'geekblue' };
  if (tt.phuongThuc === 'CHUYEN_KHOAN') return { label: 'Chuyển khoản', color: 'geekblue' };
  return { label: 'Tiền mặt', color: 'green' };
}

export function getOverdueDays(inv: HoaDonItem): number {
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

export function getConfirmedPaymentsChrono(inv: HoaDonItem): LichSuThanhToanItem[] {
  return (inv.lichSuThanhToan || [])
    .filter((tt) => !tt.trangThai || tt.trangThai === 'THANH_CONG')
    .slice()
    .sort((a, b) => {
      const timeCmp = (a.ngayThanhToan || '').localeCompare(b.ngayThanhToan || '');
      return timeCmp !== 0 ? timeCmp : (a.id || 0) - (b.id || 0);
    });
}

export function getInstallmentMeta(inv: HoaDonItem, includePending: boolean) {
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
