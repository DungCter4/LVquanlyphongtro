package com.phongtro.dto;

import com.phongtro.enums.TrangThaiSuaChua;
import jakarta.validation.constraints.DecimalMin;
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
public class CapNhatSuaChuaRequest {
    @NotNull(message = "Trạng thái xử lý không được để trống")
    private TrangThaiSuaChua trangThai;

    private Long nhanVienXuLyId;

    @DecimalMin(value = "0.0", message = "Chi phí sửa chữa không được âm")
    private BigDecimal chiPhi;

    private String benChiTra;
}
