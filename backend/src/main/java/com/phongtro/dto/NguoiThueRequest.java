package com.phongtro.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NguoiThueRequest {
    @NotBlank(message = "Họ tên không được để trống")
    private String hoTen;

    @NotBlank(message = "Số CCCD/CMND không được để trống")
    private String cccd;

    private LocalDate ngaySinh;
    private String gioiTinh;

    @NotBlank(message = "Số điện thoại không được để trống")
    private String soDienThoai;

    private String email;
    private String diaChiThuongTru;
    private String nguoiLienHeKhanCap;
    private String sdtKhanCap;
    private String trangThai;
    private Long nguoiDungId;
    /** ID phòng muốn gán khách thuê vào (khi phòng đang có hợp đồng hiệu lực) */
    private Long phongId;
    /** Đặt khách này làm người đại diện hợp đồng (true) hay người ở chung (false) */
    private Boolean laNguoiDaiDien;
    /** Cờ xác nhận cập nhật liên kết phòng (kể cả khi gỡ phòng -> phongId = null) */
    private Boolean capNhatPhong;
    /** Tự động tạo tài khoản đăng nhập (vai trò NGUOI_THUE) và liên kết khi thêm khách thuê */
    private Boolean capTaiKhoan;
    /** Mật khẩu cho tài khoản mới (mặc định 123456 nếu để trống khi capTaiKhoan = true) */
    private String matKhau;
}
