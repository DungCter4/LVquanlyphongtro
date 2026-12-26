import React from 'react';
import { TrangThaiPhong } from '../../types';
import { formatCurrencyVND } from '../../utils/formatCurrency';

export const formatVND = (val: number) => formatCurrencyVND(Math.round(val || 0));

export const cardSurfaceStyle: React.CSSProperties = {
  background: '#ffffff',
  borderRadius: 16,
  border: '1px solid #eef2f6',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
};

export interface MonthlyRow {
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

export interface RoomComparisonRow {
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

export interface OperationsKpiSummary {
  totalRooms: number;
  occupancyRate: number;
  occupiedRooms: number;
  reservedRooms: number;
  vacantRooms: number;
  repairingRooms: number;
}
