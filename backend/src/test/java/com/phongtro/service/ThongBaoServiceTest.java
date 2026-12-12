package com.phongtro.service;

import com.phongtro.dto.ContractChangeItem;
import com.phongtro.entity.*;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.*;
import com.phongtro.service.impl.ThongBaoServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ThongBaoServiceTest {

    @Mock private ThongBaoRepository thongBaoRepository;
    @Mock private ThongBaoNguoiNhanRepository thongBaoNguoiNhanRepository;
    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private HopDongNguoiThueRepository hopDongNguoiThueRepository;
    @Mock private EmailService emailService;

    @InjectMocks
    private ThongBaoServiceImpl thongBaoService;

    @Test
    @DisplayName("notifyContractChange gửi đủ Web notification + Gmail cho cả Người đại diện và Người ở chung (chống trùng)")
    @SuppressWarnings("unchecked")
    void notifyContractChange_SendsWebAndEmailToAllResidentsDeduplicated() {
        NguoiDung admin = NguoiDung.builder().id(1L).hoTen("Quản trị viên").email("admin@phongtro.vn").build();
        NguoiDung accRep = NguoiDung.builder().id(4L).hoTen("Lê Văn Thuê A").email("thuea@gmail.com").build();
        NguoiDung accCo = NguoiDung.builder().id(5L).hoTen("Nguyễn Văn Ở Chung").email("ochung@gmail.com").build();

        NguoiThue rep = NguoiThue.builder()
                .id(10L).hoTen("Lê Văn Thuê A").email("thuea@gmail.com").nguoiDung(accRep).build();
        // Người ở chung chưa gắn nguoiDung trực tiếp nhưng có email trùng với tài khoản accCo
        NguoiThue coResident = NguoiThue.builder()
                .id(11L).hoTen("Nguyễn Văn Ở Chung").email("ochung@gmail.com").nguoiDung(null).build();

        Phong phong = Phong.builder().id(1L).maPhong("A101").build();
        HopDong hd = HopDong.builder().id(100L).maHopDong("HD-2026-001").phong(phong).nguoiDaiDien(rep).build();

        when(hopDongNguoiThueRepository.findByHopDongId(100L)).thenReturn(List.of(
                HopDongNguoiThue.builder().id(1L).hopDong(hd).nguoiThue(rep).laNguoiDaiDien(true).build(),
                HopDongNguoiThue.builder().id(2L).hopDong(hd).nguoiThue(coResident).laNguoiDaiDien(false).build()
        ));
        when(nguoiDungRepository.findByEmail("ochung@gmail.com")).thenReturn(Optional.of(accCo));
        when(thongBaoRepository.save(any(ThongBao.class))).thenAnswer(inv -> {
            ThongBao tb = inv.getArgument(0);
            tb.setId(99L);
            return tb;
        });

        List<ContractChangeItem> changes = List.of(
                new ContractChangeItem("Ngày đóng tiền hàng tháng", "Ngày 5 hàng tháng", "Ngày 10 hàng tháng")
        );

        thongBaoService.notifyContractChange(
                hd,
                "HOP_DONG_THAY_DOI",
                "Cập nhật hợp đồng HD-2026-001 - Phòng A101",
                "Ban quản lý vừa cập nhật điều khoản hợp đồng:",
                changes,
                admin,
                Collections.emptyList()
        );

        ArgumentCaptor<ThongBao> tbCaptor = ArgumentCaptor.forClass(ThongBao.class);
        verify(thongBaoRepository).save(tbCaptor.capture());
        assertTrue(tbCaptor.getValue().getNoiDung().contains("Ngày 5 hàng tháng → Ngày 10 hàng tháng"));
        assertTrue(tbCaptor.getValue().getNoiDung().contains("Quản trị viên"));

        ArgumentCaptor<List<ThongBaoNguoiNhan>> linksCaptor = ArgumentCaptor.forClass(List.class);
        verify(thongBaoNguoiNhanRepository).saveAll(linksCaptor.capture());
        assertEquals(2, linksCaptor.getValue().size());

        ArgumentCaptor<List<String>> emailCaptor = ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> htmlCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendHtmlEmailAsync(emailCaptor.capture(), contains("HD-2026-001"), htmlCaptor.capture());
        assertEquals(List.of("thuea@gmail.com", "ochung@gmail.com"), emailCaptor.getValue());
        assertTrue(htmlCaptor.getValue().contains("Ngày 5 hàng tháng"));
        assertTrue(htmlCaptor.getValue().contains("Ngày 10 hàng tháng"));
    }

    @Test
    @DisplayName("markAsRead chỉ cho phép chủ sở hữu đánh dấu đã đọc")
    void markAsRead_OwnershipEnforced() {
        NguoiDung user = NguoiDung.builder().id(4L).email("thuea@gmail.com").build();
        ThongBao tb = ThongBao.builder().id(10L).tieuDe("Test").noiDung("Body").build();
        ThongBaoNguoiNhan rec = ThongBaoNguoiNhan.builder().id(55L).thongBao(tb).nguoiNhan(user).daDoc(false).build();

        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(user));
        when(thongBaoNguoiNhanRepository.findByIdAndNguoiNhanId(55L, 4L)).thenReturn(Optional.of(rec));
        when(thongBaoNguoiNhanRepository.findByIdAndNguoiNhanId(99L, 4L)).thenReturn(Optional.empty());

        thongBaoService.markAsRead(55L, "thuea@gmail.com");
        assertTrue(Boolean.TRUE.equals(rec.getDaDoc()));
        assertNotNull(rec.getNgayDoc());
        verify(thongBaoNguoiNhanRepository).save(rec);

        assertThrows(ResourceNotFoundException.class, () -> thongBaoService.markAsRead(99L, "thuea@gmail.com"));
    }

    @Test
    @DisplayName("markAllAsRead đánh dấu tất cả thông báo chưa đọc thành đã đọc")
    void markAllAsRead_MarksAllUnread() {
        NguoiDung user = NguoiDung.builder().id(4L).email("thuea@gmail.com").build();
        ThongBaoNguoiNhan r1 = ThongBaoNguoiNhan.builder().id(1L).nguoiNhan(user).daDoc(false).build();
        ThongBaoNguoiNhan r2 = ThongBaoNguoiNhan.builder().id(2L).nguoiNhan(user).daDoc(false).build();

        when(nguoiDungRepository.findByEmail("thuea@gmail.com")).thenReturn(Optional.of(user));
        when(thongBaoNguoiNhanRepository.findByNguoiNhanIdAndDaDocFalse(4L)).thenReturn(List.of(r1, r2));

        thongBaoService.markAllAsRead("thuea@gmail.com");

        assertTrue(Boolean.TRUE.equals(r1.getDaDoc()));
        assertTrue(Boolean.TRUE.equals(r2.getDaDoc()));
        verify(thongBaoNguoiNhanRepository).saveAll(List.of(r1, r2));
    }
}
