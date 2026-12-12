package com.phongtro.repository;

import com.phongtro.entity.TaiSan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TaiSanRepository extends JpaRepository<TaiSan, Long> {
    Optional<TaiSan> findFirstByTenTaiSanIgnoreCase(String tenTaiSan);
}
