package com.phongtro.enums;

/**
 * Kết quả xử lý tiền cọc giữ chỗ khi hủy / quá hạn nhận phòng
 */
public enum XuLyCoc {
    CHUA_XU_LY,     // Đang giữ cọc hoặc chưa phát sinh xử lý hủy cọc
    MAT_COC,        // Khách bỏ cọc / không đến nhận phòng (chủ trọ giữ 100%)
    HOAN_COC,       // Hoàn trả 100% tiền cọc cho khách
    HOAN_MOT_PHAN   // Hoàn trả một phần, phần còn lại chủ trọ giữ
}
