package com.phongtro.repository;

import com.phongtro.entity.DichVuPhong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface DichVuPhongRepository extends JpaRepository<DichVuPhong, Long> {
    List<DichVuPhong> findByPhongIdAndNgayKetThucIsNull(Long phongId);
    List<DichVuPhong> findByPhongId(Long phongId);
    boolean existsByDichVuId(Long dichVuId);

    @Query("SELECT dvp FROM DichVuPhong dvp JOIN FETCH dvp.dichVu WHERE dvp.phong.id IN :phongIds AND dvp.ngayKetThuc IS NULL")
    List<DichVuPhong> findByPhongIdInAndNgayKetThucIsNull(@Param("phongIds") Collection<Long> phongIds);
}
