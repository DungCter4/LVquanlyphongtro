// ==================== ENUMS ====================
export enum VaiTro {
  ADMIN = 'ADMIN',
  QUAN_LY = 'QUAN_LY',
  NHAN_VIEN = 'NHAN_VIEN',
  NGUOI_THUE = 'NGUOI_THUE',
}

export enum TrangThaiPhong {
  TRONG = 'TRONG',
  DA_DAT = 'DA_DAT',
  DANG_THUE = 'DANG_THUE',
  DANG_SUA_CHUA = 'DANG_SUA_CHUA',
  CHO_THANH_LY = 'CHO_THANH_LY',
  NGUNG_SU_DUNG = 'NGUNG_SU_DUNG',
}

export enum TrangThaiHopDong {
  CHO_HIEU_LUC = 'CHO_HIEU_LUC',
  DANG_HIEU_LUC = 'DANG_HIEU_LUC',
  SAP_HET_HAN = 'SAP_HET_HAN',
  DA_HET_HAN = 'DA_HET_HAN',
  DA_THANH_LY = 'DA_THANH_LY',
  DA_HUY = 'DA_HUY',
}

export enum TrangThaiHoaDon {
  CHUA_THANH_TOAN = 'CHUA_THANH_TOAN',
  THANH_TOAN_MOT_PHAN = 'THANH_TOAN_MOT_PHAN',
  DA_THANH_TOAN = 'DA_THANH_TOAN',
  QUA_HAN = 'QUA_HAN',
  DA_HUY = 'DA_HUY',
}

export enum TrangThaiDangKy {
  CHO_XAC_NHAN = 'CHO_XAC_NHAN',
  DA_XAC_NHAN = 'DA_XAC_NHAN',
  DA_COC = 'DA_COC',
  DA_LAP_HOP_DONG = 'DA_LAP_HOP_DONG',
  DA_HUY = 'DA_HUY',
}

export enum XuLyCoc {
  CHUA_XU_LY = 'CHUA_XU_LY',
  MAT_COC = 'MAT_COC',
  HOAN_COC = 'HOAN_COC',
  HOAN_MOT_PHAN = 'HOAN_MOT_PHAN',
}

export enum TrangThaiYeuCau {
  MOI_GUI = 'MOI_GUI',
  DA_TIEP_NHAN = 'DA_TIEP_NHAN',
  DANG_XU_LY = 'DANG_XU_LY',
  CHO_LINH_KIEN = 'CHO_LINH_KIEN',
  DA_SUA = 'DA_SUA',
  DA_DONG = 'DA_DONG',
}

export enum TrangThaiChuyenPhong {
  CHO_DUYET = 'CHO_DUYET',
  DA_DUYET = 'DA_DUYET',
  DANG_CHUYEN = 'DANG_CHUYEN',
  HOAN_THANH = 'HOAN_THANH',
  DA_HUY = 'DA_HUY',
}

export enum TrangThaiTraPhong {
  CHO_XU_LY = 'CHO_XU_LY',
  DANG_KIEM_TRA = 'DANG_KIEM_TRA',
  DA_CHOT = 'DA_CHOT',
  HOAN_THANH = 'HOAN_THANH',
}

export enum LoaiDienNuoc {
  DIEN = 'DIEN',
  NUOC = 'NUOC',
}

export enum DonViTinh {
  THANG = 'THANG',
  NGUOI = 'NGUOI',
  SO_LUONG = 'SO_LUONG',
}

export enum PhuongThucThanhToan {
  TIEN_MAT = 'TIEN_MAT',
  CHUYEN_KHOAN = 'CHUYEN_KHOAN',
  KHAU_TRU_COC = 'KHAU_TRU_COC',
}

export enum TinhTrangTaiSan {
  TOT = 'TOT',
  HONG = 'HONG',
  MAT = 'MAT',
}

export enum LoaiKiemKe {
  NHAN_PHONG = 'NHAN_PHONG',
  TRA_PHONG = 'TRA_PHONG',
}

// ==================== INTERFACES ====================

export interface NguoiDung {
  id: number;
  hoTen: string;
  email: string;
  soDienThoai: string;
  vaiTro: VaiTro;
  trangThai: boolean;
  avatar?: string;
}

export interface LoginRequest {
  email: string;
  matKhau: string;
}

export interface LoginResponse {
  token: string;
  nguoiDung: NguoiDung;
}

export interface KhuNha {
  id: number;
  tenKhu: string;
  diaChi: string;
  moTa?: string;
  trangThai: boolean;
  soPhong?: number;
}

export interface Phong {
  id: number;
  khuNha?: KhuNha;
  khuNhaId?: number;
  maPhong: string;
  tenPhong: string;
  tang: number;
  dienTich: number;
  giaThue: number;
  soNguoiToiDa: number;
  trangThai: TrangThaiPhong;
  moTa?: string;
  hinhAnh?: string;
  soNguoiHienTai?: number;
}

export interface NguoiThue {
  id: number;
  hoTen: string;
  cccd: string;
  ngaySinh?: string;
  gioiTinh?: string;
  soDienThoai: string;
  email?: string;
  diaChiThuongTru?: string;
  nguoiLienHeKhanCap?: string;
  sdtKhanCap?: string;
  trangThai: boolean;
  nguoiDungId?: number;
}

export interface DangKyThue {
  id: number;
  nguoiThue?: NguoiThue;
  nguoiThueId?: number;
  phong?: Phong;
  phongId?: number;
  ngayDangKy: string;
  ngayDuKienNhan?: string;
  tienCoc: number;
  trangThai: TrangThaiDangKy;
  ghiChu?: string;
}

export interface HopDong {
  id: number;
  maHopDong: string;
  phong?: Phong;
  phongId?: number;
  nguoiDaiDien?: NguoiThue;
  nguoiDaiDienId?: number;
  ngayBatDau: string;
  ngayKetThuc: string;
  tienThue: number;
  tienCoc: number;
  chuKyThanhToan: number;
  ngayThanhToanHangThang: number;
  quyDinh?: string;
  trangThai: TrangThaiHopDong;
  danhSachNguoiThue?: NguoiThue[];
}

export interface ChiSoDienNuoc {
  id: number;
  phong?: Phong;
  phongId?: number;
  thang: number;
  nam: number;
  loai: LoaiDienNuoc;
  chiSoCu: number;
  chiSoMoi: number;
  soTieuThu: number;
  donGia: number;
  thanhTien: number;
  nguoiGhi?: string;
  ngayGhi: string;
}

export interface DichVu {
  id: number;
  tenDichVu: string;
  donGia: number;
  donViTinh: DonViTinh;
  moTa?: string;
  trangThai: boolean;
}

export interface DichVuPhong {
  id: number;
  phong?: Phong;
  phongId?: number;
  dichVu?: DichVu;
  dichVuId?: number;
  soLuong: number;
  ngayBatDau: string;
  ngayKetThuc?: string;
}

export interface ChiTietHoaDon {
  id: number;
  hoaDonId?: number;
  loai: string;
  moTa: string;
  soLuong: number;
  donGia: number;
  thanhTien: number;
}

export interface HoaDon {
  id: number;
  maHoaDon: string;
  hopDong?: HopDong;
  hopDongId?: number;
  phong?: Phong;
  phongId?: number;
  thangNam: string;
  tienPhong: number;
  tienDien: number;
  tienNuoc: number;
  tienDichVu: number;
  tongTien: number;
  trangThai: TrangThaiHoaDon;
  hanThanhToan: string;
  ghiChu?: string;
  chiTietHoaDons?: ChiTietHoaDon[];
  thanhToans?: ThanhToan[];
}

export interface ThanhToan {
  id: number;
  hoaDon?: HoaDon;
  hoaDonId?: number;
  soTien: number;
  ngayThanhToan: string;
  phuongThuc: PhuongThucThanhToan;
  nganHang?: string;
  maGiaoDich?: string;
  nguoiXacNhan?: string;
  ghiChu?: string;
}

export interface YeuCauSuaChua {
  id: number;
  maYeuCau: string;
  nguoiGui?: NguoiThue;
  nguoiGuiId?: number;
  phong?: Phong;
  phongId?: number;
  noiDung: string;
  hinhAnh?: string;
  nhanVienXuLy?: NguoiDung;
  nhanVienXuLyId?: number;
  chiPhi: number;
  trangThai: TrangThaiYeuCau;
  ngayGui: string;
  ngayHoanThanh?: string;
}

export interface TaiSan {
  id: number;
  tenTaiSan: string;
  moTa?: string;
  giaTri: number;
  trangThai: boolean;
}

export interface TaiSanPhong {
  id: number;
  phong?: Phong;
  phongId?: number;
  taiSan?: TaiSan;
  taiSanId?: number;
  soLuong: number;
  tinhTrang: TinhTrangTaiSan;
  ghiChu?: string;
}

export interface BienBanKiemKe {
  id: number;
  phong?: Phong;
  phongId?: number;
  hopDong?: HopDong;
  hopDongId?: number;
  loai: LoaiKiemKe;
  ngayKiemKe: string;
  nguoiKiemKe?: string;
  ghiChu?: string;
  chiTiets?: ChiTietKiemKe[];
}

export interface ChiTietKiemKe {
  id: number;
  bienBanId?: number;
  taiSan?: TaiSan;
  taiSanId?: number;
  tinhTrangTruoc: TinhTrangTaiSan;
  tinhTrangSau: TinhTrangTaiSan;
  ghiChu?: string;
  tienBoiThuong: number;
}

export interface ChuyenPhong {
  id: number;
  hopDong?: HopDong;
  hopDongId?: number;
  phongCu?: Phong;
  phongCuId?: number;
  phongMoi?: Phong;
  phongMoiId?: number;
  ngayYeuCau: string;
  ngayChuyenPhong?: string;
  lyDo: string;
  trangThai: TrangThaiChuyenPhong;
  ghiChu?: string;
}

export interface TraPhong {
  id: number;
  hopDong?: HopDong;
  hopDongId?: number;
  phong?: Phong;
  phongId?: number;
  ngayYeuCau: string;
  ngayTraPhong?: string;
  tienCocHoanTra: number;
  congNo: number;
  tienBoiThuong: number;
  tongTienConLai: number;
  trangThai: TrangThaiTraPhong;
  ghiChu?: string;
}

export interface ThongBao {
  id: number;
  tieuDe: string;
  noiDung: string;
  loai: string;
  nguoiGui?: NguoiDung;
  nguoiGuiId?: number;
  ngayGui: string;
  trangThai: boolean;
  daDoc?: boolean;
}

// ==================== API Response ====================
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

// ==================== Dashboard ====================
export interface ThongKeTongQuan {
  tongSoPhong: number;
  phongDangThue: number;
  phongTrong: number;
  phongDangSua: number;
  doanhThuThang: number;
  congNoThang: number;
  hopDongSapHetHan: number;
}

export interface DoanhThuThang {
  thang: string;
  doanhThu: number;
  congNo: number;
}

export interface BaoCaoDoanhThu {
  tongDoanhThu: number;
  tongCongNo: number;
  danhSachThang: DoanhThuThang[];
}

export interface BaoCaoCongNo {
  tongCongNo: number;
  danhSach: {
    phong: string;
    nguoiThue: string;
    congNo: number;
    soHoaDonNo: number;
  }[];
}

export interface BaoCaoDienNuoc {
  tongTienDien: number;
  tongTienNuoc: number;
  danhSach: {
    thang: string;
    tienDien: number;
    tienNuoc: number;
  }[];
}

// ==================== Utility ====================
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (date: string): string => {
  if (!date) return '';
  const d = new Date(date);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

export const trangThaiPhongLabel: Record<TrangThaiPhong, string> = {
  [TrangThaiPhong.TRONG]: 'Trống',
  [TrangThaiPhong.DA_DAT]: 'Đã đặt',
  [TrangThaiPhong.DANG_THUE]: 'Đang thuê',
  [TrangThaiPhong.DANG_SUA_CHUA]: 'Đang sửa chữa',
  [TrangThaiPhong.CHO_THANH_LY]: 'Chờ thanh lý',
  [TrangThaiPhong.NGUNG_SU_DUNG]: 'Ngừng sử dụng',
};

export const trangThaiPhongColor: Record<TrangThaiPhong, string> = {
  [TrangThaiPhong.TRONG]: 'green',
  [TrangThaiPhong.DA_DAT]: 'purple',
  [TrangThaiPhong.DANG_THUE]: 'blue',
  [TrangThaiPhong.DANG_SUA_CHUA]: 'orange',
  [TrangThaiPhong.CHO_THANH_LY]: 'gold',
  [TrangThaiPhong.NGUNG_SU_DUNG]: 'red',
};

export const trangThaiHopDongLabel: Record<TrangThaiHopDong, string> = {
  [TrangThaiHopDong.CHO_HIEU_LUC]: 'Chờ hiệu lực',
  [TrangThaiHopDong.DANG_HIEU_LUC]: 'Đang hiệu lực',
  [TrangThaiHopDong.SAP_HET_HAN]: 'Sắp hết hạn',
  [TrangThaiHopDong.DA_HET_HAN]: 'Đã hết hạn',
  [TrangThaiHopDong.DA_THANH_LY]: 'Đã thanh lý',
  [TrangThaiHopDong.DA_HUY]: 'Đã hủy',
};

export const trangThaiHopDongColor: Record<TrangThaiHopDong, string> = {
  [TrangThaiHopDong.CHO_HIEU_LUC]: 'gold',
  [TrangThaiHopDong.DANG_HIEU_LUC]: 'green',
  [TrangThaiHopDong.SAP_HET_HAN]: 'orange',
  [TrangThaiHopDong.DA_HET_HAN]: 'red',
  [TrangThaiHopDong.DA_THANH_LY]: 'default',
  [TrangThaiHopDong.DA_HUY]: 'default',
};

export const trangThaiHoaDonLabel: Record<TrangThaiHoaDon, string> = {
  [TrangThaiHoaDon.CHUA_THANH_TOAN]: 'Chưa thanh toán',
  [TrangThaiHoaDon.THANH_TOAN_MOT_PHAN]: 'Thanh toán một phần',
  [TrangThaiHoaDon.DA_THANH_TOAN]: 'Đã thanh toán',
  [TrangThaiHoaDon.QUA_HAN]: 'Quá hạn',
  [TrangThaiHoaDon.DA_HUY]: 'Đã hủy',
};

export const trangThaiHoaDonColor: Record<TrangThaiHoaDon, string> = {
  [TrangThaiHoaDon.CHUA_THANH_TOAN]: 'orange',
  [TrangThaiHoaDon.THANH_TOAN_MOT_PHAN]: 'blue',
  [TrangThaiHoaDon.DA_THANH_TOAN]: 'green',
  [TrangThaiHoaDon.QUA_HAN]: 'red',
  [TrangThaiHoaDon.DA_HUY]: 'default',
};

export const trangThaiYeuCauLabel: Record<TrangThaiYeuCau, string> = {
  [TrangThaiYeuCau.MOI_GUI]: 'Chờ xử lý',
  [TrangThaiYeuCau.DA_TIEP_NHAN]: 'Đang sửa chữa',
  [TrangThaiYeuCau.DANG_XU_LY]: 'Đang sửa chữa',
  [TrangThaiYeuCau.CHO_LINH_KIEN]: 'Đang sửa chữa',
  [TrangThaiYeuCau.DA_SUA]: 'Hoàn thành',
  [TrangThaiYeuCau.DA_DONG]: 'Đã đóng / Hủy',
};

export const trangThaiYeuCauColor: Record<TrangThaiYeuCau, string> = {
  [TrangThaiYeuCau.MOI_GUI]: 'blue',
  [TrangThaiYeuCau.DA_TIEP_NHAN]: 'processing',
  [TrangThaiYeuCau.DANG_XU_LY]: 'processing',
  [TrangThaiYeuCau.CHO_LINH_KIEN]: 'processing',
  [TrangThaiYeuCau.DA_SUA]: 'success',
  [TrangThaiYeuCau.DA_DONG]: 'default',
};

export const trangThaiDangKyLabel: Record<TrangThaiDangKy, string> = {
  [TrangThaiDangKy.CHO_XAC_NHAN]: 'Chờ xác nhận',
  [TrangThaiDangKy.DA_XAC_NHAN]: 'Đã xác nhận',
  [TrangThaiDangKy.DA_COC]: 'Đã cọc',
  [TrangThaiDangKy.DA_LAP_HOP_DONG]: 'Đã lập hợp đồng',
  [TrangThaiDangKy.DA_HUY]: 'Đã hủy',
};

export const trangThaiChuyenPhongLabel: Record<TrangThaiChuyenPhong, string> = {
  [TrangThaiChuyenPhong.CHO_DUYET]: 'Chờ duyệt',
  [TrangThaiChuyenPhong.DA_DUYET]: 'Đã duyệt',
  [TrangThaiChuyenPhong.DANG_CHUYEN]: 'Đang chuyển',
  [TrangThaiChuyenPhong.HOAN_THANH]: 'Hoàn thành',
  [TrangThaiChuyenPhong.DA_HUY]: 'Đã hủy',
};

export const trangThaiTraPhongLabel: Record<TrangThaiTraPhong, string> = {
  [TrangThaiTraPhong.CHO_XU_LY]: 'Chờ xử lý',
  [TrangThaiTraPhong.DANG_KIEM_TRA]: 'Đang kiểm tra',
  [TrangThaiTraPhong.DA_CHOT]: 'Đã chốt',
  [TrangThaiTraPhong.HOAN_THANH]: 'Hoàn thành',
};
