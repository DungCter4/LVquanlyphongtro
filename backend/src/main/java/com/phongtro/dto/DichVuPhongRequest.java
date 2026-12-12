package com.phongtro.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DichVuPhongRequest {
    @NotNull(message = "Phòng không được để trống")
    private Long phongId;

    @NotNull(message = "Dịch vụ không được để trống")
    private Long dichVuId;

    @Min(value = 1, message = "Số lượng tối thiểu là 1")
    @Builder.Default
    private Integer soLuong = 1;

    private LocalDate ngayBatDau;
}
