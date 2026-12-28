-- ============================================================
-- HỆ THỐNG QUẢN LÝ PHÒNG TRỌ - DATABASE SCHEMA
-- Tác giả: Auto-generated
-- Phiên bản: 1.0
-- CSDL: MySQL 8.0
-- Mã hóa: UTF-8 (utf8mb4)
-- ============================================================

-- Tạo cơ sở dữ liệu
CREATE DATABASE IF NOT EXISTS quanlyphongtro
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE quanlyphongtro;

-- Tắt kiểm tra khóa ngoại tạm thời để tạo bảng và nạp dữ liệu an toàn
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- BẢNG 1: NGƯỜI DÙNG (Users)
-- Lưu thông tin tài khoản đăng nhập hệ thống
-- ============================================================
CREATE TABLE nguoi_dung (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ho_ten VARCHAR(100) NOT NULL COMMENT 'Họ và tên người dùng',
    email VARCHAR(100) NOT NULL UNIQUE COMMENT 'Email đăng nhập',
    mat_khau VARCHAR(255) NOT NULL COMMENT 'Mật khẩu đã mã hóa BCrypt',
    so_dien_thoai VARCHAR(15) COMMENT 'Số điện thoại liên hệ',
    vai_tro ENUM('ADMIN','QUAN_LY','NHAN_VIEN','NGUOI_THUE') NOT NULL DEFAULT 'NGUOI_THUE' COMMENT 'Vai trò: Admin, Quản lý, Nhân viên, Người thuê',
    trang_thai BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Trạng thái hoạt động',
    avatar VARCHAR(255) COMMENT 'Đường dẫn ảnh đại diện',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Thời điểm tạo',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Thời điểm cập nhật',
    INDEX idx_nguoi_dung_email (email),
    INDEX idx_nguoi_dung_vai_tro (vai_tro),
    INDEX idx_nguoi_dung_trang_thai (trang_thai)
) ENGINE=InnoDB COMMENT='Bảng người dùng hệ thống';

-- ============================================================
-- BẢNG 2: QUYỀN HẠN (Permissions)
-- Định nghĩa các quyền trong hệ thống
-- ============================================================
CREATE TABLE quyen_han (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ten_quyen VARCHAR(100) NOT NULL UNIQUE COMMENT 'Tên quyền (VD: QUAN_LY_PHONG, XEM_BAO_CAO)',
    mo_ta TEXT COMMENT 'Mô tả chi tiết quyền hạn',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Bảng quyền hạn hệ thống';

-- ============================================================
-- BẢNG 3: NGƯỜI DÙNG - QUYỀN HẠN (User-Permission mapping)
-- Bảng trung gian liên kết người dùng với quyền hạn (N-N)
-- ============================================================
CREATE TABLE nguoi_dung_quyen_han (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nguoi_dung_id BIGINT NOT NULL,
    quyen_han_id BIGINT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_nguoi_dung_quyen (nguoi_dung_id, quyen_han_id),
    CONSTRAINT fk_ndqh_nguoi_dung FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id) ON DELETE CASCADE,
    CONSTRAINT fk_ndqh_quyen_han FOREIGN KEY (quyen_han_id) REFERENCES quyen_han(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Bảng liên kết người dùng - quyền hạn';

-- ============================================================
-- BẢNG 4: KHU NHÀ (Buildings / Areas)
-- Quản lý các khu nhà trọ
-- ============================================================
CREATE TABLE khu_nha (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ten_khu VARCHAR(100) NOT NULL COMMENT 'Tên khu nhà (VD: Khu A, Khu B)',
    dia_chi TEXT COMMENT 'Địa chỉ khu nhà',
    mo_ta TEXT COMMENT 'Mô tả khu nhà',
    trang_thai BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Đang hoạt động hay không',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_khu_nha_trang_thai (trang_thai)
) ENGINE=InnoDB COMMENT='Bảng khu nhà trọ';

-- ============================================================
-- BẢNG 5: PHÒNG (Rooms)
-- Quản lý danh sách phòng trong từng khu nhà
-- ============================================================
CREATE TABLE phong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    khu_nha_id BIGINT NOT NULL COMMENT 'Thuộc khu nhà nào',
    ma_phong VARCHAR(20) NOT NULL UNIQUE COMMENT 'Mã phòng duy nhất (VD: A101, B203)',
    ten_phong VARCHAR(100) COMMENT 'Tên hiển thị phòng',
    tang INT COMMENT 'Tầng (1, 2, 3...)',
    dien_tich DECIMAL(10,2) COMMENT 'Diện tích (m²)',
    gia_thue DECIMAL(15,2) NOT NULL COMMENT 'Giá thuê hàng tháng (VNĐ)',
    so_nguoi_toi_da INT DEFAULT 4 COMMENT 'Số người ở tối đa',
    trang_thai ENUM('TRONG','DA_DAT','DANG_THUE','DANG_SUA_CHUA','CHO_THANH_LY','NGUNG_SU_DUNG') NOT NULL DEFAULT 'TRONG' COMMENT 'Trạng thái phòng',
    mo_ta TEXT COMMENT 'Mô tả phòng',
    noi_that TEXT COMMENT 'Mô tả nội thất & tiện nghi trang bị sẵn',
    hinh_anh VARCHAR(500) COMMENT 'Đường dẫn hình ảnh bìa phòng',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_phong_khu_nha (khu_nha_id),
    INDEX idx_phong_trang_thai (trang_thai),
    INDEX idx_phong_ma_phong (ma_phong),
    INDEX idx_phong_tang (tang),
    CONSTRAINT fk_phong_khu_nha FOREIGN KEY (khu_nha_id) REFERENCES khu_nha(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng phòng trọ';

-- ============================================================
-- BẢNG 5B: HÌNH ẢNH PHÒNG (Room Gallery Photos - 1 phòng nhiều ảnh)
-- ============================================================
CREATE TABLE hinh_anh_phong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    phong_id BIGINT NOT NULL COMMENT 'Thuộc phòng nào',
    url VARCHAR(1000) NOT NULL COMMENT 'Đường dẫn ảnh (URL hoặc file upload)',
    mo_ta VARCHAR(255) COMMENT 'Chú thích góc chụp',
    la_anh_bia BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Đánh dấu ảnh bìa đại diện',
    thu_tu INT NOT NULL DEFAULT 0 COMMENT 'Thứ tự hiển thị',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_hap_phong (phong_id),
    CONSTRAINT fk_hap_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Bảng thư viện nhiều hình ảnh cho từng phòng';

-- ============================================================
-- BẢNG 6: NGƯỜI THUÊ (Tenants)
-- Quản lý thông tin cá nhân người thuê
-- ============================================================
CREATE TABLE nguoi_thue (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ho_ten VARCHAR(100) NOT NULL COMMENT 'Họ và tên người thuê',
    cccd VARCHAR(20) UNIQUE COMMENT 'Số căn cước công dân',
    ngay_sinh DATE COMMENT 'Ngày sinh',
    gioi_tinh ENUM('NAM','NU','KHAC') DEFAULT 'NAM' COMMENT 'Giới tính',
    so_dien_thoai VARCHAR(15) COMMENT 'Số điện thoại',
    email VARCHAR(100) COMMENT 'Email liên hệ',
    dia_chi_thuong_tru TEXT COMMENT 'Địa chỉ thường trú',
    nguoi_lien_he_khan_cap VARCHAR(100) COMMENT 'Tên người liên hệ khẩn cấp',
    sdt_khan_cap VARCHAR(15) COMMENT 'SĐT liên hệ khẩn cấp',
    trang_thai ENUM('DANG_THUE','DA_TRA','TAM_VANG') NOT NULL DEFAULT 'DANG_THUE' COMMENT 'Trạng thái thuê',
    nguoi_dung_id BIGINT COMMENT 'Liên kết tài khoản đăng nhập (nếu có)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nguoi_thue_cccd (cccd),
    INDEX idx_nguoi_thue_trang_thai (trang_thai),
    INDEX idx_nguoi_thue_nguoi_dung (nguoi_dung_id),
    CONSTRAINT fk_nguoi_thue_nguoi_dung FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Bảng người thuê phòng';

-- ============================================================
-- BẢNG 7: ĐĂNG KÝ THUÊ (Rental Registrations)
-- Quản lý yêu cầu đăng ký thuê phòng
-- ============================================================
CREATE TABLE dang_ky_thue (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nguoi_thue_id BIGINT NOT NULL COMMENT 'Người đăng ký thuê',
    phong_id BIGINT NOT NULL COMMENT 'Phòng muốn thuê',
    ngay_dang_ky DATE NOT NULL COMMENT 'Ngày đăng ký',
    ngay_du_kien_nhan DATE COMMENT 'Ngày dự kiến nhận phòng',
    tien_coc DECIMAL(15,2) DEFAULT 0 COMMENT 'Số tiền đặt cọc',
    ngay_dat_coc DATE NULL COMMENT 'Ngày xác nhận nhận tiền cọc giữ chỗ',
    han_giu_coc DATE NULL COMMENT 'Hạn chót giữ cọc và nhận phòng',
    xu_ly_coc VARCHAR(30) DEFAULT 'CHUA_XU_LY' COMMENT 'CHUA_XU_LY | MAT_COC | HOAN_COC | HOAN_MOT_PHAN',
    so_tien_hoan_coc DECIMAL(15,2) DEFAULT 0 COMMENT 'Số tiền cọc hoàn trả khách',
    so_tien_mat_coc DECIMAL(15,2) DEFAULT 0 COMMENT 'Số tiền cọc tịch thu khi bỏ cọc',
    trang_thai ENUM('CHO_XAC_NHAN','DA_XAC_NHAN','DA_COC','DA_LAP_HOP_DONG','DA_HUY') NOT NULL DEFAULT 'CHO_XAC_NHAN' COMMENT 'Trạng thái đăng ký',
    ghi_chu TEXT COMMENT 'Ghi chú thêm',
    ho_ten_khach VARCHAR(100) COMMENT 'Họ tên khách đặt lịch tại thời điểm đăng ký',
    so_dien_thoai_khach VARCHAR(20) COMMENT 'Số điện thoại khách đặt lịch',
    email_khach VARCHAR(100) COMMENT 'Email khách đặt lịch',
    so_nguoi_o INT COMMENT 'Số người dự kiến ở',
    ly_do_huy TEXT COMMENT 'Lý do từ chối hoặc hủy đăng ký',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_dkt_nguoi_thue (nguoi_thue_id),
    INDEX idx_dkt_phong (phong_id),
    INDEX idx_dkt_trang_thai (trang_thai),
    CONSTRAINT fk_dkt_nguoi_thue FOREIGN KEY (nguoi_thue_id) REFERENCES nguoi_thue(id) ON DELETE RESTRICT,
    CONSTRAINT fk_dkt_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng đăng ký thuê phòng';

-- ============================================================
-- BẢNG 8: HỢP ĐỒNG (Contracts)
-- Quản lý hợp đồng thuê phòng
-- ============================================================
CREATE TABLE hop_dong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ma_hop_dong VARCHAR(20) NOT NULL UNIQUE COMMENT 'Mã hợp đồng (VD: HD-2024-001)',
    phong_id BIGINT NOT NULL COMMENT 'Phòng thuê',
    nguoi_dai_dien_id BIGINT NOT NULL COMMENT 'Người đại diện (người thuê chính)',
    ngay_bat_dau DATE NOT NULL COMMENT 'Ngày bắt đầu hợp đồng',
    ngay_ket_thuc DATE NOT NULL COMMENT 'Ngày kết thúc hợp đồng',
    tien_thue DECIMAL(15,2) NOT NULL COMMENT 'Tiền thuê hàng tháng (VNĐ)',
    tien_coc DECIMAL(15,2) DEFAULT 0 COMMENT 'Tiền đặt cọc (VNĐ)',
    chu_ky_thanh_toan INT NOT NULL DEFAULT 1 COMMENT 'Chu kỳ thanh toán (số tháng)',
    ngay_thanh_toan_hang_thang INT NOT NULL DEFAULT 5 COMMENT 'Ngày thanh toán hàng tháng (1-28)',
    quy_dinh TEXT COMMENT 'Các quy định trong hợp đồng',
    trang_thai ENUM('CHO_HIEU_LUC','DANG_HIEU_LUC','SAP_HET_HAN','DA_HET_HAN','DA_THANH_LY','DA_HUY') NOT NULL DEFAULT 'CHO_HIEU_LUC' COMMENT 'Trạng thái hợp đồng',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_hop_dong_phong (phong_id),
    INDEX idx_hop_dong_nguoi_dai_dien (nguoi_dai_dien_id),
    INDEX idx_hop_dong_trang_thai (trang_thai),
    INDEX idx_hop_dong_ngay (ngay_bat_dau, ngay_ket_thuc),
    CONSTRAINT fk_hd_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_hd_nguoi_dai_dien FOREIGN KEY (nguoi_dai_dien_id) REFERENCES nguoi_thue(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng hợp đồng thuê phòng';

-- ============================================================
-- BẢNG 9: HỢP ĐỒNG - NGƯỜI THUÊ (Contract-Tenant junction)
-- Liên kết nhiều người thuê với một hợp đồng
-- ============================================================
CREATE TABLE hop_dong_nguoi_thue (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hop_dong_id BIGINT NOT NULL COMMENT 'Mã hợp đồng',
    nguoi_thue_id BIGINT NOT NULL COMMENT 'Mã người thuê',
    la_nguoi_dai_dien BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Có phải người đại diện không',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_hop_dong_nguoi_thue (hop_dong_id, nguoi_thue_id),
    CONSTRAINT fk_hdnt_hop_dong FOREIGN KEY (hop_dong_id) REFERENCES hop_dong(id) ON DELETE CASCADE,
    CONSTRAINT fk_hdnt_nguoi_thue FOREIGN KEY (nguoi_thue_id) REFERENCES nguoi_thue(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng liên kết hợp đồng - người thuê';

-- ============================================================
-- BẢNG 10: CHỈ SỐ ĐIỆN NƯỚC (Utility Readings)
-- Ghi nhận chỉ số điện nước hàng tháng theo phòng
-- ============================================================
CREATE TABLE chi_so_dien_nuoc (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    phong_id BIGINT NOT NULL COMMENT 'Phòng ghi chỉ số',
    thang INT NOT NULL COMMENT 'Tháng (1-12)',
    nam INT NOT NULL COMMENT 'Năm',
    loai ENUM('DIEN','NUOC') NOT NULL COMMENT 'Loại: Điện hoặc Nước',
    chi_so_cu DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'Chỉ số cũ (kỳ trước)',
    chi_so_moi DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'Chỉ số mới (kỳ này)',
    so_tieu_thu DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'Số tiêu thụ = mới - cũ',
    don_gia DECIMAL(10,2) NOT NULL COMMENT 'Đơn giá (VNĐ/kWh hoặc VNĐ/m³)',
    thanh_tien DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Thành tiền = tiêu thụ × đơn giá',
    nguoi_ghi VARCHAR(100) COMMENT 'Người ghi chỉ số',
    ngay_ghi DATE COMMENT 'Ngày ghi chỉ số',
    hoa_don_id BIGINT NULL COMMENT 'Hóa đơn đã kết chuyển chỉ số này (chống cộng trùng / hỗ trợ cộng dồn kỳ sau)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_chi_so (phong_id, thang, nam, loai),
    INDEX idx_csdn_phong (phong_id),
    INDEX idx_csdn_thang_nam (thang, nam),
    INDEX idx_csdn_hoa_don (hoa_don_id),
    CONSTRAINT fk_csdn_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng chỉ số điện nước hàng tháng';

-- ============================================================
-- BẢNG 11: DỊCH VỤ (Services)
-- Danh mục dịch vụ (Internet, rác, giữ xe, ...)
-- ============================================================
CREATE TABLE dich_vu (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ten_dich_vu VARCHAR(100) NOT NULL COMMENT 'Tên dịch vụ',
    don_gia DECIMAL(15,2) NOT NULL COMMENT 'Đơn giá dịch vụ',
    don_vi_tinh ENUM('THANG','NGUOI','SO_LUONG') NOT NULL DEFAULT 'THANG' COMMENT 'Đơn vị tính: Tháng, Người, Số lượng',
    mo_ta TEXT COMMENT 'Mô tả dịch vụ',
    trang_thai BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Đang cung cấp hay không',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_dich_vu_trang_thai (trang_thai)
) ENGINE=InnoDB COMMENT='Bảng dịch vụ';

-- ============================================================
-- BẢNG 12: DỊCH VỤ PHÒNG (Room-Service)
-- Đăng ký dịch vụ cho từng phòng
-- ============================================================
CREATE TABLE dich_vu_phong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    phong_id BIGINT NOT NULL COMMENT 'Phòng sử dụng dịch vụ',
    dich_vu_id BIGINT NOT NULL COMMENT 'Dịch vụ đăng ký',
    so_luong INT NOT NULL DEFAULT 1 COMMENT 'Số lượng sử dụng',
    ngay_bat_dau DATE NOT NULL COMMENT 'Ngày bắt đầu sử dụng',
    ngay_ket_thuc DATE COMMENT 'Ngày kết thúc (NULL = vẫn còn dùng)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_dvp_phong (phong_id),
    INDEX idx_dvp_dich_vu (dich_vu_id),
    CONSTRAINT fk_dvp_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_dvp_dich_vu FOREIGN KEY (dich_vu_id) REFERENCES dich_vu(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng đăng ký dịch vụ phòng';

-- ============================================================
-- BẢNG 13: HÓA ĐƠN (Invoices)
-- Hóa đơn hàng tháng cho mỗi phòng/hợp đồng
-- ============================================================
CREATE TABLE hoa_don (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ma_hoa_don VARCHAR(30) NOT NULL UNIQUE COMMENT 'Mã hóa đơn (VD: HD-202411-001)',
    hop_dong_id BIGINT NOT NULL COMMENT 'Thuộc hợp đồng nào',
    phong_id BIGINT NOT NULL COMMENT 'Phòng tương ứng',
    thang INT NOT NULL COMMENT 'Tháng hóa đơn',
    nam INT NOT NULL COMMENT 'Năm hóa đơn',
    loai_hoa_don ENUM('DINH_KY','QUYET_TOAN') NOT NULL DEFAULT 'DINH_KY' COMMENT 'Loại hóa đơn: Định kỳ hàng tháng hoặc Quyết toán thanh lý',
    con_hieu_luc TINYINT NULL DEFAULT 1 COMMENT '1 = hóa đơn hiệu lực, NULL = đã hủy (cho phép hủy và lập lại nhiều lần nhưng vẫn chống trùng hóa đơn hiệu lực)',
    tien_phong DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Tiền phòng',
    tien_dien DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Tiền điện',
    tien_nuoc DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Tiền nước',
    tien_dich_vu DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Tổng tiền dịch vụ',
    tong_tien DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Tổng cộng hóa đơn',
    trang_thai ENUM('CHUA_THANH_TOAN','THANH_TOAN_MOT_PHAN','DA_THANH_TOAN','QUA_HAN','DA_HUY') NOT NULL DEFAULT 'CHUA_THANH_TOAN' COMMENT 'Trạng thái thanh toán',
    han_thanh_toan DATE COMMENT 'Hạn thanh toán',
    ghi_chu TEXT COMMENT 'Ghi chú',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_hoa_don_hieu_luc (hop_dong_id, thang, nam, loai_hoa_don, con_hieu_luc),
    INDEX idx_hoa_don_hop_dong (hop_dong_id),
    INDEX idx_hoa_don_phong (phong_id),
    INDEX idx_hoa_don_trang_thai (trang_thai),
    INDEX idx_hoa_don_thang_nam (thang, nam),
    CONSTRAINT fk_hoadon_hop_dong FOREIGN KEY (hop_dong_id) REFERENCES hop_dong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_hoadon_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng hóa đơn hàng tháng';

-- ============================================================
-- BẢNG 14: CHI TIẾT HÓA ĐƠN (Invoice Details)
-- Chi tiết từng khoản trong hóa đơn
-- ============================================================
CREATE TABLE chi_tiet_hoa_don (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hoa_don_id BIGINT NOT NULL COMMENT 'Thuộc hóa đơn nào',
    loai VARCHAR(50) NOT NULL COMMENT 'Loại khoản (TIEN_PHONG, DIEN, NUOC, DICH_VU)',
    mo_ta VARCHAR(200) COMMENT 'Mô tả chi tiết',
    so_luong DECIMAL(10,2) NOT NULL DEFAULT 1 COMMENT 'Số lượng',
    don_gia DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Đơn giá',
    thanh_tien DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Thành tiền = số lượng × đơn giá',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cthd_hoa_don (hoa_don_id),
    CONSTRAINT fk_cthd_hoa_don FOREIGN KEY (hoa_don_id) REFERENCES hoa_don(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Bảng chi tiết hóa đơn';

-- ============================================================
-- BẢNG 15: THANH TOÁN (Payments)
-- Ghi nhận các lần thanh toán hóa đơn
-- ============================================================
CREATE TABLE thanh_toan (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hoa_don_id BIGINT NOT NULL COMMENT 'Hóa đơn được thanh toán',
    so_tien DECIMAL(15,2) NOT NULL COMMENT 'Số tiền thanh toán',
    ngay_thanh_toan DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Ngày giờ thanh toán',
    phuong_thuc ENUM('TIEN_MAT','CHUYEN_KHOAN','KHAU_TRU_COC') NOT NULL DEFAULT 'TIEN_MAT' COMMENT 'Phương thức: Tiền mặt, Chuyển khoản hoặc Khấu trừ cọc khi thanh lý',
    ngan_hang VARCHAR(100) COMMENT 'Tên ngân hàng (nếu chuyển khoản)',
    ma_giao_dich VARCHAR(100) COMMENT 'Mã giao dịch chuyển khoản',
    nguoi_xac_nhan VARCHAR(100) COMMENT 'Người xác nhận thanh toán',
    ghi_chu TEXT COMMENT 'Ghi chú',
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'THANH_CONG' COMMENT 'Trạng thái giao dịch: THANH_CONG, CHO_XAC_NHAN, CHO_THANH_TOAN, TU_CHOI, THAT_BAI',
    kenh_thanh_toan VARCHAR(30) NOT NULL DEFAULT 'TRUC_TIEP' COMMENT 'Kênh thanh toán: TRUC_TIEP, VNPAY, VIETQR',
    anh_bien_lai VARCHAR(500) COMMENT 'Đường dẫn ảnh chụp biên lai chuyển khoản',
    ly_do_tu_choi TEXT COMMENT 'Lý do từ chối biên lai (nếu TU_CHOI)',
    ngay_duyet DATETIME COMMENT 'Thời điểm xác nhận / duyệt thanh toán',
    version BIGINT NOT NULL DEFAULT 0 COMMENT 'Optimistic locking chống 2 nhân viên duyệt trùng cùng biên lai',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tt_hoa_don (hoa_don_id),
    INDEX idx_tt_ngay (ngay_thanh_toan),
    CONSTRAINT fk_tt_hoa_don FOREIGN KEY (hoa_don_id) REFERENCES hoa_don(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng thanh toán';

-- ============================================================
-- BẢNG 16: YÊU CẦU SỬA CHỮA (Maintenance Requests)
-- Quản lý yêu cầu sửa chữa từ người thuê
-- ============================================================
CREATE TABLE yeu_cau_sua_chua (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ma_yeu_cau VARCHAR(20) NOT NULL UNIQUE COMMENT 'Mã yêu cầu (VD: SC-2024-001)',
    nguoi_gui_id BIGINT NOT NULL COMMENT 'Người thuê gửi yêu cầu',
    phong_id BIGINT NOT NULL COMMENT 'Phòng cần sửa chữa',
    tai_san_phong_id BIGINT COMMENT 'Tài sản/nội thất phòng liên kết',
    ten_thiet_bi VARCHAR(150) COMMENT 'Tên thiết bị/nội thất gặp sự cố',
    noi_dung TEXT NOT NULL COMMENT 'Nội dung yêu cầu sửa chữa',
    hinh_anh VARCHAR(500) COMMENT 'Đường dẫn hình ảnh minh họa',
    nhan_vien_xu_ly_id BIGINT COMMENT 'Nhân viên được giao xử lý',
    chi_phi DECIMAL(15,2) DEFAULT 0 COMMENT 'Chi phí sửa chữa (VNĐ)',
    ben_chi_tra VARCHAR(20) NOT NULL DEFAULT 'CHU_TRO' COMMENT 'Bên chi trả chi phí: CHU_TRO hoặc KHACH_THUE',
    hoa_don_id BIGINT COMMENT 'Hóa đơn đã kết chuyển chi phí sửa chữa (nếu khách thuê chịu)',
    trang_thai ENUM('MOI_GUI','DA_TIEP_NHAN','DANG_XU_LY','CHO_LINH_KIEN','DA_SUA','DA_DONG') NOT NULL DEFAULT 'MOI_GUI' COMMENT 'Trạng thái xử lý',
    ngay_gui DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Ngày gửi yêu cầu',
    ngay_hoan_thanh DATETIME COMMENT 'Ngày hoàn thành sửa chữa',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ycsc_nguoi_gui (nguoi_gui_id),
    INDEX idx_ycsc_phong (phong_id),
    INDEX idx_ycsc_tai_san_phong (tai_san_phong_id),
    INDEX idx_ycsc_hoa_don (hoa_don_id),
    INDEX idx_ycsc_nhan_vien (nhan_vien_xu_ly_id),
    INDEX idx_ycsc_trang_thai (trang_thai),
    CONSTRAINT fk_ycsc_nguoi_gui FOREIGN KEY (nguoi_gui_id) REFERENCES nguoi_thue(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ycsc_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ycsc_tai_san_phong FOREIGN KEY (tai_san_phong_id) REFERENCES tai_san_phong(id) ON DELETE SET NULL,
    CONSTRAINT fk_ycsc_hoa_don FOREIGN KEY (hoa_don_id) REFERENCES hoa_don(id) ON DELETE SET NULL,
    CONSTRAINT fk_ycsc_nhan_vien FOREIGN KEY (nhan_vien_xu_ly_id) REFERENCES nguoi_dung(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Bảng yêu cầu sửa chữa';

-- ============================================================
-- BẢNG 17: TÀI SẢN (Assets)
-- Danh mục tài sản trang thiết bị
-- ============================================================
CREATE TABLE tai_san (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ten_tai_san VARCHAR(100) NOT NULL COMMENT 'Tên tài sản (VD: Máy lạnh, Giường, Tủ)',
    mo_ta TEXT COMMENT 'Mô tả chi tiết',
    gia_tri DECIMAL(15,2) DEFAULT 0 COMMENT 'Giá trị tài sản (VNĐ)',
    trang_thai BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Đang sử dụng hay không',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='Bảng danh mục tài sản';

-- ============================================================
-- BẢNG 18: TÀI SẢN PHÒNG (Room Assets)
-- Liên kết tài sản với phòng cụ thể
-- ============================================================
CREATE TABLE tai_san_phong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    phong_id BIGINT NOT NULL COMMENT 'Phòng chứa tài sản',
    tai_san_id BIGINT NOT NULL COMMENT 'Tài sản',
    so_luong INT NOT NULL DEFAULT 1 COMMENT 'Số lượng',
    tinh_trang ENUM('TOT','HONG','MAT') NOT NULL DEFAULT 'TOT' COMMENT 'Tình trạng: Tốt, Hỏng, Mất',
    ghi_chu TEXT COMMENT 'Ghi chú tình trạng',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tsp_phong (phong_id),
    INDEX idx_tsp_tai_san (tai_san_id),
    CONSTRAINT fk_tsp_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_tsp_tai_san FOREIGN KEY (tai_san_id) REFERENCES tai_san(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng tài sản trong phòng';

-- ============================================================
-- BẢNG 19: BIÊN BẢN KIỂM KÊ (Inspection Reports)
-- Biên bản kiểm kê khi nhận/trả phòng
-- ============================================================
CREATE TABLE bien_ban_kiem_ke (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    phong_id BIGINT NOT NULL COMMENT 'Phòng kiểm kê',
    hop_dong_id BIGINT COMMENT 'Hợp đồng liên quan',
    loai ENUM('NHAN_PHONG','TRA_PHONG') NOT NULL COMMENT 'Loại: Nhận phòng hoặc Trả phòng',
    ngay_kiem_ke DATE NOT NULL COMMENT 'Ngày kiểm kê',
    nguoi_kiem_ke VARCHAR(100) COMMENT 'Người thực hiện kiểm kê',
    ghi_chu TEXT COMMENT 'Ghi chú chung',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_bbkk_phong (phong_id),
    INDEX idx_bbkk_hop_dong (hop_dong_id),
    CONSTRAINT fk_bbkk_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_bbkk_hop_dong FOREIGN KEY (hop_dong_id) REFERENCES hop_dong(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Bảng biên bản kiểm kê tài sản';

-- ============================================================
-- BẢNG 20: CHI TIẾT KIỂM KÊ (Inspection Details)
-- Chi tiết từng tài sản trong biên bản kiểm kê
-- ============================================================
CREATE TABLE chi_tiet_kiem_ke (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bien_ban_id BIGINT NOT NULL COMMENT 'Thuộc biên bản nào',
    tai_san_id BIGINT NOT NULL COMMENT 'Tài sản kiểm kê',
    tinh_trang_truoc ENUM('TOT','HONG','MAT') NOT NULL DEFAULT 'TOT' COMMENT 'Tình trạng trước kiểm kê',
    tinh_trang_sau ENUM('TOT','HONG','MAT') NOT NULL DEFAULT 'TOT' COMMENT 'Tình trạng sau kiểm kê',
    ghi_chu TEXT COMMENT 'Ghi chú chi tiết',
    tien_boi_thuong DECIMAL(15,2) DEFAULT 0 COMMENT 'Tiền bồi thường (nếu hỏng/mất)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ctkk_bien_ban (bien_ban_id),
    INDEX idx_ctkk_tai_san (tai_san_id),
    CONSTRAINT fk_ctkk_bien_ban FOREIGN KEY (bien_ban_id) REFERENCES bien_ban_kiem_ke(id) ON DELETE CASCADE,
    CONSTRAINT fk_ctkk_tai_san FOREIGN KEY (tai_san_id) REFERENCES tai_san(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng chi tiết kiểm kê tài sản';

-- ============================================================
-- BẢNG 21: CHUYỂN PHÒNG (Room Transfers)
-- Quản lý yêu cầu chuyển phòng
-- ============================================================
CREATE TABLE chuyen_phong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hop_dong_id BIGINT NOT NULL COMMENT 'Hợp đồng liên quan',
    phong_cu_id BIGINT NOT NULL COMMENT 'Phòng hiện tại',
    phong_moi_id BIGINT NOT NULL COMMENT 'Phòng muốn chuyển đến',
    ngay_yeu_cau DATE NOT NULL COMMENT 'Ngày gửi yêu cầu',
    ngay_chuyen_phong DATE COMMENT 'Ngày thực hiện chuyển',
    ly_do TEXT COMMENT 'Lý do chuyển phòng',
    trang_thai ENUM('CHO_DUYET','DA_DUYET','DANG_CHUYEN','HOAN_THANH','DA_HUY') NOT NULL DEFAULT 'CHO_DUYET' COMMENT 'Trạng thái chuyển phòng',
    ghi_chu TEXT COMMENT 'Ghi chú',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_cp_hop_dong (hop_dong_id),
    INDEX idx_cp_phong_cu (phong_cu_id),
    INDEX idx_cp_phong_moi (phong_moi_id),
    INDEX idx_cp_trang_thai (trang_thai),
    CONSTRAINT fk_cp_hop_dong FOREIGN KEY (hop_dong_id) REFERENCES hop_dong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_cp_phong_cu FOREIGN KEY (phong_cu_id) REFERENCES phong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_cp_phong_moi FOREIGN KEY (phong_moi_id) REFERENCES phong(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng chuyển phòng';

-- ============================================================
-- BẢNG 22: TRẢ PHÒNG (Checkouts)
-- Quản lý quy trình trả phòng và quyết toán
-- ============================================================
CREATE TABLE tra_phong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hop_dong_id BIGINT NOT NULL COMMENT 'Hợp đồng trả phòng',
    phong_id BIGINT NOT NULL COMMENT 'Phòng trả',
    ngay_yeu_cau DATE NOT NULL COMMENT 'Ngày yêu cầu trả',
    ngay_tra_phong DATE COMMENT 'Ngày trả phòng thực tế',
    tien_coc_hoan_tra DECIMAL(15,2) DEFAULT 0 COMMENT 'Tiền cọc hoàn trả',
    cong_no DECIMAL(15,2) DEFAULT 0 COMMENT 'Công nợ còn lại',
    tien_boi_thuong DECIMAL(15,2) DEFAULT 0 COMMENT 'Tiền bồi thường tài sản',
    tong_tien_con_lai DECIMAL(15,2) DEFAULT 0 COMMENT 'Tổng tiền còn phải thanh toán',
    trang_thai ENUM('CHO_XU_LY','DANG_KIEM_TRA','DA_CHOT','HOAN_THANH') NOT NULL DEFAULT 'CHO_XU_LY' COMMENT 'Trạng thái xử lý trả phòng',
    ghi_chu TEXT COMMENT 'Ghi chú',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tp_hop_dong (hop_dong_id),
    INDEX idx_tp_phong (phong_id),
    INDEX idx_tp_trang_thai (trang_thai),
    CONSTRAINT fk_tp_hop_dong FOREIGN KEY (hop_dong_id) REFERENCES hop_dong(id) ON DELETE RESTRICT,
    CONSTRAINT fk_tp_phong FOREIGN KEY (phong_id) REFERENCES phong(id) ON DELETE RESTRICT
) ENGINE=InnoDB COMMENT='Bảng trả phòng';

-- ============================================================
-- BẢNG 23: THÔNG BÁO (Notifications)
-- Gửi thông báo từ quản lý đến người thuê
-- ============================================================
CREATE TABLE thong_bao (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tieu_de VARCHAR(200) NOT NULL COMMENT 'Tiêu đề thông báo',
    noi_dung TEXT NOT NULL COMMENT 'Nội dung thông báo',
    loai VARCHAR(50) COMMENT 'Loại thông báo (THONG_BAO_CHUNG, NHAC_THANH_TOAN, SU_CO, ...)',
    nguoi_gui_id BIGINT COMMENT 'Người gửi thông báo',
    ngay_gui DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Ngày gửi',
    trang_thai BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Hiệu lực thông báo',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tb_nguoi_gui (nguoi_gui_id),
    INDEX idx_tb_loai (loai),
    CONSTRAINT fk_tb_nguoi_gui FOREIGN KEY (nguoi_gui_id) REFERENCES nguoi_dung(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Bảng thông báo';

-- ============================================================
-- BẢNG 24: THÔNG BÁO NGƯỜI NHẬN (Notification Recipients)
-- Theo dõi ai nhận và đã đọc thông báo
-- ============================================================
CREATE TABLE thong_bao_nguoi_nhan (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    thong_bao_id BIGINT NOT NULL COMMENT 'Thông báo',
    nguoi_nhan_id BIGINT NOT NULL COMMENT 'Người nhận (người dùng)',
    da_doc BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Đã đọc hay chưa',
    ngay_doc DATETIME COMMENT 'Thời điểm đọc',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_thong_bao_nguoi_nhan (thong_bao_id, nguoi_nhan_id),
    INDEX idx_tbnn_nguoi_nhan (nguoi_nhan_id),
    INDEX idx_tbnn_da_doc (da_doc),
    CONSTRAINT fk_tbnn_thong_bao FOREIGN KEY (thong_bao_id) REFERENCES thong_bao(id) ON DELETE CASCADE,
    CONSTRAINT fk_tbnn_nguoi_nhan FOREIGN KEY (nguoi_nhan_id) REFERENCES nguoi_dung(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Bảng người nhận thông báo';


-- ============================================================
-- DỮ LIỆU MẪU (Sample Data)
-- ============================================================

-- -------------------------------------------------------
-- 1. Người dùng (mật khẩu mặc định tất cả tài khoản mẫu: 123456, đã hash BCrypt)
-- -------------------------------------------------------
INSERT INTO nguoi_dung (ho_ten, email, mat_khau, so_dien_thoai, vai_tro, trang_thai, avatar) VALUES
('Quản trị viên', 'admin@phongtro.com', '$2a$10$5QxzDRJyNz3Tm0Eg7eq/2.jcN7RPHcXwk/.o61gqmyDP4CC7Fo.Ly', '0901234567', 'ADMIN', TRUE, NULL),
('Nguyễn Văn Quản', 'quanly@phongtro.com', '$2a$10$5QxzDRJyNz3Tm0Eg7eq/2.jcN7RPHcXwk/.o61gqmyDP4CC7Fo.Ly', '0912345678', 'QUAN_LY', TRUE, NULL),
('Trần Thị Nhân', 'nhanvien@phongtro.com', '$2a$10$5QxzDRJyNz3Tm0Eg7eq/2.jcN7RPHcXwk/.o61gqmyDP4CC7Fo.Ly', '0923456789', 'NHAN_VIEN', TRUE, NULL),
('Lê Văn Thuê A', 'thuea@gmail.com', '$2a$10$5QxzDRJyNz3Tm0Eg7eq/2.jcN7RPHcXwk/.o61gqmyDP4CC7Fo.Ly', '0934567890', 'NGUOI_THUE', TRUE, NULL),
('Phạm Thị Thuê B', 'thueb@gmail.com', '$2a$10$5QxzDRJyNz3Tm0Eg7eq/2.jcN7RPHcXwk/.o61gqmyDP4CC7Fo.Ly', '0945678901', 'NGUOI_THUE', TRUE, NULL),
('Hoàng Văn Thuê C', 'thuec@gmail.com', '$2a$10$5QxzDRJyNz3Tm0Eg7eq/2.jcN7RPHcXwk/.o61gqmyDP4CC7Fo.Ly', '0956789012', 'NGUOI_THUE', TRUE, NULL);

-- -------------------------------------------------------
-- 2. Quyền hạn
-- -------------------------------------------------------
INSERT INTO quyen_han (ten_quyen, mo_ta) VALUES
('QUAN_LY_PHONG', 'Quản lý phòng trọ (thêm, sửa, xóa)'),
('QUAN_LY_NGUOI_THUE', 'Quản lý thông tin người thuê'),
('QUAN_LY_HOP_DONG', 'Quản lý hợp đồng thuê'),
('QUAN_LY_HOA_DON', 'Quản lý hóa đơn và thanh toán'),
('QUAN_LY_DICH_VU', 'Quản lý dịch vụ'),
('QUAN_LY_TAI_SAN', 'Quản lý tài sản'),
('XEM_BAO_CAO', 'Xem báo cáo thống kê'),
('QUAN_LY_NGUOI_DUNG', 'Quản lý tài khoản người dùng'),
('GHI_CHI_SO', 'Ghi chỉ số điện nước'),
('XU_LY_SUA_CHUA', 'Xử lý yêu cầu sửa chữa');

-- Admin có toàn quyền
INSERT INTO nguoi_dung_quyen_han (nguoi_dung_id, quyen_han_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9), (1, 10);

-- Quản lý có hầu hết quyền trừ quản lý người dùng
INSERT INTO nguoi_dung_quyen_han (nguoi_dung_id, quyen_han_id) VALUES
(2, 1), (2, 2), (2, 3), (2, 4), (2, 5), (2, 6), (2, 7), (2, 9), (2, 10);

-- Nhân viên có quyền hạn chế
INSERT INTO nguoi_dung_quyen_han (nguoi_dung_id, quyen_han_id) VALUES
(3, 9), (3, 10);

-- -------------------------------------------------------
-- 3. Khu nhà
-- -------------------------------------------------------
INSERT INTO khu_nha (ten_khu, dia_chi, mo_ta, trang_thai) VALUES
('Khu A', '123 Nguyễn Văn Cừ, Quận 5, TP.HCM', 'Khu nhà trọ cao cấp gần trường đại học, gồm 3 tầng', TRUE),
('Khu B', '456 Lê Văn Việt, Quận 9, TP.HCM', 'Khu nhà trọ bình dân gần khu công nghiệp, gồm 2 tầng', TRUE);

-- -------------------------------------------------------
-- 4. Phòng trọ (10 phòng)
-- -------------------------------------------------------
INSERT INTO phong (khu_nha_id, ma_phong, ten_phong, tang, dien_tich, gia_thue, so_nguoi_toi_da, trang_thai, mo_ta) VALUES
-- Khu A (6 phòng)
(1, 'A101', 'Phòng A101', 1, 20.00, 3500000.00, 2, 'DANG_THUE', 'Phòng đơn tầng 1, có ban công'),
(1, 'A102', 'Phòng A102', 1, 25.00, 4000000.00, 3, 'DANG_THUE', 'Phòng đôi tầng 1, có gác lửng'),
(1, 'A201', 'Phòng A201', 2, 20.00, 3500000.00, 2, 'TRONG', 'Phòng đơn tầng 2'),
(1, 'A202', 'Phòng A202', 2, 30.00, 4500000.00, 4, 'DA_DAT', 'Phòng lớn tầng 2, view đẹp'),
(1, 'A301', 'Phòng A301', 3, 20.00, 3200000.00, 2, 'DANG_SUA_CHUA', 'Phòng đơn tầng 3, đang sửa điện'),
(1, 'A302', 'Phòng A302', 3, 25.00, 3800000.00, 3, 'TRONG', 'Phòng đôi tầng 3'),
-- Khu B (4 phòng)
(2, 'B101', 'Phòng B101', 1, 18.00, 2500000.00, 2, 'DANG_THUE', 'Phòng đơn tầng 1'),
(2, 'B102', 'Phòng B102', 1, 22.00, 3000000.00, 3, 'TRONG', 'Phòng đôi tầng 1'),
(2, 'B201', 'Phòng B201', 2, 18.00, 2500000.00, 2, 'NGUNG_SU_DUNG', 'Phòng đơn tầng 2, ngừng cho thuê'),
(2, 'B202', 'Phòng B202', 2, 22.00, 2800000.00, 3, 'TRONG', 'Phòng đôi tầng 2');

-- -------------------------------------------------------
-- 5. Dịch vụ
-- -------------------------------------------------------
INSERT INTO dich_vu (ten_dich_vu, don_gia, don_vi_tinh, mo_ta, trang_thai) VALUES
('Internet', 100000.00, 'THANG', 'Dịch vụ Internet wifi tốc độ cao', TRUE),
('Rác', 30000.00, 'THANG', 'Phí thu gom rác hàng tháng', TRUE),
('Giữ xe', 100000.00, 'SO_LUONG', 'Phí giữ xe máy hàng tháng (mỗi xe)', TRUE),
('Máy giặt', 30000.00, 'NGUOI', 'Sử dụng máy giặt chung hàng tháng (theo người)', TRUE),
('Vệ sinh', 50000.00, 'THANG', 'Dịch vụ vệ sinh hành lang, khu chung', TRUE);

-- -------------------------------------------------------
-- 6. Người thuê
-- -------------------------------------------------------
INSERT INTO nguoi_thue (ho_ten, cccd, ngay_sinh, gioi_tinh, so_dien_thoai, email, dia_chi_thuong_tru, nguoi_lien_he_khan_cap, sdt_khan_cap, trang_thai, nguoi_dung_id) VALUES
('Lê Văn Thuê A', '079201001234', '1998-05-15', 'NAM', '0934567890', 'thuea@gmail.com', '10 Trần Hưng Đạo, Quận 1, TP.HCM', 'Lê Văn Cha', '0901112233', 'DANG_THUE', 4),
('Phạm Thị Thuê B', '079201005678', '1999-08-22', 'NU', '0945678901', 'thueb@gmail.com', '25 Lý Thường Kiệt, Quận 10, TP.HCM', 'Phạm Văn Anh', '0902223344', 'DANG_THUE', 5),
('Hoàng Văn Thuê C', '079201009012', '1997-12-01', 'NAM', '0956789012', 'thuec@gmail.com', '88 Nguyễn Trãi, Quận 5, TP.HCM', 'Hoàng Thị Mẹ', '0903334455', 'DANG_THUE', 6);

-- -------------------------------------------------------
-- 7. Hợp đồng (canh chuẩn mốc thời gian hiện tại 11/2026)
-- -------------------------------------------------------
INSERT INTO hop_dong (ma_hop_dong, phong_id, nguoi_dai_dien_id, ngay_bat_dau, ngay_ket_thuc, tien_thue, tien_coc, chu_ky_thanh_toan, ngay_thanh_toan_hang_thang, quy_dinh, trang_thai) VALUES
('HD-2026-001', 1, 1, '2025-12-15', '2026-12-15', 3500000.00, 7000000.00, 1, 5, 'Thanh toán đúng hạn hàng tháng. Không nuôi thú cưng. Giữ gìn vệ sinh chung.', 'SAP_HET_HAN'),
('HD-2026-002', 2, 2, '2026-03-01', '2027-02-28', 4000000.00, 8000000.00, 1, 5, 'Thanh toán đúng hạn. Không được tự ý sửa chữa. Báo trước 30 ngày khi trả phòng.', 'DANG_HIEU_LUC'),
('HD-2026-003', 7, 3, '2026-06-01', '2027-05-31', 2500000.00, 5000000.00, 1, 10, 'Thanh toán trước ngày 10 hàng tháng. Giữ trật tự sau 22h.', 'DANG_HIEU_LUC');

-- -------------------------------------------------------
-- 8. Hợp đồng - Người thuê (Junction)
-- -------------------------------------------------------
INSERT INTO hop_dong_nguoi_thue (hop_dong_id, nguoi_thue_id, la_nguoi_dai_dien) VALUES
(1, 1, TRUE),
(2, 2, TRUE),
(3, 3, TRUE);

-- -------------------------------------------------------
-- 9. Đăng ký dịch vụ cho phòng
-- -------------------------------------------------------
INSERT INTO dich_vu_phong (phong_id, dich_vu_id, so_luong, ngay_bat_dau) VALUES
-- Phòng A101: Internet, Rác, Giữ xe (1 xe)
(1, 1, 1, '2025-12-15'),
(1, 2, 1, '2025-12-15'),
(1, 3, 1, '2025-12-15'),
-- Phòng A102: Internet, Rác, Giữ xe (2 xe), Vệ sinh
(2, 1, 1, '2026-03-01'),
(2, 2, 1, '2026-03-01'),
(2, 3, 2, '2026-03-01'),
(2, 5, 1, '2026-03-01'),
-- Phòng B101: Internet, Rác
(7, 1, 1, '2026-06-01'),
(7, 2, 1, '2026-06-01');

-- -------------------------------------------------------
-- 10. Chỉ số điện nước (Tháng 10/2026 & Tháng 11/2026)
-- -------------------------------------------------------
INSERT INTO chi_so_dien_nuoc (phong_id, thang, nam, loai, chi_so_cu, chi_so_moi, so_tieu_thu, don_gia, thanh_tien, nguoi_ghi, ngay_ghi) VALUES
-- Phòng A101 - Tháng 10/2026
(1, 10, 2026, 'DIEN', 1520.00, 1680.00, 160.00, 3500.00, 560000.00, 'Trần Thị Nhân', '2026-10-28'),
(1, 10, 2026, 'NUOC', 45.00, 52.00, 7.00, 15000.00, 105000.00, 'Trần Thị Nhân', '2026-10-28'),
-- Phòng A102 - Tháng 10/2026
(2, 10, 2026, 'DIEN', 2100.00, 2320.00, 220.00, 3500.00, 770000.00, 'Trần Thị Nhân', '2026-10-28'),
(2, 10, 2026, 'NUOC', 60.00, 72.00, 12.00, 15000.00, 180000.00, 'Trần Thị Nhân', '2026-10-28'),
-- Phòng B101 - Tháng 10/2026
(7, 10, 2026, 'DIEN', 800.00, 920.00, 120.00, 3500.00, 420000.00, 'Trần Thị Nhân', '2026-10-28'),
(7, 10, 2026, 'NUOC', 30.00, 36.00, 6.00, 15000.00, 90000.00, 'Trần Thị Nhân', '2026-10-28'),
-- Phòng A101 - Tháng 11/2026
(1, 11, 2026, 'DIEN', 1680.00, 1850.00, 170.00, 3500.00, 595000.00, 'Trần Thị Nhân', '2026-11-20'),
(1, 11, 2026, 'NUOC', 52.00, 60.00, 8.00, 15000.00, 120000.00, 'Trần Thị Nhân', '2026-11-20'),
-- Phòng A102 - Tháng 11/2026
(2, 11, 2026, 'DIEN', 2320.00, 2510.00, 190.00, 3500.00, 665000.00, 'Trần Thị Nhân', '2026-11-20'),
(2, 11, 2026, 'NUOC', 72.00, 84.00, 12.00, 15000.00, 180000.00, 'Trần Thị Nhân', '2026-11-20');

-- -------------------------------------------------------
-- 11. Hóa đơn (Tháng 10/2026 & Tháng 11/2026)
-- -------------------------------------------------------
INSERT INTO hoa_don (ma_hoa_don, hop_dong_id, phong_id, thang, nam, tien_phong, tien_dien, tien_nuoc, tien_dich_vu, tong_tien, trang_thai, han_thanh_toan) VALUES
('INV-202610-001', 1, 1, 10, 2026, 3500000.00, 560000.00, 105000.00, 230000.00, 4395000.00, 'DA_THANH_TOAN', '2026-11-05'),
('INV-202610-002', 2, 2, 10, 2026, 4000000.00, 770000.00, 180000.00, 380000.00, 5330000.00, 'DA_THANH_TOAN', '2026-11-05'),
('INV-202610-003', 3, 7, 10, 2026, 2500000.00, 420000.00, 90000.00, 130000.00, 3140000.00, 'QUA_HAN', '2026-11-10'),
-- Tháng 11/2026
('INV-202611-001', 1, 1, 11, 2026, 3500000.00, 595000.00, 120000.00, 230000.00, 4445000.00, 'CHUA_THANH_TOAN', '2026-12-05'),
('INV-202611-002', 2, 2, 11, 2026, 4000000.00, 665000.00, 180000.00, 380000.00, 5225000.00, 'THANH_TOAN_MOT_PHAN', '2026-12-05');

-- -------------------------------------------------------
-- 12. Chi tiết hóa đơn (Hóa đơn tháng 10/2026 - Phòng A101 & A102)
-- -------------------------------------------------------
INSERT INTO chi_tiet_hoa_don (hoa_don_id, loai, mo_ta, so_luong, don_gia, thanh_tien) VALUES
(1, 'TIEN_PHONG', 'Tiền phòng tháng 10/2026', 1, 3500000.00, 3500000.00),
(1, 'DIEN', 'Tiền điện: 160 kWh × 3,500đ', 160.00, 3500.00, 560000.00),
(1, 'NUOC', 'Tiền nước: 7 m³ × 15,000đ', 7.00, 15000.00, 105000.00),
(1, 'DICH_VU', 'Internet', 1, 100000.00, 100000.00),
(1, 'DICH_VU', 'Phí rác', 1, 30000.00, 30000.00),
(1, 'DICH_VU', 'Giữ xe', 1, 100000.00, 100000.00),
-- Hóa đơn tháng 10/2026 - Phòng A102
(2, 'TIEN_PHONG', 'Tiền phòng tháng 10/2026', 1, 4000000.00, 4000000.00),
(2, 'DIEN', 'Tiền điện: 220 kWh × 3,500đ', 220.00, 3500.00, 770000.00),
(2, 'NUOC', 'Tiền nước: 12 m³ × 15,000đ', 12.00, 15000.00, 180000.00),
(2, 'DICH_VU', 'Internet', 1, 100000.00, 100000.00),
(2, 'DICH_VU', 'Phí rác', 1, 30000.00, 30000.00),
(2, 'DICH_VU', 'Giữ xe (2 xe)', 2, 100000.00, 200000.00),
(2, 'DICH_VU', 'Vệ sinh', 1, 50000.00, 50000.00);

-- -------------------------------------------------------
-- 13. Thanh toán
-- -------------------------------------------------------
INSERT INTO thanh_toan (hoa_don_id, so_tien, ngay_thanh_toan, phuong_thuc, ngan_hang, ma_giao_dich, nguoi_xac_nhan, ghi_chu) VALUES
(1, 4395000.00, '2026-11-03 10:30:00', 'CHUYEN_KHOAN', 'Vietcombank', 'VCB20261103001', 'Nguyễn Văn Quản', 'Thanh toán đầy đủ tháng 10/2026'),
(2, 5330000.00, '2026-11-04 14:15:00', 'TIEN_MAT', NULL, NULL, 'Nguyễn Văn Quản', 'Thu tiền mặt tháng 10/2026'),
(5, 3000000.00, '2026-11-20 09:00:00', 'CHUYEN_KHOAN', 'MB Bank', 'MB20261120001', 'Trần Thị Nhân', 'Thanh toán một phần tháng 11/2026');

-- -------------------------------------------------------
-- 14. Tài sản
-- -------------------------------------------------------
INSERT INTO tai_san (ten_tai_san, mo_ta, gia_tri, trang_thai) VALUES
('Máy lạnh', 'Máy lạnh Daikin 1HP Inverter', 8000000.00, TRUE),
('Giường', 'Giường sắt 1m6', 2000000.00, TRUE),
('Tủ quần áo', 'Tủ gỗ 2 cánh', 1500000.00, TRUE),
('Bàn học', 'Bàn gỗ 1m2', 800000.00, TRUE),
('Nóng lạnh', 'Máy nước nóng Ariston 15L', 3000000.00, TRUE),
('Quạt trần', 'Quạt trần Panasonic', 1200000.00, TRUE);

-- -------------------------------------------------------
-- 15. Tài sản phòng
-- -------------------------------------------------------
INSERT INTO tai_san_phong (phong_id, tai_san_id, so_luong, tinh_trang, ghi_chu) VALUES
(1, 1, 1, 'TOT', 'Máy lạnh hoạt động tốt'),
(1, 2, 1, 'TOT', NULL),
(1, 3, 1, 'TOT', NULL),
(1, 4, 1, 'TOT', NULL),
(1, 5, 1, 'TOT', NULL),
(2, 1, 1, 'TOT', NULL),
(2, 2, 2, 'TOT', 'Phòng có 2 giường'),
(2, 3, 1, 'TOT', NULL),
(2, 6, 1, 'HONG', 'Quạt trần bị kêu, cần sửa'),
(7, 2, 1, 'TOT', NULL),
(7, 6, 1, 'TOT', NULL);

-- -------------------------------------------------------
-- 16. Yêu cầu sửa chữa
-- -------------------------------------------------------
INSERT INTO yeu_cau_sua_chua (ma_yeu_cau, nguoi_gui_id, phong_id, noi_dung, hinh_anh, nhan_vien_xu_ly_id, chi_phi, trang_thai, ngay_gui, ngay_hoan_thanh) VALUES
('SC-2026-001', 2, 2, 'Quạt trần phòng A102 kêu to khi chạy, vui lòng kiểm tra sửa chữa', NULL, 3, 150000.00, 'DANG_XU_LY', '2026-11-18 08:30:00', NULL),
('SC-2026-002', 1, 1, 'Vòi nước nhà tắm bị rỉ nước', NULL, 3, 50000.00, 'DA_SUA', '2026-11-10 14:00:00', '2026-11-12 10:00:00');

-- -------------------------------------------------------
-- 17. Đăng ký thuê (cho phòng A202 đã đặt)
-- -------------------------------------------------------
INSERT INTO dang_ky_thue (nguoi_thue_id, phong_id, ngay_dang_ky, ngay_du_kien_nhan, tien_coc, trang_thai, ghi_chu) VALUES
(3, 4, '2026-11-15', '2026-12-01', 4500000.00, 'DA_COC', 'Đặt cọc chờ nhận phòng tháng 12/2026');

-- -------------------------------------------------------
-- 18. Biên bản kiểm kê (khi nhận phòng)
-- -------------------------------------------------------
INSERT INTO bien_ban_kiem_ke (phong_id, hop_dong_id, loai, ngay_kiem_ke, nguoi_kiem_ke, ghi_chu) VALUES
(1, 1, 'NHAN_PHONG', '2025-12-15', 'Nguyễn Văn Quản', 'Kiểm kê nhận phòng A101 - tất cả tài sản trong tình trạng tốt'),
(2, 2, 'NHAN_PHONG', '2026-03-01', 'Nguyễn Văn Quản', 'Kiểm kê nhận phòng A102 - ghi nhận quạt trần đã cũ');

-- -------------------------------------------------------
-- 19. Chi tiết kiểm kê
-- -------------------------------------------------------
INSERT INTO chi_tiet_kiem_ke (bien_ban_id, tai_san_id, tinh_trang_truoc, tinh_trang_sau, ghi_chu, tien_boi_thuong) VALUES
(1, 1, 'TOT', 'TOT', 'Máy lạnh hoạt động tốt', 0),
(1, 2, 'TOT', 'TOT', 'Giường nguyên vẹn', 0),
(1, 3, 'TOT', 'TOT', 'Tủ quần áo nguyên vẹn', 0),
(2, 1, 'TOT', 'TOT', 'Máy lạnh OK', 0),
(2, 2, 'TOT', 'TOT', 'Giường 1 OK', 0),
(2, 6, 'TOT', 'TOT', 'Quạt trần cũ nhưng vẫn chạy', 0);

-- -------------------------------------------------------
-- 20. Thông báo
-- -------------------------------------------------------
INSERT INTO thong_bao (tieu_de, noi_dung, loai, nguoi_gui_id, ngay_gui, trang_thai) VALUES
('Thông báo thu tiền phòng tháng 11/2026', 'Kính gửi quý khách thuê phòng,\n\nXin vui lòng thanh toán tiền phòng tháng 11/2026 trước ngày 05/12/2026.\n\nTrân trọng,\nBan quản lý', 'NHAC_THANH_TOAN', 1, '2026-11-19 08:00:00', TRUE),
('Thông báo bảo trì hệ thống nước ngày 25/11/2026', 'Do bảo trì hệ thống nước, khu A sẽ tạm cúp nước từ 8h-12h ngày 25/11/2026.\n\nXin quý khách chuẩn bị trước.\n\nXin lỗi vì sự bất tiện.', 'THONG_BAO_CHUNG', 2, '2026-11-20 09:00:00', TRUE);

-- -------------------------------------------------------
-- 21. Thông báo người nhận
-- -------------------------------------------------------
INSERT INTO thong_bao_nguoi_nhan (thong_bao_id, nguoi_nhan_id, da_doc, ngay_doc) VALUES
-- Thông báo 1 gửi cho tất cả người thuê
(1, 4, TRUE, '2026-11-19 10:30:00'),
(1, 5, FALSE, NULL),
(1, 6, TRUE, '2026-11-20 08:00:00'),
-- Thông báo 2 gửi cho người thuê khu A
(2, 4, FALSE, NULL),
(2, 5, FALSE, NULL);

-- Bật lại kiểm tra khóa ngoại
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- KẾT THÚC SCRIPT
-- ============================================================
