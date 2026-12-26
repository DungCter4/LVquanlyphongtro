const vndFormatter = new Intl.NumberFormat('vi-VN');

export function formatCurrencyVND(value?: number | null, fallback = '0 đ'): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return fallback;
  }
  return `${vndFormatter.format(Number(value))} đ`;
}

export function formatNumberVN(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0';
  }
  return vndFormatter.format(Number(value));
}

export function formatMoneyInput(val?: string | number | null): string {
  if (val === null || val === undefined || val === '') return '';
  return `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function parseMoneyInput(val?: string): number {
  return Number((val || '').replace(/,/g, '')) || 0;
}
