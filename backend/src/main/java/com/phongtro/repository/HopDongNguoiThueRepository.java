package com.phongtro.repository;

import com.phongtro.entity.HopDongNguoiThue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface HopDongNguoiThueRepository extends JpaRepository<HopDongNguoiThue, Long> {
    List<HopDongNguoiThue> findByHopDongId(Long hopDongId);
    List<HopDongNguoiThue> findByNguoiThueId(Long nguoiThueId);
    boolean existsByHopDongIdAndNguoiThueId(Long hopDongId, Long nguoiThueId);

    @Query("SELECT m FROM HopDongNguoiThue m JOIN FETCH m.nguoiThue nt LEFT JOIN FETCH nt.nguoiDung WHERE m.hopDong.id IN :hopDongIds")
    List<HopDongNguoiThue> findByHopDongIdIn(@Param("hopDongIds") Collection<Long> hopDongIds);
}
