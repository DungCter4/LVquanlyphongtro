package com.phongtro.repository;

import com.phongtro.entity.HinhAnhPhong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface HinhAnhPhongRepository extends JpaRepository<HinhAnhPhong, Long> {
    List<HinhAnhPhong> findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(Long phongId);
    List<HinhAnhPhong> findByPhongIdInOrderByLaAnhBiaDescThuTuAscIdAsc(Collection<Long> phongIds);
    long countByPhongId(Long phongId);
    void deleteByPhongId(Long phongId);
}
