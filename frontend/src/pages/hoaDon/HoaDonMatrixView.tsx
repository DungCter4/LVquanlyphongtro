import React from 'react';
import { Button, Card, Space, Table, Tag, Tooltip, Typography, message } from 'antd';
import { HoaDonItem } from '../../api/mockData';
import { fmtVnd } from './hoaDonHelpers';

const { Text } = Typography;

export interface MatrixPeriod {
  thang: number;
  nam: number;
  key: string;
  shortLabel: string;
}

export type MatrixCellState =
  | { kind: 'PAID'; invoice: HoaDonItem }
  | { kind: 'PARTIAL'; invoice: HoaDonItem; missingUtility: boolean }
  | { kind: 'UNPAID'; invoice: HoaDonItem; missingUtility: boolean }
  | { kind: 'OVERDUE'; invoice: HoaDonItem; missingUtility: boolean; overdueDays: number }
  | { kind: 'MISSING'; thang: number; nam: number; payDay: number }
  | { kind: 'PENDING_DAY'; thang: number; nam: number; payDay: number }
  | { kind: 'NA' };

export interface MatrixRoomRow {
  phongId: number;
  maPhong: string;
  tenKhu: string;
  tenNguoiThue: string;
  payDay: number;
  cells: Record<string, MatrixCellState>;
  paidCount: number;
  expectedCount: number;
  missingCount: number;
  unpaidCount: number;
  totalDebt: number;
}

interface HoaDonMatrixViewProps {
  periods: MatrixPeriod[];
  rows: MatrixRoomRow[];
  isManagerOrAdmin: boolean;
  onOpenCreate: (phongId: number, thang: number, nam: number) => void;
  onOpenDetail: (invoice: HoaDonItem) => void;
  onOpenPay: (invoice: HoaDonItem) => void;
  onOpenUpdateUtility: (invoice: HoaDonItem) => void;
}

export const HoaDonMatrixView: React.FC<HoaDonMatrixViewProps> = ({
  periods,
  rows,
  isManagerOrAdmin,
  onOpenCreate,
  onOpenDetail,
  onOpenPay,
  onOpenUpdateUtility,
}) => (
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
      dataSource={rows}
      columns={[
        {
          title: 'Phòng / Khách đại diện',
          key: 'roomInfo',
          fixed: 'left' as const,
          width: 190,
          render: (_: any, r: MatrixRoomRow) => (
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
        ...periods.map((p) => ({
          title: <div style={{ textAlign: 'center', fontWeight: 700 }}>{p.shortLabel}</div>,
          key: p.key,
          width: periods.length <= 4 ? undefined : 118,
          align: 'center' as const,
          render: (_: any, r: MatrixRoomRow) => {
            const cell = r.cells[p.key];
            if (!cell || cell.kind === 'NA') {
              return <span style={{ color: '#cbd5e1', fontSize: 13 }}>—</span>;
            }
            if (cell.kind === 'PENDING_DAY') {
              return (
                <Tooltip
                  title={`Hợp đồng thu tiền vào ngày ${cell.payDay}/${cell.thang}/${cell.nam} (chưa tới hạn)`}
                >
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
                        onOpenCreate(r.phongId, cell.thang, cell.nam);
                      } else {
                        message.warning(
                          `Phòng ${r.maPhong} bị sót hóa đơn tháng ${cell.thang}/${cell.nam}.`
                        );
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
                    onClick={() => onOpenDetail(inv)}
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
                  <div onClick={() => onOpenPay(inv)} style={{ cursor: 'pointer' }}>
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
                      onClick={() => onOpenUpdateUtility(inv)}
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
          render: (_: any, r: MatrixRoomRow) => (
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
);
