package com.phongtro.enums;

/**
 * Trạng thái giao dịch thanh toán hóa đơn
 */
public enum TrangThaiThanhToan {
    THANH_CONG,       // Đã xác nhận / đã gạch nợ
    CHO_XAC_NHAN,     // Khách đã chuyển khoản VietQR & tải ảnh biên lai, chờ Chủ trọ duyệt
    CHO_THANH_TOAN,   // Phiếu VNPay vừa khởi tạo, đang chờ người dùng hoàn tất trên cổng VNPay
    TU_CHOI,          // Chủ trọ / Nhân viên từ chối biên lai VietQR
    THAT_BAI          // Giao dịch VNPay hủy hoặc lỗi
}
