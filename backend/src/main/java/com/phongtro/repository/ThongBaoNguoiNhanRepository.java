package com.phongtro.repository;

import com.phongtro.entity.ThongBaoNguoiNhan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ThongBaoNguoiNhanRepository extends JpaRepository<ThongBaoNguoiNhan, Long> {

    @Query("SELECT t FROM ThongBaoNguoiNhan t JOIN FETCH t.thongBao tb LEFT JOIN FETCH tb.nguoiGui " +
           "WHERE t.nguoiNhan.id = :nguoiNhanId AND tb.trangThai = true " +
           "ORDER BY tb.ngayGui DESC, t.id DESC")
    List<ThongBaoNguoiNhan> findByNguoiNhanIdWithDetails(@Param("nguoiNhanId") Long nguoiNhanId);

    long countByNguoiNhanIdAndDaDocFalse(Long nguoiNhanId);

    Optional<ThongBaoNguoiNhan> findByIdAndNguoiNhanId(Long id, Long nguoiNhanId);

    List<ThongBaoNguoiNhan> findByNguoiNhanIdAndDaDocFalse(Long nguoiNhanId);
}
