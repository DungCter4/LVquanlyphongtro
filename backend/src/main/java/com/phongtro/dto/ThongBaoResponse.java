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
public class ThongBaoResponse {
    private Long id;
    private Long thongBaoId;
    private String tieuDe;
    private String noiDung;
    private String loai;
    private String tenNguoiGui;
    private LocalDateTime ngayGui;
    private Boolean daDoc;
    private LocalDateTime ngayDoc;
}
