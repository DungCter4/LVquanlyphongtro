package com.phongtro.service;

import com.phongtro.dto.CapNhatSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaResponse;
import com.phongtro.enums.TrangThaiSuaChua;

import java.util.List;

public interface YeuCauSuaChuaService {
    List<YeuCauSuaChuaResponse> getAll(Long phongId, TrangThaiSuaChua trangThai);
    YeuCauSuaChuaResponse getById(Long id);
    YeuCauSuaChuaResponse create(YeuCauSuaChuaRequest request);
    YeuCauSuaChuaResponse capNhat(Long id, CapNhatSuaChuaRequest request);
    void delete(Long id);
}
