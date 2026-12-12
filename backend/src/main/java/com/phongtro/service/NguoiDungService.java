package com.phongtro.service;

import com.phongtro.dto.CreateNguoiDungRequest;
import com.phongtro.dto.NguoiDungResponse;
import com.phongtro.dto.ResetPasswordRequest;
import com.phongtro.dto.UpdateNguoiDungRequest;
import com.phongtro.enums.VaiTro;

import java.util.List;

public interface NguoiDungService {
    List<NguoiDungResponse> getAll(VaiTro filterRole, String callerEmail, VaiTro callerRole);
    NguoiDungResponse create(CreateNguoiDungRequest request, String callerEmail, VaiTro callerRole);
    NguoiDungResponse update(Long id, UpdateNguoiDungRequest request, String callerEmail, VaiTro callerRole);
    NguoiDungResponse toggleTrangThai(Long id, String callerEmail, VaiTro callerRole);
    void resetPassword(Long id, ResetPasswordRequest request, String callerEmail, VaiTro callerRole);
    void delete(Long id, String callerEmail, VaiTro callerRole);
}
