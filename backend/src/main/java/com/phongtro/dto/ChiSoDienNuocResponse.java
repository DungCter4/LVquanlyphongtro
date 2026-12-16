package com.phongtro.dto;

import com.phongtro.enums.LoaiDienNuoc;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChiSoDienNuocResponse {
    private Long id;
    private Long phongId;
    private String maPhong;
    private Integer thang;
    private Integer nam;
    private LoaiDienNuoc loai;
    private BigDecimal chiSoCu;
    private BigDecimal chiSoMoi;
    private BigDecimal soTieuThu;
    private BigDecimal donGia;
    private BigDecimal thanhTien;
    private String nguoiGhi;
    private LocalDate ngayGhi;
    private Long hoaDonId;
    private String maHoaDon;
}
