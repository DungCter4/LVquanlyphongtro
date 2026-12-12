package com.phongtro.repository;

import com.phongtro.entity.DichVuPhong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DichVuPhongRepository extends JpaRepository<DichVuPhong, Long> {
    List<DichVuPhong> findByPhongIdAndNgayKetThucIsNull(Long phongId);
    List<DichVuPhong> findByPhongId(Long phongId);
    boolean existsByDichVuId(Long dichVuId);
}
