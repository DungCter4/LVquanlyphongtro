package com.phongtro.dto;

import com.phongtro.enums.TrangThaiSuaChua;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class YeuCauSuaChuaResponse {
    private Long id;
    private String maYeuCau;
    private Long phongId;
    private String maPhong;
    private Long nguoiGuiId;
    private String tenNguoiGui;
    private String sdtNguoiGui;
    private Long taiSanPhongId;
    private String tenThietBi;
    private String noiDung;
    private String hinhAnh;
    private Long nhanVienXuLyId;
    private String tenNhanVienXuLy;
    private BigDecimal chiPhi;
    private String benChiTra;
    private Long hoaDonId;
    private String maHoaDon;
    private TrangThaiSuaChua trangThai;
    private LocalDateTime ngayGui;
    private LocalDateTime ngayHoanThanh;
}
