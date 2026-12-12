package com.phongtro.entity;

import com.phongtro.enums.TrangThaiHopDong;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "hop_dong")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HopDong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_hop_dong", nullable = false, unique = true, length = 20)
    private String maHopDong;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dai_dien_id", nullable = false)
    private NguoiThue nguoiDaiDien;

    @Column(name = "ngay_bat_dau", nullable = false)
    private LocalDate ngayBatDau;

    @Column(name = "ngay_ket_thuc", nullable = false)
    private LocalDate ngayKetThuc;

    @Column(name = "tien_thue", nullable = false, precision = 15, scale = 2)
    private BigDecimal tienThue;

    @Column(name = "tien_coc", nullable = false, precision = 15, scale = 2)
    private BigDecimal tienCoc;

    @Column(name = "chu_ky_thanh_toan")
    @Builder.Default
    private Integer chuKyThanhToan = 1;

    @Column(name = "ngay_thanh_toan_hang_thang")
    @Builder.Default
    private Integer ngayThanhToanHangThang = 5;

    @Column(name = "quy_dinh", columnDefinition = "TEXT")
    private String quyDinh;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private TrangThaiHopDong trangThai = TrangThaiHopDong.DANG_HIEU_LUC;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
