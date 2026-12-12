package com.phongtro.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "tai_san_phong")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaiSanPhong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "tai_san_id", nullable = false)
    private TaiSan taiSan;

    @Column(name = "so_luong", nullable = false)
    @Builder.Default
    private Integer soLuong = 1;

    @Column(name = "tinh_trang", nullable = false, length = 20)
    @Builder.Default
    private String tinhTrang = "TOT";

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;
}
