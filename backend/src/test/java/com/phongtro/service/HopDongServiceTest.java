package com.phongtro.service;

import com.phongtro.dto.ContractChangeItem;
import com.phongtro.dto.HopDongRequest;
import com.phongtro.dto.HopDongResponse;
import com.phongtro.dto.ThanhLyHopDongRequest;
import com.phongtro.dto.ThanhLyHopDongResponse;
import com.phongtro.dto.UpdateHopDongRequest;
import com.phongtro.dto.UpdateThanhVienHopDongRequest;
import com.phongtro.entity.*;
import com.phongtro.enums.*;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.*;
import com.phongtro.service.impl.HopDongServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HopDongServiceTest {

    @Mock private HopDongRepository hopDongRepository;
    @Mock private HopDongNguoiThueRepository hopDongNguoiThueRepository;
    @Mock private PhongRepository phongRepository;
    @Mock private NguoiThueRepository nguoiThueRepository;
    @Mock private HoaDonRepository hoaDonRepository;
    @Mock private ChiSoDienNuocRepository chiSoDienNuocRepository;
    @Mock private YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    @Mock private ThanhToanRepository thanhToanRepository;
    @Mock private TraPhongRepository traPhongRepository;
    @Mock private DangKyThueRepository dangKyThueRepository;
    @Mock private ThongBaoService thongBaoService;
    @Mock private NguoiDungRepository nguoiDungRepository;

    @InjectMocks
    private HopDongServiceImpl hopDongService;

    private KhuNha khuA;
    private Phong phongTrong;
    private Phong phongDangThue;
    private Phong phongDaDat;
    private NguoiThue khach1;
    private NguoiThue khach2;

    @BeforeEach
    void setUp() {
        khuA = KhuNha.builder().id(1L).tenKhu("Khu A").build();
        phongTrong = Phong.builder()
                .id(3L).khuNha(khuA).maPhong("A201").giaThue(BigDecimal.valueOf(3500000))
                .soNguoiToiDa(2).trangThai(TrangThaiPhong.TRONG).build();
        phongDangThue = Phong.builder()
                .id(1L).khuNha(khuA).maPhong("A101").giaThue(BigDecimal.valueOf(3500000))
                .soNguoiToiDa(2).trangThai(TrangThaiPhong.DANG_THUE).build();
        phongDaDat = Phong.builder()
                .id(4L).khuNha(khuA).maPhong("A202").giaThue(BigDecimal.valueOf(4500000))
                .soNguoiToiDa(4).trangThai(TrangThaiPhong.DA_DAT).build();

        khach1 = NguoiThue.builder().id(1L).hoTen("Lê Hoàng Nam").soDienThoai("0934567890").trangThai("DA_TRA").build();
        khach2 = NguoiThue.builder().id(2L).hoTen("Nguyễn Thị Hương").soDienThoai("0945678901").trangThai("DA_TRA").build();
    }

    @Test
    @DisplayName("Tạo hợp đồng thành công cho phòng TRỐNG -> Tự động đồng bộ phòng sang DANG_THUE và khách sang DANG_THUE")
    void createHopDong_RoomVacant_SuccessAndSyncsRoomStatus() {
        HopDongRequest req = HopDongRequest.builder()
                .maHopDong("HD-2026-101")
                .phongId(3L)
                .nguoiDaiDienId(1L)
                .ngayBatDau(LocalDate.now())
                .ngayKetThuc(LocalDate.now().plusYears(1))
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .build();

        when(phongRepository.findById(3L)).thenReturn(Optional.of(phongTrong));
        when(nguoiThueRepository.findById(1L)).thenReturn(Optional.of(khach1));
        when(hopDongRepository.existsByPhongIdAndTrangThaiIn(eq(3L), anyList())).thenReturn(false);
        when(hopDongRepository.existsByMaHopDongIgnoreCase("HD-2026-101")).thenReturn(false);
        when(hopDongRepository.save(any(HopDong.class))).thenAnswer(inv -> {
            HopDong hd = inv.getArgument(0);
            hd.setId(100L);
            return hd;
        });
        when(hopDongNguoiThueRepository.findByHopDongId(100L)).thenReturn(Collections.emptyList());

        HopDongResponse res = hopDongService.create(req);

        assertNotNull(res);
        assertEquals("HD-2026-101", res.getMaHopDong());
        assertEquals(TrangThaiHopDong.DANG_HIEU_LUC, res.getTrangThai());
        // Kiểm tra đồng bộ trạng thái phòng & người thuê
        assertEquals(TrangThaiPhong.DANG_THUE, phongTrong.getTrangThai());
        assertEquals("DANG_THUE", khach1.getTrangThai());
        verify(phongRepository).save(phongTrong);
        verify(hopDongNguoiThueRepository, times(1)).save(any(HopDongNguoiThue.class));
    }

    @Test
    @DisplayName("CHẶN tạo hợp đồng cho phòng đang ở trạng thái DANG_THUE")
    void createHopDong_RoomOccupied_ThrowsBusinessException() {
        HopDongRequest req = HopDongRequest.builder()
                .phongId(1L)
                .nguoiDaiDienId(1L)
                .ngayBatDau(LocalDate.now())
                .ngayKetThuc(LocalDate.now().plusYears(1))
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .build();

        when(phongRepository.findById(1L)).thenReturn(Optional.of(phongDangThue));
        when(nguoiThueRepository.findById(1L)).thenReturn(Optional.of(khach1));

        BusinessException ex = assertThrows(BusinessException.class, () -> hopDongService.create(req));
        assertTrue(ex.getMessage().contains("không trống"));
        verify(hopDongRepository, never()).save(any());
    }

    @Test
    @DisplayName("CHẶN tạo hợp đồng cho phòng DA_DAT nếu người đại diện KHÔNG phải khách đã cọc")
    void createHopDong_RoomBookedBySomeoneElse_ThrowsBusinessException() {
        DangKyThue bookingByKhach2 = DangKyThue.builder()
                .id(10L).phong(phongDaDat).nguoiThue(khach2).trangThai(TrangThaiDangKy.DA_COC).build();

        HopDongRequest req = HopDongRequest.builder()
                .phongId(4L)
                .nguoiDaiDienId(1L) // Khách 1 không phải khách 2!
                .ngayBatDau(LocalDate.now())
                .ngayKetThuc(LocalDate.now().plusYears(1))
                .tienThue(BigDecimal.valueOf(4500000))
                .tienCoc(BigDecimal.valueOf(4500000))
                .build();

        when(phongRepository.findById(4L)).thenReturn(Optional.of(phongDaDat));
        when(nguoiThueRepository.findById(1L)).thenReturn(Optional.of(khach1));
        when(dangKyThueRepository.findFirstByPhongIdAndTrangThai(4L, TrangThaiDangKy.DA_COC))
                .thenReturn(Optional.of(bookingByKhach2));

        BusinessException ex = assertThrows(BusinessException.class, () -> hopDongService.create(req));
        assertTrue(ex.getMessage().contains("đã được khách khác đặt cọc"));
        verify(hopDongRepository, never()).save(any());
    }

    @Test
    @DisplayName("CHẶN tạo hợp đồng vượt quá sức chứa tối đa của phòng (soNguoiToiDa)")
    void createHopDong_ExceedsMaxOccupancy_ThrowsBusinessException() {
        HopDongRequest req = HopDongRequest.builder()
                .phongId(3L) // soNguoiToiDa = 2
                .nguoiDaiDienId(1L)
                .thanhVienIds(List.of(2L, 3L)) // Tổng 3 người > 2
                .ngayBatDau(LocalDate.now())
                .ngayKetThuc(LocalDate.now().plusYears(1))
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .build();

        when(phongRepository.findById(3L)).thenReturn(Optional.of(phongTrong));
        when(nguoiThueRepository.findById(1L)).thenReturn(Optional.of(khach1));
        when(hopDongRepository.existsByPhongIdAndTrangThaiIn(eq(3L), anyList())).thenReturn(false);

        BusinessException ex = assertThrows(BusinessException.class, () -> hopDongService.create(req));
        assertTrue(ex.getMessage().contains("vượt quá sức chứa tối đa"));
    }

    @Test
    @DisplayName("Thanh lý hợp đồng (Cọc DƯ): Hoàn cọc = Cọc - Công nợ - Bồi thường, tự trừ nợ hóa đơn & trả phòng về TRỐNG")
    void thanhLyHopDong_DepositCoversDebt_RefundsCorrectAmountAndReleasesRoom() {
        HopDong hd = HopDong.builder()
                .id(10L).maHopDong("HD-2026-001").phong(phongDangThue).nguoiDaiDien(khach1)
                .tienCoc(BigDecimal.valueOf(7000000)).trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        HoaDon unpaidInv = HoaDon.builder()
                .id(50L).hopDong(hd).phong(phongDangThue)
                .tongTien(BigDecimal.valueOf(4500000))
                .trangThai(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN).build();

        when(hopDongRepository.findById(10L)).thenReturn(Optional.of(hd));
        when(hoaDonRepository.findByHopDongIdAndTrangThaiIn(eq(10L), anyList())).thenReturn(List.of(unpaidInv));
        // Hóa đơn 4.5tr đã trả 2tr -> còn nợ 2.5tr
        when(thanhToanRepository.sumSoTienByHoaDonId(50L)).thenReturn(BigDecimal.valueOf(2000000));
        when(traPhongRepository.save(any(TraPhong.class))).thenAnswer(inv -> {
            TraPhong tp = inv.getArgument(0);
            tp.setId(99L);
            return tp;
        });
        when(hopDongNguoiThueRepository.findByHopDongId(10L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.existsByNguoiDaiDienIdAndIdNotAndTrangThaiIn(eq(1L), eq(10L), anyList())).thenReturn(false);
        when(hopDongNguoiThueRepository.findByNguoiThueId(1L)).thenReturn(Collections.emptyList());

        ThanhLyHopDongRequest req = ThanhLyHopDongRequest.builder()
                .ngayTraPhong(LocalDate.now())
                .tienBoiThuong(BigDecimal.valueOf(500000))
                .ghiChu("Hỏng bóng đèn")
                .build();

        ThanhLyHopDongResponse res = hopDongService.thanhLy(10L, req);

        // 7,000,000 - 2,500,000 - 500,000 = 4,000,000; cọc đã bù hết 2.5tr nợ nên congNoConLai = 0
        assertEquals(0, BigDecimal.valueOf(2500000).compareTo(res.getTongCongNoTruocKhauTru()));
        assertEquals(0, BigDecimal.valueOf(2500000).compareTo(res.getSoTienCocDaKhauTru()));
        assertEquals(0, BigDecimal.ZERO.compareTo(res.getCongNoConLai()));
        assertEquals(0, BigDecimal.valueOf(4000000).compareTo(res.getTienCocHoanTra()));
        assertEquals(0, BigDecimal.ZERO.compareTo(res.getTongTienKhachPhaiDongThem()));
        // Đồng bộ trạng thái: phòng TRONG, HĐ DA_THANH_LY, hóa đơn DA_THANH_TOAN, khách DA_TRA
        assertEquals(TrangThaiPhong.TRONG, phongDangThue.getTrangThai());
        assertEquals(TrangThaiHopDong.DA_THANH_LY, hd.getTrangThai());
        assertEquals(TrangThaiHoaDon.DA_THANH_TOAN, unpaidInv.getTrangThai());
        assertEquals("DA_TRA", khach1.getTrangThai());
        verify(thanhToanRepository).save(any(ThanhToan.class));
    }

    @Test
    @DisplayName("Thanh lý hợp đồng (Cọc THIẾU): Hoàn cọc = 0, tính đúng tiền khách phải đóng thêm")
    void thanhLyHopDong_DepositInsufficient_CalculatesRemainingBalance() {
        HopDong hd = HopDong.builder()
                .id(11L).maHopDong("HD-2026-002").phong(phongDangThue).nguoiDaiDien(khach1)
                .tienCoc(BigDecimal.valueOf(2000000)).trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        HoaDon unpaidInv = HoaDon.builder()
                .id(51L).hopDong(hd).phong(phongDangThue)
                .tongTien(BigDecimal.valueOf(3000000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();

        when(hopDongRepository.findById(11L)).thenReturn(Optional.of(hd));
        when(hoaDonRepository.findByHopDongIdAndTrangThaiIn(eq(11L), anyList())).thenReturn(List.of(unpaidInv));
        when(thanhToanRepository.sumSoTienByHoaDonId(51L)).thenReturn(BigDecimal.ZERO);
        when(traPhongRepository.save(any(TraPhong.class))).thenAnswer(inv -> {
            TraPhong tp = inv.getArgument(0);
            tp.setId(100L);
            return tp;
        });
        when(hopDongNguoiThueRepository.findByHopDongId(11L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.existsByNguoiDaiDienIdAndIdNotAndTrangThaiIn(eq(1L), eq(11L), anyList())).thenReturn(false);
        when(hopDongNguoiThueRepository.findByNguoiThueId(1L)).thenReturn(Collections.emptyList());

        ThanhLyHopDongRequest req = ThanhLyHopDongRequest.builder()
                .tienBoiThuong(BigDecimal.valueOf(500000))
                .build();

        ThanhLyHopDongResponse res = hopDongService.thanhLy(11L, req);

        // 2,000,000 - 3,000,000 - 500,000 = -1,500,000 => hoàn cọc 0, đóng thêm 1,500,000
        assertEquals(0, BigDecimal.ZERO.compareTo(res.getTienCocHoanTra()));
        assertEquals(0, BigDecimal.valueOf(1500000).compareTo(res.getTongTienKhachPhaiDongThem()));
        assertEquals(TrangThaiHoaDon.THANH_TOAN_MOT_PHAN, unpaidInv.getTrangThai());
        assertEquals(TrangThaiPhong.TRONG, phongDangThue.getTrangThai());
    }

    @Test
    @DisplayName("CHẶN hủy hợp đồng nếu đã có hóa đơn phát sinh giao dịch thanh toán")
    void huyHopDong_HasPaidInvoice_ThrowsBusinessException() {
        HopDong hd = HopDong.builder()
                .id(12L).maHopDong("HD-2026-003").phong(phongDangThue).nguoiDaiDien(khach1)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();
        HoaDon inv = HoaDon.builder().id(60L).hopDong(hd).build();

        when(hopDongRepository.findById(12L)).thenReturn(Optional.of(hd));
        when(hoaDonRepository.findByHopDongId(12L)).thenReturn(List.of(inv));
        when(thanhToanRepository.existsByHoaDonId(60L)).thenReturn(true);

        BusinessException ex = assertThrows(BusinessException.class, () -> hopDongService.huy(12L, "Khách đổi ý"));
        assertTrue(ex.getMessage().contains("Thanh lý hợp đồng"));
    }

    @Test
    @DisplayName("CHẶN tạo hợp đồng mới nếu ngày bắt đầu nằm trong quá khứ")
    void createHopDong_PastStartDate_ThrowsBusinessException() {
        HopDongRequest req = HopDongRequest.builder()
                .phongId(3L)
                .nguoiDaiDienId(1L)
                .ngayBatDau(LocalDate.now().minusDays(1))
                .ngayKetThuc(LocalDate.now().plusYears(1))
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .build();

        BusinessException ex = assertThrows(BusinessException.class, () -> hopDongService.create(req));
        assertTrue(ex.getMessage().contains("không được nằm trong quá khứ"));
        verify(hopDongRepository, never()).save(any());
    }

    @Test
    @DisplayName("CHẶN cập nhật người đại diện & ở chung vượt quá sức chứa phòng (soNguoiToiDa)")
    void updateThanhVien_ExceedsRoomMaxCapacity_ThrowsBusinessException() {
        HopDong hd = HopDong.builder()
                .id(15L).maHopDong("HD-2026-015").phong(phongDangThue) // soNguoiToiDa = 2
                .nguoiDaiDien(khach1).trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        when(hopDongRepository.findById(15L)).thenReturn(Optional.of(hd));
        when(nguoiThueRepository.findById(1L)).thenReturn(Optional.of(khach1));

        UpdateThanhVienHopDongRequest req = UpdateThanhVienHopDongRequest.builder()
                .nguoiDaiDienId(1L)
                .thanhVienIds(List.of(2L, 3L)) // Tổng 3 người > 2
                .build();

        BusinessException ex = assertThrows(BusinessException.class, () -> hopDongService.updateThanhVien(15L, req));
        assertTrue(ex.getMessage().contains("vượt quá số lượng tối đa"));
        verify(hopDongRepository, never()).save(any());
    }

    @Test
    @DisplayName("Đổi người đại diện & thêm người ở chung hợp lệ -> Đồng bộ cờ laNguoiDaiDien chuẩn xác")
    void updateThanhVien_SwitchRepresentative_Success() {
        HopDong hd = HopDong.builder()
                .id(16L).maHopDong("HD-2026-016").phong(phongDangThue) // soNguoiToiDa = 2
                .nguoiDaiDien(khach1).trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();
        HopDongNguoiThue oldRepLink = HopDongNguoiThue.builder()
                .id(201L).hopDong(hd).nguoiThue(khach1).laNguoiDaiDien(true).build();

        when(hopDongRepository.findById(16L)).thenReturn(Optional.of(hd));
        when(nguoiThueRepository.findById(2L)).thenReturn(Optional.of(khach2));
        when(nguoiThueRepository.findById(1L)).thenReturn(Optional.of(khach1));
        when(hopDongNguoiThueRepository.findByHopDongId(16L)).thenReturn(List.of(oldRepLink));
        when(hopDongRepository.findFirstByNguoiDaiDienIdAndTrangThaiIn(eq(2L), anyList()))
                .thenReturn(Optional.empty());
        when(hopDongNguoiThueRepository.findByNguoiThueId(2L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.save(any(HopDong.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateThanhVienHopDongRequest req = UpdateThanhVienHopDongRequest.builder()
                .nguoiDaiDienId(2L) // Đổi khach2 thành đại diện mới
                .thanhVienIds(List.of(1L)) // khach1 thành người ở chung
                .build();

        HopDongResponse res = hopDongService.updateThanhVien(16L, req);

        assertEquals(2L, hd.getNguoiDaiDien().getId());
        assertFalse(oldRepLink.getLaNguoiDaiDien());
        verify(hopDongNguoiThueRepository).save(argThat(l ->
                l.getNguoiThue().getId().equals(2L) && Boolean.TRUE.equals(l.getLaNguoiDaiDien())));
        assertEquals(2L, res.getNguoiDaiDienId());
    }

    @Test
    @DisplayName("Sửa hợp đồng đang hiệu lực: Cập nhật ngày đóng tiền/chu kỳ/giá/cọc/quy định và giữ nguyên các trường khóa")
    void updateHopDong_ActiveContract_UpdatesEditableFieldsAndKeepsLockedFields() {
        LocalDate originalStart = LocalDate.of(2026, 3, 1);
        LocalDate originalEnd = LocalDate.of(2027, 2, 28);
        HopDong hd = HopDong.builder()
                .id(17L)
                .maHopDong("HD-2026-017")
                .phong(phongDangThue)
                .nguoiDaiDien(khach1)
                .ngayBatDau(originalStart)
                .ngayKetThuc(originalEnd)
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(5)
                .quyDinh("Quy định cũ")
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        when(hopDongRepository.findById(17L)).thenReturn(Optional.of(hd));
        when(hopDongRepository.save(any(HopDong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hopDongNguoiThueRepository.findByHopDongId(17L)).thenReturn(Collections.emptyList());

        UpdateHopDongRequest req = UpdateHopDongRequest.builder()
                .tienThue(BigDecimal.valueOf(3800000))
                .tienCoc(BigDecimal.valueOf(7500000))
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(10)
                .quyDinh("  Đổi ngày đóng tiền sang ngày 10 theo lương mới  ")
                .build();

        HopDongResponse res = hopDongService.update(17L, req);

        assertEquals(10, res.getNgayThanhToanHangThang());
        assertEquals(1, res.getChuKyThanhToan());
        assertEquals(0, BigDecimal.valueOf(3800000).compareTo(res.getTienThue()));
        assertEquals(0, BigDecimal.valueOf(7500000).compareTo(res.getTienCoc()));
        assertEquals("Đổi ngày đóng tiền sang ngày 10 theo lương mới", res.getQuyDinh());
        // Kiểm tra các trường cố định được khóa nguyên vẹn
        assertEquals("HD-2026-017", res.getMaHopDong());
        assertEquals(phongDangThue.getId(), res.getPhongId());
        assertEquals(khach1.getId(), res.getNguoiDaiDienId());
        assertEquals(originalStart, res.getNgayBatDau());
        assertEquals(originalEnd, res.getNgayKetThuc());
        assertEquals(TrangThaiHopDong.DANG_HIEU_LUC, res.getTrangThai());
    }

    @Test
    @DisplayName("CHẶN sửa hợp đồng đã thanh lý để bảo toàn lịch sử")
    void updateHopDong_TerminatedContract_ThrowsBusinessException() {
        HopDong hd = HopDong.builder()
                .id(18L)
                .maHopDong("HD-2026-018")
                .phong(phongDangThue)
                .nguoiDaiDien(khach1)
                .trangThai(TrangThaiHopDong.DA_THANH_LY)
                .build();

        when(hopDongRepository.findById(18L)).thenReturn(Optional.of(hd));

        UpdateHopDongRequest req = UpdateHopDongRequest.builder()
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(10)
                .build();

        BusinessException ex = assertThrows(BusinessException.class, () -> hopDongService.update(18L, req));
        assertTrue(ex.getMessage().contains("Chỉ có thể chỉnh sửa hợp đồng"));
        verify(hopDongRepository, never()).save(any());
    }

    @Test
    @DisplayName("Thanh lý MẤT CỌC (trả phòng trước hạn): Hoàn cọc = 0, không khấu trừ cọc vào nợ, trả phòng về TRỐNG")
    void thanhLyHopDong_ForfeitDepositEarlyExit_ZeroRefundAndNoDebtDeduction() {
        HopDong hd = HopDong.builder()
                .id(19L).maHopDong("HD-2026-019").phong(phongDangThue).nguoiDaiDien(khach1)
                .tienCoc(BigDecimal.valueOf(7000000)).trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        HoaDon unpaidInv = HoaDon.builder()
                .id(59L).hopDong(hd).phong(phongDangThue)
                .tongTien(BigDecimal.valueOf(1500000))
                .trangThai(TrangThaiHoaDon.CHUA_THANH_TOAN).build();

        when(hopDongRepository.findById(19L)).thenReturn(Optional.of(hd));
        when(hoaDonRepository.findByHopDongIdAndTrangThaiIn(eq(19L), anyList())).thenReturn(List.of(unpaidInv));
        when(thanhToanRepository.sumSoTienByHoaDonId(59L)).thenReturn(BigDecimal.ZERO);
        when(traPhongRepository.save(any(TraPhong.class))).thenAnswer(inv -> {
            TraPhong tp = inv.getArgument(0);
            tp.setId(109L);
            return tp;
        });
        when(hopDongNguoiThueRepository.findByHopDongId(19L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.existsByNguoiDaiDienIdAndIdNotAndTrangThaiIn(eq(1L), eq(19L), anyList())).thenReturn(false);
        when(hopDongNguoiThueRepository.findByNguoiThueId(1L)).thenReturn(Collections.emptyList());

        ThanhLyHopDongRequest req = ThanhLyHopDongRequest.builder()
                .tienBoiThuong(BigDecimal.valueOf(500000))
                .matCoc(true)
                .ghiChu("Khách tự ý trả phòng trước hạn")
                .build();

        ThanhLyHopDongResponse res = hopDongService.thanhLy(19L, req);

        assertEquals(0, BigDecimal.ZERO.compareTo(res.getTienCocHoanTra()));
        // Khách vẫn phải đóng thêm = 1,500,000 công nợ + 500,000 bồi thường = 2,000,000
        assertEquals(0, BigDecimal.valueOf(2000000).compareTo(res.getTongTienKhachPhaiDongThem()));
        assertTrue(Boolean.TRUE.equals(res.getMatCoc()));
        assertEquals(TrangThaiPhong.TRONG, phongDangThue.getTrangThai());
        assertEquals(TrangThaiHopDong.DA_THANH_LY, hd.getTrangThai());
        verify(thanhToanRepository, never()).save(any());
    }

    @Test
    @DisplayName("Hợp đồng ĐÃ HẾT HẠN: CHẶN xóa thẳng nhưng CHO PHÉP thanh lý hoàn cọc & trả phòng về TRỐNG")
    void expiredContract_CanLiquidateButCannotDeleteBeforeLiquidation() {
        HopDong expiredHd = HopDong.builder()
                .id(20L).maHopDong("HD-2026-020").phong(phongDangThue).nguoiDaiDien(khach1)
                .tienCoc(BigDecimal.valueOf(7000000))
                .ngayKetThuc(LocalDate.now().minusDays(5))
                .trangThai(TrangThaiHopDong.DA_HET_HAN)
                .build();

        when(hopDongRepository.findById(20L)).thenReturn(Optional.of(expiredHd));

        // 1. Thử xóa thẳng khi chưa thanh lý -> Bị chặn
        BusinessException delEx = assertThrows(BusinessException.class, () -> hopDongService.delete(20L));
        assertTrue(delEx.getMessage().contains("Thanh lý"));
        verify(hopDongRepository, never()).deleteById(any());

        // 2. Thanh lý hợp đồng ĐÃ HẾT HẠN -> Thành công & giải phóng phòng
        when(hoaDonRepository.findByHopDongIdAndTrangThaiIn(eq(20L), anyList())).thenReturn(Collections.emptyList());
        when(traPhongRepository.save(any(TraPhong.class))).thenAnswer(inv -> {
            TraPhong tp = inv.getArgument(0);
            tp.setId(110L);
            return tp;
        });
        when(hopDongNguoiThueRepository.findByHopDongId(20L)).thenReturn(Collections.emptyList());
        when(hopDongRepository.existsByNguoiDaiDienIdAndIdNotAndTrangThaiIn(eq(1L), eq(20L), anyList())).thenReturn(false);
        when(hopDongNguoiThueRepository.findByNguoiThueId(1L)).thenReturn(Collections.emptyList());

        ThanhLyHopDongResponse res = hopDongService.thanhLy(20L, ThanhLyHopDongRequest.builder().build());

        assertEquals(0, BigDecimal.valueOf(7000000).compareTo(res.getTienCocHoanTra()));
        assertEquals(TrangThaiHopDong.DA_THANH_LY, expiredHd.getTrangThai());
        assertEquals(TrangThaiPhong.TRONG, phongDangThue.getTrangThai());
    }

    @Test
    @DisplayName("Sửa hợp đồng đổi ngày đóng tiền & giá thuê -> Gửi thông báo so sánh Cũ → Mới chính xác")
    @SuppressWarnings("unchecked")
    void updateHopDong_ChangedFields_TriggersDiffNotification() {
        HopDong hd = HopDong.builder()
                .id(21L)
                .maHopDong("HD-2026-021")
                .phong(phongDangThue)
                .nguoiDaiDien(khach1)
                .ngayBatDau(LocalDate.now().minusMonths(1))
                .ngayKetThuc(LocalDate.now().plusMonths(11))
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(5)
                .quyDinh("Thanh toán đúng hạn")
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        when(hopDongRepository.findById(21L)).thenReturn(Optional.of(hd));
        when(hopDongRepository.save(any(HopDong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hopDongNguoiThueRepository.findByHopDongId(21L)).thenReturn(Collections.emptyList());

        UpdateHopDongRequest req = UpdateHopDongRequest.builder()
                .tienThue(BigDecimal.valueOf(3800000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(10)
                .quyDinh("Thanh toán đúng hạn")
                .build();

        hopDongService.update(21L, req);

        ArgumentCaptor<List<ContractChangeItem>> changesCaptor = ArgumentCaptor.forClass(List.class);
        verify(thongBaoService, times(1)).notifyContractChange(
                eq(hd),
                eq("HOP_DONG_THAY_DOI"),
                contains("HD-2026-021"),
                anyString(),
                changesCaptor.capture(),
                isNull(),
                anyList()
        );

        List<ContractChangeItem> captured = changesCaptor.getValue();
        assertEquals(2, captured.size());
        assertEquals("Giá thuê hàng tháng", captured.get(0).getTruong());
        assertTrue(captured.get(0).getGiaTriCu().contains("3.500.000"));
        assertTrue(captured.get(0).getGiaTriMoi().contains("3.800.000"));
        assertEquals("Ngày đóng tiền hàng tháng", captured.get(1).getTruong());
        assertEquals("Ngày 5 hàng tháng", captured.get(1).getGiaTriCu());
        assertEquals("Ngày 10 hàng tháng", captured.get(1).getGiaTriMoi());
    }

    @Test
    @DisplayName("Sửa hợp đồng nhưng không đổi giá trị nào -> KHÔNG gửi thông báo thừa")
    void updateHopDong_NoChanges_DoesNotSendNotification() {
        HopDong hd = HopDong.builder()
                .id(22L)
                .maHopDong("HD-2026-022")
                .phong(phongDangThue)
                .nguoiDaiDien(khach1)
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(5)
                .quyDinh("Quy định cũ")
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC)
                .build();

        when(hopDongRepository.findById(22L)).thenReturn(Optional.of(hd));
        when(hopDongRepository.save(any(HopDong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hopDongNguoiThueRepository.findByHopDongId(22L)).thenReturn(Collections.emptyList());

        UpdateHopDongRequest req = UpdateHopDongRequest.builder()
                .tienThue(BigDecimal.valueOf(3500000))
                .tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(1)
                .ngayThanhToanHangThang(5)
                .quyDinh("Quy định cũ")
                .build();

        hopDongService.update(22L, req);

        verify(thongBaoService, never()).notifyContractChange(
                any(), anyString(), anyString(), anyString(), anyList(), any(), any());
    }

    @Test
    @DisplayName("Thanh lý (Cách A): tự gom điện/nước & sửa chữa KHACH_THUE còn treo vào Hóa đơn quyết toán, trừ cọc và khóa hoa_don_id")
    void thanhLy_AutoSettlesUnbilledUtilitiesAndTenantRepairs() {
        HopDong hd = HopDong.builder()
                .id(30L).maHopDong("HD-2026-030").phong(phongDangThue).nguoiDaiDien(khach1)
                .ngayBatDau(LocalDate.of(2026, 6, 1)).ngayKetThuc(LocalDate.of(2026, 12, 31))
                .tienThue(BigDecimal.valueOf(3500000)).tienCoc(BigDecimal.valueOf(7000000))
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();

        ChiSoDienNuoc unbilledDien = ChiSoDienNuoc.builder()
                .id(801L).phong(phongDangThue).thang(12).nam(2026).loai(LoaiDienNuoc.DIEN)
                .chiSoCu(BigDecimal.valueOf(100)).chiSoMoi(BigDecimal.valueOf(250))
                .soTieuThu(BigDecimal.valueOf(150)).donGia(BigDecimal.valueOf(4000))
                .thanhTien(BigDecimal.valueOf(600000)).build();

        YeuCauSuaChua unbilledRepair = YeuCauSuaChua.builder()
                .id(901L).maYeuCau("SC-2026-901").phong(phongDangThue).tenThietBi("Khóa cửa")
                .chiPhi(BigDecimal.valueOf(250000)).benChiTra("KHACH_THUE")
                .trangThai(TrangThaiSuaChua.DA_DONG).build();

        when(hopDongRepository.findById(30L)).thenReturn(Optional.of(hd));
        when(hoaDonRepository.findByHopDongIdAndTrangThaiIn(eq(30L), anyList())).thenReturn(Collections.emptyList());
        when(chiSoDienNuocRepository.findByPhongIdAndHoaDonIsNull(1L)).thenReturn(List.of(unbilledDien));
        when(yeuCauSuaChuaRepository.findByPhongIdAndBenChiTraAndTrangThaiInAndHoaDonIsNull(
                eq(1L), eq("KHACH_THUE"), anyList())).thenReturn(List.of(unbilledRepair));
        when(hoaDonRepository.findByMaHoaDon("QT-HD-2026-030")).thenReturn(Optional.empty());
        when(hoaDonRepository.save(any(HoaDon.class))).thenAnswer(inv -> {
            HoaDon invObj = inv.getArgument(0);
            if (invObj.getId() == null) invObj.setId(777L);
            return invObj;
        });
        when(thanhToanRepository.sumSoTienByHoaDonId(777L)).thenReturn(BigDecimal.ZERO);
        when(traPhongRepository.save(any(TraPhong.class))).thenAnswer(inv -> {
            TraPhong tp = inv.getArgument(0);
            tp.setId(555L);
            return tp;
        });
        when(hopDongRepository.save(any(HopDong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(phongRepository.save(any(Phong.class))).thenAnswer(inv -> inv.getArgument(0));
        when(hopDongNguoiThueRepository.findByHopDongId(30L)).thenReturn(Collections.emptyList());

        // 1. Preview trước khi thanh lý phải thấy đúng 850.000 đ khoản treo (kể cả phiếu sửa chữa DA_DONG) và cảnh báo thiếu nước/hóa đơn
        com.phongtro.dto.ThanhLyPreviewResponse preview = hopDongService.previewThanhLy(30L, LocalDate.of(2026, 12, 28));
        assertEquals(0, BigDecimal.valueOf(600000).compareTo(preview.getTienDienChuaLapHoaDon()));
        assertEquals(0, BigDecimal.valueOf(250000).compareTo(preview.getTienSuaChuaChuaLapHoaDon()));
        assertEquals(0, BigDecimal.valueOf(850000).compareTo(preview.getTongKhoanTreo()));
        assertEquals(2, preview.getDanhSachKhoanTreo().size());
        assertTrue(Boolean.TRUE.equals(preview.getCoCanhBaoThieuDuLieu()));
        assertTrue(Boolean.TRUE.equals(preview.getThieuChiSoNuocKyCuoi()));

        // 2. Nếu không xác nhận bỏ qua thiếu dữ liệu -> Backend chặn ngay để không bỏ sót tiền
        BusinessException missingEx = assertThrows(BusinessException.class, () ->
                hopDongService.thanhLy(30L, ThanhLyHopDongRequest.builder()
                        .ngayTraPhong(LocalDate.of(2026, 12, 28))
                        .tienBoiThuong(BigDecimal.ZERO)
                        .matCoc(false)
                        .build()));
        assertTrue(missingEx.getMessage().contains("chưa ghi chỉ số") || missingEx.getMessage().contains("chưa lập hóa đơn"));

        // 3. Khi xác nhận bỏ qua thiếu dữ liệu -> lập hóa đơn QT-HD-2026-030, khấu trừ 850k bằng KHAU_TRU_COC, congNoConLai = 0
        ThanhLyHopDongResponse res = hopDongService.thanhLy(30L,
                ThanhLyHopDongRequest.builder()
                        .ngayTraPhong(LocalDate.of(2026, 12, 28))
                        .tienBoiThuong(BigDecimal.ZERO)
                        .matCoc(false)
                        .xacNhanBoQuaThieuDuLieu(true)
                        .build());

        assertEquals("QT-HD-2026-030", res.getMaHoaDonQuyetToan());
        assertEquals(0, BigDecimal.valueOf(850000).compareTo(res.getKhoanTreoQuyetToan()));
        assertEquals(0, BigDecimal.valueOf(850000).compareTo(res.getTongCongNoTruocKhauTru()));
        assertEquals(0, BigDecimal.valueOf(850000).compareTo(res.getSoTienCocDaKhauTru()));
        assertEquals(0, BigDecimal.ZERO.compareTo(res.getCongNoConLai()));
        assertEquals(0, BigDecimal.valueOf(6150000).compareTo(res.getTienCocHoanTra()));
        assertEquals(0, BigDecimal.ZERO.compareTo(res.getTongTienKhachPhaiDongThem()));
        assertNotNull(unbilledDien.getHoaDon());
        assertEquals(777L, unbilledDien.getHoaDon().getId());
        assertNotNull(unbilledRepair.getHoaDon());
        assertEquals(777L, unbilledRepair.getHoaDon().getId());
        verify(chiSoDienNuocRepository).save(unbilledDien);
        verify(yeuCauSuaChuaRepository).save(unbilledRepair);

        ArgumentCaptor<ThanhToan> paymentCaptor = ArgumentCaptor.forClass(ThanhToan.class);
        verify(thanhToanRepository).save(paymentCaptor.capture());
        assertEquals(PhuongThucThanhToan.KHAU_TRU_COC, paymentCaptor.getValue().getPhuongThuc());
        assertEquals("KHAU_TRU_COC", paymentCaptor.getValue().getKenhThanhToan());
        assertEquals(LoaiHoaDon.QUYET_TOAN, unbilledDien.getHoaDon().getLoaiHoaDon());
        assertEquals(Integer.valueOf(1), unbilledDien.getHoaDon().getConHieuLuc());
    }

    @Test
    @DisplayName("CHẶN chu kỳ thanh toán khác 1 tháng/lần khi tạo và sửa hợp đồng")
    void billingCycle_NonMonthly_ThrowsBusinessException() {
        HopDongRequest createReq = HopDongRequest.builder()
                .phongId(2L).nguoiDaiDienId(1L)
                .ngayBatDau(LocalDate.now()).ngayKetThuc(LocalDate.now().plusMonths(6))
                .tienThue(BigDecimal.valueOf(3500000)).tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(3).ngayThanhToanHangThang(5).build();
        BusinessException createEx = assertThrows(BusinessException.class, () -> hopDongService.create(createReq));
        assertTrue(createEx.getMessage().contains("1 tháng/lần"));

        HopDong hd = HopDong.builder()
                .id(31L).maHopDong("HD-2026-031").phong(phongDangThue).nguoiDaiDien(khach1)
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();
        when(hopDongRepository.findById(31L)).thenReturn(Optional.of(hd));
        UpdateHopDongRequest updateReq = UpdateHopDongRequest.builder()
                .tienThue(BigDecimal.valueOf(3500000)).tienCoc(BigDecimal.valueOf(7000000))
                .chuKyThanhToan(6).ngayThanhToanHangThang(5).build();
        BusinessException updateEx = assertThrows(BusinessException.class, () -> hopDongService.update(31L, updateReq));
        assertTrue(updateEx.getMessage().contains("1 tháng/lần"));
    }

    @Test
    @DisplayName("CHẶN thanh lý nếu ngày trả phòng < ngày bắt đầu hoặc nằm trong tương lai (Phương án A)")
    void thanhLy_InvalidNgayTraPhong_ThrowsBusinessException() {
        LocalDate today = LocalDate.now();
        HopDong hd = HopDong.builder()
                .id(32L).maHopDong("HD-2026-032").phong(phongDangThue).nguoiDaiDien(khach1)
                .ngayBatDau(today.minusDays(10)).ngayKetThuc(today.plusMonths(5))
                .tienThue(BigDecimal.valueOf(3500000)).tienCoc(BigDecimal.valueOf(7000000))
                .trangThai(TrangThaiHopDong.DANG_HIEU_LUC).build();
        when(hopDongRepository.findById(32L)).thenReturn(Optional.of(hd));

        BusinessException beforeStartEx = assertThrows(BusinessException.class, () ->
                hopDongService.thanhLy(32L, ThanhLyHopDongRequest.builder()
                        .ngayTraPhong(today.minusDays(11)).build()));
        assertTrue(beforeStartEx.getMessage().contains("không được nhỏ hơn ngày bắt đầu"));

        BusinessException futureEx = assertThrows(BusinessException.class, () ->
                hopDongService.thanhLy(32L, ThanhLyHopDongRequest.builder()
                        .ngayTraPhong(today.plusDays(1)).build()));
        assertTrue(futureEx.getMessage().contains("không được nằm trong tương lai"));
    }
}
