package com.phongtro.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VnpayCreateRequest {
    @NotNull(message = "Mã hóa đơn không được để trống")
    private Long hoaDonId;

    @NotNull(message = "Số tiền thanh toán không được để trống")
    @DecimalMin(value = "10000.0", message = "Số tiền thanh toán qua VNPay tối thiểu là 10.000 đ")
    private BigDecimal soTien;
}
