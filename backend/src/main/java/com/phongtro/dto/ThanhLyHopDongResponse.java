package com.phongtro.dto;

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
public class ThanhLyHopDongResponse {
    private Long traPhongId;
    private Long hopDongId;
    private String maHopDong;
    private Long phongId;
    private String maPhong;
    private LocalDate ngayTraPhong;
    private BigDecimal tienCocBanDau;
    private BigDecimal congNoHoaDonCu;
    private BigDecimal khoanTreoQuyetToan;
    private String maHoaDonQuyetToan;
    private List<String> chiTietKhoanTreo;
    private BigDecimal congNoConLai;
    private BigDecimal tienBoiThuong;
    private Boolean matCoc;
    /** Số tiền chủ trọ hoàn lại cho khách (= max(0, tienCoc - congNo - tienBoiThuong)) */
    private BigDecimal tienCocHoanTra;
    /** Số tiền khách cần đóng thêm nếu cọc không đủ bù (= max(0, congNo + tienBoiThuong - tienCoc)) */
    private BigDecimal tongTienKhachPhaiDongThem;
    private String ghiChu;
    private String thongBao;
}
