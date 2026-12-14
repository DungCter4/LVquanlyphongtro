package com.phongtro.dto;

import com.phongtro.enums.TrangThaiDangKy;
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
public class DangKyThueUpdateStatusRequest {

    @NotNull(message = "Trạng thái cập nhật không được để trống")
    private TrangThaiDangKy trangThai;

    private BigDecimal tienCoc;
    private String ghiChu;
    private String lyDoHuy;
}
