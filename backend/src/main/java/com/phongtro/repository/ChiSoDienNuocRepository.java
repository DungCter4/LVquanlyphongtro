package com.phongtro.repository;

import com.phongtro.entity.ChiSoDienNuoc;
import com.phongtro.enums.LoaiDienNuoc;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChiSoDienNuocRepository extends JpaRepository<ChiSoDienNuoc, Long> {
    List<ChiSoDienNuoc> findByPhongId(Long phongId);
    List<ChiSoDienNuoc> findByPhongIdAndThangAndNam(Long phongId, Integer thang, Integer nam);
    Optional<ChiSoDienNuoc> findByPhongIdAndThangAndNamAndLoai(Long phongId, Integer thang, Integer nam, LoaiDienNuoc loai);
    boolean existsByPhongIdAndThangAndNamAndLoai(Long phongId, Integer thang, Integer nam, LoaiDienNuoc loai);
    Optional<ChiSoDienNuoc> findTopByPhongIdAndLoaiOrderByNamDescThangDesc(Long phongId, LoaiDienNuoc loai);
    List<ChiSoDienNuoc> findByPhongIdAndHoaDonIsNull(Long phongId);
    List<ChiSoDienNuoc> findByHoaDonId(Long hoaDonId);
}
