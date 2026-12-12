package com.phongtro.repository;

import com.phongtro.entity.TaiSanPhong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaiSanPhongRepository extends JpaRepository<TaiSanPhong, Long> {
    List<TaiSanPhong> findByPhongId(Long phongId);
}
