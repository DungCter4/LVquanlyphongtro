package com.phongtro.dto;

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
public class VnpayVerifyResponse {
    private boolean success;
    private String code;
    private String message;
    private Long hoaDonId;
    private String maHoaDon;
    private String maPhong;
    private String maGiaoDich;
    private String vnpTransactionNo;
    private String nganHang;
    private BigDecimal soTien;
    private LocalDateTime ngayThanhToan;
}
