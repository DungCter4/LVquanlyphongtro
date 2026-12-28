import React from 'react';
import { Button, Card, Col, Empty, Progress, Row, Segmented, Tag, Tooltip } from 'antd';
import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
  SafetyOutlined,
  TableOutlined,
} from '@ant-design/icons';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonthlyRow, RoomComparisonRow, cardSurfaceStyle, formatVND } from './dashboardTypes';
import {
  CollectionSemiGauge,
  PieVndTooltip,
  VndChartTooltip,
  formatShortVND,
} from './dashboardCharts';

interface RevenueBreakdownItem {
  name: string;
  value: number;
  color: string;
}

interface KhuRankItem {
  tenKhu: string;
  tongPhaiThu: number;
  daThu: number;
  conNo: number;
  totalRooms: number;
  occupiedRooms: number;
}

interface SummaryKpi {
  totalBilled: number;
  totalCollected: number;
  totalDebt: number;
  debtCount: number;
  landlordRepairCost: number;
  netCashFlow: number;
  netMargin: number;
  collectionRate: number;
  bankPaid: number;
  cashPaid: number;
  depositDeducted?: number;
  activeDepositPool: number;
}

interface DashboardSummaryViewProps {
  kpi: SummaryKpi;
  scopedInvoiceCount: number;
  monthlyPeriodCount: number;
  roomCount: number;
  chartMonthlyRowsAsc: MonthlyRow[];
  revenueBreakdownData: RevenueBreakdownItem[];
  totalBreakdown: number;
  topPaidRooms: RoomComparisonRow[];
  debtRooms: RoomComparisonRow[];
  khuChartData: KhuRankItem[];
  summaryMode: 'COLLECTED_VS_BILLED' | 'NET_CASHFLOW';
  rankingTab: 'TOP_PAID' | 'DEBT' | 'BY_KHU';
  onChangeSummaryMode: (mode: 'COLLECTED_VS_BILLED' | 'NET_CASHFLOW') => void;
  onChangeRankingTab: (tab: 'TOP_PAID' | 'DEBT' | 'BY_KHU') => void;
  onOpenDetailModal: () => void;
  onNavigate: (path: string) => void;
}

export const DashboardSummaryView: React.FC<DashboardSummaryViewProps> = ({
  kpi,
  scopedInvoiceCount,
  monthlyPeriodCount,
  roomCount,
  chartMonthlyRowsAsc,
  revenueBreakdownData,
  totalBreakdown,
  topPaidRooms,
  debtRooms,
  khuChartData,
  summaryMode,
  rankingTab,
  onChangeSummaryMode,
  onChangeRankingTab,
  onOpenDetailModal,
  onNavigate,
}) => {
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
                  <Bar dataKey="tongPhaiThu" name="Tổng phải thu" fill="#2563eb" barSize={32} radius={[8, 8, 0, 0]} />
                  <Bar dataKey="daThu" name="Thực thu" fill="#10b981" barSize={32} radius={[8, 8, 0, 0]} />
                </>
              ) : (
                <>
                  <Bar dataKey="daThu" name="Thực thu" fill="#10b981" barSize={32} radius={[8, 8, 0, 0]} />
                  <Bar dataKey="chiBaoTriChuTro" name="Chi bảo trì (Chủ)" fill="#f97316" barSize={32} radius={[8, 8, 0, 0]} />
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
            const rate = r.tongPhaiThu > 0 ? Math.round((r.daThu / r.tongPhaiThu) * 100) : 0;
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
                    <span
                      style={{
                        fontSize: 12,
                        color: '#64748b',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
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

    if (khuChartData.length === 0) {
      return <Empty description="Chưa có dữ liệu khu nhà" />;
    }
    const maxKhu = Math.max(...khuChartData.map((k) => Math.max(k.daThu, k.tongPhaiThu)), 1);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {khuChartData.map((k) => {
          const barPct = Math.round((k.daThu / maxKhu) * 100);
          const collectPct = k.tongPhaiThu > 0 ? Math.round((k.daThu / k.tongPhaiThu) * 100) : 0;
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
          Tổng từ {scopedInvoiceCount} hóa đơn hợp lệ • Quỹ cọc tách riêng
        </span>
      </div>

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
                    onChangeSummaryMode(val as 'COLLECTED_VS_BILLED' | 'NET_CASHFLOW')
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

            <CollectionSemiGauge percent={kpi.collectionRate} hasInvoices={scopedInvoiceCount > 0} />

            <div style={{ textAlign: 'center', fontSize: 12, color: '#64748b', marginBottom: 14 }}>
              CK: <strong style={{ color: '#0f172a' }}>{formatShortVND(kpi.bankPaid)}</strong>
              {' • '}
              Tiền mặt: <strong style={{ color: '#0f172a' }}>{formatShortVND(kpi.cashPaid)}</strong>
              {(kpi.depositDeducted || 0) > 0 && (
                <>
                  {' • '}
                  Trừ cọc: <strong style={{ color: '#0284c7' }}>{formatShortVND(kpi.depositDeducted || 0)}</strong>
                </>
              )}
            </div>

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
                  onClick={() => onNavigate('/cong-no')}
                >
                  Thu nợ ({kpi.debtCount} HĐ) <ArrowRightOutlined />
                </Button>
              )}
            </div>
          </Card>
        </Col>
      </Row>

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

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                  {revenueBreakdownData.map((item) => {
                    const pct =
                      totalBreakdown > 0 ? Math.round((item.value / totalBreakdown) * 1000) / 10 : 0;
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
                    Xếp hạng Phòng &amp; Khu nhà
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Đối chiếu nhanh tình hình đóng tiền theo từng phòng
                  </div>
                </div>

                <Segmented
                  size="small"
                  value={rankingTab}
                  onChange={(val) => onChangeRankingTab(val as 'TOP_PAID' | 'DEBT' | 'BY_KHU')}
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
                {monthlyPeriodCount} kỳ tháng • {roomCount} phòng trong phạm vi lọc
              </span>
              <Button type="primary" ghost icon={<TableOutlined />} onClick={onOpenDetailModal}>
                Xem bảng đối chiếu chi tiết <ArrowRightOutlined />
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </>
  );
};
