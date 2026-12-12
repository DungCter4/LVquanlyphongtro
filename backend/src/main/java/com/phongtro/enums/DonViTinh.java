package com.phongtro.enums;

/**
 * Đơn vị tính dịch vụ
 */
public enum DonViTinh {
    THANG,      // Tính theo tháng
    NGUOI,      // Tính theo người
    SO_LUONG,   // Tính theo số lượng
    @Deprecated // Chỉ giữ lại để tự động migrate dữ liệu cũ (LAN -> NGUOI), không cho phép tạo/cập nhật mới
    LAN
}
