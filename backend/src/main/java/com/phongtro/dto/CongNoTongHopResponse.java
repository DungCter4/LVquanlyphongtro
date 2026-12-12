package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CongNoTongHopResponse {
    private BigDecimal tongCongNo;
    private int soHoaDonConNo;
    private List<HoaDonResponse> danhSachNo;
}
