package com.phongtro.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GiaHanHopDongRequest {
    @NotNull(message = "Ngày kết thúc mới không được để trống")
    private LocalDate ngayKetThucMoi;

    @DecimalMin(value = "1000.0", message = "Tiền thuê mới phải lớn hơn 0")
    private BigDecimal tienThueMoi;

    private String ghiChu;
}
