import axiosClient from './axiosClient';
import { formatDateTimeVN, getTodayVNISO } from '../utils/formatDate';
import {
  KhuNhaItem,
  PhongItem,
  NguoiThueItem,
  HopDongItem,
  ChiSoDienNuocItem,
  DichVuItem,
  HoaDonItem,
  LichSuThanhToanItem,
  YeuCauSuaChuaItem,
  UserAccount,
} from './mockData';
import {
  LoaiDienNuoc,
  TrangThaiDangKy,
  TrangThaiHoaDon,
  TrangThaiHopDong,
  TrangThaiPhong,
  VaiTro,
  XuLyCoc,
} from '../types';

export interface BackendLoginResponse {
  token: string;
  refreshToken?: string;
  sessionId?: string;
  expiresInSeconds?: number;
  refreshExpiresInSeconds?: number;
  ghiNho?: boolean;
  tokenType: string;
  id: number;
  email: string;
  hoTen: string;
  vaiTro: VaiTro;
  soDienThoai: string;
  nguoiThueId?: number;
  phongId?: number;
  maPhong?: string;
  laNguoiDaiDien?: boolean;
}

export interface PhienDangNhapItem {
  id: number;
  maPhien: string;
  thietBi: string;
  diaChiIp: string;
  ghiNho: boolean;
  ngayTao: string;
  lanDungCuoi: string;
  ngayHetHan: string;
  phienHienTai: boolean;
}

export interface ThanhLyResponse {
  traPhongId: number;
  hopDongId: number;
  maHopDong: string;
  phongId: number;
  maPhong: string;
  ngayTraPhong: string;
  tienCocBanDau: number;
  congNoHoaDonCu?: number;
  khoanTreoQuyetToan?: number;
  maHoaDonQuyetToan?: string;
  chiTietKhoanTreo?: string[];
  tongCongNoTruocKhauTru?: number;
  soTienCocDaKhauTru?: number;
  congNoConLai: number;
  tienBoiThuong: number;
  matCoc?: boolean;
  tienCocHoanTra: number;
  tongTienKhachPhaiDongThem: number;
  ghiChu?: string;
  thongBao: string;
}

export interface ThanhLyPreviewResponse {
  hopDongId: number;
  maHopDong: string;
  maPhong: string;
  tienCoc: number;
  congNoHoaDon: number;
  tienDienChuaLapHoaDon: number;
  tienNuocChuaLapHoaDon: number;
  tienSuaChuaChuaLapHoaDon: number;
  tongKhoanTreo: number;
  tongCongNoQuyetToan: number;
  danhSachKhoanTreo: string[];
  thieuChiSoDienKyCuoi?: boolean;
  thieuChiSoNuocKyCuoi?: boolean;
  kyCuoiThang?: number;
  kyCuoiNam?: number;
  cacKyThieuHoaDon?: string[];
  coCanhBaoThieuDuLieu?: boolean;
}

export interface DashboardThongKe {
  tongSoPhong: number;
  phongDangThue: number;
  phongTrong: number;
  phongDaDat: number;
  phongDangSuaChua: number;
  phongChoThanhLy: number;
  phongNgungSuDung: number;
  tyLeLapDay: number;
  doanhThuDuKienThang: number;
  tongCongNoChuaThu: number;
  soHoaDonChuaThanhToan: number;
  soHopDongSapHetHan: number;
  soYeuCauSuaChuaChuaXong: number;
}

export interface NguoiDungItem {
  id: number;
  hoTen: string;
  email: string;
  soDienThoai?: string;
  vaiTro: VaiTro;
  trangThai: boolean;
  createdAt?: string;
  nguoiThueId?: number;
  maPhong?: string;
}

export interface CreateNguoiDungPayload {
  hoTen: string;
  email: string;
  matKhau: string;
  soDienThoai?: string;
  vaiTro: VaiTro;
}

export interface UpdateNguoiDungPayload {
  hoTen: string;
  soDienThoai?: string;
  vaiTro?: VaiTro;
  trangThai?: boolean;
}

export interface CreateHoaDonPayload {
  phongId: number;
  thang: number;
  nam: number;
  soKwhDien?: number;
  donGiaDien?: number;
  soM3Nuoc?: number;
  donGiaNuoc?: number;
  hanThanhToan?: string;
  ghiChu?: string;
}

export interface ThanhToanPayload {
  soTien: number;
  phuongThuc: 'TIEN_MAT' | 'CHUYEN_KHOAN';
  ngayThanhToan?: string;
  nganHang?: string;
  maGiaoDich?: string;
  nguoiXacNhan?: string;
  ghiChu?: string;
}

// Helper map icon đẹp cho dịch vụ lấy từ DB
function inferServiceIcon(tenDichVu: string): string {
  const lower = (tenDichVu || '').toLowerCase();
  if (lower.includes('wifi') || lower.includes('internet')) return '📶';
  if (lower.includes('rác') || lower.includes('vệ sinh')) return '🧹';
  if (lower.includes('xe')) return '🛵';
  if (lower.includes('giặt')) return '🧺';
  if (lower.includes('an ninh') || lower.includes('quản lý')) return '🛡️';
  return '⚙️';
}

function mapThanhToanFromBackend(tt: any, fallbackHoaDonId = 0): LichSuThanhToanItem {
  return {
    id: tt.id,
    hoaDonId: tt.hoaDonId ?? fallbackHoaDonId,
    maHoaDon: tt.maHoaDon || '',
    maPhong: tt.maPhong || '',
    tenNguoiThue: tt.tenNguoiThue || '',
    thang: tt.thang != null ? Number(tt.thang) : undefined,
    nam: tt.nam != null ? Number(tt.nam) : undefined,
    conLaiHoaDon: tt.conLaiHoaDon != null ? Number(tt.conLaiHoaDon) : undefined,
    soTien: Number(tt.soTien || 0),
    ngayThanhToan: tt.ngayThanhToan || '',
    phuongThuc: tt.phuongThuc || 'TIEN_MAT',
    nganHang: tt.nganHang || '',
    maGiaoDich: tt.maGiaoDich || '',
    nguoiXacNhan: tt.nguoiXacNhan || 'Quản lý / Nhân viên',
    ghiChu: tt.ghiChu || '',
    trangThai: tt.trangThai || 'THANH_CONG',
    kenhThanhToan: tt.kenhThanhToan || 'TRUC_TIEP',
    anhBienLai: tt.anhBienLai || '',
    lyDoTuChoi: tt.lyDoTuChoi || '',
    ngayDuyet: tt.ngayDuyet || '',
  };
}

// Helper chuẩn hóa dữ liệu Hóa Đơn từ Backend DTO -> Frontend HoaDonItem
function mapHoaDonFromBackend(raw: any): HoaDonItem {
  return {
    id: raw.id,
    maHoaDon: raw.maHoaDon,
    loaiHoaDon: raw.loaiHoaDon === 'QUYET_TOAN' ? 'QUYET_TOAN' : 'DINH_KY',
    phongId: raw.phongId,
    maPhong: raw.maPhong,
    tenKhu: raw.tenKhu || '',
    tenNguoiThue: raw.tenNguoiThue || 'Khách thuê',
    sdtNguoiThue: raw.sdtNguoiThue || '',
    thang: raw.thang,
    nam: raw.nam,
    tienPhong: Number(raw.tienPhong || 0),
    tienDien: Number(raw.tienDien || 0),
    tienNuoc: Number(raw.tienNuoc || 0),
    tienDichVu: Number(raw.tienDichVu || 0),
    tienSuaChua: Number(raw.tienSuaChua || 0),
    tongTien: Number(raw.tongTien || 0),
    daThanhToan: Number(raw.daThanhToan || 0),
    conLai: Number(raw.conLai || 0),
    trangThai: raw.trangThai as TrangThaiHoaDon,
    hanThanhToan: raw.hanThanhToan || '',
    soNgayQuaHan: raw.soNgayQuaHan != null ? Number(raw.soNgayQuaHan) : undefined,
    ngayTao: raw.ngayTao ? String(raw.ngayTao).slice(0, 10) : getTodayVNISO(),
    soPhieuChoDuyet: Number(raw.soPhieuChoDuyet || 0),
    soDotDaThanhToan: raw.soDotDaThanhToan != null ? Number(raw.soDotDaThanhToan) : undefined,
    soDotToiDa: raw.soDotToiDa != null ? Number(raw.soDotToiDa) : 2,
    soDotConLai: raw.soDotConLai != null ? Number(raw.soDotConLai) : undefined,
    soTienToiThieuDot1: raw.soTienToiThieuDot1 != null ? Number(raw.soTienToiThieuDot1) : undefined,
    chiTiet: (raw.chiTiet || []).map((ct: any) => ({
      loai: ct.loai,
      moTa: ct.moTa,
      soLuong: Number(ct.soLuong || 1),
      donGia: Number(ct.donGia || 0),
      thanhTien: Number(ct.thanhTien || 0),
    })),
    lichSuThanhToan: (raw.lichSuThanhToan || []).map((tt: any) => mapThanhToanFromBackend(tt, raw.id)),
    ghiChu: raw.ghiChu || '',
  };
}

// Helper chuẩn hóa dữ liệu Sửa Chữa từ Backend DTO -> Frontend YeuCauSuaChuaItem
function mapSuaChuaFromBackend(raw: any): YeuCauSuaChuaItem {
  const fullContent: string = raw.noiDung || '';
  let tieuDe = fullContent;
  let noiDung = fullContent;
  // Tách tiêu đề nếu có định dạng "[Tiêu đề] Nội dung"
  const match = fullContent.match(/^\[(.+?)\]\s*([\s\S]*)$/);
  if (match) {
    tieuDe = match[1];
    noiDung = match[2] || match[1];
  } else if (fullContent.length > 60) {
    tieuDe = fullContent.slice(0, 60) + '...';
  }

  return {
    id: raw.id,
    maYeuCau: raw.maYeuCau,
    phongId: raw.phongId,
    maPhong: raw.maPhong,
    taiSanPhongId: raw.taiSanPhongId ?? undefined,
    tenThietBi: raw.tenThietBi || undefined,
    nguoiGui: raw.tenNguoiGui || 'Khách thuê',
    sdtNguoiGui: raw.sdtNguoiGui || '',
    tieuDe,
    noiDung,
    ngayGui: raw.ngayGui ? formatDateTimeVN(raw.ngayGui) : '',
    trangThai: raw.trangThai,
    mucDoUuTien: 'TRUNG_BINH',
    nhanVienXuLy: raw.tenNhanVienXuLy || 'Chưa phân công',
    chiPhi: Number(raw.chiPhi || 0),
    benChiTra: raw.benChiTra === 'KHACH_THUE' ? 'KHACH_THUE' : 'CHU_TRO',
    hoaDonId: raw.hoaDonId ?? undefined,
    maHoaDon: raw.maHoaDon || undefined,
    ghiChu: raw.ngayHoanThanh ? `Hoàn thành lúc: ${formatDateTimeVN(raw.ngayHoanThanh)}` : '',
  };
}

export const authApi = {
  login: async (email: string, matKhau: string, ghiNho = false): Promise<BackendLoginResponse> => {
    const { data } = await axiosClient.post<BackendLoginResponse>('/auth/login', { email, matKhau, ghiNho });
    return data;
  },
  refresh: async (refreshToken: string): Promise<BackendLoginResponse> => {
    const { data } = await axiosClient.post<BackendLoginResponse>('/auth/refresh', { refreshToken });
    return data;
  },
  logout: async (refreshToken?: string | null): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>('/auth/logout', {
      refreshToken: refreshToken || undefined,
    });
    return data;
  },
  logoutAll: async (): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>('/auth/logout-all');
    return data;
  },
  getSessions: async (): Promise<PhienDangNhapItem[]> => {
    const { data } = await axiosClient.get<PhienDangNhapItem[]>('/auth/sessions');
    return data;
  },
  revokeSession: async (sessionId: number): Promise<void> => {
    await axiosClient.delete(`/auth/sessions/${sessionId}`);
  },
  me: async (): Promise<BackendLoginResponse> => {
    const { data } = await axiosClient.get<BackendLoginResponse>('/auth/me');
    return data;
  },
  updateProfile: async (payload: { hoTen: string; soDienThoai?: string }): Promise<BackendLoginResponse> => {
    const { data } = await axiosClient.put<BackendLoginResponse>('/auth/profile', payload);
    return data;
  },
  changePassword: async (payload: { matKhauCu: string; matKhauMoi: string }): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>('/auth/change-password', payload);
    return data;
  },
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>('/auth/forgot-password', { email });
    return data;
  },
  resetPassword: async (payload: { email: string; otp: string; matKhauMoi: string }): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>('/auth/reset-password', payload);
    return data;
  },
  toUserAccount: (res: BackendLoginResponse): UserAccount => ({
    id: res.id,
    email: res.email,
    hoTen: res.hoTen,
    vaiTro: res.vaiTro,
    soDienThoai: res.soDienThoai || '',
    nguoiThueId: res.nguoiThueId,
    phongId: res.phongId,
    maPhong: res.maPhong,
    laNguoiDaiDien: res.laNguoiDaiDien,
  }),
};

export const khuNhaApi = {
  getAll: async (): Promise<KhuNhaItem[]> => {
    const { data } = await axiosClient.get<KhuNhaItem[]>('/khu-nha');
    return data;
  },
};

function mapPhongFromBackend(p: any): PhongItem {
  return {
    ...p,
    dienTich: Number(p.dienTich || 0),
    giaThue: Number(p.giaThue || 0),
    diaChiKhu: p.diaChiKhu || '',
    noiThat: p.noiThat || '',
    hinhAnh: p.hinhAnh || (p.hinhAnhList && p.hinhAnhList[0]?.url) || '',
    hinhAnhList: (p.hinhAnhList || []).map((img: any) => ({
      id: img.id,
      url: img.url,
      moTa: img.moTa || '',
      laAnhBia: Boolean(img.laAnhBia),
      thuTu: Number(img.thuTu || 0),
    })),
    danhSachNoiThat: (p.danhSachNoiThat || []).map((nt: any) => ({
      taiSanPhongId: nt.taiSanPhongId ?? undefined,
      tenTaiSan: nt.tenTaiSan,
      soLuong: Number(nt.soLuong || 1),
      tinhTrang: nt.tinhTrang || 'TOT',
      ghiChu: nt.ghiChu || '',
    })),
    nguoiDangO: p.nguoiDangO || [],
    soNguoiHienTai: Number(p.soNguoiHienTai ?? (p.danhSachNguoiO?.length || p.nguoiDangO?.length || 0)),
    nguoiDaiDienId: p.nguoiDaiDienId ?? undefined,
    nguoiDaiDienTen: p.nguoiDaiDienTen ?? undefined,
    danhSachNguoiO: (p.danhSachNguoiO || []).map((m: any) => ({
      nguoiThueId: m.nguoiThueId,
      hoTen: m.hoTen,
      soDienThoai: m.soDienThoai || '',
      cccd: m.cccd || '',
      email: m.email || '',
      laNguoiDaiDien: Boolean(m.laNguoiDaiDien),
      coTaiKhoan: Boolean(m.coTaiKhoan),
    })),
    hopDongHienTai: p.hopDongHienTai
      ? {
          id: Number(p.hopDongHienTai.id),
          maHopDong: p.hopDongHienTai.maHopDong,
          ngayBatDau: p.hopDongHienTai.ngayBatDau,
          ngayKetThuc: p.hopDongHienTai.ngayKetThuc,
          tienThue: Number(p.hopDongHienTai.tienThue || 0),
          tienCoc: Number(p.hopDongHienTai.tienCoc || 0),
          chuKyThanhToan: Number(p.hopDongHienTai.chuKyThanhToan || 1),
          ngayThanhToanHangThang: Number(p.hopDongHienTai.ngayThanhToanHangThang || 5),
          trangThai: p.hopDongHienTai.trangThai,
          quyDinh: p.hopDongHienTai.quyDinh || '',
        }
      : null,
    danhSachDichVu: (p.danhSachDichVu || []).map((dv: any) => ({
      id: Number(dv.id),
      dichVuId: Number(dv.dichVuId),
      tenDichVu: dv.tenDichVu,
      donGia: Number(dv.donGia || 0),
      donViTinh: dv.donViTinh || 'THANG',
      soLuong: Number(dv.soLuong || 1),
      thanhTien: Number(dv.thanhTien || 0),
      ngayBatDau: dv.ngayBatDau,
      trangThaiDichVu: dv.trangThaiDichVu !== false,
    })),
  };
}

export interface DangKyThueItem {
  id: number;
  phongId: number;
  maPhong: string;
  tenPhong: string;
  tenKhu?: string;
  giaThue: number;
  trangThaiPhong: TrangThaiPhong;
  soNguoiToiDa?: number;
  nguoiThueId: number;
  hoTen: string;
  soDienThoai: string;
  email?: string;
  cccd?: string;
  ngayDangKy: string;
  ngayDuKienNhan?: string;
  soNguoiO: number;
  tienCoc: number;
  ngayDatCoc?: string;
  hanGiuCoc?: string;
  xuLyCoc?: XuLyCoc;
  soTienHoanCoc?: number;
  soTienMatCoc?: number;
  soNgayConLaiCoc?: number | null;
  soNgayQuaHanCoc?: number | null;
  trangThai: TrangThaiDangKy;
  ghiChu?: string;
  lyDoHuy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicDangKyThuePayload {
  phongId: number;
  hoTen: string;
  soDienThoai: string;
  email?: string;
  cccd?: string;
  ngayDuKienNhan?: string;
  soNguoiO?: number;
  ghiChu?: string;
}

export interface AutomationRunResult {
  upcomingRemindersSent?: number;
  autoInvoicesCreated?: number;
  overdueInvoicesUpdated: number;
  expiringContractsUpdated: number;
  expiredContractsUpdated: number;
  expiringDepositsCount?: number;
  overdueDepositsCount?: number;
  autoForfeitedDepositsCount?: number;
  notificationsSent: number;
  ranAt: string;
  message: string;
}

export interface CapNhatDienNuocHoaDonPayload {
  chiSoDienMoi?: number;
  donGiaDien?: number;
  chiSoNuocMoi?: number;
  donGiaNuoc?: number;
  nguoiGhi?: string;
}

export const publicApi = {
  getRooms: async (params?: { khuNhaId?: number; trangThai?: TrangThaiPhong }): Promise<PhongItem[]> => {
    const { data } = await axiosClient.get<any[]>('/public/phong', { params });
    return data.map(mapPhongFromBackend);
  },
  getKhuNha: async (): Promise<KhuNhaItem[]> => {
    const { data } = await axiosClient.get<KhuNhaItem[]>('/public/khu-nha');
    return data;
  },
  submitBooking: async (payload: PublicDangKyThuePayload): Promise<DangKyThueItem> => {
    const { data } = await axiosClient.post<DangKyThueItem>('/public/dang-ky-thue', payload);
    return {
      ...data,
      giaThue: Number(data.giaThue || 0),
      tienCoc: Number(data.tienCoc || 0),
      soNguoiO: Number(data.soNguoiO || 1),
    };
  },
};

const mapDangKyThueFromBackend = (d: any): DangKyThueItem => ({
  ...d,
  giaThue: Number(d.giaThue || 0),
  tienCoc: Number(d.tienCoc || 0),
  soNguoiO: Number(d.soNguoiO || 1),
  soTienHoanCoc: d.soTienHoanCoc != null ? Number(d.soTienHoanCoc) : 0,
  soTienMatCoc: d.soTienMatCoc != null ? Number(d.soTienMatCoc) : 0,
  soNgayConLaiCoc: d.soNgayConLaiCoc != null ? Number(d.soNgayConLaiCoc) : null,
  soNgayQuaHanCoc: d.soNgayQuaHanCoc != null ? Number(d.soNgayQuaHanCoc) : null,
});

export const dangKyThueApi = {
  getAll: async (params?: { trangThai?: TrangThaiDangKy; phongId?: number }): Promise<DangKyThueItem[]> => {
    const { data } = await axiosClient.get<DangKyThueItem[]>('/dang-ky-thue', { params });
    return data.map(mapDangKyThueFromBackend);
  },
  updateStatus: async (
    id: number,
    payload: {
      trangThai: TrangThaiDangKy;
      tienCoc?: number;
      hanGiuCoc?: string;
      xuLyCoc?: XuLyCoc;
      soTienHoanCoc?: number;
      ghiChu?: string;
      lyDoHuy?: string;
    }
  ): Promise<DangKyThueItem> => {
    const { data } = await axiosClient.put<DangKyThueItem>(`/dang-ky-thue/${id}/trang-thai`, payload);
    return mapDangKyThueFromBackend(data);
  },
  extendDeposit: async (
    id: number,
    payload: { hanGiuCocMoi: string; ghiChu?: string }
  ): Promise<DangKyThueItem> => {
    const { data } = await axiosClient.patch<DangKyThueItem>(`/dang-ky-thue/${id}/gia-han-coc`, payload);
    return mapDangKyThueFromBackend(data);
  },
  delete: async (id: number): Promise<void> => {
    await axiosClient.delete(`/dang-ky-thue/${id}`);
  },
};

export const phongApi = {
  getAll: async (params?: { khuNhaId?: number; trangThai?: TrangThaiPhong }): Promise<PhongItem[]> => {
    const { data } = await axiosClient.get<any[]>('/phong', { params });
    return data.map(mapPhongFromBackend);
  },
  create: async (payload: Partial<PhongItem>): Promise<PhongItem> => {
    const { data } = await axiosClient.post('/phong', payload);
    return mapPhongFromBackend(data);
  },
  update: async (id: number, payload: Partial<PhongItem>): Promise<PhongItem> => {
    const { data } = await axiosClient.put(`/phong/${id}`, payload);
    return mapPhongFromBackend(data);
  },
  updateStatus: async (id: number, trangThai: TrangThaiPhong): Promise<PhongItem> => {
    const { data } = await axiosClient.patch(`/phong/${id}/trang-thai`, { trangThai });
    return mapPhongFromBackend(data);
  },
  delete: async (id: number): Promise<void> => {
    await axiosClient.delete(`/phong/${id}`);
  },
  addImageUrl: async (
    phongId: number,
    payload: { url: string; moTa?: string; laAnhBia?: boolean }
  ): Promise<PhongItem> => {
    const { data } = await axiosClient.post(`/phong/${phongId}/hinh-anh`, payload);
    return mapPhongFromBackend(data);
  },
  uploadImages: async (phongId: number, files: File[], moTa?: string): Promise<PhongItem> => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    if (moTa) formData.append('moTa', moTa);
    const { data } = await axiosClient.post(`/phong/${phongId}/hinh-anh/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return mapPhongFromBackend(data);
  },
  setCoverImage: async (phongId: number, imageId: number): Promise<PhongItem> => {
    const { data } = await axiosClient.patch(`/phong/${phongId}/hinh-anh/${imageId}/bia`);
    return mapPhongFromBackend(data);
  },
  deleteImage: async (phongId: number, imageId: number): Promise<PhongItem> => {
    const { data } = await axiosClient.delete(`/phong/${phongId}/hinh-anh/${imageId}`);
    return mapPhongFromBackend(data);
  },
};

export interface NguoiThueSavePayload {
  hoTen?: string;
  cccd?: string;
  ngaySinh?: string;
  gioiTinh?: 'NAM' | 'NU' | 'KHAC';
  soDienThoai?: string;
  email?: string;
  diaChiThuongTru?: string;
  nguoiLienHeKhanCap?: string;
  sdtKhanCap?: string;
  trangThai?: string;
  phongId?: number | null;
  laNguoiDaiDien?: boolean;
  capNhatPhong?: boolean;
  capTaiKhoan?: boolean;
  matKhau?: string;
}

export const nguoiThueApi = {
  getAll: async (): Promise<NguoiThueItem[]> => {
    const { data } = await axiosClient.get<any[]>('/nguoi-thue');
    return data.map((t) => ({
      ...t,
      ngayVaoO: t.ngayBatDauThue || t.ngaySinh || '',
      trangThai: t.trangThai || 'DANG_THUE',
      coTaiKhoan: Boolean(t.coTaiKhoan || t.nguoiDungId),
      taiKhoanHoatDong: t.taiKhoanHoatDong !== undefined ? Boolean(t.taiKhoanHoatDong) : undefined,
      laNguoiDaiDien: t.laNguoiDaiDien !== undefined ? t.laNguoiDaiDien : undefined,
      phanLoai: t.phanLoai || (t.maPhong ? 'DANG_THUE' : 'KHACH_MOI'),
      tongSoHopDong: Number(t.tongSoHopDong || 0),
      ngayBatDauThue: t.ngayBatDauThue || undefined,
      maPhongCuGanNhat: t.maPhongCuGanNhat || undefined,
      ngayTraPhongGanNhat: t.ngayTraPhongGanNhat || undefined,
      ngayTao: t.ngayTao || undefined,
      coTheXoa: t.coTheXoa !== undefined ? Boolean(t.coTheXoa) : !t.maPhong,
      lyDoKhongTheXoa: t.lyDoKhongTheXoa || undefined,
    }));
  },
  create: async (payload: NguoiThueSavePayload): Promise<NguoiThueItem> => {
    const { data } = await axiosClient.post('/nguoi-thue', payload);
    return data;
  },
  update: async (id: number, payload: NguoiThueSavePayload): Promise<NguoiThueItem> => {
    const { data } = await axiosClient.put(`/nguoi-thue/${id}`, payload);
    return data;
  },
  delete: async (id: number): Promise<void> => {
    await axiosClient.delete(`/nguoi-thue/${id}`);
  },
};

export const nguoiDungApi = {
  getAll: async (vaiTro?: VaiTro): Promise<NguoiDungItem[]> => {
    const { data } = await axiosClient.get<NguoiDungItem[]>('/nguoi-dung', {
      params: vaiTro ? { vaiTro } : undefined,
    });
    return data;
  },
  create: async (payload: CreateNguoiDungPayload): Promise<NguoiDungItem> => {
    const { data } = await axiosClient.post<NguoiDungItem>('/nguoi-dung', payload);
    return data;
  },
  update: async (id: number, payload: UpdateNguoiDungPayload): Promise<NguoiDungItem> => {
    const { data } = await axiosClient.put<NguoiDungItem>(`/nguoi-dung/${id}`, payload);
    return data;
  },
  toggleTrangThai: async (id: number): Promise<NguoiDungItem> => {
    const { data } = await axiosClient.patch<NguoiDungItem>(`/nguoi-dung/${id}/trang-thai`);
    return data;
  },
  resetPassword: async (id: number, matKhauMoi: string): Promise<void> => {
    await axiosClient.patch(`/nguoi-dung/${id}/dat-lai-mat-khau`, { matKhauMoi });
  },
  delete: async (id: number): Promise<void> => {
    await axiosClient.delete(`/nguoi-dung/${id}`);
  },
};

export const hopDongApi = {
  getAll: async (params?: { trangThai?: TrangThaiHopDong; phongId?: number }): Promise<HopDongItem[]> => {
    const { data } = await axiosClient.get<any[]>('/hop-dong', { params });
    return data.map((h) => ({
      ...h,
      tienThue: Number(h.tienThue || 0),
      tienCoc: Number(h.tienCoc || 0),
      soNguoiToiDa: h.soNguoiToiDa != null ? Number(h.soNguoiToiDa) : undefined,
      danhSachThanhVien: h.danhSachThanhVien || [],
      danhSachNguoiO: (h.danhSachNguoiO || []).map((m: any) => ({
        nguoiThueId: m.nguoiThueId,
        hoTen: m.hoTen,
        soDienThoai: m.soDienThoai || '',
        cccd: m.cccd || '',
        laNguoiDaiDien: Boolean(m.laNguoiDaiDien),
        coTaiKhoan: Boolean(m.coTaiKhoan),
      })),
    }));
  },
  create: async (payload: {
    maHopDong?: string;
    phongId: number;
    nguoiDaiDienId: number;
    thanhVienIds?: number[];
    ngayBatDau: string;
    ngayKetThuc: string;
    tienThue: number;
    tienCoc: number;
    chuKyThanhToan?: number;
    ngayThanhToanHangThang?: number;
    quyDinh?: string;
    trangThai?: TrangThaiHopDong;
  }): Promise<HopDongItem> => {
    const { data } = await axiosClient.post('/hop-dong', payload);
    return data;
  },
  update: async (
    id: number,
    payload: {
      tienThue: number;
      tienCoc: number;
      chuKyThanhToan: number;
      ngayThanhToanHangThang: number;
      quyDinh?: string;
    }
  ): Promise<HopDongItem> => {
    const { data } = await axiosClient.put(`/hop-dong/${id}`, payload);
    return data;
  },
  previewThanhLy: async (id: number, ngayTraPhong?: string): Promise<ThanhLyPreviewResponse> => {
    const { data } = await axiosClient.get<ThanhLyPreviewResponse>(`/hop-dong/${id}/xem-truoc-thanh-ly`, {
      params: ngayTraPhong ? { ngayTraPhong } : undefined,
    });
    return {
      ...data,
      tienCoc: Number(data.tienCoc || 0),
      congNoHoaDon: Number(data.congNoHoaDon || 0),
      tienDienChuaLapHoaDon: Number(data.tienDienChuaLapHoaDon || 0),
      tienNuocChuaLapHoaDon: Number(data.tienNuocChuaLapHoaDon || 0),
      tienSuaChuaChuaLapHoaDon: Number(data.tienSuaChuaChuaLapHoaDon || 0),
      tongKhoanTreo: Number(data.tongKhoanTreo || 0),
      tongCongNoQuyetToan: Number(data.tongCongNoQuyetToan || 0),
      danhSachKhoanTreo: data.danhSachKhoanTreo || [],
      thieuChiSoDienKyCuoi: Boolean(data.thieuChiSoDienKyCuoi),
      thieuChiSoNuocKyCuoi: Boolean(data.thieuChiSoNuocKyCuoi),
      kyCuoiThang: data.kyCuoiThang,
      kyCuoiNam: data.kyCuoiNam,
      cacKyThieuHoaDon: data.cacKyThieuHoaDon || [],
      coCanhBaoThieuDuLieu: Boolean(data.coCanhBaoThieuDuLieu),
    };
  },
  thanhLy: async (
    id: number,
    payload?: {
      tienBoiThuong?: number;
      ngayTraPhong?: string;
      ghiChu?: string;
      matCoc?: boolean;
      xacNhanBoQuaThieuDuLieu?: boolean;
    }
  ): Promise<ThanhLyResponse> => {
    const { data } = await axiosClient.post<ThanhLyResponse>(`/hop-dong/${id}/thanh-ly`, payload || {});
    return data;
  },
  huy: async (id: number, lyDo?: string): Promise<HopDongItem> => {
    const { data } = await axiosClient.post(`/hop-dong/${id}/huy`, { lyDo });
    return data;
  },
  giaHan: async (
    id: number,
    payload: { ngayKetThucMoi: string; tienThueMoi?: number; ghiChu?: string }
  ): Promise<HopDongItem> => {
    const { data } = await axiosClient.put(`/hop-dong/${id}/gia-han`, payload);
    return data;
  },
  updateThanhVien: async (
    id: number,
    payload: { nguoiDaiDienId: number; thanhVienIds: number[] }
  ): Promise<HopDongItem> => {
    const { data } = await axiosClient.put(`/hop-dong/${id}/thanh-vien`, payload);
    return data;
  },
  delete: async (id: number): Promise<void> => {
    await axiosClient.delete(`/hop-dong/${id}`);
  },
};

export const chiSoApi = {
  getAll: async (params?: { phongId?: number; thang?: number; nam?: number }): Promise<ChiSoDienNuocItem[]> => {
    const { data } = await axiosClient.get<any[]>('/dien-nuoc', { params });
    return data.map((c) => ({
      ...c,
      chiSoCu: Number(c.chiSoCu || 0),
      chiSoMoi: Number(c.chiSoMoi || 0),
      soTieuThu: Number(c.soTieuThu || 0),
      donGia: Number(c.donGia || 0),
      thanhTien: Number(c.thanhTien || 0),
      hoaDonId: c.hoaDonId ?? null,
      maHoaDon: c.maHoaDon ?? null,
    }));
  },
  create: async (payload: {
    phongId: number;
    thang: number;
    nam: number;
    loai: LoaiDienNuoc;
    chiSoCu: number;
    chiSoMoi: number;
    donGia: number;
    nguoiGhi?: string;
    ngayGhi?: string;
  }): Promise<ChiSoDienNuocItem> => {
    const { data } = await axiosClient.post('/dien-nuoc', payload);
    return data;
  },
};

export const dichVuApi = {
  getAll: async (): Promise<DichVuItem[]> => {
    const { data } = await axiosClient.get<any[]>('/dich-vu');
    return data.map((d) => ({
      ...d,
      donGia: Number(d.donGia || 0),
      icon: inferServiceIcon(d.tenDichVu),
    }));
  },
  create: async (payload: Omit<DichVuItem, 'id' | 'icon'>): Promise<DichVuItem> => {
    const { data } = await axiosClient.post('/dich-vu', payload);
    return { ...data, donGia: Number(data.donGia || 0), icon: inferServiceIcon(data.tenDichVu) };
  },
  update: async (id: number, payload: Omit<DichVuItem, 'id' | 'icon'>): Promise<DichVuItem> => {
    const { data } = await axiosClient.put(`/dich-vu/${id}`, payload);
    return { ...data, donGia: Number(data.donGia || 0), icon: inferServiceIcon(data.tenDichVu) };
  },
  delete: async (id: number): Promise<void> => {
    await axiosClient.delete(`/dich-vu/${id}`);
  },
  dangKyChoPhong: async (payload: {
    phongId: number;
    dichVuId: number;
    soLuong: number;
    ngayBatDau?: string;
  }): Promise<void> => {
    await axiosClient.post('/dich-vu/phong', payload);
  },
  capNhatSoLuongDichVuPhong: async (dichVuPhongId: number, soLuong: number): Promise<void> => {
    await axiosClient.patch(`/dich-vu/phong/${dichVuPhongId}`, { soLuong });
  },
  huyDichVuPhong: async (dichVuPhongId: number): Promise<void> => {
    await axiosClient.delete(`/dich-vu/phong/${dichVuPhongId}`);
  },
};

export const hoaDonApi = {
  getAll: async (params?: { phongId?: number; trangThai?: TrangThaiHoaDon }): Promise<HoaDonItem[]> => {
    const { data } = await axiosClient.get<any[]>('/hoa-don', { params });
    return data.map(mapHoaDonFromBackend);
  },
  create: async (payload: CreateHoaDonPayload): Promise<HoaDonItem> => {
    const { data } = await axiosClient.post('/hoa-don', payload);
    return mapHoaDonFromBackend(data);
  },
  capNhatDienNuoc: async (id: number, payload: CapNhatDienNuocHoaDonPayload): Promise<HoaDonItem> => {
    const { data } = await axiosClient.post(`/hoa-don/${id}/cap-nhat-dien-nuoc`, payload);
    return mapHoaDonFromBackend(data);
  },
  thanhToan: async (id: number, payload: ThanhToanPayload): Promise<HoaDonItem> => {
    const { data } = await axiosClient.post(`/hoa-don/${id}/thanh-toan`, payload);
    return mapHoaDonFromBackend(data);
  },
  huy: async (id: number): Promise<HoaDonItem> => {
    const { data } = await axiosClient.post(`/hoa-don/${id}/huy`);
    return mapHoaDonFromBackend(data);
  },
  nhacNo: async (id: number, loiNhan?: string): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>(`/hoa-don/${id}/nhac-no`, {
      loiNhan,
    });
    return data;
  },
};

export interface PaymentConfig {
  bankId: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  vietQrTemplate: string;
  vnpayConfigured: boolean;
}

export interface VnpayCreateResponse {
  paymentUrl: string;
  maGiaoDich: string;
  thanhToanId: number;
}

export interface VnpayVerifyResponse {
  success: boolean;
  code: string;
  message: string;
  hoaDonId?: number;
  maHoaDon?: string;
  maPhong?: string;
  maGiaoDich?: string;
  vnpTransactionNo?: string;
  nganHang?: string;
  soTien?: number;
  ngayThanhToan?: string;
}

export const thanhToanApi = {
  getConfig: async (): Promise<PaymentConfig> => {
    const { data } = await axiosClient.get<PaymentConfig>('/thanh-toan/cau-hinh');
    return data;
  },
  createVnpayUrl: async (hoaDonId: number, soTien: number): Promise<VnpayCreateResponse> => {
    const { data } = await axiosClient.post<VnpayCreateResponse>('/thanh-toan/vnpay/create', {
      hoaDonId,
      soTien,
    });
    return data;
  },
  verifyVnpayReturn: async (queryString: string): Promise<VnpayVerifyResponse> => {
    const normalized = queryString
      ? queryString.startsWith('?')
        ? queryString
        : `?${queryString}`
      : '';
    const { data } = await axiosClient.get<VnpayVerifyResponse>(`/thanh-toan/vnpay-verify${normalized}`);
    return data;
  },
  submitVietQrReceipt: async (payload: {
    hoaDonId: number;
    soTien: number;
    maGiaoDich?: string;
    ghiChu?: string;
    file: File;
  }): Promise<LichSuThanhToanItem> => {
    const formData = new FormData();
    formData.append('hoaDonId', String(payload.hoaDonId));
    formData.append('soTien', String(payload.soTien));
    if (payload.maGiaoDich) formData.append('maGiaoDich', payload.maGiaoDich);
    if (payload.ghiChu) formData.append('ghiChu', payload.ghiChu);
    formData.append('file', payload.file);
    const { data } = await axiosClient.post('/thanh-toan/vietqr/gui-bien-lai', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return mapThanhToanFromBackend(data);
  },
  getPendingPayments: async (): Promise<LichSuThanhToanItem[]> => {
    const { data } = await axiosClient.get<any[]>('/thanh-toan/cho-duyet');
    return data.map((tt) => mapThanhToanFromBackend(tt));
  },
  approvePayment: async (thanhToanId: number): Promise<HoaDonItem> => {
    const { data } = await axiosClient.post(`/thanh-toan/${thanhToanId}/duyet`);
    return mapHoaDonFromBackend(data);
  },
  rejectPayment: async (thanhToanId: number, lyDo: string): Promise<LichSuThanhToanItem> => {
    const { data } = await axiosClient.post(`/thanh-toan/${thanhToanId}/tu-choi`, { lyDo });
    return mapThanhToanFromBackend(data);
  },
  cancelPendingReceipt: async (thanhToanId: number): Promise<LichSuThanhToanItem> => {
    const { data } = await axiosClient.delete(`/thanh-toan/${thanhToanId}/huy-cho-duyet`);
    return mapThanhToanFromBackend(data);
  },
};

export const suaChuaApi = {
  getAll: async (params?: { phongId?: number }): Promise<YeuCauSuaChuaItem[]> => {
    const { data } = await axiosClient.get<any[]>('/sua-chua', { params });
    return data.map(mapSuaChuaFromBackend);
  },
  create: async (payload: {
    phongId: number;
    nguoiGuiId?: number;
    taiSanPhongId?: number;
    tenThietBi?: string;
    noiDung: string;
    hinhAnh?: string;
  }): Promise<YeuCauSuaChuaItem> => {
    const { data } = await axiosClient.post('/sua-chua', payload);
    return mapSuaChuaFromBackend(data);
  },
  capNhat: async (
    id: number,
    payload: { trangThai: string; nhanVienXuLyId?: number; chiPhi?: number; benChiTra?: 'CHU_TRO' | 'KHACH_THUE' }
  ): Promise<YeuCauSuaChuaItem> => {
    const { data } = await axiosClient.put(`/sua-chua/${id}`, payload);
    return mapSuaChuaFromBackend(data);
  },
};

export const dashboardApi = {
  getThongKe: async (): Promise<DashboardThongKe> => {
    const { data } = await axiosClient.get<DashboardThongKe>('/dashboard/thong-ke');
    return data;
  },
  runAutomation: async (): Promise<AutomationRunResult> => {
    const { data } = await axiosClient.post<AutomationRunResult>('/dashboard/chay-tu-dong');
    return data;
  },
};

export interface ThongBaoItem {
  id: number;
  thongBaoId: number;
  tieuDe: string;
  noiDung: string;
  loai: string;
  tenNguoiGui: string;
  ngayGui: string;
  daDoc: boolean;
  ngayDoc?: string | null;
}

export const thongBaoApi = {
  getMyNotifications: async (): Promise<ThongBaoItem[]> => {
    const { data } = await axiosClient.get<any[]>('/thong-bao/cua-toi');
    return data.map((tb) => ({
      id: Number(tb.id),
      thongBaoId: Number(tb.thongBaoId),
      tieuDe: tb.tieuDe || 'Thông báo hệ thống',
      noiDung: tb.noiDung || '',
      loai: tb.loai || 'THONG_BAO_CHUNG',
      tenNguoiGui: tb.tenNguoiGui || 'Ban quản lý',
      ngayGui: formatDateTimeVN(tb.ngayGui),
      daDoc: Boolean(tb.daDoc),
      ngayDoc: tb.ngayDoc ? formatDateTimeVN(tb.ngayDoc) : null,
    }));
  },
  markAsRead: async (id: number): Promise<void> => {
    await axiosClient.patch(`/thong-bao/${id}/da-doc`);
  },
  markAllAsRead: async (): Promise<void> => {
    await axiosClient.patch('/thong-bao/da-doc-tat-ca');
  },
};
