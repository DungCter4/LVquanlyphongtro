package com.phongtro.dto;

import com.phongtro.enums.DonViTinh;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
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
public class DichVuDTO {
    private Long id;

    @NotBlank(message = "Tên dịch vụ không được để trống")
    private String tenDichVu;

    @NotNull(message = "Đơn giá không được để trống")
    @DecimalMin(value = "0.0", message = "Đơn giá không được âm")
    private BigDecimal donGia;

    @NotNull(message = "Đơn vị tính không được để trống")
    private DonViTinh donViTinh;

    private String moTa;
    private Boolean trangThai;
}
