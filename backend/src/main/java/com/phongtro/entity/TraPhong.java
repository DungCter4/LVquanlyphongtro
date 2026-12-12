package com.phongtro.entity;

import com.phongtro.enums.TrangThaiTraPhong;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "tra_phong")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TraPhong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hop_dong_id", nullable = false)
    private HopDong hopDong;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @Column(name = "ngay_yeu_cau", nullable = false)
    private LocalDate ngayYeuCau;

    @Column(name = "ngay_tra_phong")
    private LocalDate ngayTraPhong;

    @Column(name = "tien_coc_hoan_tra", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tienCocHoanTra = BigDecimal.ZERO;

    @Column(name = "cong_no", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal congNo = BigDecimal.ZERO;

    @Column(name = "tien_boi_thuong", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tienBoiThuong = BigDecimal.ZERO;

    @Column(name = "tong_tien_con_lai", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tongTienConLai = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private TrangThaiTraPhong trangThai = TrangThaiTraPhong.CHO_XU_LY;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
