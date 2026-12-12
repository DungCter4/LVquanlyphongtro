package com.phongtro.repository;

import com.phongtro.entity.KhuNha;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface KhuNhaRepository extends JpaRepository<KhuNha, Long> {
    List<KhuNha> findByTrangThaiTrue();
}
