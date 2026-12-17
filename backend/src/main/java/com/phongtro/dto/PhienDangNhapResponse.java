package com.phongtro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhienDangNhapResponse {
    private Long id;
    private String maPhien;
    private String thietBi;
    private String diaChiIp;
    private Boolean ghiNho;
    private LocalDateTime ngayTao;
    private LocalDateTime lanDungCuoi;
    private LocalDateTime ngayHetHan;
    private Boolean phienHienTai;
}
