package com.phongtro.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KhuNhaDTO {
    private Long id;

    @NotBlank(message = "Tên khu nhà không được để trống")
    private String tenKhu;

    private String diaChi;
    private String moTa;
    private Boolean trangThai;
}
