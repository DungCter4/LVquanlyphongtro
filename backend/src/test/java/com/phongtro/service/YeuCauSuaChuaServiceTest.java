package com.phongtro.service;

import com.phongtro.dto.CapNhatSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaResponse;
import com.phongtro.entity.*;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiSuaChua;
import com.phongtro.repository.*;
import com.phongtro.service.impl.YeuCauSuaChuaServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class YeuCauSuaChuaServiceTest {

    @Mock private YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    @Mock private PhongRepository phongRepository;
    @Mock private NguoiThueRepository nguoiThueRepository;
    @Mock private NguoiDungRepository nguoiDungRepository;
    @Mock private HopDongRepository hopDongRepository;
    @Mock private TaiSanPhongRepository taiSanPhongRepository;
    @Mock private TaiSanRepository taiSanRepository;

    @InjectMocks
    private YeuCauSuaChuaServiceImpl yeuCauSuaChuaService;

    @Test
    @DisplayName("create với TaiSanPhong có sẵn: tự động chuyển tinhTrang nội thất sang HONG và liên kết phiếu")
    void create_WithExistingTaiSanPhong_MarksAssetAsHONGAndLinksRequest() {
        Phong phong = Phong.builder().id(1L).maPhong("A101").build();
        NguoiThue nguoiGui = NguoiThue.builder().id(10L).hoTen("Nguyễn Dũng").soDienThoai("0901234567").build();
        TaiSan taiSan = TaiSan.builder().id(5L).tenTaiSan("Quạt trần").moTa("Quạt trần Mitsubishi").build();
        TaiSanPhong tsp = TaiSanPhong.builder()
                .id(50L).phong(phong).taiSan(taiSan).soLuong(1).tinhTrang("TOT").ghiChu("Quạt trần Mitsubishi").build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phong));
        when(nguoiThueRepository.findById(10L)).thenReturn(Optional.of(nguoiGui));
        when(taiSanPhongRepository.findById(50L)).thenReturn(Optional.of(tsp));
        when(yeuCauSuaChuaRepository.findByMaYeuCau(anyString())).thenReturn(Optional.empty());
        when(taiSanPhongRepository.save(any(TaiSanPhong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(yeuCauSuaChuaRepository.save(any(YeuCauSuaChua.class))).thenAnswer(inv -> {
            YeuCauSuaChua saved = inv.getArgument(0);
            saved.setId(100L);
            return saved;
        });

        YeuCauSuaChuaRequest request = YeuCauSuaChuaRequest.builder()
                .phongId(1L)
                .nguoiGuiId(10L)
                .taiSanPhongId(50L)
                .noiDung("[Quạt trần bị kêu] Quạt rung mạnh khi bật số 3")
                .build();

        YeuCauSuaChuaResponse response = yeuCauSuaChuaService.create(request);

        assertEquals("HONG", tsp.getTinhTrang());
        assertTrue(tsp.getGhiChu().contains("Quạt trần bị kêu"));
        assertEquals(50L, response.getTaiSanPhongId());
        assertEquals("Quạt trần", response.getTenThietBi());
        verify(taiSanPhongRepository).save(tsp);
    }

    @Test
    @DisplayName("create với nội thất dạng text chưa có trong tai_san_phong: tự tạo TaiSanPhong và chuyển sang HONG")
    void create_WithTextOnlyInteriorItem_CreatesTaiSanPhongAndMarksHONG() {
        Phong phong = Phong.builder().id(1L).maPhong("A101").noiThat("Bàn học, Tủ đồ").build();
        NguoiThue rep = NguoiThue.builder().id(10L).hoTen("Lê Văn A").soDienThoai("0909").build();
        HopDong hd = HopDong.builder().id(2L).phong(phong).nguoiDaiDien(rep).trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phong));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hd));
        when(yeuCauSuaChuaRepository.findByMaYeuCau(anyString())).thenReturn(Optional.empty());
        when(taiSanPhongRepository.findByPhongId(1L)).thenReturn(Collections.emptyList());
        when(taiSanRepository.findFirstByTenTaiSanIgnoreCase("Bàn học")).thenReturn(Optional.empty());
        when(taiSanRepository.save(any(TaiSan.class))).thenAnswer(inv -> {
            TaiSan ts = inv.getArgument(0);
            ts.setId(77L);
            return ts;
        });
        when(taiSanPhongRepository.save(any(TaiSanPhong.class))).thenAnswer(inv -> {
            TaiSanPhong tsp = inv.getArgument(0);
            tsp.setId(88L);
            return tsp;
        });
        when(yeuCauSuaChuaRepository.save(any(YeuCauSuaChua.class))).thenAnswer(inv -> {
            YeuCauSuaChua saved = inv.getArgument(0);
            saved.setId(101L);
            return saved;
        });

        YeuCauSuaChuaRequest request = YeuCauSuaChuaRequest.builder()
                .phongId(1L)
                .tenThietBi("Bàn học")
                .noiDung("Gãy chân bàn")
                .build();

        YeuCauSuaChuaResponse response = yeuCauSuaChuaService.create(request);

        assertEquals(88L, response.getTaiSanPhongId());
        assertEquals("Bàn học", response.getTenThietBi());
        verify(taiSanRepository).save(argThat(ts -> "Bàn học".equals(ts.getTenTaiSan())));
        verify(taiSanPhongRepository).save(argThat(tsp -> "HONG".equals(tsp.getTinhTrang()) && Integer.valueOf(1).equals(tsp.getSoLuong())));
    }

    @Test
    @DisplayName("create với Hư hại khác: không đụng tới tài sản phòng")
    void create_WithOtherDamage_DoesNotModifyAnyRoomAsset() {
        Phong phong = Phong.builder().id(1L).maPhong("A101").build();
        NguoiThue nguoiGui = NguoiThue.builder().id(10L).hoTen("Nguyễn Dũng").soDienThoai("0901234567").build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phong));
        when(nguoiThueRepository.findById(10L)).thenReturn(Optional.of(nguoiGui));
        when(yeuCauSuaChuaRepository.findByMaYeuCau(anyString())).thenReturn(Optional.empty());
        when(yeuCauSuaChuaRepository.save(any(YeuCauSuaChua.class))).thenAnswer(inv -> {
            YeuCauSuaChua saved = inv.getArgument(0);
            saved.setId(102L);
            return saved;
        });

        YeuCauSuaChuaRequest request = YeuCauSuaChuaRequest.builder()
                .phongId(1L)
                .nguoiGuiId(10L)
                .noiDung("[Nứt tường] Thấm nước góc trần")
                .build();

        YeuCauSuaChuaResponse response = yeuCauSuaChuaService.create(request);

        assertNull(response.getTaiSanPhongId());
        assertNull(response.getTenThietBi());
        verifyNoInteractions(taiSanPhongRepository, taiSanRepository);
    }

    @Test
    @DisplayName("capNhat sang DA_SUA khi không còn phiếu mở khác: tự khôi phục nội thất về TOT")
    void capNhat_ToDaSuaWhenNoOtherOpenRequest_RestoresAssetToTOT() {
        Phong phong = Phong.builder().id(1L).maPhong("A101").build();
        NguoiThue nguoiGui = NguoiThue.builder().id(10L).hoTen("Nguyễn Dũng").soDienThoai("0901234567").build();
        TaiSan taiSan = TaiSan.builder().id(5L).tenTaiSan("Quạt trần").moTa("Quạt trần Mitsubishi").build();
        TaiSanPhong tsp = TaiSanPhong.builder()
                .id(50L).phong(phong).taiSan(taiSan).soLuong(1).tinhTrang("HONG").ghiChu("Quạt rung").build();
        YeuCauSuaChua existing = YeuCauSuaChua.builder()
                .id(10L).maYeuCau("SC-2026-101").phong(phong).nguoiGui(nguoiGui)
                .taiSanPhong(tsp).tenThietBi("Quạt trần").noiDung("Quạt rung")
                .chiPhi(BigDecimal.ZERO).trangThai(TrangThaiSuaChua.DANG_XU_LY).build();

        when(yeuCauSuaChuaRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(yeuCauSuaChuaRepository.existsByTaiSanPhongIdAndIdNotAndTrangThaiNotIn(eq(50L), eq(10L), any()))
                .thenReturn(false);
        when(taiSanPhongRepository.save(any(TaiSanPhong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(yeuCauSuaChuaRepository.save(any(YeuCauSuaChua.class))).thenAnswer(inv -> inv.getArgument(0));

        CapNhatSuaChuaRequest updateReq = CapNhatSuaChuaRequest.builder()
                .trangThai(TrangThaiSuaChua.DA_SUA)
                .chiPhi(new BigDecimal("150000"))
                .build();

        YeuCauSuaChuaResponse response = yeuCauSuaChuaService.capNhat(10L, updateReq);

        assertEquals("TOT", tsp.getTinhTrang());
        assertEquals("Quạt trần Mitsubishi", tsp.getGhiChu());
        assertEquals(TrangThaiSuaChua.DA_SUA, response.getTrangThai());
        assertNotNull(response.getNgayHoanThanh());
        verify(taiSanPhongRepository).save(tsp);
    }

    @Test
    @DisplayName("capNhat sang DA_SUA nhưng còn phiếu bảo trì khác đang mở cho cùng thiết bị: vẫn giữ HONG")
    void capNhat_ToDaSuaWhenAnotherOpenRequestExists_KeepsAssetAsHONG() {
        Phong phong = Phong.builder().id(1L).maPhong("A101").build();
        NguoiThue nguoiGui = NguoiThue.builder().id(10L).hoTen("Nguyễn Dũng").soDienThoai("0901234567").build();
        TaiSan taiSan = TaiSan.builder().id(5L).tenTaiSan("Quạt trần").moTa("Quạt trần Mitsubishi").build();
        TaiSanPhong tsp = TaiSanPhong.builder()
                .id(50L).phong(phong).taiSan(taiSan).soLuong(1).tinhTrang("HONG").ghiChu("Đang sửa").build();
        YeuCauSuaChua existing = YeuCauSuaChua.builder()
                .id(10L).maYeuCau("SC-2026-101").phong(phong).nguoiGui(nguoiGui)
                .taiSanPhong(tsp).tenThietBi("Quạt trần").noiDung("Quạt rung")
                .chiPhi(BigDecimal.ZERO).trangThai(TrangThaiSuaChua.DANG_XU_LY).build();

        when(yeuCauSuaChuaRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(yeuCauSuaChuaRepository.existsByTaiSanPhongIdAndIdNotAndTrangThaiNotIn(eq(50L), eq(10L), any()))
                .thenReturn(true);
        when(yeuCauSuaChuaRepository.save(any(YeuCauSuaChua.class))).thenAnswer(inv -> inv.getArgument(0));

        CapNhatSuaChuaRequest updateReq = CapNhatSuaChuaRequest.builder()
                .trangThai(TrangThaiSuaChua.DA_DONG)
                .build();

        yeuCauSuaChuaService.capNhat(10L, updateReq);

        assertEquals("HONG", tsp.getTinhTrang());
        verify(taiSanPhongRepository, never()).save(any());
    }

    @Test
    @DisplayName("getAll & capNhat tự động gộp trạng thái cũ (DA_TIEP_NHAN, CHO_LINH_KIEN) về DANG_XU_LY")
    void getAllAndCapNhat_NormalizeLegacyStatusesToDangXuLy() {
        Phong phong = Phong.builder().id(1L).maPhong("A101").build();
        NguoiThue nguoiGui = NguoiThue.builder().id(10L).hoTen("Nguyễn Dũng").soDienThoai("0901234567").build();

        YeuCauSuaChua tiepNhan = YeuCauSuaChua.builder()
                .id(20L).maYeuCau("SC-2026-201").phong(phong).nguoiGui(nguoiGui)
                .noiDung("Hỏng khóa").chiPhi(BigDecimal.ZERO).trangThai(TrangThaiSuaChua.DA_TIEP_NHAN).build();
        YeuCauSuaChua choLinhKien = YeuCauSuaChua.builder()
                .id(21L).maYeuCau("SC-2026-202").phong(phong).nguoiGui(nguoiGui)
                .noiDung("Hỏng vòi").chiPhi(BigDecimal.ZERO).trangThai(TrangThaiSuaChua.CHO_LINH_KIEN).build();

        when(yeuCauSuaChuaRepository.findAll()).thenReturn(List.of(tiepNhan, choLinhKien));
        List<YeuCauSuaChuaResponse> filtered = yeuCauSuaChuaService.getAll(null, TrangThaiSuaChua.DANG_XU_LY);
        assertEquals(2, filtered.size());
        assertTrue(filtered.stream().allMatch(r -> r.getTrangThai() == TrangThaiSuaChua.DANG_XU_LY));

        when(yeuCauSuaChuaRepository.findById(20L)).thenReturn(Optional.of(tiepNhan));
        when(yeuCauSuaChuaRepository.save(any(YeuCauSuaChua.class))).thenAnswer(inv -> inv.getArgument(0));
        YeuCauSuaChuaResponse updated = yeuCauSuaChuaService.capNhat(
                20L,
                CapNhatSuaChuaRequest.builder().trangThai(TrangThaiSuaChua.CHO_LINH_KIEN).build());
        assertEquals(TrangThaiSuaChua.DANG_XU_LY, updated.getTrangThai());
        assertEquals(TrangThaiSuaChua.DANG_XU_LY, tiepNhan.getTrangThai());
    }

    @Test
    @DisplayName("capNhat bên chi trả KHACH_THUE hợp lệ và CHẶN đổi chi phí/bên chi trả sau khi đã cộng hóa đơn")
    void capNhat_BenChiTraAndLockAfterBilled() {
        Phong phong = Phong.builder().id(1L).maPhong("A101").build();
        NguoiThue nguoiGui = NguoiThue.builder().id(10L).hoTen("Nguyễn Dũng").soDienThoai("0901234567").build();
        HoaDon hd = HoaDon.builder().id(99L).maHoaDon("HD-202612-A101").build();
        YeuCauSuaChua yc = YeuCauSuaChua.builder()
                .id(30L).maYeuCau("SC-2026-305").phong(phong).nguoiGui(nguoiGui)
                .noiDung("Vỡ kính").chiPhi(BigDecimal.ZERO).benChiTra("CHU_TRO")
                .trangThai(TrangThaiSuaChua.DANG_XU_LY).build();

        when(yeuCauSuaChuaRepository.findById(30L)).thenReturn(Optional.of(yc));
        when(yeuCauSuaChuaRepository.save(any(YeuCauSuaChua.class))).thenAnswer(inv -> inv.getArgument(0));

        YeuCauSuaChuaResponse saved = yeuCauSuaChuaService.capNhat(
                30L,
                CapNhatSuaChuaRequest.builder()
                        .trangThai(TrangThaiSuaChua.DA_SUA)
                        .chiPhi(new BigDecimal("300000"))
                        .benChiTra("KHACH_THUE")
                        .build());
        assertEquals("KHACH_THUE", saved.getBenChiTra());
        assertEquals(0, new BigDecimal("300000").compareTo(saved.getChiPhi()));

        yc.setHoaDon(hd);
        com.phongtro.exception.BusinessException ex = assertThrows(
                com.phongtro.exception.BusinessException.class,
                () -> yeuCauSuaChuaService.capNhat(
                        30L,
                        CapNhatSuaChuaRequest.builder()
                                .trangThai(TrangThaiSuaChua.DA_SUA)
                                .chiPhi(new BigDecimal("100000"))
                                .benChiTra("KHACH_THUE")
                                .build()));
        assertTrue(ex.getMessage().contains("HD-202612-A101"));
    }
}
