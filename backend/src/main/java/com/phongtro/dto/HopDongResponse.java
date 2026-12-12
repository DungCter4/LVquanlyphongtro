package com.phongtro.dto;

import com.phongtro.enums.TrangThaiHopDong;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HopDongResponse {
    private Long id;
    private String maHopDong;
    private Long phongId;
    private String maPhong;
    private String tenKhu;
    private Long nguoiDaiDienId;
    private String tenNguoiDaiDien;
    private String sdtNguoiDaiDien;
    private Integer soNguoiToiDa;
    private List<String> danhSachThanhVien;
    private List<ThanhVienPhongDTO> danhSachNguoiO;
    private LocalDate ngayBatDau;
    private LocalDate ngayKetThuc;
    private BigDecimal tienThue;
    private BigDecimal tienCoc;
    private Integer chuKyThanhToan;
    private Integer ngayThanhToanHangThang;
    private String quyDinh;
    private TrangThaiHopDong trangThai;
}
