package com.phongtro.dto;

import com.phongtro.enums.LoaiHoaDon;
import com.phongtro.enums.TrangThaiHoaDon;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HoaDonResponse {
    private Long id;
    private String maHoaDon;
    private LoaiHoaDon loaiHoaDon;
    private Long hopDongId;
    private Long phongId;
    private String maPhong;
    private String tenKhu;
    private String tenNguoiThue;
    private String sdtNguoiThue;
    private Integer thang;
    private Integer nam;
    private BigDecimal tienPhong;
    private BigDecimal tienDien;
    private BigDecimal tienNuoc;
    private BigDecimal tienDichVu;
    private BigDecimal tienSuaChua;
    private BigDecimal tongTien;
    private BigDecimal daThanhToan;
    private BigDecimal conLai;
    private TrangThaiHoaDon trangThai;
    private LocalDate hanThanhToan;
    private long soNgayQuaHan;
    private LocalDateTime ngayTao;
    private String ghiChu;
    private long soPhieuChoDuyet;
    private int soDotDaThanhToan;
    private int soDotToiDa;
    private int soDotConLai;
    private BigDecimal soTienToiThieuDot1;
    private List<ChiTietHoaDonDTO> chiTiet;
    private List<ThanhToanResponse> lichSuThanhToan;
}
