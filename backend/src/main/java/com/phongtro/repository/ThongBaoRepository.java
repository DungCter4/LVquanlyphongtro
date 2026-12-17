package com.phongtro.repository;

import com.phongtro.entity.ThongBao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface ThongBaoRepository extends JpaRepository<ThongBao, Long> {
    boolean existsByLoaiAndTieuDeContainingAndNgayGuiAfter(String loai, String keyword, LocalDateTime after);

    boolean existsByLoaiAndTieuDeContaining(String loai, String keyword);
}
