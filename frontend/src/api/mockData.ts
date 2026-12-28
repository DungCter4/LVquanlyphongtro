import { 
  TrangThaiPhong, 
  TrangThaiHopDong, 
  TrangThaiHoaDon, 
  VaiTro, 
  LoaiDienNuoc 
} from '../types';

export interface UserAccount {
  id: number;
  email: string;
  hoTen: string;
  vaiTro: VaiTro;
  soDienThoai: string;
  avatar?: string;
  nguoiThueId?: number;
  phongId?: number;
  maPhong?: string;
  laNguoiDaiDien?: boolean;
  matKhau?: string;
}

export const MOCK_USERS: UserAccount[] = [
  {
    id: 1,
    email: 'admin@phongtro.com',
    hoTen: 'Quản Trị Viên (Admin)',
    vaiTro: VaiTro.ADMIN,
    soDienThoai: '0901234567',
    matKhau: '123456',
  },
  {
    id: 2,
    email: 'quanly@phongtro.com',
    hoTen: 'Nguyễn Văn Quản (Chủ trọ)',
    vaiTro: VaiTro.QUAN_LY,
    soDienThoai: '0912345678',
    matKhau: '123456',
  },
  {
    id: 3,
    email: 'nhanvien@phongtro.com',
    hoTen: 'Trần Văn Thu (Nhân viên thu tiền)',
    vaiTro: VaiTro.NHAN_VIEN,
    soDienThoai: '0923456789',
    matKhau: '123456',
  },
  {
    id: 4,
    email: 'thuea@gmail.com',
    hoTen: 'Lê Văn Thuê A (Khách thuê)',
    vaiTro: VaiTro.NGUOI_THUE,
    soDienThoai: '0934567890',
    nguoiThueId: 1,
    phongId: 1,
    maPhong: 'A101',
    matKhau: '123456',
  },
];

export interface KhuNhaItem {
  id: number;
  tenKhu: string;
  diaChi: string;
  moTa: string;
  trangThai: boolean;
}

export const MOCK_KHU_NHA: KhuNhaItem[] = [
  {
    id: 1,
    tenKhu: 'Khu A - Tòa Nhà Trung Tâm',
    diaChi: '123 Nguyễn Văn Cừ, Phường 4, Quận 5, TP.HCM',
    moTa: 'Tòa nhà 4 tầng, gồm 20 phòng tiện nghi, có thang máy và hầm giữ xe',
    trangThai: true,
  },
  {
    id: 2,
    tenKhu: 'Khu B - Dãy Trọ Liền Kề',
    diaChi: '456 Lê Văn Việt, Tăng Nhơn Phú A, TP.Thủ Đức',
    moTa: 'Dãy nhà 2 tầng, gồm 12 phòng khép kín thoáng mát',
    trangThai: true,
  },
];

export interface HinhAnhPhongItem {
  id: number;
  url: string;
  moTa?: string;
  laAnhBia?: boolean;
  thuTu?: number;
}

export interface NoiThatPhongItem {
  taiSanPhongId?: number;
  tenTaiSan: string;
  soLuong: number;
  tinhTrang: string;
  ghiChu?: string;
}

export interface ThanhVienPhongItem {
  nguoiThueId: number;
  hoTen: string;
  soDienThoai?: string;
  cccd?: string;
  email?: string;
  laNguoiDaiDien: boolean;
  coTaiKhoan?: boolean;
}

export interface HopDongHienTaiItem {
  id: number;
  maHopDong: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  tienThue: number;
  tienCoc: number;
  chuKyThanhToan: number;
  ngayThanhToanHangThang: number;
  trangThai: TrangThaiHopDong;
  quyDinh?: string;
}

export interface DichVuPhongItem {
  id: number;
  dichVuId: number;
  tenDichVu: string;
  donGia: number;
  donViTinh: string;
  soLuong: number;
  thanhTien: number;
  ngayBatDau?: string;
  trangThaiDichVu: boolean;
}

export interface PhongItem {
  id: number;
  khuNhaId: number;
  tenKhu: string;
  diaChiKhu?: string;
  maPhong: string;
  tenPhong: string;
  tang: number;
  dienTich: number;
  giaThue: number;
  soNguoiToiDa: number;
  soNguoiHienTai?: number;
  nguoiDaiDienId?: number;
  nguoiDaiDienTen?: string;
  danhSachNguoiO?: ThanhVienPhongItem[];
  hopDongHienTai?: HopDongHienTaiItem | null;
  danhSachDichVu?: DichVuPhongItem[];
  trangThai: TrangThaiPhong;
  moTa?: string;
  noiThat?: string;
  hinhAnh?: string;
  hinhAnhList?: HinhAnhPhongItem[];
  danhSachNoiThat?: NoiThatPhongItem[];
  nguoiDangO?: string[];
}

export const MOCK_PHONG: PhongItem[] = [
  {
    id: 1,
    khuNhaId: 1,
    tenKhu: 'Khu A',
    maPhong: 'A101',
    tenPhong: 'Phòng 101',
    tang: 1,
    dienTich: 25,
    giaThue: 3500000,
    soNguoiToiDa: 2,
    trangThai: TrangThaiPhong.DANG_THUE,
    moTa: 'Phòng tầng 1, ban công thoáng, có sẵn máy lạnh và tủ lạnh',
    nguoiDangO: ['Lê Hoàng Nam', 'Nguyễn Thị Hương'],
  },
  {
    id: 2,
    khuNhaId: 1,
    tenKhu: 'Khu A',
    maPhong: 'A102',
    tenPhong: 'Phòng 102',
    tang: 1,
    dienTich: 28,
    giaThue: 3800000,
    soNguoiToiDa: 3,
    trangThai: TrangThaiPhong.DANG_THUE,
    moTa: 'Phòng rộng rãi, có gác lửng và quạt trần',
    nguoiDangO: ['Trần Minh Trí'],
  },
  {
    id: 3,
    khuNhaId: 1,
    tenKhu: 'Khu A',
    maPhong: 'A201',
    tenPhong: 'Phòng 201',
    tang: 2,
    dienTich: 25,
    giaThue: 3500000,
    soNguoiToiDa: 2,
    trangThai: TrangThaiPhong.TRONG,
    moTa: 'Phòng sạch sẽ, vừa sơn mới, sẵn sàng vào ở ngay',
  },
  {
    id: 4,
    khuNhaId: 1,
    tenKhu: 'Khu A',
    maPhong: 'A202',
    tenPhong: 'Phòng 202',
    tang: 2,
    dienTich: 32,
    giaThue: 4500000,
    soNguoiToiDa: 4,
    trangThai: TrangThaiPhong.DA_DAT,
    moTa: 'Khách đã cọc 4.5 triệu, nhận phòng ngày 01 tháng sau',
    nguoiDangO: ['Phạm Quỳnh Anh (Đã cọc)'],
  },
  {
    id: 5,
    khuNhaId: 1,
    tenKhu: 'Khu A',
    maPhong: 'A301',
    tenPhong: 'Phòng 301',
    tang: 3,
    dienTich: 22,
    giaThue: 3200000,
    soNguoiToiDa: 2,
    trangThai: TrangThaiPhong.DANG_SUA_CHUA,
    moTa: 'Đang thay gạch nền và chống thấm nhà vệ sinh',
  },
  {
    id: 6,
    khuNhaId: 1,
    tenKhu: 'Khu A',
    maPhong: 'A302',
    tenPhong: 'Phòng 302',
    tang: 3,
    dienTich: 25,
    giaThue: 3500000,
    soNguoiToiDa: 2,
    trangThai: TrangThaiPhong.CHO_THANH_LY,
    moTa: 'Khách sắp trả phòng, đang chờ chốt công nợ và kiểm kê tài sản',
    nguoiDangO: ['Vũ Đình Trọng'],
  },
  {
    id: 7,
    khuNhaId: 2,
    tenKhu: 'Khu B',
    maPhong: 'B101',
    tenPhong: 'Phòng B101',
    tang: 1,
    dienTich: 20,
    giaThue: 2800000,
    soNguoiToiDa: 2,
    trangThai: TrangThaiPhong.DANG_THUE,
    moTa: 'Dãy trọ liền kề, giờ giấc tự do, có khóa vân tay',
    nguoiDangO: ['Hoàng Văn Bình'],
  },
  {
    id: 8,
    khuNhaId: 2,
    tenKhu: 'Khu B',
    maPhong: 'B102',
    tenPhong: 'Phòng B102',
    tang: 1,
    dienTich: 20,
    giaThue: 2800000,
    soNguoiToiDa: 2,
    trangThai: TrangThaiPhong.TRONG,
    moTa: 'Phòng trống, có gác xép, bếp riêng',
  },
  {
    id: 9,
    khuNhaId: 2,
    tenKhu: 'Khu B',
    maPhong: 'B201',
    tenPhong: 'Phòng B201',
    tang: 2,
    dienTich: 24,
    giaThue: 3000000,
    soNguoiToiDa: 3,
    trangThai: TrangThaiPhong.NGUNG_SU_DUNG,
    moTa: 'Tạm dùng làm kho chứa đồ bảo trì của chủ trọ',
  },
  {
    id: 10,
    khuNhaId: 2,
    tenKhu: 'Khu B',
    maPhong: 'B202',
    tenPhong: 'Phòng B202',
    tang: 2,
    dienTich: 24,
    giaThue: 3000000,
    soNguoiToiDa: 3,
    trangThai: TrangThaiPhong.TRONG,
    moTa: 'Phòng thoáng mát hướng đông',
  },
];

export interface NguoiThueItem {
  id: number;
  hoTen: string;
  cccd: string;
  ngaySinh: string;
  gioiTinh: 'NAM' | 'NU' | 'KHAC';
  soDienThoai: string;
  email: string;
  diaChiThuongTru: string;
  nguoiLienHeKhanCap: string;
  sdtKhanCap: string;
  phongId?: number;
  maPhong?: string;
  hopDongId?: number;
  maHopDong?: string;
  laNguoiDaiDien?: boolean;
  tenNguoiDaiDien?: string;
  ngayVaoO: string;
  trangThai: 'DANG_THUE' | 'DA_TRA' | 'TAM_VANG';
  nguoiDungId?: number;
  coTaiKhoan?: boolean;
  taiKhoanHoatDong?: boolean;
  phanLoai?: 'DANG_THUE' | 'KHACH_MOI' | 'KHACH_CU';
  tongSoHopDong?: number;
  ngayBatDauThue?: string;
  maPhongCuGanNhat?: string;
  ngayTraPhongGanNhat?: string;
  ngayTao?: string;
  coTheXoa?: boolean;
  lyDoKhongTheXoa?: string;
}

export const MOCK_NGUOI_THUE: NguoiThueItem[] = [
  {
    id: 1,
    hoTen: 'Lê Hoàng Nam',
    cccd: '079201001234',
    ngaySinh: '1998-05-15',
    gioiTinh: 'NAM',
    soDienThoai: '0934567890',
    email: 'nguoithue1@gmail.com',
    diaChiThuongTru: 'Phường 1, TP. Vũng Tàu, Bà Rịa - Vũng Tàu',
    nguoiLienHeKhanCap: 'Lê Văn Ba (Bố)',
    sdtKhanCap: '0903333333',
    phongId: 1,
    maPhong: 'A101',
    ngayVaoO: '2024-01-01',
    trangThai: 'DANG_THUE',
  },
  {
    id: 2,
    hoTen: 'Nguyễn Thị Hương',
    cccd: '079201005678',
    ngaySinh: '2000-08-20',
    gioiTinh: 'NU',
    soDienThoai: '0945678901',
    email: 'huongnguyen@gmail.com',
    diaChiThuongTru: 'Huyện Long Thành, Đồng Nai',
    nguoiLienHeKhanCap: 'Nguyễn Thị Mai (Mẹ)',
    sdtKhanCap: '0904444444',
    phongId: 1,
    maPhong: 'A101',
    ngayVaoO: '2024-01-01',
    trangThai: 'DANG_THUE',
  },
  {
    id: 3,
    hoTen: 'Trần Minh Trí',
    cccd: '079201009012',
    ngaySinh: '1995-12-10',
    gioiTinh: 'NAM',
    soDienThoai: '0956789012',
    email: 'minhtri.tran@gmail.com',
    diaChiThuongTru: 'Thị xã Bến Cát, Bình Dương',
    nguoiLienHeKhanCap: 'Trần Minh Đức (Anh trai)',
    sdtKhanCap: '0905555555',
    phongId: 2,
    maPhong: 'A102',
    ngayVaoO: '2024-03-01',
    trangThai: 'DANG_THUE',
  },
  {
    id: 4,
    hoTen: 'Phạm Quỳnh Anh',
    cccd: '079201003456',
    ngaySinh: '2001-03-25',
    gioiTinh: 'NU',
    soDienThoai: '0967890123',
    email: 'quynhanh.pham@gmail.com',
    diaChiThuongTru: 'Phường 7, TP. Mỹ Tho, Tiền Giang',
    nguoiLienHeKhanCap: 'Phạm Văn Hòa (Bố)',
    sdtKhanCap: '0906666666',
    phongId: 4,
    maPhong: 'A202',
    ngayVaoO: '2024-12-01',
    trangThai: 'DANG_THUE',
  },
  {
    id: 5,
    hoTen: 'Hoàng Văn Bình',
    cccd: '079201007890',
    ngaySinh: '1997-07-07',
    gioiTinh: 'NAM',
    soDienThoai: '0978901234',
    email: 'binh.hoang@gmail.com',
    diaChiThuongTru: 'TP. Phan Thiết, Bình Thuận',
    nguoiLienHeKhanCap: 'Hoàng Văn An (Chú)',
    sdtKhanCap: '0907777777',
    phongId: 7,
    maPhong: 'B101',
    ngayVaoO: '2024-06-15',
    trangThai: 'DANG_THUE',
  },
];

export interface HopDongItem {
  id: number;
  maHopDong: string;
  phongId: number;
  maPhong: string;
  nguoiDaiDienId: number;
  tenNguoiDaiDien: string;
  sdtNguoiDaiDien: string;
  soNguoiToiDa?: number;
  danhSachThanhVien?: string[];
  danhSachNguoiO?: ThanhVienPhongItem[];
  ngayBatDau: string;
  ngayKetThuc: string;
  tienThue: number;
  tienCoc: number;
  chuKyThanhToan: number;
  ngayThanhToanHangThang: number;
  trangThai: TrangThaiHopDong;
  quyDinh?: string;
}

export const MOCK_HOP_DONG: HopDongItem[] = [
  {
    id: 1,
    maHopDong: 'HD-2024-001',
    phongId: 1,
    maPhong: 'A101',
    nguoiDaiDienId: 1,
    tenNguoiDaiDien: 'Lê Hoàng Nam',
    sdtNguoiDaiDien: '0934567890',
    ngayBatDau: '2024-01-01',
    ngayKetThuc: '2025-01-01',
    tienThue: 3500000,
    tienCoc: 7000000,
    chuKyThanhToan: 1,
    ngayThanhToanHangThang: 5,
    trangThai: TrangThaiHopDong.DANG_HIEU_LUC,
    quyDinh: 'Hợp đồng thuê 1 năm, đặt cọc 2 tháng, thanh toán định kỳ vào ngày 5 hàng tháng.',
  },
  {
    id: 2,
    maHopDong: 'HD-2024-002',
    phongId: 2,
    maPhong: 'A102',
    nguoiDaiDienId: 3,
    tenNguoiDaiDien: 'Trần Minh Trí',
    sdtNguoiDaiDien: '0956789012',
    ngayBatDau: '2024-03-01',
    ngayKetThuc: '2024-12-01',
    tienThue: 3800000,
    tienCoc: 7600000,
    chuKyThanhToan: 1,
    ngayThanhToanHangThang: 5,
    trangThai: TrangThaiHopDong.SAP_HET_HAN,
    quyDinh: 'Hợp đồng sắp hết hạn vào tháng tới, cần liên hệ gia hạn hoặc thanh lý.',
  },
  {
    id: 3,
    maHopDong: 'HD-2024-003',
    phongId: 7,
    maPhong: 'B101',
    nguoiDaiDienId: 5,
    tenNguoiDaiDien: 'Hoàng Văn Bình',
    sdtNguoiDaiDien: '0978901234',
    ngayBatDau: '2024-06-15',
    ngayKetThuc: '2025-06-15',
    tienThue: 2800000,
    tienCoc: 5600000,
    chuKyThanhToan: 1,
    ngayThanhToanHangThang: 15,
    trangThai: TrangThaiHopDong.DANG_HIEU_LUC,
    quyDinh: 'Hợp đồng 12 tháng, giữ gìn vệ sinh chung.',
  },
];

export interface ChiSoDienNuocItem {
  id: number;
  phongId: number;
  maPhong: string;
  thang: number;
  nam: number;
  loai: LoaiDienNuoc;
  chiSoCu: number;
  chiSoMoi: number;
  soTieuThu: number;
  donGia: number;
  thanhTien: number;
  ngayGhi: string;
  nguoiGhi: string;
  hoaDonId?: number | null;
  maHoaDon?: string | null;
}

export const MOCK_CHI_SO_DIEN_NUOC: ChiSoDienNuocItem[] = [
  {
    id: 1,
    phongId: 1,
    maPhong: 'A101',
    thang: 11,
    nam: 2024,
    loai: LoaiDienNuoc.DIEN,
    chiSoCu: 1250,
    chiSoMoi: 1335,
    soTieuThu: 85,
    donGia: 3500,
    thanhTien: 297500,
    ngayGhi: '2024-11-28',
    nguoiGhi: 'Trần Văn Thu',
  },
  {
    id: 2,
    phongId: 1,
    maPhong: 'A101',
    thang: 11,
    nam: 2024,
    loai: LoaiDienNuoc.NUOC,
    chiSoCu: 420,
    chiSoMoi: 432,
    soTieuThu: 12,
    donGia: 20000,
    thanhTien: 240000,
    ngayGhi: '2024-11-28',
    nguoiGhi: 'Trần Văn Thu',
  },
  {
    id: 3,
    phongId: 2,
    maPhong: 'A102',
    thang: 11,
    nam: 2024,
    loai: LoaiDienNuoc.DIEN,
    chiSoCu: 980,
    chiSoMoi: 1070,
    soTieuThu: 90,
    donGia: 3500,
    thanhTien: 315000,
    ngayGhi: '2024-11-28',
    nguoiGhi: 'Trần Văn Thu',
  },
  {
    id: 4,
    phongId: 2,
    maPhong: 'A102',
    thang: 11,
    nam: 2024,
    loai: LoaiDienNuoc.NUOC,
    chiSoCu: 310,
    chiSoMoi: 320,
    soTieuThu: 10,
    donGia: 20000,
    thanhTien: 200000,
    ngayGhi: '2024-11-28',
    nguoiGhi: 'Trần Văn Thu',
  },
];

// ==================== DỊCH VỤ ====================
export interface DichVuItem {
  id: number;
  tenDichVu: string;
  donGia: number;
  donViTinh: 'THANG' | 'NGUOI' | 'SO_LUONG';
  moTa: string;
  trangThai: boolean;
  icon?: string;
}

export const MOCK_DICH_VU: DichVuItem[] = [
  {
    id: 1,
    tenDichVu: 'Internet / Wifi Cáp Quang',
    donGia: 100000,
    donViTinh: 'THANG',
    moTa: 'Tốc độ cao 150Mbps, trang bị router riêng từng tầng',
    trangThai: true,
    icon: '📶',
  },
  {
    id: 2,
    tenDichVu: 'Rác sinh hoạt & Vệ sinh hành lang',
    donGia: 30000,
    donViTinh: 'THANG',
    moTa: 'Thu gom rác hàng ngày, quét dọn hành lang 3 lần/tuần',
    trangThai: true,
    icon: '🧹',
  },
  {
    id: 3,
    tenDichVu: 'Phí giữ xe máy',
    donGia: 100000,
    donViTinh: 'SO_LUONG',
    moTa: 'Camera an ninh 24/7, thẻ từ ra vào hầm xe',
    trangThai: true,
    icon: '🛵',
  },
  {
    id: 4,
    tenDichVu: 'Máy giặt & Sân phơi chung',
    donGia: 50000,
    donViTinh: 'NGUOI',
    moTa: 'Sử dụng máy giặt tự động tại sân thượng',
    trangThai: true,
    icon: '🧺',
  },
  {
    id: 5,
    tenDichVu: 'Phí quản lý & An ninh bảo vệ',
    donGia: 50000,
    donViTinh: 'THANG',
    moTa: 'Chi phí bảo dưỡng thang máy, điện chiếu sáng công cộng',
    trangThai: true,
    icon: '🛡️',
  },
];

// ==================== HÓA ĐƠN & CÔNG NỢ ====================
export interface ChiTietKhoanThu {
  loai: string;
  moTa: string;
  soLuong: number;
  donGia: number;
  thanhTien: number;
}

export type TrangThaiThanhToan =
  | 'THANH_CONG'
  | 'CHO_XAC_NHAN'
  | 'CHO_THANH_TOAN'
  | 'TU_CHOI'
  | 'THAT_BAI';

export interface LichSuThanhToanItem {
  id: number;
  hoaDonId: number;
  maHoaDon?: string;
  maPhong?: string;
  tenNguoiThue?: string;
  thang?: number;
  nam?: number;
  conLaiHoaDon?: number;
  soTien: number;
  ngayThanhToan: string;
  phuongThuc: 'TIEN_MAT' | 'CHUYEN_KHOAN' | 'KHAU_TRU_COC' | 'VI_DIEN_TU';
  nganHang?: string;
  maGiaoDich?: string;
  nguoiXacNhan: string;
  ghiChu?: string;
  trangThai?: TrangThaiThanhToan;
  kenhThanhToan?: 'TRUC_TIEP' | 'VNPAY' | 'VIETQR' | string;
  anhBienLai?: string;
  lyDoTuChoi?: string;
  ngayDuyet?: string;
}

export interface HoaDonItem {
  id: number;
  maHoaDon: string;
  loaiHoaDon?: 'DINH_KY' | 'QUYET_TOAN';
  phongId: number;
  maPhong: string;
  tenKhu: string;
  tenNguoiThue: string;
  sdtNguoiThue: string;
  thang: number;
  nam: number;
  tienPhong: number;
  tienDien: number;
  tienNuoc: number;
  tienDichVu: number;
  tienSuaChua?: number;
  tongTien: number;
  daThanhToan: number;
  conLai: number;
  trangThai: TrangThaiHoaDon;
  hanThanhToan: string;
  soNgayQuaHan?: number;
  ngayTao: string;
  soPhieuChoDuyet?: number;
  soDotDaThanhToan?: number;
  soDotToiDa?: number;
  soDotConLai?: number;
  soTienToiThieuDot1?: number;
  chiTiet: ChiTietKhoanThu[];
  lichSuThanhToan?: LichSuThanhToanItem[];
  ghiChu?: string;
}

export const MOCK_HOA_DON: HoaDonItem[] = [
  {
    id: 1,
    maHoaDon: 'HD-202411-A101',
    phongId: 1,
    maPhong: 'A101',
    tenKhu: 'Khu A',
    tenNguoiThue: 'Lê Hoàng Nam',
    sdtNguoiThue: '0934567890',
    thang: 11,
    nam: 2024,
    tienPhong: 3500000,
    tienDien: 297500,
    tienNuoc: 240000,
    tienDichVu: 330000,
    tongTien: 4367500,
    daThanhToan: 4367500,
    conLai: 0,
    trangThai: TrangThaiHoaDon.DA_THANH_TOAN,
    hanThanhToan: '2024-12-05',
    ngayTao: '2024-11-28',
    chiTiet: [
      { loai: 'TIEN_PHONG', moTa: 'Tiền thuê phòng tháng 11/2024', soLuong: 1, donGia: 3500000, thanhTien: 3500000 },
      { loai: 'TIEN_DIEN', moTa: 'Tiền điện (Chỉ số: 1250 - 1335 = 85 kWh)', soLuong: 85, donGia: 3500, thanhTien: 297500 },
      { loai: 'TIEN_NUOC', moTa: 'Tiền nước (Chỉ số: 420 - 432 = 12 m³)', soLuong: 12, donGia: 20000, thanhTien: 240000 },
      { loai: 'DICH_VU', moTa: 'Internet cáp quang', soLuong: 1, donGia: 100000, thanhTien: 100000 },
      { loai: 'DICH_VU', moTa: 'Phí rác sinh hoạt', soLuong: 1, donGia: 30000, thanhTien: 30000 },
      { loai: 'DICH_VU', moTa: 'Giữ xe máy (2 xe)', soLuong: 2, donGia: 100000, thanhTien: 200000 },
    ],
    ghiChu: 'Đã thanh toán chuyển khoản đầy đủ ngày 01/12/2024',
  },
  {
    id: 2,
    maHoaDon: 'HD-202411-A102',
    phongId: 2,
    maPhong: 'A102',
    tenKhu: 'Khu A',
    tenNguoiThue: 'Trần Minh Trí',
    sdtNguoiThue: '0956789012',
    thang: 11,
    nam: 2024,
    tienPhong: 3800000,
    tienDien: 315000,
    tienNuoc: 200000,
    tienDichVu: 230000,
    tongTien: 4545000,
    daThanhToan: 2000000,
    conLai: 2545000,
    trangThai: TrangThaiHoaDon.THANH_TOAN_MOT_PHAN,
    hanThanhToan: '2024-12-05',
    ngayTao: '2024-11-28',
    chiTiet: [
      { loai: 'TIEN_PHONG', moTa: 'Tiền thuê phòng tháng 11/2024', soLuong: 1, donGia: 3800000, thanhTien: 3800000 },
      { loai: 'TIEN_DIEN', moTa: 'Tiền điện (Chỉ số: 980 - 1070 = 90 kWh)', soLuong: 90, donGia: 3500, thanhTien: 315000 },
      { loai: 'TIEN_NUOC', moTa: 'Tiền nước (Chỉ số: 310 - 320 = 10 m³)', soLuong: 10, donGia: 20000, thanhTien: 200000 },
      { loai: 'DICH_VU', moTa: 'Wifi cáp quang', soLuong: 1, donGia: 100000, thanhTien: 100000 },
      { loai: 'DICH_VU', moTa: 'Phí rác sinh hoạt', soLuong: 1, donGia: 30000, thanhTien: 30000 },
      { loai: 'DICH_VU', moTa: 'Giữ xe máy (1 xe)', soLuong: 1, donGia: 100000, thanhTien: 100000 },
    ],
    ghiChu: 'Khách trả trước 2 triệu tiền mặt, xin hẹn ngày 10/12 trả nốt phần còn lại',
  },
  {
    id: 3,
    maHoaDon: 'HD-202411-B101',
    phongId: 7,
    maPhong: 'B101',
    tenKhu: 'Khu B',
    tenNguoiThue: 'Hoàng Văn Bình',
    sdtNguoiThue: '0978901234',
    thang: 11,
    nam: 2024,
    tienPhong: 2800000,
    tienDien: 210000,
    tienNuoc: 120000,
    tienDichVu: 150000,
    tongTien: 3280000,
    daThanhToan: 0,
    conLai: 3280000,
    trangThai: TrangThaiHoaDon.CHUA_THANH_TOAN,
    hanThanhToan: '2024-12-05',
    ngayTao: '2024-11-28',
    chiTiet: [
      { loai: 'TIEN_PHONG', moTa: 'Tiền thuê phòng tháng 11/2024', soLuong: 1, donGia: 2800000, thanhTien: 2800000 },
      { loai: 'TIEN_DIEN', moTa: 'Tiền điện (60 kWh)', soLuong: 60, donGia: 3500, thanhTien: 210000 },
      { loai: 'TIEN_NUOC', moTa: 'Tiền nước (6 m³)', soLuong: 6, donGia: 20000, thanhTien: 120000 },
      { loai: 'DICH_VU', moTa: 'Combo Wifi + Rác + Xe', soLuong: 1, donGia: 150000, thanhTien: 150000 },
    ],
    ghiChu: 'Đã gửi thông báo nhắc tiền phòng qua Zalo/Hệ thống',
  },
];

// ==================== YÊU CẦU SỬA CHỮA / BÁO SỰ CỐ ====================
export interface YeuCauSuaChuaItem {
  id: number;
  maYeuCau: string;
  phongId: number;
  maPhong: string;
  taiSanPhongId?: number;
  tenThietBi?: string;
  nguoiGui: string;
  sdtNguoiGui: string;
  tieuDe: string;
  noiDung: string;
  ngayGui: string;
  trangThai: 'MOI_GUI' | 'DA_TIEP_NHAN' | 'DANG_XU_LY' | 'CHO_LINH_KIEN' | 'DA_SUA' | 'DA_DONG';
  mucDoUuTien: 'THAP' | 'TRUNG_BINH' | 'CAO' | 'KHAN_CAP';
  nhanVienXuLy?: string;
  chiPhi?: number;
  benChiTra?: 'CHU_TRO' | 'KHACH_THUE';
  hoaDonId?: number;
  maHoaDon?: string;
  ghiChu?: string;
}

export const MOCK_YEU_CAU_SUA_CHUA: YeuCauSuaChuaItem[] = [
  {
    id: 1,
    maYeuCau: 'SC-2024-001',
    phongId: 1,
    maPhong: 'A101',
    nguoiGui: 'Lê Hoàng Nam',
    sdtNguoiGui: '0934567890',
    tieuDe: 'Máy lạnh không lạnh, nhỏ giọt nước',
    noiDung: 'Dàn lạnh trong phòng phả hơi yếu và rỉ nước xuống sàn gỗ góc tường, nhờ kỹ thuật qua kiểm tra vệ sinh gas.',
    ngayGui: '2024-11-29 08:30',
    trangThai: 'DANG_XU_LY',
    mucDoUuTien: 'CAO',
    nhanVienXuLy: 'Nguyễn Văn Kỹ Thuật',
    chiPhi: 200000,
    ghiChu: 'Đã hẹn chiều thứ 7 qua vệ sinh lưới lọc và nạp thêm gas',
  },
  {
    id: 2,
    maYeuCau: 'SC-2024-002',
    phongId: 2,
    maPhong: 'A102',
    nguoiGui: 'Trần Minh Trí',
    sdtNguoiGui: '0956789012',
    tieuDe: 'Phao bồn cầu bị kẹt rỉ nước',
    noiDung: 'Nước xả bồn cầu ngắt không khít, chảy tràn liên tục gây tốn nước.',
    ngayGui: '2024-11-30 14:15',
    trangThai: 'CHO_LINH_KIEN',
    mucDoUuTien: 'TRUNG_BINH',
    nhanVienXuLy: 'Nguyễn Văn Kỹ Thuật',
    chiPhi: 120000,
    ghiChu: 'Cần mua van xả nước mới loại 2 nút bấm',
  },
  {
    id: 3,
    maYeuCau: 'SC-2024-003',
    phongId: 7,
    maPhong: 'B101',
    nguoiGui: 'Hoàng Văn Bình',
    sdtNguoiGui: '0978901234',
    tieuDe: 'Bóng đèn tuýp LED ban công bị chớp nháy',
    noiDung: 'Bóng đèn trước cửa phòng bật không lên, chớp tắt liên hồi vào ban đêm.',
    ngayGui: '2024-11-25 19:00',
    trangThai: 'DA_SUA',
    mucDoUuTien: 'THAP',
    nhanVienXuLy: 'Trần Văn Thu',
    chiPhi: 75000,
    ghiChu: 'Đã thay bóng LED Điện Quang 1.2m mới ngày 26/11',
  },
];
