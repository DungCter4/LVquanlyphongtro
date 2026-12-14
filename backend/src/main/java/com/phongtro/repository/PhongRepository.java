package com.phongtro.repository;

import com.phongtro.entity.Phong;
import com.phongtro.enums.TrangThaiPhong;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PhongRepository extends JpaRepository<Phong, Long> {
    @Override
    @EntityGraph(attributePaths = {"khuNha"})
    List<Phong> findAll();

    Optional<Phong> findByMaPhong(String maPhong);
    boolean existsByMaPhongIgnoreCase(String maPhong);
    boolean existsByKhuNhaId(Long khuNhaId);

    @EntityGraph(attributePaths = {"khuNha"})
    List<Phong> findByKhuNhaId(Long khuNhaId);

    @EntityGraph(attributePaths = {"khuNha"})
    List<Phong> findByTrangThai(TrangThaiPhong trangThai);

    @EntityGraph(attributePaths = {"khuNha"})
    List<Phong> findByKhuNhaIdAndTrangThai(Long khuNhaId, TrangThaiPhong trangThai);

    long countByTrangThai(TrangThaiPhong trangThai);
}
