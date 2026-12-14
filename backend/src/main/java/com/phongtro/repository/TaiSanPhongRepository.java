package com.phongtro.repository;

import com.phongtro.entity.TaiSanPhong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface TaiSanPhongRepository extends JpaRepository<TaiSanPhong, Long> {
    List<TaiSanPhong> findByPhongId(Long phongId);

    @Query("SELECT tsp FROM TaiSanPhong tsp JOIN FETCH tsp.taiSan WHERE tsp.phong.id IN :phongIds")
    List<TaiSanPhong> findByPhongIdIn(@Param("phongIds") Collection<Long> phongIds);
}
