package com.phongtro.dto;

import com.phongtro.enums.TrangThaiPhong;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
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
public class PhongRequest {
    @NotNull(message = "Khu nhà không được để trống")
    private Long khuNhaId;

    @NotBlank(message = "Mã phòng không được để trống")
    private String maPhong;

    private String tenPhong;
    private Integer tang;

    @DecimalMin(value = "1.0", message = "Diện tích phải lớn hơn 0")
    private BigDecimal dienTich;

    @NotNull(message = "Giá thuê không được để trống")
    @DecimalMin(value = "1000.0", message = "Giá thuê phải lớn hơn 0")
    private BigDecimal giaThue;

    @Min(value = 1, message = "Số người tối đa phải từ 1 trở lên")
    private Integer soNguoiToiDa;

    private TrangThaiPhong trangThai;
    private String moTa;
    private String noiThat;
    private String hinhAnh;
}
