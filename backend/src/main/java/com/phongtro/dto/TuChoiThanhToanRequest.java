package com.phongtro.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TuChoiThanhToanRequest {
    @NotBlank(message = "Vui lòng nhập lý do từ chối biên lai")
    private String lyDo;
}
