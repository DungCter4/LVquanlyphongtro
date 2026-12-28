package com.phongtro.repository;

import com.phongtro.entity.YeuCauSuaChua;
import com.phongtro.enums.TrangThaiSuaChua;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface YeuCauSuaChuaRepository extends JpaRepository<YeuCauSuaChua, Long> {
    Optional<YeuCauSuaChua> findByMaYeuCau(String maYeuCau);
    List<YeuCauSuaChua> findByPhongId(Long phongId);
    List<YeuCauSuaChua> findByNguoiGuiId(Long nguoiGuiId);
    List<YeuCauSuaChua> findByTrangThai(TrangThaiSuaChua trangThai);
    long countByTrangThaiNotIn(Collection<TrangThaiSuaChua> trangThais);
    boolean existsByTaiSanPhongIdAndIdNotAndTrangThaiNotIn(Long taiSanPhongId, Long id, Collection<TrangThaiSuaChua> trangThais);
    List<YeuCauSuaChua> findByPhongIdAndBenChiTraAndTrangThaiAndHoaDonIsNull(Long phongId, String benChiTra, TrangThaiSuaChua trangThai);
    List<YeuCauSuaChua> findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(Long phongId, String benChiTra, Collection<TrangThaiSuaChua> trangThais);
    List<YeuCauSuaChua> findByHoaDonId(Long hoaDonId);
}
