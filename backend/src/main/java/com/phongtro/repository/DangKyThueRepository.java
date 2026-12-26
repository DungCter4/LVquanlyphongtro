package com.phongtro.repository;

import com.phongtro.entity.DangKyThue;
import com.phongtro.enums.TrangThaiDangKy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DangKyThueRepository extends JpaRepository<DangKyThue, Long> {
    List<DangKyThue> findByPhongId(Long phongId);
    List<DangKyThue> findByNguoiThueId(Long nguoiThueId);
    Optional<DangKyThue> findFirstByPhongIdAndTrangThai(Long phongId, TrangThaiDangKy trangThai);
    List<DangKyThue> findAllByOrderByCreatedAtDescIdDesc();
    List<DangKyThue> findByTrangThaiOrderByCreatedAtDescIdDesc(TrangThaiDangKy trangThai);
    List<DangKyThue> findByTrangThai(TrangThaiDangKy trangThai);
    boolean existsByPhongIdAndTrangThai(Long phongId, TrangThaiDangKy trangThai);
    boolean existsByPhongIdAndTrangThaiAndIdNot(Long phongId, TrangThaiDangKy trangThai, Long excludeId);
    long countByTrangThai(TrangThaiDangKy trangThai);
}
