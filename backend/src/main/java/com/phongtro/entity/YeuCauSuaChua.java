package com.phongtro.entity;

import com.phongtro.enums.TrangThaiSuaChua;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "yeu_cau_sua_chua")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class YeuCauSuaChua {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_yeu_cau", nullable = false, unique = true, length = 20)
    private String maYeuCau;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_gui_id", nullable = false)
    private NguoiThue nguoiGui;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tai_san_phong_id")
    private TaiSanPhong taiSanPhong;

    @Column(name = "ten_thiet_bi", length = 150)
    private String tenThietBi;

    @Column(name = "noi_dung", nullable = false, columnDefinition = "TEXT")
    private String noiDung;

    @Column(name = "hinh_anh", length = 500)
    private String hinhAnh;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nhan_vien_xu_ly_id")
    private NguoiDung nhanVienXuLy;

    @Column(name = "chi_phi", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal chiPhi = BigDecimal.ZERO;

    @Column(name = "ben_chi_tra", length = 20)
    @Builder.Default
    private String benChiTra = "CHU_TRO";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hoa_don_id")
    private HoaDon hoaDon;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private TrangThaiSuaChua trangThai = TrangThaiSuaChua.MOI_GUI;

    @Column(name = "ngay_gui", nullable = false)
    @Builder.Default
    private LocalDateTime ngayGui = LocalDateTime.now();

    @Column(name = "ngay_hoan_thanh")
    private LocalDateTime ngayHoanThanh;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
