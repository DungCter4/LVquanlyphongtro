package com.phongtro.entity;

import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.XuLyCoc;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "dang_ky_thue")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DangKyThue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_thue_id", nullable = false)
    private NguoiThue nguoiThue;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @Column(name = "ngay_dang_ky", nullable = false)
    private LocalDate ngayDangKy;

    @Column(name = "ngay_du_kien_nhan")
    private LocalDate ngayDuKienNhan;

    @Column(name = "tien_coc", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal tienCoc = BigDecimal.ZERO;

    @Column(name = "ngay_dat_coc")
    private LocalDate ngayDatCoc;

    @Column(name = "han_giu_coc")
    private LocalDate hanGiuCoc;

    @Enumerated(EnumType.STRING)
    @Column(name = "xu_ly_coc", length = 30)
    @Builder.Default
    private XuLyCoc xuLyCoc = XuLyCoc.CHUA_XU_LY;

    @Column(name = "so_tien_hoan_coc", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal soTienHoanCoc = BigDecimal.ZERO;

    @Column(name = "so_tien_mat_coc", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal soTienMatCoc = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false)
    @Builder.Default
    private TrangThaiDangKy trangThai = TrangThaiDangKy.CHO_XAC_NHAN;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;

    @Column(name = "ho_ten_khach", length = 100)
    private String hoTenKhach;

    @Column(name = "so_dien_thoai_khach", length = 20)
    private String soDienThoaiKhach;

    @Column(name = "email_khach", length = 100)
    private String emailKhach;

    @Column(name = "so_nguoi_o")
    private Integer soNguoiO;

    @Column(name = "ly_do_huy", columnDefinition = "TEXT")
    private String lyDoHuy;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
