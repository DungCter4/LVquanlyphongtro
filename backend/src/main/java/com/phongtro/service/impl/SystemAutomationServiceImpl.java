package com.phongtro.service.impl;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.dto.ContractChangeItem;
import com.phongtro.entity.HoaDon;
import com.phongtro.entity.HopDong;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.repository.*;
import com.phongtro.service.SystemAutomationService;
import com.phongtro.service.ThongBaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SystemAutomationServiceImpl implements SystemAutomationService {

    private static final DateTimeFormatter VN_DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final List<TrangThaiHoaDon> SCAN_INVOICE_STATUSES = List.of(
            TrangThaiHoaDon.CHUA_THANH_TOAN,
            TrangThaiHoaDon.THANH_TOAN_MOT_PHAN,
            TrangThaiHoaDon.QUA_HAN
    );

    private final HoaDonRepository hoaDonRepository;
    private final ThanhToanRepository thanhToanRepository;
    private final HopDongRepository hopDongRepository;
    private final PhongRepository phongRepository;
    private final ThongBaoRepository thongBaoRepository;
    private final ThongBaoService thongBaoService;

    @Override
    @Transactional
    public AutomationRunResult runDailyChecks() {
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfDay = today.atStartOfDay();

        int overdueInvoicesUpdated = 0;
        int expiringContractsUpdated = 0;
        int expiredContractsUpdated = 0;
        int notificationsSent = 0;

        // 1. Quét hóa đơn quá hạn thanh toán
        List<HoaDon> candidateInvoices = hoaDonRepository.findByTrangThaiIn(SCAN_INVOICE_STATUSES);
        for (HoaDon hd : candidateInvoices) {
            if (hd.getHanThanhToan() == null || !hd.getHanThanhToan().isBefore(today)) {
                continue;
            }
            BigDecimal daTra = thanhToanRepository.sumSoTienByHoaDonId(hd.getId());
            if (daTra == null) {
                daTra = BigDecimal.ZERO;
            }
            BigDecimal tongTien = hd.getTongTien() != null ? hd.getTongTien() : BigDecimal.ZERO;
            BigDecimal conLai = tongTien.subtract(daTra);
            if (conLai.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            if (hd.getTrangThai() == TrangThaiHoaDon.CHUA_THANH_TOAN
                    || hd.getTrangThai() == TrangThaiHoaDon.THANH_TOAN_MOT_PHAN) {
                hd.setTrangThai(TrangThaiHoaDon.QUA_HAN);
                hoaDonRepository.save(hd);
                overdueInvoicesUpdated++;
            }

            String maHoaDon = hd.getMaHoaDon();
            if (maHoaDon != null && !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                    "HOA_DON_QUA_HAN", maHoaDon, startOfDay)) {
                String maPhong = hd.getPhong() != null ? hd.getPhong().getMaPhong() : "-";
                String tieuDe = String.format("Hóa đơn quá hạn %s - Phòng %s", maHoaDon, maPhong);
                String noiDung = String.format(
                        "Hệ thống tự động nhắc nhở hóa đơn kỳ %02d/%d của phòng %s đã quá hạn thanh toán (%s).\nSố tiền còn nợ: %,d đ.\nVui lòng thanh toán sớm qua VNPay hoặc VietQR trong mục Hóa đơn của tôi.",
                        hd.getThang(),
                        hd.getNam(),
                        maPhong,
                        hd.getHanThanhToan().format(VN_DATE_FMT),
                        conLai.longValue()
                );
                thongBaoService.notifyPaymentEventToTenants(hd, "HOA_DON_QUA_HAN", tieuDe, noiDung, null);
                notificationsSent++;
            }
        }

        // 2. Quét hợp đồng sắp hết hạn (<= 30 ngày) và đã hết hạn
        LocalDate expiringThreshold = today.plusDays(30);
        List<HopDong> allContracts = hopDongRepository.findAll();
        for (HopDong hd : allContracts) {
            TrangThaiHopDong st = hd.getTrangThai();
            if (st == TrangThaiHopDong.DA_THANH_LY || st == TrangThaiHopDong.DA_HUY) {
                continue;
            }
            if (hd.getNgayKetThuc() == null) {
                continue;
            }

            String maHopDong = hd.getMaHopDong();
            String maPhong = hd.getPhong() != null ? hd.getPhong().getMaPhong() : "-";

            if (hd.getNgayKetThuc().isBefore(today)) {
                if (st != TrangThaiHopDong.DA_HET_HAN) {
                    hd.setTrangThai(TrangThaiHopDong.DA_HET_HAN);
                    hopDongRepository.save(hd);
                    expiredContractsUpdated++;
                }

                if (maHopDong != null && !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                        "HOP_DONG_HET_HAN", maHopDong, startOfDay)) {
                    String tieuDe = String.format("Hợp đồng %s (Phòng %s) đã hết hạn", maHopDong, maPhong);
                    String tomTat = "Hợp đồng thuê phòng đã qua ngày kết thúc nhưng chưa được gia hạn hoặc thanh lý quyết toán:";
                    List<ContractChangeItem> items = List.of(
                            new ContractChangeItem(
                                    "Thời hạn hợp đồng",
                                    "Kết thúc ngày " + hd.getNgayKetThuc().format(VN_DATE_FMT),
                                    "Đã quá hạn - Cần gia hạn / thanh lý"
                            )
                    );
                    thongBaoService.notifyContractChange(
                            hd, "HOP_DONG_HET_HAN", tieuDe, tomTat, items, null, Collections.emptyList());
                    notificationsSent++;
                }
            } else if (!hd.getNgayKetThuc().isAfter(expiringThreshold)) {
                if (st == TrangThaiHopDong.CHO_HIEU_LUC && hd.getNgayBatDau() != null && !hd.getNgayBatDau().isAfter(today)) {
                    if (hd.getPhong() != null && hd.getPhong().getTrangThai() == TrangThaiPhong.DA_DAT) {
                        hd.getPhong().setTrangThai(TrangThaiPhong.DANG_THUE);
                        phongRepository.save(hd.getPhong());
                    }
                }
                if (st == TrangThaiHopDong.DANG_HIEU_LUC || st == TrangThaiHopDong.CHO_HIEU_LUC) {
                    hd.setTrangThai(TrangThaiHopDong.SAP_HET_HAN);
                    hopDongRepository.save(hd);
                    expiringContractsUpdated++;
                }

                if (maHopDong != null && !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                        "HOP_DONG_SAP_HET_HAN", maHopDong, now.minusDays(7))) {
                    long daysLeft = ChronoUnit.DAYS.between(today, hd.getNgayKetThuc());
                    String tieuDe = String.format("Hợp đồng %s (Phòng %s) sắp hết hạn", maHopDong, maPhong);
                    String tomTat = "Hệ thống tự động nhắc nhở thời hạn hợp đồng thuê phòng sắp kết thúc:";
                    List<ContractChangeItem> items = List.of(
                            new ContractChangeItem(
                                    "Ngày kết thúc",
                                    "Còn " + daysLeft + " ngày",
                                    hd.getNgayKetThuc().format(VN_DATE_FMT)
                            )
                    );
                    thongBaoService.notifyContractChange(
                            hd, "HOP_DONG_SAP_HET_HAN", tieuDe, tomTat, items, null, Collections.emptyList());
                    notificationsSent++;
                }
            } else if (st == TrangThaiHopDong.CHO_HIEU_LUC
                    && hd.getNgayBatDau() != null && !hd.getNgayBatDau().isAfter(today)) {
                hd.setTrangThai(TrangThaiHopDong.DANG_HIEU_LUC);
                hopDongRepository.save(hd);
                if (hd.getPhong() != null && hd.getPhong().getTrangThai() == TrangThaiPhong.DA_DAT) {
                    hd.getPhong().setTrangThai(TrangThaiPhong.DANG_THUE);
                    phongRepository.save(hd.getPhong());
                }
            }
        }

        if (overdueInvoicesUpdated + expiringContractsUpdated + expiredContractsUpdated > 0) {
            String summaryTitle = String.format("Tổng hợp quét tự động ngày %s", today.format(VN_DATE_FMT));
            String summaryBody = String.format(
                    "Kết quả rà soát hệ thống lúc %s:\n• Hóa đơn chuyển Quá hạn: %d\n• Hợp đồng chuyển Sắp hết hạn: %d\n• Hợp đồng chuyển Đã hết hạn: %d\n• Thông báo nhắc nhở đã phát hành: %d",
                    now.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")),
                    overdueInvoicesUpdated,
                    expiringContractsUpdated,
                    expiredContractsUpdated,
                    notificationsSent
            );
            thongBaoService.notifySystemAlertToManagers("HE_THONG_TU_DONG", summaryTitle, summaryBody);
        }

        String msg = String.format(
                "Đã quét xong: %d hóa đơn quá hạn, %d hợp đồng sắp hết hạn, %d hợp đồng hết hạn, phát hành %d thông báo.",
                overdueInvoicesUpdated, expiringContractsUpdated, expiredContractsUpdated, notificationsSent);

        return AutomationRunResult.builder()
                .overdueInvoicesUpdated(overdueInvoicesUpdated)
                .expiringContractsUpdated(expiringContractsUpdated)
                .expiredContractsUpdated(expiredContractsUpdated)
                .notificationsSent(notificationsSent)
                .ranAt(now)
                .message(msg)
                .build();
    }
}
