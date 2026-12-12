package com.phongtro.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "chi_tiet_hoa_don")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChiTietHoaDon {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hoa_don_id", nullable = false)
    private HoaDon hoaDon;

    @Column(nullable = false, length = 50)
    private String loai;

    @Column(name = "mo_ta", length = 200)
    private String moTa;

    @Column(name = "so_luong", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal soLuong = BigDecimal.ONE;

    @Column(name = "don_gia", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal donGia = BigDecimal.ZERO;

    @Column(name = "thanh_tien", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal thanhTien = BigDecimal.ZERO;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
