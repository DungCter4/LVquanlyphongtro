package com.phongtro.service;

import com.phongtro.dto.CapNhatDienNuocHoaDonRequest;
import com.phongtro.dto.HoaDonRequest;
import com.phongtro.dto.HoaDonResponse;
import com.phongtro.dto.ThanhToanRequest;
import com.phongtro.entity.*;
import com.phongtro.enums.DonViTinh;
import com.phongtro.enums.LoaiDienNuoc;
import com.phongtro.enums.LoaiHoaDon;
import com.phongtro.enums.PhuongThucThanhToan;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiSuaChua;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.*;
import com.phongtro.service.impl.HoaDonServiceImpl;
import org.junit.jupiter.api.BeforeEach;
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
class HoaDonServiceTest {

    @Mock private HoaDonRepository hoaDonRepository;
    @Mock private ChiTietHoaDonRepository chiTietHoaDonRepository;
    @Mock private ThanhToanRepository thanhToanRepository;
    @Mock private PhongRepository phongRepository;
    @Mock private HopDongRepository hopDongRepository;
    @Mock private HopDongNguoiThueRepository hopDongNguoiThueRepository;
    @Mock private ChiSoDienNuocRepository chiSoDienNuocRepository;
    @Mock private DichVuPhongRepository dichVuPhongRepository;
    @Mock private YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    @Mock private ThongBaoService thongBaoService;
    @Mock private NguoiDungRepository nguoiDungRepository;

    @InjectMocks
    private HoaDonServiceImpl hoaDonService;

    private Phong phongA101;
    private HopDong hopDong;

    @BeforeEach
    void setUp() {
        KhuNha khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        phongA101 = Phong.builder().id(1L).khuNha(khuA).maPhong("A101").giaThue(BigDecimal.valueOf(3500000)).build();
        NguoiThue khach = NguoiThue.builder().id(1L).hoTen("Lê Hoàng Nam").soDienThoai("0934567890").build();
        hopDong = HopDong.builder()
                .id(10L).maHopDong("HD-2026-001").phong(phongA101).nguoiDaiDien(khach)
                .tienThue(BigDecimal.valueOf(3500000)).ngayThanhToanHangThang(5)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();
    }

    @Test
    @DisplayName("CHẶN lập hóa đơn cho phòng không có hợp đồng hiệu lực")
    void createHoaDon_NoActiveContract_ThrowsBusinessException() {
        HoaDonRequest req = HoaDonRequest.builder().phongId(1L).thang(12).nam(2026).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class, () -> hoaDonService.create(req));
        assertTrue(ex.getMessage().contains("không có hợp đồng hiệu lực"));
    }

    @Test
    @DisplayName("Lập hóa đơn tự động tổng hợp: Tiền phòng + Điện + Nước + Dịch vụ phòng")
    void createHoaDon_AutoCalculatesAllItemsCorrectly() {
        ChiSoDienNuoc dien = ChiSoDienNuoc.builder()
                .chiSoCu(BigDecimal.valueOf(100)).chiSoMoi(BigDecimal.valueOf(200))
                .soTieuThu(BigDecimal.valueOf(100)).donGia(BigDecimal.valueOf(3500))
                .thanhTien(BigDecimal.valueOf(350000)).build();
        ChiSoDienNuoc nuoc = ChiSoDienNuoc.builder()
                .chiSoCu(BigDecimal.valueOf(10)).chiSoMoi(BigDecimal.valueOf(20))
                .soTieuThu(BigDecimal.valueOf(10)).donGia(BigDecimal.valueOf(20000))
                .thanhTien(BigDecimal.valueOf(200000)).build();
        DichVu wifi = DichVu.builder().id(1L).tenDichVu("Wifi").donGia(BigDecimal.valueOf(100000)).trangThai(true).build();
        DichVuPhong dvp = DichVuPhong.builder().phong(phongA101).dichVu(wifi).soLuong(1).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hopDong));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                10L, 12, 2026, LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)).thenReturn(false);
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.DIEN))
                .thenReturn(Optional.of(dien));
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.NUOC))
                .thenReturn(Optional.of(nuoc));
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(1L)).thenReturn(List.of(dvp));
        when(hoaDonRepository.findByMaHoaDon(anyString())).thenReturn(Optional.empty());
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> {
            HoaDon h = inv.getArgument(0);
            h.setId(99L);
            return h;
        });
        when(thanhToanRepository.sumSoTienByHoaDonId(99L)).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(99L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(99L)).thenReturn(Collections.emptyList());

        HoaDonRequest req = HoaDonRequest.builder().phongId(1L).thang(12).nam(2026).build();
        HoaDonResponse res = hoaDonService.create(req);

        // 3,500,000 + 350,000 + 200,000 + 100,000 = 4,150,000
        assertEquals(0, BigDecimal.valueOf(4150000).compareTo(res.getTongTien()));
        assertEquals(TrangThaiHoaDon.CHUA_THANH_TOAN, res.getTrangThai());
        assertEquals(java.time.LocalDate.of(2026, 12, 5), res.getHanThanhToan());
    }

    @Test
    @DisplayName("Thanh toán 1 phần -> Đổi sang THANH_TOAN_MOT_PHAN; Thanh toán vượt quá nợ -> BỊ CHẶN")
    void thanhToanHoaDon_PartialAndOverpaymentBlocked() {
        HoaDon hd = HoaDon.builder()
                .id(77L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .tongTien(BigDecimal.valueOf(4000000)).trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();

        when(hoaDonRepository.findById(77L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.sumSoTienByHoaDonId(77L)).thenReturn(BigDecimal.ZERO);
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(chiTietHoaDonRepository.findByHoaDonId(77L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(77L)).thenReturn(Collections.emptyList());

        // 1. Trả 1 phần (1.5 triệu / 4 triệu)
        ThanhToanRequest partialReq = ThanhToanRequest.builder()
                .soTien(BigDecimal.valueOf(1500000))
                .phuongThuc(PhuongThucThanhToan.CHUYEN_KHOAN)
                .build();
        hoaDonService.thanhToan(77L, partialReq);
        assertEquals(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN, hd.getTrangThai());

        // 2. Thử trả lố (3 triệu trong khi chỉ còn nợ 2.5 triệu) -> Chặn!
        when(thanhToanRepository.sumSoTienByHoaDonId(77L)).thenReturn(BigDecimal.valueOf(1500000));
        ThanhToanRequest overpayReq = ThanhToanRequest.builder()
                .soTien(BigDecimal.valueOf(3000000))
                .phuongThuc(PhuongThucThanhToan.TIEN_MAT)
                .build();
        BusinessException ex = assertThrows(BusinessException.class, () -> hoaDonService.thanhToan(77L, overpayReq));
        assertTrue(ex.getMessage().contains("vượt quá số tiền còn phải thanh toán"));
    }

    @Test
    @DisplayName("CHẶN hủy hóa đơn đã có lịch sử thanh toán")
    void huyHoaDon_AlreadyHasPayments_ThrowsBusinessException() {
        HoaDon hd = HoaDon.builder()
                .id(88L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .trangThai(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN).build();

        when(hoaDonRepository.findById(88L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.existsByHoaDonId(88L)).thenReturn(true);

        BusinessException ex = assertThrows(BusinessException.class, () -> hoaDonService.huy(88L));
        assertTrue(ex.getMessage().contains("đã phát sinh lịch sử thanh toán"));
    }

    @Test
    @DisplayName("Thu tiền lưu đầy đủ Người thu tiền, Ngày giờ thu và Số tiền thu vào lịch sử thanh toán")
    void thanhToanHoaDon_RecordsCollectorDateAndAmount() {
        HoaDon hd = HoaDon.builder()
                .id(66L).maHoaDon("INV-202611-009").hopDong(hopDong).phong(phongA101)
                .tongTien(BigDecimal.valueOf(3500000)).trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();

        java.time.LocalDateTime ngayThu = java.time.LocalDateTime.of(2026, 11, 21, 22, 30);
        ThanhToan savedPayment = ThanhToan.builder()
                .id(501L).hoaDon(hd).soTien(BigDecimal.valueOf(3500000))
                .ngayThanhToan(ngayThu).phuongThuc(PhuongThucThanhToan.TIEN_MAT)
                .nguoiXacNhan("Trần Thị Nhân").ghiChu("Thu tiền mặt trực tiếp").build();

        when(hoaDonRepository.findById(66L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.sumSoTienByHoaDonId(66L))
                .thenReturn(BigDecimal.ZERO)
                .thenReturn(BigDecimal.valueOf(3500000));
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(chiTietHoaDonRepository.findByHoaDonId(66L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(66L)).thenReturn(List.of(savedPayment));

        ThanhToanRequest req = ThanhToanRequest.builder()
                .soTien(BigDecimal.valueOf(3500000))
                .phuongThuc(PhuongThucThanhToan.TIEN_MAT)
                .ngayThanhToan(ngayThu)
                .nguoiXacNhan("Trần Thị Nhân")
                .ghiChu("Thu tiền mặt trực tiếp")
                .build();

        HoaDonResponse res = hoaDonService.thanhToan(66L, req);

        verify(thanhToanRepository).save(argThat(tt ->
                "Trần Thị Nhân".equals(tt.getNguoiXacNhan())
                        && ngayThu.equals(tt.getNgayThanhToan())
                        && BigDecimal.valueOf(3500000).compareTo(tt.getSoTien()) == 0));
        assertEquals(TrangThaiHoaDon.DA_THANH_TOAN, res.getTrangThai());
        assertEquals(1, res.getLichSuThanhToan().size());
        assertEquals("Trần Thị Nhân", res.getLichSuThanhToan().get(0).getNguoiXacNhan());
        assertEquals(ngayThu, res.getLichSuThanhToan().get(0).getNgayThanhToan());
        assertEquals(0, BigDecimal.valueOf(3500000).compareTo(res.getLichSuThanhToan().get(0).getSoTien()));
    }

    @Test
    @DisplayName("Hóa đơn tự động nhân dịch vụ NGUOI theo số cư dân thực tế (2 người) và SO_LUONG theo SL (3 xe)")
    void createHoaDon_ScalesPerPersonAndPerQuantityServices() {
        NguoiThue coResident = NguoiThue.builder().id(2L).hoTen("Nguyễn Thị B").build();
        DichVu dvWifi = DichVu.builder()
                .id(1L).tenDichVu("Internet").donGia(BigDecimal.valueOf(100000))
                .donViTinh(DonViTinh.THANG).trangThai(true).build();
        DichVu dvMayGiat = DichVu.builder()
                .id(2L).tenDichVu("Máy giặt").donGia(BigDecimal.valueOf(30000))
                .donViTinh(DonViTinh.NGUOI).trangThai(true).build();
        DichVu dvGiuXe = DichVu.builder()
                .id(3L).tenDichVu("Giữ xe").donGia(BigDecimal.valueOf(100000))
                .donViTinh(DonViTinh.SO_LUONG).trangThai(true).build();

        DichVuPhong dvpWifi = DichVuPhong.builder().phong(phongA101).dichVu(dvWifi).soLuong(5).build();
        DichVuPhong dvpMayGiat = DichVuPhong.builder().phong(phongA101).dichVu(dvMayGiat).soLuong(1).build();
        DichVuPhong dvpGiuXe = DichVuPhong.builder().phong(phongA101).dichVu(dvGiuXe).soLuong(3).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hopDong));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                10L, 12, 2026, LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)).thenReturn(false);
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(eq(1L), eq(12), eq(2026), any()))
                .thenReturn(Optional.empty());
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(1L))
                .thenReturn(List.of(dvpWifi, dvpMayGiat, dvpGiuXe));
        when(hopDongNguoiThueRepository.findByHopDongId(10L)).thenReturn(List.of(
                HopDongNguoiThue.builder().hopDong(hopDong).nguoiThue(hopDong.getNguoiDaiDien()).laNguoiDaiDien(true).build(),
                HopDongNguoiThue.builder().hopDong(hopDong).nguoiThue(coResident).laNguoiDaiDien(false).build()
        ));
        when(hoaDonRepository.findByMaHoaDon(anyString())).thenReturn(Optional.empty());
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> {
            HoaDon h = inv.getArgument(0);
            h.setId(101L);
            return h;
        });
        when(thanhToanRepository.sumSoTienByHoaDonId(101L)).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(101L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(101L)).thenReturn(Collections.emptyList());

        HoaDonResponse res = hoaDonService.create(HoaDonRequest.builder().phongId(1L).thang(12).nam(2026).build());

        // Tiền dịch vụ = 100,000 (THANG cố định SL 1) + 2*30,000 (NGUOI: 2 người) + 3*100,000 (SO_LUONG: 3 xe) = 460,000
        assertEquals(0, BigDecimal.valueOf(460000).compareTo(res.getTienDichVu()));
        assertEquals(0, BigDecimal.valueOf(3960000).compareTo(res.getTongTien()));
    }

    @Test
    @DisplayName("Hóa đơn tự động cộng tiền sửa chữa KHACH_THUE + DA_SUA chưa gắn hóa đơn và chống cộng trùng")
    void createHoaDon_IncludesPendingTenantPaidRepairsAndLinksInvoice() {
        YeuCauSuaChua repairTenant = YeuCauSuaChua.builder()
                .id(77L).maYeuCau("SC-2026-301").phong(phongA101).tenThietBi("Khóa cửa")
                .noiDung("Khách làm gãy chìa khóa").chiPhi(BigDecimal.valueOf(250000))
                .benChiTra("KHACH_THUE").trangThai(TrangThaiSuaChua.DA_SUA).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hopDong));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                10L, 12, 2026, LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)).thenReturn(false);
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(eq(1L), eq(12), eq(2026), any()))
                .thenReturn(Optional.empty());
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(1L)).thenReturn(Collections.emptyList());
        when(yeuCauSuaChuaRepository.findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(
                eq(1L), eq("KHACH_THUE"), anyList())).thenReturn(List.of(repairTenant));
        when(hoaDonRepository.findByMaHoaDon(anyString())).thenReturn(Optional.empty());
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> {
            HoaDon h = inv.getArgument(0);
            h.setId(200L);
            return h;
        });
        when(thanhToanRepository.sumSoTienByHoaDonId(200L)).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(200L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(200L)).thenReturn(Collections.emptyList());

        HoaDonResponse res = hoaDonService.create(HoaDonRequest.builder().phongId(1L).thang(12).nam(2026).build());

        assertEquals(0, BigDecimal.valueOf(250000).compareTo(res.getTienSuaChua()));
        assertEquals(0, BigDecimal.valueOf(3750000).compareTo(res.getTongTien()));
        assertNotNull(repairTenant.getHoaDon());
        assertEquals(200L, repairTenant.getHoaDon().getId());
        verify(yeuCauSuaChuaRepository).save(repairTenant);
        assertTrue(res.getChiTiet().stream().anyMatch(ct -> "SUA_CHUA".equals(ct.getLoai()) && ct.getMoTa().contains("SC-2026-301")));
    }

    @Test
    @DisplayName("Hủy hóa đơn giải phóng liên kết hoaDon trên phiếu sửa chữa để lần xuất sau không bị mất khoản thu")
    void huyHoaDon_UnlinksAttachedRepairRequests() {
        HoaDon hd = HoaDon.builder()
                .id(200L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).tienPhong(BigDecimal.valueOf(3500000)).tongTien(BigDecimal.valueOf(3750000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();
        YeuCauSuaChua linkedRepair = YeuCauSuaChua.builder()
                .id(77L).maYeuCau("SC-2026-301").hoaDon(hd).chiPhi(BigDecimal.valueOf(250000))
                .benChiTra("KHACH_THUE").trangThai(TrangThaiSuaChua.DA_SUA).build();

        when(hoaDonRepository.findById(200L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.existsByHoaDonId(200L)).thenReturn(false);
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(yeuCauSuaChuaRepository.findByHoaDonId(200L)).thenReturn(List.of(linkedRepair));
        when(thanhToanRepository.sumSoTienByHoaDonId(200L)).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(200L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(200L)).thenReturn(Collections.emptyList());

        HoaDonResponse cancelled = hoaDonService.huy(200L);

        assertEquals(TrangThaiHoaDon.DA_HUY, cancelled.getTrangThai());
        assertNull(linkedRepair.getHoaDon());
        verify(yeuCauSuaChuaRepository).save(linkedRepair);
    }

    @Test
    @DisplayName("Gửi nhắc nợ hóa đơn còn nợ -> Lưu thông báo NHAC_NO_HOA_DON và gửi Gmail cho khách thuê")
    void guiNhacNo_UnpaidInvoice_SendsNotificationAndEmail() {
        HoaDon hd = HoaDon.builder()
                .id(300L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).tongTien(BigDecimal.valueOf(4000000))
                .hanThanhToan(java.time.LocalDate.of(2026, 12, 5))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();
        NguoiDung manager = NguoiDung.builder().id(2L).email("quanly@phongtro.com").hoTen("Nguyễn Văn Quản").build();

        when(hoaDonRepository.findById(300L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.sumSoTienByHoaDonId(300L)).thenReturn(BigDecimal.valueOf(1000000));
        when(nguoiDungRepository.findByEmail("quanly@phongtro.com")).thenReturn(Optional.of(manager));

        String result = hoaDonService.guiNhacNo(300L, null, "quanly@phongtro.com");

        assertTrue(result.contains("A101"));
        assertTrue(result.contains("Lê Hoàng Nam"));
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(hd),
                eq("NHAC_NO_HOA_DON"),
                contains("HD-202612-A101"),
                contains("3.000.000 đ"),
                eq(manager)
        );
    }

    @Test
    @DisplayName("CHẶN gửi nhắc nợ cho hóa đơn đã thanh toán đủ hoặc đã hủy")
    void guiNhacNo_PaidOrCancelled_ThrowsBusinessException() {
        HoaDon hdPaid = HoaDon.builder()
                .id(301L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .tongTien(BigDecimal.valueOf(3500000)).trangThai(TrangThaiHoaDon.DA_THANH_TOAN).build();

        when(hoaDonRepository.findById(301L)).thenReturn(Optional.of(hdPaid));
        when(thanhToanRepository.sumSoTienByHoaDonId(301L)).thenReturn(BigDecimal.valueOf(3500000));

        BusinessException ex = assertThrows(
                BusinessException.class,
                () -> hoaDonService.guiNhacNo(301L, "Nhắc thử", "quanly@phongtro.com")
        );
        assertTrue(ex.getMessage().contains("đã thanh toán đủ hoặc đã hủy"));
        verify(thongBaoService, never()).notifyPaymentEventToTenants(any(), anyString(), anyString(), anyString(), any());
    }

    @Test
    @DisplayName("Danh sách nhiều hóa đơn nạp batch chi tiết/thanh toán và tính đúng đã thu, còn nợ, chờ duyệt")
    void getAllInvoices_BatchFetchesPaymentsAndDetails() {
        HoaDon hd1 = HoaDon.builder()
                .id(1L).maHoaDon("INV-01").hopDong(hopDong).phong(phongA101)
                .thang(11).nam(2026).tongTien(BigDecimal.valueOf(4000000))
                .trangThai(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN).build();
        HoaDon hd2 = HoaDon.builder()
                .id(2L).maHoaDon("INV-02").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).tongTien(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();

        ThanhToan ttOk = ThanhToan.builder()
                .id(10L).hoaDon(hd1).soTien(BigDecimal.valueOf(1500000))
                .trangThai(com.phongtro.enums.TrangThaiThanhToan.THANH_CONG)
                .phuongThuc(PhuongThucThanhToan.CHUYEN_KHOAN).build();
        ThanhToan ttPending = ThanhToan.builder()
                .id(11L).hoaDon(hd2).soTien(BigDecimal.valueOf(3500000))
                .trangThai(com.phongtro.enums.TrangThaiThanhToan.CHO_XAC_NHAN)
                .phuongThuc(PhuongThucThanhToan.CHUYEN_KHOAN).build();

        when(hoaDonRepository.findAll()).thenReturn(List.of(hd1, hd2));
        when(chiTietHoaDonRepository.findByHoaDonIdIn(List.of(1L, 2L))).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdInOrderByNgayThanhToanDesc(List.of(1L, 2L)))
                .thenReturn(List.of(ttOk, ttPending));

        List<HoaDonResponse> list = hoaDonService.getAll(null, null, null, null);

        assertEquals(2, list.size());
        assertEquals(0, BigDecimal.valueOf(1500000).compareTo(list.get(0).getDaThanhToan()));
        assertEquals(0, BigDecimal.valueOf(2500000).compareTo(list.get(0).getConLai()));
        assertEquals(0, BigDecimal.ZERO.compareTo(list.get(1).getDaThanhToan()));
        assertEquals(1, list.get(1).getSoPhieuChoDuyet());
        verify(thanhToanRepository, never()).sumSoTienByHoaDonId(anyLong());
    }

    @Test
    @DisplayName("Cập nhật điện nước vào hóa đơn chưa thanh toán -> Tạo chỉ số, cộng tổng tiền & báo khách")
    void capNhatDienNuoc_UnpaidInvoice_CreatesReadingsUpdatesTotalAndNotifies() {
        HoaDon hd = HoaDon.builder()
                .id(400L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026)
                .tienPhong(BigDecimal.valueOf(3500000))
                .tienDien(BigDecimal.ZERO)
                .tienNuoc(BigDecimal.ZERO)
                .tienDichVu(BigDecimal.ZERO)
                .tongTien(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN)
                .hanThanhToan(java.time.LocalDate.of(2027, 1, 5))
                .ghiChu("Tự động lập (chưa chốt điện nước)")
                .build();

        when(hoaDonRepository.findById(400L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.sumSoTienByHoaDonId(400L)).thenReturn(BigDecimal.ZERO);
        when(thanhToanRepository.countByHoaDonIdAndTrangThai(400L, com.phongtro.enums.TrangThaiThanhToan.CHO_XAC_NHAN))
                .thenReturn(0L);
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.DIEN))
                .thenReturn(Optional.empty());
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.NUOC))
                .thenReturn(Optional.empty());
        when(chiSoDienNuocRepository.findByPhongId(1L)).thenReturn(Collections.emptyList());
        when(chiSoDienNuocRepository.save(any(ChiSoDienNuoc.class))).thenAnswer(inv -> inv.getArgument(0));
        when(chiTietHoaDonRepository.save(any(ChiTietHoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(chiTietHoaDonRepository.findByHoaDonId(400L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(400L)).thenReturn(Collections.emptyList());

        CapNhatDienNuocHoaDonRequest req = CapNhatDienNuocHoaDonRequest.builder()
                .chiSoDienMoi(BigDecimal.valueOf(100))
                .donGiaDien(BigDecimal.valueOf(3500))
                .chiSoNuocMoi(BigDecimal.valueOf(10))
                .donGiaNuoc(BigDecimal.valueOf(20000))
                .nguoiGhi("Quản lý")
                .build();

        HoaDonResponse updated = hoaDonService.capNhatDienNuoc(400L, req, null);

        // 3.500.000 + 350.000 (điện) + 200.000 (nước) = 4.050.000 đ
        assertEquals(0, BigDecimal.valueOf(350000).compareTo(updated.getTienDien()));
        assertEquals(0, BigDecimal.valueOf(200000).compareTo(updated.getTienNuoc()));
        assertEquals(0, BigDecimal.valueOf(4050000).compareTo(updated.getTongTien()));
        verify(thongBaoService).notifyPaymentEventToTenants(
                eq(hd), eq("CAP_NHAT_DIEN_NUOC_HOA_DON"), contains("HD-202612-A101"), anyString(), isNull());
    }

    @Test
    @DisplayName("CHẶN sửa cập nhật điện nước vào hóa đơn khách đã thanh toán tiền phòng trước")
    void capNhatDienNuoc_AlreadyPaidInvoice_ThrowsBusinessException() {
        HoaDon hdPaid = HoaDon.builder()
                .id(401L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026)
                .tienPhong(BigDecimal.valueOf(3500000))
                .tienDien(BigDecimal.ZERO)
                .tienNuoc(BigDecimal.ZERO)
                .tongTien(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiHoaDon.DA_THANH_TOAN)
                .build();

        when(hoaDonRepository.findById(401L)).thenReturn(Optional.of(hdPaid));
        when(thanhToanRepository.sumSoTienByHoaDonId(401L)).thenReturn(BigDecimal.valueOf(3500000));
        when(thanhToanRepository.countByHoaDonIdAndTrangThai(401L, com.phongtro.enums.TrangThaiThanhToan.CHO_XAC_NHAN))
                .thenReturn(0L);

        BusinessException ex = assertThrows(
                BusinessException.class,
                () -> hoaDonService.capNhatDienNuoc(401L, CapNhatDienNuocHoaDonRequest.builder()
                        .chiSoDienMoi(BigDecimal.valueOf(80)).build(), null)
        );
        assertTrue(ex.getMessage().contains("cộng dồn vào hóa đơn tháng sau"));
    }

    @Test
    @DisplayName("Khách trả tiền phòng tháng trước trước khi chốt Đ/N -> Hóa đơn tháng sau tự cộng dồn điện nước kỳ trước")
    void create_WithUnbilledPriorMonthMeters_CarriesOverToNextMonthInvoice() {
        HoaDonRequest req = new HoaDonRequest();
        req.setPhongId(1L);
        req.setThang(12);
        req.setNam(2026);

        // Hóa đơn tháng 11 đã thanh toán tiền phòng (tienDien = 0, tienNuoc = 0)
        HoaDon prevPaidInvoice = HoaDon.builder()
                .id(10L).maHoaDon("HD-202611-A101").hopDong(hopDong).phong(phongA101)
                .thang(11).nam(2026)
                .tienPhong(BigDecimal.valueOf(3500000))
                .tienDien(BigDecimal.ZERO)
                .tienNuoc(BigDecimal.ZERO)
                .tongTien(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiHoaDon.DA_THANH_TOAN)
                .build();

        // Chỉ số điện tháng 11 ghi sau khi đã thanh toán (hoaDon == null)
        ChiSoDienNuoc priorDien = ChiSoDienNuoc.builder()
                .id(50L).phong(phongA101).thang(11).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(1000)).chiSoMoi(BigDecimal.valueOf(1080))
                .soTieuThu(BigDecimal.valueOf(80)).donGia(BigDecimal.valueOf(3500))
                .thanhTien(BigDecimal.valueOf(280000)).hoaDon(null).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hopDong));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                10L, 12, 2026, LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)).thenReturn(false);
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.DIEN))
                .thenReturn(Optional.empty());
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(1L, 12, 2026, LoaiDienNuoc.NUOC))
                .thenReturn(Optional.empty());
        when(chiSoDienNuocRepository.findByPhongIdAndHoaDonIsNull(1L)).thenReturn(List.of(priorDien));
        when(hoaDonRepository.findByPhongId(1L)).thenReturn(List.of(prevPaidInvoice));
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(1L)).thenReturn(Collections.emptyList());
        when(yeuCauSuaChuaRepository.findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(
                eq(1L), eq("KHACH_THUE"), anyList())).thenReturn(Collections.emptyList());
        when(hoaDonRepository.findByMaHoaDon(anyString())).thenReturn(Optional.empty());
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> {
            HoaDon saved = inv.getArgument(0);
            saved.setId(999L);
            return saved;
        });
        when(thanhToanRepository.sumSoTienByHoaDonId(999L)).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(999L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(999L)).thenReturn(Collections.emptyList());

        HoaDonResponse created = hoaDonService.create(req);

        // Tiền phòng 3.500.000 + Điện cộng dồn tháng 11 (280.000) = 3.780.000 đ
        assertEquals(0, BigDecimal.valueOf(280000).compareTo(created.getTienDien()));
        assertEquals(0, BigDecimal.valueOf(3780000).compareTo(created.getTongTien()));
        assertNotNull(priorDien.getHoaDon());
        assertEquals(999L, priorDien.getHoaDon().getId());
        verify(chiSoDienNuocRepository).save(priorDien);
    }

    @Test
    @DisplayName("Hóa đơn quá hạn trả đúng soNgayQuaHan và khi thu đủ tiền sẽ đóng các phiên VNPay bỏ dở")
    void buildResponse_OverdueDaysAndFullCashClosesPendingVnpay() {
        HoaDon hd = HoaDon.builder()
                .id(505L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).tongTien(BigDecimal.valueOf(3500000))
                .hanThanhToan(java.time.LocalDate.now().minusDays(4))
                .trangThai(TrangThaiHoaDon.QUA_HAN).build();

        when(hoaDonRepository.findById(505L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.sumSoTienByHoaDonId(505L)).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(505L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(505L)).thenReturn(Collections.emptyList());

        HoaDonResponse detail = hoaDonService.getById(505L);
        assertEquals(4L, detail.getSoNgayQuaHan());

        ThanhToan staleVnpay = ThanhToan.builder()
                .id(888L).hoaDon(hd).soTien(BigDecimal.valueOf(3500000))
                .kenhThanhToan("VNPAY")
                .trangThai(com.phongtro.enums.TrangThaiThanhToan.CHO_THANH_TOAN)
                .build();
        when(thanhToanRepository.findByHoaDonIdAndTrangThaiAndKenhThanhToan(
                505L, com.phongtro.enums.TrangThaiThanhToan.CHO_THANH_TOAN, "VNPAY"))
                .thenReturn(List.of(staleVnpay));
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(thanhToanRepository.sumSoTienByHoaDonId(505L))
                .thenReturn(BigDecimal.ZERO)
                .thenReturn(BigDecimal.valueOf(3500000));

        HoaDonResponse paid = hoaDonService.thanhToan(505L, ThanhToanRequest.builder()
                .soTien(BigDecimal.valueOf(3500000))
                .phuongThuc(PhuongThucThanhToan.TIEN_MAT)
                .build());

        assertEquals(TrangThaiHoaDon.DA_THANH_TOAN, paid.getTrangThai());
        assertEquals(0L, paid.getSoNgayQuaHan());
        assertEquals(com.phongtro.enums.TrangThaiThanhToan.THAT_BAI, staleVnpay.getTrangThai());
        verify(thanhToanRepository).saveAll(List.of(staleVnpay));
    }

    @Test
    @DisplayName("Đợt 1/2 đóng thiếu dưới 20% tổng hóa đơn bị CHẶN; Đợt 2/2 bắt buộc đóng đủ 100% còn lại")
    void thanhToan_Max2InstallmentsAndMin20PercentRule() {
        HoaDon hd = HoaDon.builder()
                .id(606L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).tongTien(BigDecimal.valueOf(4000000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();

        when(hoaDonRepository.findById(606L)).thenReturn(Optional.of(hd));
        when(thanhToanRepository.sumSoTienByHoaDonId(606L)).thenReturn(BigDecimal.ZERO);
        when(thanhToanRepository.countConfirmedPaymentsByHoaDonId(606L)).thenReturn(0L);

        // 1. Đợt 1 đóng 500k (< 20% của 4tr = 800k) -> bị chặn
        BusinessException minEx = assertThrows(BusinessException.class, () -> hoaDonService.thanhToan(
                606L,
                ThanhToanRequest.builder()
                        .soTien(BigDecimal.valueOf(500000))
                        .phuongThuc(PhuongThucThanhToan.TIEN_MAT)
                        .build()));
        assertTrue(minEx.getMessage().contains("tối thiểu 20%"));

        // 2. Sau khi đã đóng Đợt 1 (1.5tr, còn 2.5tr): Đợt 2 đóng thiếu 1tr -> bị chặn
        when(thanhToanRepository.sumSoTienByHoaDonId(606L)).thenReturn(BigDecimal.valueOf(1500000));
        when(thanhToanRepository.countConfirmedPaymentsByHoaDonId(606L)).thenReturn(1L);

        BusinessException finalEx = assertThrows(BusinessException.class, () -> hoaDonService.thanhToan(
                606L,
                ThanhToanRequest.builder()
                        .soTien(BigDecimal.valueOf(1000000))
                        .phuongThuc(PhuongThucThanhToan.TIEN_MAT)
                        .build()));
        assertTrue(finalEx.getMessage().contains("Đợt 2/2 (đợt cuối)"));

        // 3. Đợt 2 đóng đủ 2.5tr -> thành công & tất toán DA_THANH_TOAN
        when(thanhToanRepository.sumSoTienByHoaDonId(606L))
                .thenReturn(BigDecimal.valueOf(1500000))
                .thenReturn(BigDecimal.valueOf(4000000));
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> inv.getArgument(0));
        when(chiTietHoaDonRepository.findByHoaDonId(606L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(606L)).thenReturn(Collections.emptyList());

        HoaDonResponse done = hoaDonService.thanhToan(
                606L,
                ThanhToanRequest.builder()
                        .soTien(BigDecimal.valueOf(2500000))
                        .phuongThuc(PhuongThucThanhToan.TIEN_MAT)
                        .build());
        assertEquals(TrangThaiHoaDon.DA_THANH_TOAN, done.getTrangThai());
        assertEquals(2, done.getSoDotToiDa());
    }

    @Test
    @DisplayName("Hóa đơn vẫn tự động gom phí sửa chữa KHACH_THUE khi phiếu đã chuyển sang DA_DONG (không bị bỏ sót)")
    void createHoaDon_IncludesClosedTenantPaidRepairs() {
        YeuCauSuaChua closedRepair = YeuCauSuaChua.builder()
                .id(88L).maYeuCau("SC-2026-302").phong(phongA101).tenThietBi("Vòi sen")
                .noiDung("Khách làm gãy vòi sen").chiPhi(BigDecimal.valueOf(300000))
                .benChiTra("KHACH_THUE").trangThai(TrangThaiSuaChua.DA_DONG).build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hopDong));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                10L, 12, 2026, LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)).thenReturn(false);
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(eq(1L), eq(12), eq(2026), any()))
                .thenReturn(Optional.empty());
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(1L)).thenReturn(Collections.emptyList());
        when(yeuCauSuaChuaRepository.findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(
                eq(1L), eq("KHACH_THUE"), anyList())).thenReturn(List.of(closedRepair));
        when(hoaDonRepository.findByMaHoaDon(anyString())).thenReturn(Optional.empty());
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> {
            HoaDon h = inv.getArgument(0);
            h.setId(205L);
            return h;
        });
        when(thanhToanRepository.sumSoTienByHoaDonId(205L)).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(205L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(205L)).thenReturn(Collections.emptyList());

        HoaDonResponse res = hoaDonService.create(HoaDonRequest.builder().phongId(1L).thang(12).nam(2026).build());

        assertEquals(0, BigDecimal.valueOf(300000).compareTo(res.getTienSuaChua()));
        assertNotNull(closedRepair.getHoaDon());
        assertEquals(205L, closedRepair.getHoaDon().getId());
    }

    @Test
    @DisplayName("CHẶN chọn thủ công phương thức KHAU_TRU_COC khi thu tiền hóa đơn trực tiếp")
    void thanhToan_ManualKhauTruCoc_ThrowsBusinessException() {
        HoaDon hd = HoaDon.builder()
                .id(607L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).tongTien(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();
        when(hoaDonRepository.findById(607L)).thenReturn(Optional.of(hd));

        BusinessException ex = assertThrows(BusinessException.class, () -> hoaDonService.thanhToan(
                607L,
                ThanhToanRequest.builder()
                        .soTien(BigDecimal.valueOf(3500000))
                        .phuongThuc(PhuongThucThanhToan.KHAU_TRU_COC)
                        .build()));
        assertTrue(ex.getMessage().contains("Khấu trừ cọc"));
    }

    @Test
    @DisplayName("Hủy hóa đơn đặt conHieuLuc = null và CHO PHÉP lập lại hóa đơn cùng tháng với mã mới không trùng")
    void huyHoaDon_ClearsConHieuLuc_AndAllowsRecreatingSameMonth() {
        HoaDon oldInv = HoaDon.builder()
                .id(701L).maHoaDon("HD-202612-A101").hopDong(hopDong).phong(phongA101)
                .thang(12).nam(2026).loaiHoaDon(LoaiHoaDon.DINH_KY).conHieuLuc(1)
                .tienPhong(BigDecimal.valueOf(3500000)).tongTien(BigDecimal.valueOf(3500000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();

        when(hoaDonRepository.findById(701L)).thenReturn(Optional.of(oldInv));
        when(thanhToanRepository.existsByHoaDonId(701L)).thenReturn(false);
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> {
            HoaDon h = inv.getArgument(0);
            if (h.getId() == null) h.setId(702L);
            return h;
        });
        when(yeuCauSuaChuaRepository.findByHoaDonId(701L)).thenReturn(Collections.emptyList());
        when(chiSoDienNuocRepository.findByHoaDonId(701L)).thenReturn(Collections.emptyList());
        when(thanhToanRepository.sumSoTienByHoaDonId(anyLong())).thenReturn(BigDecimal.ZERO);
        when(chiTietHoaDonRepository.findByHoaDonId(anyLong())).thenReturn(Collections.emptyList());
        when(thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(anyLong())).thenReturn(Collections.emptyList());

        HoaDonResponse cancelled = hoaDonService.huy(701L);
        assertEquals(TrangThaiHoaDon.DA_HUY, cancelled.getTrangThai());
        assertNull(oldInv.getConHieuLuc());

        // Lập lại hóa đơn tháng 12/2026 -> vì hóa đơn cũ đã DA_HUY nên không bị chặn và tự sinh mã HD-202612-A101-2
        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongA101));
        when(hopDongRepository.findFirstByPhongIdAndTrangThaiIn(eq(1L), anyList())).thenReturn(Optional.of(hopDong));
        when(hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                10L, 12, 2026, LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)).thenReturn(false);
        when(chiSoDienNuocRepository.findByPhongIdAndThangAndNamAndLoai(eq(1L), eq(12), eq(2026), any()))
                .thenReturn(Optional.empty());
        when(dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(1L)).thenReturn(Collections.emptyList());
        when(yeuCauSuaChuaRepository.findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(
                eq(1L), eq("KHACH_THUE"), anyList())).thenReturn(Collections.emptyList());
        when(hoaDonRepository.findByMaHoaDon("HD-202612-A101")).thenReturn(Optional.of(oldInv));
        when(hoaDonRepository.findByMaHoaDon("HD-202612-A101-2")).thenReturn(Optional.empty());

        HoaDonResponse recreated = hoaDonService.create(HoaDonRequest.builder().phongId(1L).thang(12).nam(2026).build());
        assertEquals("HD-202612-A101-2", recreated.getMaHoaDon());
        assertEquals(LoaiHoaDon.DINH_KY, recreated.getLoaiHoaDon());
    }
}
