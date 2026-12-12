package com.phongtro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class YeuCauSuaChuaRequest {
    @NotNull(message = "Phòng không được để trống")
    private Long phongId;

    private Long nguoiGuiId;

    private Long taiSanPhongId;

    private String tenThietBi;

    @NotBlank(message = "Nội dung sự cố không được để trống")
    private String noiDung;

    private String hinhAnh;
}
