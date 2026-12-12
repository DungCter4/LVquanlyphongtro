package com.phongtro.enums;

/**
 * Trạng thái hợp đồng
 */
public enum TrangThaiHopDong {
    CHO_HIEU_LUC,    // Chờ hiệu lực
    DANG_HIEU_LUC,   // Đang hiệu lực
    SAP_HET_HAN,     // Sắp hết hạn (trong 30 ngày)
    DA_HET_HAN,      // Đã hết hạn
    DA_THANH_LY,     // Đã thanh lý
    DA_HUY           // Đã hủy
}
