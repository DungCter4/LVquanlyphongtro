package com.phongtro.repository;

import com.phongtro.entity.PhienDangNhap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PhienDangNhapRepository extends JpaRepository<PhienDangNhap, Long> {

    Optional<PhienDangNhap> findByRefreshTokenHash(String refreshTokenHash);

    Optional<PhienDangNhap> findByMaPhien(String maPhien);

    List<PhienDangNhap> findByNguoiDungIdAndDaThuHoiFalseOrderByLanDungCuoiDesc(Long nguoiDungId);

    List<PhienDangNhap> findByNguoiDungIdAndDaThuHoiFalse(Long nguoiDungId);

    void deleteByNguoiDungId(Long nguoiDungId);
}
