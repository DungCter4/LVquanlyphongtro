package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NguoiThueResponse {
    private Long id;
    private String hoTen;
    private String cccd;
    private LocalDate ngaySinh;
    private String gioiTinh;
    private String soDienThoai;
    private String email;
    private String diaChiThuongTru;
    private String nguoiLienHeKhanCap;
    private String sdtKhanCap;
    private String trangThai;
    private Long nguoiDungId;
    private Boolean coTaiKhoan;
    private Boolean taiKhoanHoatDong;
    private Long phongId;
    private String maPhong;
    private Long hopDongId;
    private String maHopDong;
    private Boolean laNguoiDaiDien;
    private String tenNguoiDaiDien;
    private String phanLoai;
    private Integer tongSoHopDong;
    private LocalDate ngayBatDauThue;
    private String maPhongCuGanNhat;
    private LocalDate ngayTraPhongGanNhat;
    private LocalDateTime ngayTao;
    private Boolean coTheXoa;
    private String lyDoKhongTheXoa;
}
