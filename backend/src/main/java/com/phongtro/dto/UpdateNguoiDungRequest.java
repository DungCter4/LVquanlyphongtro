package com.phongtro.dto;

import com.phongtro.enums.VaiTro;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateNguoiDungRequest {
    @NotBlank(message = "Họ tên không được để trống")
    private String hoTen;

    private String soDienThoai;
    private VaiTro vaiTro;
    private Boolean trangThai;
}
