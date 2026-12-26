package com.phongtro.entity;

import com.phongtro.enums.PhuongThucThanhToan;
import com.phongtro.enums.TrangThaiThanhToan;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "thanh_toan")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThanhToan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hoa_don_id", nullable = false)
    private HoaDon hoaDon;

    @Column(name = "so_tien", nullable = false, precision = 15, scale = 2)
    private BigDecimal soTien;

    @Column(name = "ngay_thanh_toan", nullable = false)
    @Builder.Default
    private LocalDateTime ngayThanhToan = LocalDateTime.now();

    @Enumerated(EnumType.STRING)
    @Column(name = "phuong_thuc", nullable = false)
    @Builder.Default
    private PhuongThucThanhToan phuongThuc = PhuongThucThanhToan.TIEN_MAT;

    @Column(name = "ngan_hang", length = 100)
    private String nganHang;

    @Column(name = "ma_giao_dich", length = 100)
    private String maGiaoDich;

    @Column(name = "nguoi_xac_nhan", length = 100)
    private String nguoiXacNhan;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", length = 30)
    @Builder.Default
    private TrangThaiThanhToan trangThai = TrangThaiThanhToan.THANH_CONG;

    @Column(name = "kenh_thanh_toan", length = 30)
    @Builder.Default
    private String kenhThanhToan = "TRUC_TIEP";

    @Column(name = "anh_bien_lai", length = 500)
    private String anhBienLai;

    @Column(name = "ly_do_tu_choi", columnDefinition = "TEXT")
    private String lyDoTuChoi;

    @Column(name = "ngay_duyet")
    private LocalDateTime ngayDuyet;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Version
    @Column(name = "version", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0")
    @Builder.Default
    private Long version = 0L;
}
