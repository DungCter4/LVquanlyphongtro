package com.phongtro.service;

import com.phongtro.dto.ContractChangeItem;
import com.phongtro.dto.ThongBaoResponse;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;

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
}
