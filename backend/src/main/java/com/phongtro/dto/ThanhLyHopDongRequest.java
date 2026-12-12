package com.phongtro.dto;

import jakarta.validation.constraints.DecimalMin;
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
public class ThanhLyHopDongRequest {
    private LocalDate ngayTraPhong;

    @DecimalMin(value = "0.0", message = "Tiền bồi thường không được âm")
    @Builder.Default
    private BigDecimal tienBoiThuong = BigDecimal.ZERO;

    /** true = Không hoàn cọc (mất 100% tiền cọc do trả phòng trước hạn/vi phạm); false = hoàn cọc theo quyết toán */
    @Builder.Default
    private Boolean matCoc = false;

    private String ghiChu;
}
