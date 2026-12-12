package com.phongtro.dto;

import com.phongtro.enums.PhuongThucThanhToan;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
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
public class ThanhToanRequest {
    @NotNull(message = "Số tiền thanh toán không được để trống")
    @DecimalMin(value = "1000.0", message = "Số tiền thanh toán phải lớn hơn 0")
    private BigDecimal soTien;

    @NotNull(message = "Phương thức thanh toán không được để trống")
    private PhuongThucThanhToan phuongThuc;

    private LocalDateTime ngayThanhToan;
    private String nganHang;
    private String maGiaoDich;
    private String nguoiXacNhan;
    private String ghiChu;
}
