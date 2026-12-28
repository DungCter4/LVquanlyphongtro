package com.phongtro.dto;

import com.phongtro.enums.TrangThaiHopDong;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HopDongRequest {
    private String maHopDong;

    @NotNull(message = "Phòng thuê không được để trống")
    private Long phongId;

    @NotNull(message = "Người đại diện thuê không được để trống")
    private Long nguoiDaiDienId;

    /** Danh sách ID các thành viên ở cùng (không bắt buộc) */
    private List<Long> thanhVienIds;

    @NotNull(message = "Ngày bắt đầu không được để trống")
    private LocalDate ngayBatDau;

    @NotNull(message = "Ngày kết thúc không được để trống")
    private LocalDate ngayKetThuc;

    @NotNull(message = "Tiền thuê hàng tháng không được để trống")
    @DecimalMin(value = "1000.0", message = "Tiền thuê phải lớn hơn 0")
    private BigDecimal tienThue;

    @NotNull(message = "Tiền cọc không được để trống")
    @DecimalMin(value = "0.0", message = "Tiền cọc không được âm")
    private BigDecimal tienCoc;

    @Min(value = 1, message = "Hệ thống áp dụng cố định chu kỳ thanh toán 1 tháng/lần")
    @Max(value = 1, message = "Hệ thống áp dụng cố định chu kỳ thanh toán 1 tháng/lần")
    private Integer chuKyThanhToan;

    @Min(value = 1, message = "Ngày thanh toán từ 1 đến 28")
    @Max(value = 28, message = "Ngày thanh toán từ 1 đến 28")
    private Integer ngayThanhToanHangThang;

    private String quyDinh;
    private TrangThaiHopDong trangThai;
}
