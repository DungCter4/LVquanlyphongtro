package com.phongtro.dto;

import com.phongtro.enums.VaiTro;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NguoiDungResponse {
    private Long id;
    private String hoTen;
    private String email;
    private String soDienThoai;
    private VaiTro vaiTro;
    private Boolean trangThai;
    private LocalDateTime createdAt;
    private Long nguoiThueId;
    private String maPhong;
}
