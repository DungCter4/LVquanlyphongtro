package com.phongtro.entity;

import com.phongtro.enums.LoaiHoaDon;
import com.phongtro.enums.TrangThaiHoaDon;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "hoa_don",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_hoa_don_hieu_luc",
        columnNames = {"hop_dong_id", "thang", "nam", "loai_hoa_don", "con_hieu_luc"}
    )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HoaDon {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_hoa_don", nullable = false, unique = true, length = 30)
    private String maHoaDon;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hop_dong_id", nullable = false)
    private HopDong hopDong;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @Column(nullable = false)
    private Integer thang;

    @Column(nullable = false)
    private Integer nam;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_hoa_don", nullable = false, length = 20)
    @Builder.Default
    private LoaiHoaDon loaiHoaDon = LoaiHoaDon.DINH_KY;

    /** 1 = hóa đơn còn hiệu lực, NULL = đã hủy (DA_HUY). Dùng trong UNIQUE KEY để vẫn chặn trùng hóa đơn hiệu lực nhưng cho phép hủy và lập lại nhiều lần. */
    @Column(name = "con_hieu_luc")
    @Builder.Default
    private Integer conHieuLuc = 1;

    @Column(name = "tien_phong", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tienPhong = BigDecimal.ZERO;

    @Column(name = "tien_dien", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tienDien = BigDecimal.ZERO;

    @Column(name = "tien_nuoc", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tienNuoc = BigDecimal.ZERO;

    @Column(name = "tien_dich_vu", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tienDichVu = BigDecimal.ZERO;

    @Column(name = "tong_tien", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tongTien = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private TrangThaiHoaDon trangThai = TrangThaiHoaDon.CHUA_THANH_TOAN;

    @Column(name = "han_thanh_toan")
    private LocalDate hanThanhToan;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;

    @OneToMany(mappedBy = "hoaDon", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ChiTietHoaDon> chiTietList = new ArrayList<>();

    @OneToMany(mappedBy = "hoaDon", cascade = CascadeType.ALL)
    @Builder.Default
    private List<ThanhToan> thanhToanList = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void syncLifecycleFields() {
        if (this.loaiHoaDon == null) {
            this.loaiHoaDon = LoaiHoaDon.DINH_KY;
        }
        this.conHieuLuc = (this.trangThai == TrangThaiHoaDon.DA_HUY) ? null : 1;
    }
}
