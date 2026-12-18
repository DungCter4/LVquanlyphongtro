package com.phongtro.repository;

import com.phongtro.entity.ThanhToan;
import com.phongtro.enums.TrangThaiThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ThanhToanRepository extends JpaRepository<ThanhToan, Long> {
    List<ThanhToan> findByHoaDonIdOrderByNgayThanhToanDesc(Long hoaDonId);

    List<ThanhToan> findByHoaDonIdInOrderByNgayThanhToanDesc(Collection<Long> hoaDonIds);

    @Query("SELECT COALESCE(SUM(t.soTien), 0) FROM ThanhToan t WHERE t.hoaDon.id = :hoaDonId AND (t.trangThai IS NULL OR t.trangThai = com.phongtro.enums.TrangThaiThanhToan.THANH_CONG)")
    BigDecimal sumSoTienByHoaDonId(@Param("hoaDonId") Long hoaDonId);

    @Query("SELECT COUNT(t) FROM ThanhToan t WHERE t.hoaDon.id = :hoaDonId AND (t.trangThai IS NULL OR t.trangThai = com.phongtro.enums.TrangThaiThanhToan.THANH_CONG)")
    long countConfirmedPaymentsByHoaDonId(@Param("hoaDonId") Long hoaDonId);

    @Query("SELECT COALESCE(SUM(t.soTien), 0) FROM ThanhToan t WHERE t.hoaDon.id = :hoaDonId AND t.trangThai = com.phongtro.enums.TrangThaiThanhToan.CHO_XAC_NHAN")
    BigDecimal sumPendingConfirmationByHoaDonId(@Param("hoaDonId") Long hoaDonId);

    boolean existsByHoaDonId(Long hoaDonId);

    Optional<ThanhToan> findByMaGiaoDich(String maGiaoDich);

    List<ThanhToan> findByTrangThaiOrderByCreatedAtDesc(TrangThaiThanhToan trangThai);

    long countByHoaDonIdAndTrangThai(Long hoaDonId, TrangThaiThanhToan trangThai);

    List<ThanhToan> findByHoaDonIdAndTrangThaiAndKenhThanhToan(
            Long hoaDonId, TrangThaiThanhToan trangThai, String kenhThanhToan);

    List<ThanhToan> findByTrangThaiAndKenhThanhToanAndNgayThanhToanBefore(
            TrangThaiThanhToan trangThai, String kenhThanhToan, LocalDateTime cutoff);
}
