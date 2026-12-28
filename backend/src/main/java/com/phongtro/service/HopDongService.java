package com.phongtro.service;

import com.phongtro.dto.*;
import com.phongtro.enums.TrangThaiHopDong;

import java.time.LocalDate;
import java.util.List;

public interface HopDongService {
    List<HopDongResponse> getAll(TrangThaiHopDong trangThai, Long phongId);
    HopDongResponse getById(Long id);
    HopDongResponse create(HopDongRequest request);
    HopDongResponse update(Long id, UpdateHopDongRequest request);
    ThanhLyPreviewResponse previewThanhLy(Long id);
    ThanhLyPreviewResponse previewThanhLy(Long id, LocalDate ngayTraPhong);
    ThanhLyHopDongResponse thanhLy(Long id, ThanhLyHopDongRequest request);
    HopDongResponse huy(Long id, String lyDo);
    HopDongResponse giaHan(Long id, GiaHanHopDongRequest request);
    HopDongResponse updateThanhVien(Long id, UpdateThanhVienHopDongRequest request);
    void delete(Long id);
    void syncContractStatuses();
}
