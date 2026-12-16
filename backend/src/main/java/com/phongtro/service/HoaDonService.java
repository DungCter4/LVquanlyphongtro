package com.phongtro.service;

import com.phongtro.dto.CapNhatDienNuocHoaDonRequest;
import com.phongtro.dto.CongNoTongHopResponse;
import com.phongtro.dto.HoaDonRequest;
import com.phongtro.dto.HoaDonResponse;
import com.phongtro.dto.ThanhToanRequest;
import com.phongtro.enums.TrangThaiHoaDon;

import java.util.List;

public interface HoaDonService {
    List<HoaDonResponse> getAll(Long phongId, TrangThaiHoaDon trangThai, Integer thang, Integer nam);
    HoaDonResponse getById(Long id);
    HoaDonResponse create(HoaDonRequest request);
    HoaDonResponse capNhatDienNuoc(Long hoaDonId, CapNhatDienNuocHoaDonRequest request, String actorEmail);
    HoaDonResponse thanhToan(Long hoaDonId, ThanhToanRequest request);
    HoaDonResponse huy(Long hoaDonId);
    String guiNhacNo(Long hoaDonId, String loiNhan, String senderEmail);
    CongNoTongHopResponse getCongNoTongHop();
    void syncOverdueInvoices();
}
