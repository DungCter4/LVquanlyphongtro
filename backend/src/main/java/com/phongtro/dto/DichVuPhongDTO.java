package com.phongtro.dto;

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
public class DichVuPhongDTO {
    private Long id;
    private Long dichVuId;
    private String tenDichVu;
    private BigDecimal donGia;
    private String donViTinh;
    private Integer soLuong;
    private BigDecimal thanhTien;
    private LocalDate ngayBatDau;
    private Boolean trangThaiDichVu;
}
