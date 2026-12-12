package com.phongtro.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "hop_dong_nguoi_thue",
    uniqueConstraints = @UniqueConstraint(name = "uk_hop_dong_nguoi_thue", columnNames = {"hop_dong_id", "nguoi_thue_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HopDongNguoiThue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hop_dong_id", nullable = false)
    private HopDong hopDong;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_thue_id", nullable = false)
    private NguoiThue nguoiThue;

    @Column(name = "la_nguoi_dai_dien", nullable = false)
    @Builder.Default
    private Boolean laNguoiDaiDien = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
