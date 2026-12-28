package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThanhLyPreviewResponse {
    private Long hopDongId;
    private String maHopDong;
    private String maPhong;
    private BigDecimal tienCoc;
    private BigDecimal congNoHoaDon;
    private BigDecimal tienDienChuaLapHoaDon;
    private BigDecimal tienNuocChuaLapHoaDon;
    private BigDecimal tienSuaChuaChuaLapHoaDon;
    private BigDecimal tongKhoanTreo;
    private BigDecimal tongCongNoQuyetToan;
    private List<String> danhSachKhoanTreo;
    /** Kiểm tra thiếu chỉ số điện/nước kỳ cuối & thiếu hóa đơn định kỳ trước khi thanh lý */
    private Boolean thieuChiSoDienKyCuoi;
    private Boolean thieuChiSoNuocKyCuoi;
    private Integer kyCuoiThang;
    private Integer kyCuoiNam;
    private List<String> cacKyThieuHoaDon;
    private Boolean coCanhBaoThieuDuLieu;
}
