package com.phongtro.dto;

import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiPhong;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DangKyThueResponse {
    private Long id;
    private Long phongId;
    private String maPhong;
    private String tenPhong;
    private String tenKhu;
    private BigDecimal giaThue;
    private TrangThaiPhong trangThaiPhong;
    private Integer soNguoiToiDa;
    private Long nguoiThueId;
    private String hoTen;
    private String soDienThoai;
    private String email;
    private String cccd;
    private LocalDate ngayDangKy;
    private LocalDate ngayDuKienNhan;
    private Integer soNguoiO;
    private BigDecimal tienCoc;
    private TrangThaiDangKy trangThai;
    private String ghiChu;
    private String lyDoHuy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
