package com.phongtro.dto;

import com.phongtro.enums.TrangThaiPhong;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateTrangThaiPhongRequest {

    @NotNull(message = "Vui lòng chọn trạng thái phòng")
    private TrangThaiPhong trangThai;
}
