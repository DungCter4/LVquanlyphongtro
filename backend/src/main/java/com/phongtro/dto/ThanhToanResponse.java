package com.phongtro.dto;

import com.phongtro.enums.PhuongThucThanhToan;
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
public class ThanhToanResponse {
    private Long id;
    private Long hoaDonId;
    private BigDecimal soTien;
    private LocalDateTime ngayThanhToan;
    private PhuongThucThanhToan phuongThuc;
    private String nganHang;
    private String maGiaoDich;
    private String nguoiXacNhan;
    private String ghiChu;
}
