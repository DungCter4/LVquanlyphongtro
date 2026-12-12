package com.phongtro.service;

import com.phongtro.dto.DichVuDTO;
import com.phongtro.dto.DichVuPhongRequest;

import java.util.List;

public interface DichVuService {
    List<DichVuDTO> getAll();
    DichVuDTO getById(Long id);
    DichVuDTO create(DichVuDTO dto);
    DichVuDTO update(Long id, DichVuDTO dto);
    void delete(Long id);
    void dangKyDichVuChoPhong(DichVuPhongRequest request);
    void capNhatSoLuongDichVuPhong(Long dichVuPhongId, Integer soLuong);
    void huyDichVuPhong(Long dichVuPhongId);
}
