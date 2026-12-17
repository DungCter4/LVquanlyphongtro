package com.phongtro.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "phien_dang_nhap")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhienDangNhap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_phien", nullable = false, unique = true, length = 64)
    private String maPhien;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id", nullable = false)
    private NguoiDung nguoiDung;

    @Column(name = "refresh_token_hash", nullable = false, unique = true, length = 128)
    private String refreshTokenHash;

    @Column(name = "thiet_bi", length = 255)
    private String thietBi;

    @Column(name = "dia_chi_ip", length = 64)
    private String diaChiIp;

    @Column(name = "ghi_nho", nullable = false)
    @Builder.Default
    private Boolean ghiNho = false;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao;

    @Column(name = "lan_dung_cuoi", nullable = false)
    private LocalDateTime lanDungCuoi;

    @Column(name = "ngay_het_han", nullable = false)
    private LocalDateTime ngayHetHan;

    @Column(name = "da_thu_hoi", nullable = false)
    @Builder.Default
    private Boolean daThuHoi = false;

    @Column(name = "ngay_thu_hoi")
    private LocalDateTime ngayThuHoi;
}
