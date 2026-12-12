package com.phongtro.repository;

import com.phongtro.entity.HoaDon;
import com.phongtro.enums.TrangThaiHoaDon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface HoaDonRepository extends JpaRepository<HoaDon, Long> {
    Optional<HoaDon> findByMaHoaDon(String maHoaDon);
    boolean existsByHopDongIdAndThangAndNam(Long hopDongId, Integer thang, Integer nam);
    boolean existsByHopDongId(Long hopDongId);
    boolean existsByPhongId(Long phongId);
    List<HoaDon> findByPhongId(Long phongId);
    List<HoaDon> findByHopDongId(Long hopDongId);
    List<HoaDon> findByTrangThai(TrangThaiHoaDon trangThai);
    List<HoaDon> findByTrangThaiIn(Collection<TrangThaiHoaDon> trangThais);
    List<HoaDon> findByHopDongIdAndTrangThaiIn(Long hopDongId, Collection<TrangThaiHoaDon> trangThais);
    List<HoaDon> findByThangAndNam(Integer thang, Integer nam);
}
