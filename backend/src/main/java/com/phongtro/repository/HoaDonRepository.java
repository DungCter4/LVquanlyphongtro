package com.phongtro.repository;

import com.phongtro.entity.HoaDon;
import com.phongtro.enums.LoaiHoaDon;
import com.phongtro.enums.TrangThaiHoaDon;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface HoaDonRepository extends JpaRepository<HoaDon, Long> {
    @Override
    @EntityGraph(attributePaths = {"phong", "phong.khuNha", "hopDong", "hopDong.nguoiDaiDien"})
    List<HoaDon> findAll();

    Optional<HoaDon> findByMaHoaDon(String maHoaDon);
    boolean existsByHopDongIdAndThangAndNam(Long hopDongId, Integer thang, Integer nam);
    boolean existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
            Long hopDongId, Integer thang, Integer nam, LoaiHoaDon loaiHoaDon, TrangThaiHoaDon trangThai);
    boolean existsByHopDongId(Long hopDongId);
    boolean existsByPhongId(Long phongId);

    @EntityGraph(attributePaths = {"phong", "phong.khuNha", "hopDong", "hopDong.nguoiDaiDien"})
    List<HoaDon> findByPhongId(Long phongId);

    List<HoaDon> findByHopDongId(Long hopDongId);

    @EntityGraph(attributePaths = {"phong", "phong.khuNha", "hopDong", "hopDong.nguoiDaiDien"})
    List<HoaDon> findByTrangThai(TrangThaiHoaDon trangThai);

    List<HoaDon> findByTrangThaiIn(Collection<TrangThaiHoaDon> trangThais);
    List<HoaDon> findByHopDongIdAndTrangThaiIn(Long hopDongId, Collection<TrangThaiHoaDon> trangThais);

    @EntityGraph(attributePaths = {"phong", "phong.khuNha", "hopDong", "hopDong.nguoiDaiDien"})
    List<HoaDon> findByThangAndNam(Integer thang, Integer nam);
}
