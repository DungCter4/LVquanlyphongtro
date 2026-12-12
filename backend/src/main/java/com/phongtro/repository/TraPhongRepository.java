package com.phongtro.repository;

import com.phongtro.entity.TraPhong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TraPhongRepository extends JpaRepository<TraPhong, Long> {
    Optional<TraPhong> findByHopDongId(Long hopDongId);
    List<TraPhong> findByPhongId(Long phongId);
}
