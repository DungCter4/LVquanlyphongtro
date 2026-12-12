package com.phongtro.service;

import com.phongtro.dto.ChiSoDienNuocRequest;
import com.phongtro.dto.ChiSoDienNuocResponse;
import com.phongtro.entity.ChiSoDienNuoc;
import com.phongtro.entity.Phong;
import com.phongtro.enums.LoaiDienNuoc;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.ChiSoDienNuocRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.service.impl.ChiSoDienNuocServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChiSoDienNuocServiceTest {

    @Mock private ChiSoDienNuocRepository chiSoDienNuocRepository;
    @Mock private PhongRepository phongRepository;

    @InjectMocks
    private ChiSoDienNuocServiceImpl chiSoDienNuocService;

    private Phong phongA101;

    @BeforeEach
    void setUp() {
        phongA101 = Phong.builder().id(1L).maPhong("A101").build();
    }

    @Test
    @DisplayName("Ghi chỉ số hợp lệ (chiSoMoi >= chiSoCu) -> Tự tính đúng tiêu thụ và thành tiền")
    void createChiSo_ValidReadings_ComputesConsumptionAndAmount() {
        ChiSoDienNuocRequest req = ChiSoDienNuocRequest.builder()
                .phongId(1L).thang(12).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(1335))
                .chiSoMoi(BigDecimal.valueOf(1435))
                .donGia(BigDecimal.valueOf(3500))
                .build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(chiSoDienNuocRepository.existsByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.DIEN)).thenReturn(false);
        when(chiSoDienNuocRepository.findTopByPhongIdAndLoaiOrderByNamDescThangDesc(1L, LoaiDienNuoc.DIEN))
                .thenReturn(Optional.empty());
        when(chiSoDienNuocRepository.save(any(ChiSoDienNuoc.class))).thenAnswer(inv -> {
            ChiSoDienNuoc e = inv.getArgument(0);
            e.setId(10L);
            return e;
        });

        ChiSoDienNuocResponse res = chiSoDienNuocService.create(req);

        assertEquals(0, BigDecimal.valueOf(100).compareTo(res.getSoTieuThu()));
        assertEquals(0, BigDecimal.valueOf(350000).compareTo(res.getThanhTien()));
    }

    @Test
    @DisplayName("CHẶN lưu khi chỉ số mới NHỎ HƠN chỉ số cũ (Business Rule cốt lõi)")
    void createChiSo_NewLessThanOld_ThrowsBusinessException() {
        ChiSoDienNuocRequest req = ChiSoDienNuocRequest.builder()
                .phongId(1L).thang(12).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(1335))
                .chiSoMoi(BigDecimal.valueOf(1300)) // Nhỏ hơn chỉ số cũ!
                .donGia(BigDecimal.valueOf(3500))
                .build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));

        BusinessException ex = assertThrows(BusinessException.class, () -> chiSoDienNuocService.create(req));
        assertTrue(ex.getMessage().contains("KHÔNG ĐƯỢC nhỏ hơn chỉ số cũ"));
        verify(chiSoDienNuocRepository, never()).save(any());
    }

    @Test
    @DisplayName("CHẶN lưu khi chỉ số cũ kỳ này tụt lùi so với chỉ số mới kỳ trước")
    void createChiSo_OldLessThanPreviousMonthNew_ThrowsBusinessException() {
        ChiSoDienNuoc prevReading = ChiSoDienNuoc.builder()
                .id(1L).phong(phongA101).thang(11).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(1250)).chiSoMoi(BigDecimal.valueOf(1335)).build();

        ChiSoDienNuocRequest req = ChiSoDienNuocRequest.builder()
                .phongId(1L).thang(12).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(1300)) // Tụt lùi so với 1335 tháng 11!
                .chiSoMoi(BigDecimal.valueOf(1400))
                .donGia(BigDecimal.valueOf(3500))
                .build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(chiSoDienNuocRepository.existsByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.DIEN)).thenReturn(false);
        when(chiSoDienNuocRepository.findTopByPhongIdAndLoaiOrderByNamDescThangDesc(1L, LoaiDienNuoc.DIEN))
                .thenReturn(Optional.of(prevReading));

        BusinessException ex = assertThrows(BusinessException.class, () -> chiSoDienNuocService.create(req));
        assertTrue(ex.getMessage().contains("kỳ trước"));
        verify(chiSoDienNuocRepository, never()).save(any());
    }

    @Test
    @DisplayName("CHẶN lưu khi cố tình sửa chỉ số cũ KHÁC (lớn hơn) chỉ số mới kỳ trước")
    void createChiSo_OldGreaterThanPreviousMonthNew_ThrowsBusinessException() {
        ChiSoDienNuoc prevReading = ChiSoDienNuoc.builder()
                .id(1L).phong(phongA101).thang(11).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(1250)).chiSoMoi(BigDecimal.valueOf(1335)).build();

        ChiSoDienNuocRequest req = ChiSoDienNuocRequest.builder()
                .phongId(1L).thang(12).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(1360)) // Cố sửa lớn hơn 1335 kỳ trước -> phải chặn!
                .chiSoMoi(BigDecimal.valueOf(1400))
                .donGia(BigDecimal.valueOf(3500))
                .build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(chiSoDienNuocRepository.existsByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.DIEN)).thenReturn(false);
        when(chiSoDienNuocRepository.findTopByPhongIdAndLoaiOrderByNamDescThangDesc(1L, LoaiDienNuoc.DIEN))
                .thenReturn(Optional.of(prevReading));

        BusinessException ex = assertThrows(BusinessException.class, () -> chiSoDienNuocService.create(req));
        assertTrue(ex.getMessage().contains("kỳ trước"));
        verify(chiSoDienNuocRepository, never()).save(any());
    }
}
