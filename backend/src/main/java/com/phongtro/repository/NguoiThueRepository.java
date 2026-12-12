package com.phongtro.repository;

import com.phongtro.entity.NguoiThue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface NguoiThueRepository extends JpaRepository<NguoiThue, Long> {
    Optional<NguoiThue> findByCccd(String cccd);
    boolean existsByCccd(String cccd);
    Optional<NguoiThue> findByEmail(String email);
    Optional<NguoiThue> findBySoDienThoai(String soDienThoai);
    Optional<NguoiThue> findByNguoiDungId(Long nguoiDungId);
}
