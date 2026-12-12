package com.phongtro.repository;

import com.phongtro.entity.Phong;
import com.phongtro.enums.TrangThaiPhong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PhongRepository extends JpaRepository<Phong, Long> {
    Optional<Phong> findByMaPhong(String maPhong);
    boolean existsByMaPhongIgnoreCase(String maPhong);
    boolean existsByKhuNhaId(Long khuNhaId);
    List<Phong> findByKhuNhaId(Long khuNhaId);
    List<Phong> findByTrangThai(TrangThaiPhong trangThai);
    List<Phong> findByKhuNhaIdAndTrangThai(Long khuNhaId, TrangThaiPhong trangThai);
    long countByTrangThai(TrangThaiPhong trangThai);
}
