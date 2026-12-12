package com.phongtro.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "tai_san")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaiSan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten_tai_san", nullable = false, length = 100)
    private String tenTaiSan;

    @Column(name = "mo_ta", columnDefinition = "TEXT")
    private String moTa;

    @Column(name = "gia_tri", precision = 15, scale = 2)
    private BigDecimal giaTri;

    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private Boolean trangThai = true;
}
