package com.phongtro.dto;

import com.phongtro.enums.LoaiDienNuoc;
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
public class ChiSoDienNuocRequest {
    @NotNull(message = "Phòng không được để trống")
    private Long phongId;

    @NotNull(message = "Tháng không được để trống")
    @Min(value = 1, message = "Tháng phải từ 1 đến 12")
    @Max(value = 12, message = "Tháng phải từ 1 đến 12")
    private Integer thang;

    @NotNull(message = "Năm không được để trống")
    @Min(value = 2000, message = "Năm không hợp lệ")
    private Integer nam;

    @NotNull(message = "Loại điện/nước không được để trống")
    private LoaiDienNuoc loai;

    @NotNull(message = "Chỉ số cũ không được để trống")
    @DecimalMin(value = "0.0", message = "Chỉ số cũ không được âm")
    private BigDecimal chiSoCu;

    @NotNull(message = "Chỉ số mới không được để trống")
    @DecimalMin(value = "0.0", message = "Chỉ số mới không được âm")
    private BigDecimal chiSoMoi;

    @NotNull(message = "Đơn giá không được để trống")
    @DecimalMin(value = "1.0", message = "Đơn giá phải lớn hơn 0")
    private BigDecimal donGia;

    private String nguoiGhi;
    private LocalDate ngayGhi;
}
