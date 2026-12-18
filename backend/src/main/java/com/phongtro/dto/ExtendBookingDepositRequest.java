package com.phongtro.dto;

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
public class ExtendBookingDepositRequest {

    @NotNull(message = "Vui lòng chọn hạn giữ cọc mới")
    private LocalDate hanGiuCocMoi;

    private String ghiChu;
}
