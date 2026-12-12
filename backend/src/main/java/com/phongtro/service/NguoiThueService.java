package com.phongtro.service;

import com.phongtro.dto.NguoiThueRequest;
import com.phongtro.dto.NguoiThueResponse;

import java.util.List;

public interface NguoiThueService {
    List<NguoiThueResponse> getAll();
    NguoiThueResponse getById(Long id);
    NguoiThueResponse create(NguoiThueRequest request);
    NguoiThueResponse update(Long id, NguoiThueRequest request);
    void delete(Long id);
}
