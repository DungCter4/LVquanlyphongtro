package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CapNhatDienNuocHoaDonRequest {
    /** Chỉ số điện mới kỳ này (tùy chọn nếu đã chốt sẵn ở bảng Ghi chỉ số điện nước) */
    private BigDecimal chiSoDienMoi;
    /** Đơn giá điện (mặc định 3.500 đ/kWh hoặc đơn giá kỳ gần nhất) */
    private BigDecimal donGiaDien;
    /** Chỉ số nước mới kỳ này (tùy chọn nếu đã chốt sẵn ở bảng Ghi chỉ số điện nước) */
    private BigDecimal chiSoNuocMoi;
    /** Đơn giá nước (mặc định 20.000 đ/m³ hoặc đơn giá kỳ gần nhất) */
    private BigDecimal donGiaNuoc;
    /** Người ghi chỉ số */
    private String nguoiGhi;
}
