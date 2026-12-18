package com.phongtro.service;

import com.phongtro.dto.DangKyThueResponse;
import com.phongtro.dto.DangKyThueUpdateStatusRequest;
import com.phongtro.dto.ExtendBookingDepositRequest;
import com.phongtro.dto.PublicDangKyThueRequest;
import com.phongtro.enums.TrangThaiDangKy;

import java.util.List;

public interface DangKyThueService {
    DangKyThueResponse createPublicBooking(PublicDangKyThueRequest request, String authenticatedEmail);
    List<DangKyThueResponse> getAll(TrangThaiDangKy trangThai, Long phongId);
    DangKyThueResponse updateStatus(Long id, DangKyThueUpdateStatusRequest request, String actorEmail);
    DangKyThueResponse extendDeposit(Long id, ExtendBookingDepositRequest request, String actorEmail);
    void delete(Long id);
}
