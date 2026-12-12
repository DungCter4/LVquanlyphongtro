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
public class AddHinhAnhRequest {
    @NotBlank(message = "Đường dẫn hình ảnh không được để trống")
    private String url;

    private String moTa;
    private Boolean laAnhBia;
}
