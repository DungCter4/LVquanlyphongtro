import React from 'react';
import { Card, Empty, Segmented } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cardSurfaceStyle, formatVND } from './dashboardTypes';
import {
  CategoryCardItem,
  CategoryKey,
  VndChartTooltip,
  formatShortVND,
} from './dashboardCharts';

interface CategoryMonthPoint {
  label: string;
  value: number;
  chuChiu: number;
  khachChiu: number;
}

interface CategoryRoomPoint {
  maPhong: string;
  value: number;
  chuChiu: number;
  khachChiu: number;
}

interface DashboardCategoryViewProps {
  categoryCards: CategoryCardItem[];
  selectedCategory: CategoryKey;
  activeCategoryMeta: CategoryCardItem;
  categoryViewMode: 'THANG' | 'PHONG';
  activeTrendYear: number | null;
  tenantRepairPending: number;
  categoryMonthlyChartData: CategoryMonthPoint[];
  categoryRoomChartData: CategoryRoomPoint[];
  onSelectCategory: (cat: CategoryKey) => void;
  onChangeViewMode: (mode: 'THANG' | 'PHONG') => void;
}

export const DashboardCategoryView: React.FC<DashboardCategoryViewProps> = ({
  categoryCards,
  selectedCategory,
  activeCategoryMeta,
  categoryViewMode,
  activeTrendYear,
  tenantRepairPending,
  categoryMonthlyChartData,
  categoryRoomChartData,
  onSelectCategory,
  onChangeViewMode,
}) => {
  const renderSingleCategoryChart = () => {
    if (categoryViewMode === 'THANG') {
      if (categoryMonthlyChartData.length === 0) {
        return <Empty description="Chưa có dữ liệu phát sinh theo tháng" />;
      }

      const hasAnyValue = categoryMonthlyChartData.some(
        (d) => d.value > 0 || d.chuChiu > 0 || d.khachChiu > 0
      );
      if (!hasAnyValue) {
        return (
          <Empty
            description={`Chưa có phát sinh ${activeCategoryMeta.label.toLowerCase()} trong giai đoạn này`}
          />
        );
      }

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
                    <Bar dataKey="chuChiu" name="Chủ trọ chịu" fill="#f97316" barSize={34} radius={[8, 8, 0, 0]} />
                    <Bar dataKey="khachChiu" name="Khách thuê chịu" fill="#2563eb" barSize={34} radius={[8, 8, 0, 0]} />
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
          <XAxis dataKey="maPhong" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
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
              <Bar dataKey="chuChiu" name="Chủ trọ chịu" fill="#f97316" barSize={18} radius={[6, 6, 0, 0]} />
              <Bar dataKey="khachChiu" name="Khách thuê chịu" fill="#2563eb" barSize={18} radius={[6, 6, 0, 0]} />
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

  return (
    <>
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
            Từng khoản tiền &amp; So sánh riêng
          </strong>
        </div>
        <span style={{ fontSize: 12, color: '#64748b' }}>
          Bấm chọn 1 thẻ bên dưới để phóng to biểu đồ riêng của khoản đó
        </span>
      </div>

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
              onClick={() => onSelectCategory(cat.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCategory(cat.key);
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
              {selectedCategory === 'SUA_CHUA' && tenantRepairPending > 0 && (
                <span style={{ color: '#ea580c', marginLeft: 8 }}>
                  • Khách chịu chưa lên hóa đơn: {formatVND(tenantRepairPending)}
                </span>
              )}
            </div>
          </div>

          <Segmented
            value={categoryViewMode}
            onChange={(val) => onChangeViewMode(val as 'THANG' | 'PHONG')}
            options={[
              { value: 'THANG', label: 'Theo tháng' },
              { value: 'PHONG', label: 'Theo phòng' },
            ]}
          />
        </div>

        {renderSingleCategoryChart()}
      </Card>
    </>
  );
};
