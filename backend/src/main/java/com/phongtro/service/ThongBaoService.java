package com.phongtro.service;

import com.phongtro.dto.ContractChangeItem;
import com.phongtro.dto.ThongBaoResponse;
import com.phongtro.entity.DangKyThue;
import com.phongtro.entity.HoaDon;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.ThanhToan;

import java.util.Collection;
import java.util.List;

public interface ThongBaoService {
    List<ThongBaoResponse> getMyNotifications(String email);

    long countUnread(String email);

    void markAsRead(Long recipientRecordId, String email);

    void markAllAsRead(String email);

    void notifyContractChange(
            HopDong hopDong,
            String loai,
            String tieuDe,
            String tomTat,
            List<ContractChangeItem> changes,
            NguoiDung actor,
            Collection<NguoiThue> extraTenants
    );

    void notifyPaymentEventToTenants(
            HoaDon hoaDon,
            String loai,
            String tieuDe,
            String noiDung,
            NguoiDung actor
    );

    void notifyUpcomingPaymentToTenants(
            HopDong hopDong,
            String tieuDe,
            String noiDung
    );

    void notifyPaymentPendingToManagers(
            HoaDon hoaDon,
            ThanhToan thanhToan,
            NguoiDung sender
    );

    void notifyBookingCreatedToManagers(DangKyThue dangKy);

    void notifyBookingStatusToGuest(DangKyThue dangKy, String messageDetail, NguoiDung actor);

    void notifySystemAlertToManagers(String loai, String tieuDe, String noiDung);
}
