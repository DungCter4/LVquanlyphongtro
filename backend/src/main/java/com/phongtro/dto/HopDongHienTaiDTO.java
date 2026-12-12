package com.phongtro.dto;

import com.phongtro.enums.TrangThaiHopDong;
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
public class HopDongHienTaiDTO {
    private Long id;
    private String maHopDong;
    private LocalDate ngayBatDau;
    private LocalDate ngayKetThuc;
    private BigDecimal tienThue;
    private BigDecimal tienCoc;
    private Integer chuKyThanhToan;
    private Integer ngayThanhToanHangThang;
    private TrangThaiHopDong trangThai;
    private String quyDinh;
}
