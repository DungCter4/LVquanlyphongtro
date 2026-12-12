package com.phongtro.repository;

import com.phongtro.entity.HopDongNguoiThue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HopDongNguoiThueRepository extends JpaRepository<HopDongNguoiThue, Long> {
    List<HopDongNguoiThue> findByHopDongId(Long hopDongId);
    List<HopDongNguoiThue> findByNguoiThueId(Long nguoiThueId);
    boolean existsByHopDongIdAndNguoiThueId(Long hopDongId, Long nguoiThueId);
}
