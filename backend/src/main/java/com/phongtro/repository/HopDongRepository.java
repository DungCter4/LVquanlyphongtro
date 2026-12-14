package com.phongtro.repository;

import com.phongtro.entity.HopDong;
import com.phongtro.enums.TrangThaiHopDong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface HopDongRepository extends JpaRepository<HopDong, Long> {
    Optional<HopDong> findByMaHopDong(String maHopDong);
    boolean existsByMaHopDongIgnoreCase(String maHopDong);
    List<HopDong> findByPhongId(Long phongId);
    List<HopDong> findByNguoiDaiDienId(Long nguoiDaiDienId);
    List<HopDong> findByTrangThai(TrangThaiHopDong trangThai);
    boolean existsByPhongIdAndTrangThaiIn(Long phongId, Collection<TrangThaiHopDong> trangThais);
    boolean existsByNguoiDaiDienIdAndTrangThaiIn(Long nguoiDaiDienId, Collection<TrangThaiHopDong> trangThais);
    boolean existsByNguoiDaiDienIdAndIdNotAndTrangThaiIn(Long nguoiDaiDienId, Long excludeId, Collection<TrangThaiHopDong> trangThais);
    Optional<HopDong> findFirstByPhongIdAndTrangThaiIn(Long phongId, Collection<TrangThaiHopDong> trangThais);
    Optional<HopDong> findFirstByNguoiDaiDienIdAndTrangThaiIn(Long nguoiDaiDienId, Collection<TrangThaiHopDong> trangThais);

    @Query("SELECT h FROM HopDong h LEFT JOIN FETCH h.nguoiDaiDien r LEFT JOIN FETCH r.nguoiDung WHERE h.phong.id IN :phongIds AND h.trangThai IN :trangThais")
    List<HopDong> findByPhongIdInAndTrangThaiIn(@Param("phongIds") Collection<Long> phongIds, @Param("trangThais") Collection<TrangThaiHopDong> trangThais);
}
