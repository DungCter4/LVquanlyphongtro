package com.phongtro.service.impl;

import com.phongtro.dto.DashboardThongKeResponse;
import com.phongtro.entity.HoaDon;
import com.phongtro.entity.Phong;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.TrangThaiSuaChua;
import com.phongtro.repository.*;
import com.phongtro.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final List<TrangThaiHoaDon> DEBT_STATUSES = List.of(
            TrangThaiHoaDon.CHUA_THANH_TOAN,
            TrangThaiHoaDon.THANH_TOAN_MOT_PHAN,
            TrangThaiHoaDon.QUA_HAN
    );

    private static final List<TrangThaiSuaChua> DONE_REPAIR_STATUSES = List.of(
            TrangThaiSuaChua.DA_SUA,
            TrangThaiSuaChua.DA_DONG
    );

    private final PhongRepository phongRepository;
    private final HopDongRepository hopDongRepository;
    private final HoaDonRepository hoaDonRepository;
    private final ThanhToanRepository thanhToanRepository;
    private final YeuCauSuaChuaRepository yeuCauSuaChuaRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardThongKeResponse getThongKeTongQuan() {
        List<Phong> allPhongs = phongRepository.findAll();
        long tongSoPhong = allPhongs.size();
        long phongDangThue = allPhongs.stream().filter(p -> p.getTrangThai() == TrangThaiPhong.DANG_THUE).count();
        long phongTrong = allPhongs.stream().filter(p -> p.getTrangThai() == TrangThaiPhong.TRONG).count();
        long phongDaDat = allPhongs.stream().filter(p -> p.getTrangThai() == TrangThaiPhong.DA_DAT).count();
        long phongDangSuaChua = allPhongs.stream().filter(p -> p.getTrangThai() == TrangThaiPhong.DANG_SUA_CHUA).count();
        long phongChoThanhLy = allPhongs.stream().filter(p -> p.getTrangThai() == TrangThaiPhong.CHO_THANH_LY).count();
        long phongNgungSuDung = allPhongs.stream().filter(p -> p.getTrangThai() == TrangThaiPhong.NGUNG_SU_DUNG).count();

        double tyLeLapDay = tongSoPhong > 0 ? Math.round((phongDangThue * 1000.0) / tongSoPhong) / 10.0 : 0.0;

        BigDecimal doanhThuDuKien = allPhongs.stream()
                .filter(p -> p.getTrangThai() == TrangThaiPhong.DANG_THUE)
                .map(Phong::getGiaThue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Tính tổng công nợ thực tế từ hóa đơn & thanh toán
        List<HoaDon> debtInvoices = hoaDonRepository.findByTrangThaiIn(DEBT_STATUSES);
        BigDecimal tongCongNo = BigDecimal.ZERO;
        long soHoaDonNo = 0;
        for (HoaDon hd : debtInvoices) {
            BigDecimal daTra = thanhToanRepository.sumSoTienByHoaDonId(hd.getId());
            if (daTra == null) daTra = BigDecimal.ZERO;
            BigDecimal conLai = hd.getTongTien().subtract(daTra);
            if (conLai.compareTo(BigDecimal.ZERO) > 0) {
                tongCongNo = tongCongNo.add(conLai);
                soHoaDonNo++;
            }
        }

        // Hợp đồng sắp hết hạn (trạng thái SAP_HET_HAN hoặc còn <= 30 ngày)
        LocalDate threshold = LocalDate.now().plusDays(30);
        long soHopDongSapHetHan = hopDongRepository.findAll().stream()
                .filter(hd -> hd.getTrangThai() == TrangThaiHopDong.SAP_HET_HAN
                        || (hd.getTrangThai() == TrangThaiHopDong.DANG_HIEU_LUC
                            && hd.getNgayKetThuc() != null
                            && !hd.getNgayKetThuc().isAfter(threshold)))
                .count();

        long soYeuCauChuaXong = yeuCauSuaChuaRepository.countByTrangThaiNotIn(DONE_REPAIR_STATUSES);

        return DashboardThongKeResponse.builder()
                .tongSoPhong(tongSoPhong)
                .phongDangThue(phongDangThue)
                .phongTrong(phongTrong)
                .phongDaDat(phongDaDat)
                .phongDangSuaChua(phongDangSuaChua)
                .phongChoThanhLy(phongChoThanhLy)
                .phongNgungSuDung(phongNgungSuDung)
                .tyLeLapDay(tyLeLapDay)
                .doanhThuDuKienThang(doanhThuDuKien)
                .tongCongNoChuaThu(tongCongNo)
                .soHoaDonChuaThanhToan(soHoaDonNo)
                .soHopDongSapHetHan(soHopDongSapHetHan)
                .soYeuCauSuaChuaChuaXong(soYeuCauChuaXong)
                .build();
    }
}
