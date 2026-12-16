package com.phongtro.entity;

import com.phongtro.enums.LoaiDienNuoc;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "chi_so_dien_nuoc")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChiSoDienNuoc {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @Column(nullable = false)
    private Integer thang;

    @Column(nullable = false)
    private Integer nam;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private LoaiDienNuoc loai;

    @Column(name = "chi_so_cu", nullable = false, precision = 10, scale = 2)
    private BigDecimal chiSoCu;

    @Column(name = "chi_so_moi", nullable = false, precision = 10, scale = 2)
    private BigDecimal chiSoMoi;

    @Column(name = "so_tieu_thu", nullable = false, precision = 10, scale = 2)
    private BigDecimal soTieuThu;

    @Column(name = "don_gia", nullable = false, precision = 10, scale = 2)
    private BigDecimal donGia;

    @Column(name = "thanh_tien", nullable = false, precision = 15, scale = 2)
    private BigDecimal thanhTien;

    @Column(name = "nguoi_ghi", length = 100)
    private String nguoiGhi;

    @Column(name = "ngay_ghi")
    private LocalDate ngayGhi;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hoa_don_id")
    private HoaDon hoaDon;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
