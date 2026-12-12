package com.phongtro.repository;

import com.phongtro.entity.ThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ThanhToanRepository extends JpaRepository<ThanhToan, Long> {
    List<ThanhToan> findByHoaDonIdOrderByNgayThanhToanDesc(Long hoaDonId);

    @Query("SELECT COALESCE(SUM(t.soTien), 0) FROM ThanhToan t WHERE t.hoaDon.id = :hoaDonId")
    BigDecimal sumSoTienByHoaDonId(@Param("hoaDonId") Long hoaDonId);

    boolean existsByHoaDonId(Long hoaDonId);
}
