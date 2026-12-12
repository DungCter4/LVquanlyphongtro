package com.phongtro.repository;

import com.phongtro.entity.DichVu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DichVuRepository extends JpaRepository<DichVu, Long> {
    List<DichVu> findByTrangThai(Boolean trangThai);
    boolean existsByTenDichVuIgnoreCase(String tenDichVu);
}
