package com.phongtro.dto;

import jakarta.validation.constraints.NotBlank;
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
public class PublicDangKyThueRequest {

    @NotNull(message = "Vui lòng chọn phòng muốn đăng ký")
    private Long phongId;

    @NotBlank(message = "Họ tên không được để trống")
    private String hoTen;

    @NotBlank(message = "Số điện thoại không được để trống")
    private String soDienThoai;

    private String email;
    private String cccd;
    private LocalDate ngayDuKienNhan;
    private Integer soNguoiO;
    private String ghiChu;
}
