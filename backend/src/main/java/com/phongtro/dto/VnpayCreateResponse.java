package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VnpayCreateResponse {
    private String paymentUrl;
    private String maGiaoDich;
    private Long thanhToanId;
}
