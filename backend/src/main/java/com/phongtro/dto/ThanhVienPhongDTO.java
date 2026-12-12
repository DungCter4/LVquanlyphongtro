package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThanhVienPhongDTO {
    private Long nguoiThueId;
    private String hoTen;
    private String soDienThoai;
    private String cccd;
    private String email;
    private Boolean laNguoiDaiDien;
    private Boolean coTaiKhoan;
}
