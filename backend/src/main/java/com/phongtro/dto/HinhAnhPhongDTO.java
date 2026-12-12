package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HinhAnhPhongDTO {
    private Long id;
    private String url;
    private String moTa;
    private Boolean laAnhBia;
    private Integer thuTu;
}
