import React from 'react';
import {
  AppstoreOutlined,
  HomeOutlined,
  ThunderboltOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import { HoaDonItem } from '../../api/mockData';
import { formatVND } from './dashboardTypes';

export const formatShortVND = (val: number) => {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${Math.round(val)}`;
};

export function extractMonthYear(dateStr?: string): { thang: number; nam: number } | null {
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

export function getInvoiceRepairFee(inv: HoaDonItem): number {
  if (typeof inv.tienSuaChua === 'number' && inv.tienSuaChua > 0) {
    return inv.tienSuaChua;
  }
  return (inv.chiTiet || [])
    .filter((ct) => ct.loai === 'SUA_CHUA')
    .reduce((sum, ct) => sum + Number(ct.thanhTien || 0), 0);
}

export function calcDeltaPct(curr: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((curr - prev) / prev) * 1000) / 10;
}

export const WaterDropIcon: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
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

export type CategoryKey = 'TIEN_PHONG' | 'TIEN_DIEN' | 'TIEN_NUOC' | 'TIEN_DICH_VU' | 'SUA_CHUA';

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  color: string;
  tintBg: string;
  ringColor: string;
  icon: React.ReactNode;
}

export interface CategoryCardItem extends CategoryMeta {
  amount: number;
  delta: number | null;
  badgeText: string | null;
  subtext: string;
}

export const CATEGORY_META: Record<CategoryKey, CategoryMeta> = {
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

export interface TooltipEntry {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

export const VndChartTooltip: React.FC<{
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

export const PieVndTooltip: React.FC<{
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

export const CollectionSemiGauge: React.FC<{ percent: number; hasInvoices: boolean }> = ({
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
