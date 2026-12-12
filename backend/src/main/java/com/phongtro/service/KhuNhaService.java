package com.phongtro.service;

import com.phongtro.dto.KhuNhaDTO;

import java.util.List;

public interface KhuNhaService {
    List<KhuNhaDTO> getAll();
    KhuNhaDTO getById(Long id);
    KhuNhaDTO create(KhuNhaDTO dto);
    KhuNhaDTO update(Long id, KhuNhaDTO dto);
    void delete(Long id);
}
