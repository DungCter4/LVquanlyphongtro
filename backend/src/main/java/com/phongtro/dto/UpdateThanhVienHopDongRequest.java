package com.phongtro.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateThanhVienHopDongRequest {
    @NotNull(message = "Người đại diện hợp đồng không được để trống")
    private Long nguoiDaiDienId;

    /** Danh sách ID các thành viên ở chung (không bao gồm người đại diện) */
    private List<Long> thanhVienIds;
}
