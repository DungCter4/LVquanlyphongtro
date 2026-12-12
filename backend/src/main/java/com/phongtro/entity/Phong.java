package com.phongtro.entity;

import com.phongtro.enums.TrangThaiPhong;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "phong")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Phong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "khu_nha_id", nullable = false)
    private KhuNha khuNha;

    @Column(name = "ma_phong", nullable = false, unique = true, length = 20)
    private String maPhong;

    @Column(name = "ten_phong", length = 100)
    private String tenPhong;

    @Column
    private Integer tang;

    @Column(name = "dien_tich", precision = 10, scale = 2)
    private BigDecimal dienTich;

    @Column(name = "gia_thue", nullable = false, precision = 15, scale = 2)
    private BigDecimal giaThue;

    @Column(name = "so_nguoi_toi_da")
    @Builder.Default
    private Integer soNguoiToiDa = 4;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private TrangThaiPhong trangThai = TrangThaiPhong.TRONG;

    @Column(name = "mo_ta", columnDefinition = "TEXT")
    private String moTa;

    @Column(name = "noi_that", columnDefinition = "TEXT")
    private String noiThat;

    @Column(name = "hinh_anh", length = 500)
    private String hinhAnh;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
