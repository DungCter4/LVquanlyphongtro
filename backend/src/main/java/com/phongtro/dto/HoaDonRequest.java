package com.phongtro.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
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
public class HoaDonRequest {
    @NotNull(message = "Phòng không được để trống")
    private Long phongId;

    @NotNull(message = "Tháng không được để trống")
    @Min(value = 1, message = "Tháng từ 1 đến 12")
    @Max(value = 12, message = "Tháng từ 1 đến 12")
    private Integer thang;

    @NotNull(message = "Năm không được để trống")
    @Min(value = 2000, message = "Năm không hợp lệ")
    private Integer nam;

    /** Tùy chọn: nếu chưa ghi chỉ số điện nước trong bảng chi_so_dien_nuoc có thể truyền tay */
    @DecimalMin(value = "0.0", message = "Số kWh điện không được âm")
    private BigDecimal soKwhDien;
    private BigDecimal donGiaDien;

    @DecimalMin(value = "0.0", message = "Số m3 nước không được âm")
    private BigDecimal soM3Nuoc;
    private BigDecimal donGiaNuoc;

    private LocalDate hanThanhToan;
    private String ghiChu;
}
