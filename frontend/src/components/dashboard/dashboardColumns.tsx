import React from 'react';
import { Button, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { HopDongItem } from '../../api/mockData';
import { TrangThaiHopDong, TrangThaiPhong } from '../../types';
import { formatDateVN } from '../../utils/formatDate';
import { MonthlyRow, RoomComparisonRow, formatVND } from './dashboardTypes';

export const getStatusColor = (st: TrangThaiPhong) => {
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

export const getStatusText = (st: TrangThaiPhong) => {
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

export const monthlyColumns: ColumnsType<MonthlyRow> = [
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

export const roomColumns: ColumnsType<RoomComparisonRow> = [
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

export const buildContractColumns = (onNavigate: (path: string) => void): ColumnsType<HopDongItem> => [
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
      <Button size="small" type="primary" onClick={() => onNavigate('/hop-dong')}>
        Gia hạn / Thanh lý
      </Button>
    ),
  },
];
