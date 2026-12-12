package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NoiThatPhongDTO {
    private Long taiSanPhongId;
    private String tenTaiSan;
    private Integer soLuong;
    private String tinhTrang;
    private String ghiChu;
}
