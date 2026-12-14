package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentConfigResponse {
    private String bankId;
    private String bankName;
    private String accountNo;
    private String accountName;
    private String vietQrTemplate;
    private boolean vnpayConfigured;
}
