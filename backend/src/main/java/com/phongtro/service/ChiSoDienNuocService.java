package com.phongtro.service;

import com.phongtro.dto.ChiSoDienNuocRequest;
import com.phongtro.dto.ChiSoDienNuocResponse;

import java.util.List;

public interface ChiSoDienNuocService {
    List<ChiSoDienNuocResponse> getAll(Long phongId, Integer thang, Integer nam);
    ChiSoDienNuocResponse create(ChiSoDienNuocRequest request);
    void delete(Long id);
}
