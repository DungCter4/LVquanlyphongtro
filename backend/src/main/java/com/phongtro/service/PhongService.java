package com.phongtro.service;

import com.phongtro.dto.AddHinhAnhRequest;
import com.phongtro.dto.PhongRequest;
import com.phongtro.dto.PhongResponse;
import com.phongtro.enums.TrangThaiPhong;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface PhongService {
    List<PhongResponse> getAll(Long khuNhaId, TrangThaiPhong trangThai);
    List<PhongResponse> getPublicRooms(Long khuNhaId, TrangThaiPhong trangThai);
    List<PhongResponse> getAvailableRoomsForContract();
    PhongResponse getById(Long id);
    PhongResponse create(PhongRequest request);
    PhongResponse update(Long id, PhongRequest request);
    PhongResponse updateStatus(Long id, TrangThaiPhong trangThai);
    void delete(Long id);

    // Quản lý nhiều hình ảnh từng phòng (ADMIN & QUAN_LY)
    PhongResponse addImageUrl(Long phongId, AddHinhAnhRequest request);
    PhongResponse uploadImages(Long phongId, List<MultipartFile> files, String moTa);
    PhongResponse setCoverImage(Long phongId, Long imageId);
    PhongResponse deleteImage(Long phongId, Long imageId);
}
