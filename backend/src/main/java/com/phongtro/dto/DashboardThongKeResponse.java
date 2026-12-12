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
public class DashboardThongKeResponse {
    private long tongSoPhong;
    private long phongDangThue;
    private long phongTrong;
    private long phongDaDat;
    private long phongDangSuaChua;
    private long phongChoThanhLy;
    private long phongNgungSuDung;
    private double tyLeLapDay;
    private BigDecimal doanhThuDuKienThang;
    private BigDecimal tongCongNoChuaThu;
    private long soHoaDonChuaThanhToan;
    private long soHopDongSapHetHan;
    private long soYeuCauSuaChuaChuaXong;
}
