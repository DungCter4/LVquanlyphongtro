package com.phongtro.repository;

import com.phongtro.entity.NguoiDung;
import com.phongtro.enums.VaiTro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface NguoiDungRepository extends JpaRepository<NguoiDung, Long> {
    Optional<NguoiDung> findByEmail(String email);
    Boolean existsByEmail(String email);
    List<NguoiDung> findByVaiTro(VaiTro vaiTro);
    List<NguoiDung> findByVaiTroInAndTrangThaiTrue(Collection<VaiTro> vaiTros);
}
