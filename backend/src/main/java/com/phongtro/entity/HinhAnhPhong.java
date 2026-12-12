package com.phongtro.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "hinh_anh_phong")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HinhAnhPhong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phong_id", nullable = false)
    private Phong phong;

    @Column(name = "url", nullable = false, length = 1000)
    private String url;

    @Column(name = "mo_ta", length = 255)
    private String moTa;

    @Column(name = "la_anh_bia", nullable = false)
    @Builder.Default
    private Boolean laAnhBia = false;

    @Column(name = "thu_tu", nullable = false)
    @Builder.Default
    private Integer thuTu = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
