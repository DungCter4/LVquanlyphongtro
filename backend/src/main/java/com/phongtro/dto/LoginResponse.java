package com.phongtro.dto;

import com.phongtro.enums.VaiTro;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginResponse {
    private String token;
    @Builder.Default
    private String tokenType = "Bearer";
    private Long id;
    private String email;
    private String hoTen;
    private VaiTro vaiTro;
    private String soDienThoai;
    private Long nguoiThueId;
    private Long phongId;
    private String maPhong;
    private Boolean laNguoiDaiDien;
}
