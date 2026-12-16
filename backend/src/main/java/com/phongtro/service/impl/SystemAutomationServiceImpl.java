package com.phongtro.service.impl;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.dto.ContractChangeItem;
import com.phongtro.dto.HoaDonRequest;
import com.phongtro.dto.HoaDonResponse;
import com.phongtro.entity.HoaDon;
import com.phongtro.entity.HopDong;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.repository.*;
import com.phongtro.service.HoaDonService;
import com.phongtro.service.SystemAutomationService;
import com.phongtro.service.ThongBaoService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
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
    private final HoaDonService hoaDonService;

    @Override
    @Transactional
    public AutomationRunResult runDailyChecks() {
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfDay = today.atStartOfDay();

        int autoInvoicesCreated = 0;
        int overdueInvoicesUpdated = 0;
        int expiringContractsUpdated = 0;
        int expiredContractsUpdated = 0;
        int notificationsSent = 0;

        // 1. Quét hóa đơn tới hạn & quá hạn thanh toán
        List<HoaDon> candidateInvoices = hoaDonRepository.findByTrangThaiIn(SCAN_INVOICE_STATUSES);
        for (HoaDon hd : candidateInvoices) {
            if (hd.getHanThanhToan() == null || hd.getHanThanhToan().isAfter(today)) {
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

            boolean isPastDue = hd.getHanThanhToan().isBefore(today);
            if (isPastDue && (hd.getTrangThai() == TrangThaiHoaDon.CHUA_THANH_TOAN
                    || hd.getTrangThai() == TrangThaiHoaDon.THANH_TOAN_MOT_PHAN)) {
                hd.setTrangThai(TrangThaiHoaDon.QUA_HAN);
                hoaDonRepository.save(hd);
                overdueInvoicesUpdated++;
            }

            String maHoaDon = hd.getMaHoaDon();
            if (maHoaDon != null && !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                    "HOA_DON_QUA_HAN", maHoaDon, startOfDay)) {
                String maPhong = hd.getPhong() != null ? hd.getPhong().getMaPhong() : "-";
                String tieuDe = isPastDue
                        ? String.format("Hóa đơn quá hạn %s - Phòng %s", maHoaDon, maPhong)
                        : String.format("Đến hạn thanh toán %s - Phòng %s", maHoaDon, maPhong);
                String statusPhrase = isPastDue ? "đã quá hạn thanh toán" : "đến hạn thanh toán hôm nay";
                String noiDung = String.format(
                        "Hệ thống tự động nhắc nhở hóa đơn kỳ %02d/%d của phòng %s %s (%s).\nSố tiền còn nợ: %,d đ.\nVui lòng thanh toán sớm qua VNPay hoặc VietQR trong mục Hóa đơn của tôi.",
                        hd.getThang(),
                        hd.getNam(),
                        maPhong,
                        statusPhrase,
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

        // 3. Tự động lập hóa đơn tháng hiện tại cho các hợp đồng đã tới ngày đóng tiền hàng tháng
        int curMonth = today.getMonthValue();
        int curYear = today.getYear();
        for (HopDong hd : allContracts) {
            TrangThaiHopDong st = hd.getTrangThai();
            if (st != TrangThaiHopDong.DANG_HIEU_LUC && st != TrangThaiHopDong.SAP_HET_HAN) {
                continue;
            }
            if (hd.getPhong() == null || hd.getNgayBatDau() == null || today.isBefore(hd.getNgayBatDau())) {
                continue;
            }
            if (hd.getNgayKetThuc() != null && today.isAfter(hd.getNgayKetThuc())) {
                continue;
            }
            int payDay = hd.getNgayThanhToanHangThang() != null
                    ? Math.min(28, Math.max(1, hd.getNgayThanhToanHangThang()))
                    : 5;
            if (today.getDayOfMonth() < payDay) {
                continue;
            }
            if (hoaDonRepository.existsByHopDongIdAndThangAndNam(hd.getId(), curMonth, curYear)) {
                continue;
            }

            try {
                LocalDate dueDate = LocalDate.of(curYear, curMonth, payDay);
                if (dueDate.isBefore(today)) {
                    dueDate = today.plusDays(5);
                }
                HoaDonRequest autoReq = HoaDonRequest.builder()
                        .phongId(hd.getPhong().getId())
                        .thang(curMonth)
                        .nam(curYear)
                        .hanThanhToan(dueDate)
                        .ghiChu(String.format("Tự động lập theo ngày đóng tiền (%02d/%d)", curMonth, curYear))
                        .build();

                HoaDonResponse createdRes = hoaDonService.create(autoReq);
                if (createdRes != null) {
                    autoInvoicesCreated++;
                    boolean missingUtility = (createdRes.getTienDien() == null || createdRes.getTienDien().compareTo(BigDecimal.ZERO) == 0)
                            || (createdRes.getTienNuoc() == null || createdRes.getTienNuoc().compareTo(BigDecimal.ZERO) == 0);
                    HoaDon createdEntity = createdRes.getId() != null
                            ? hoaDonRepository.findById(createdRes.getId()).orElse(null)
                            : null;
                    if (createdEntity != null) {
                        if (missingUtility) {
                            createdEntity.setGhiChu(createdEntity.getGhiChu() + " (chưa chốt điện nước)");
                            hoaDonRepository.save(createdEntity);
                        }
                        String maPhong = hd.getPhong().getMaPhong() != null ? hd.getPhong().getMaPhong() : "-";
                        String tieuDe = String.format("Hóa đơn mới kỳ %02d/%d - Phòng %s (%s)",
                                curMonth, curYear, maPhong, createdEntity.getMaHoaDon());
                        String utilityNote = missingUtility
                                ? "\nLưu ý: Điện/nước kỳ này chưa chốt sẽ được cập nhật trước khi thanh toán hoặc cộng dồn vào kỳ sau."
                                : "";
                        String noiDung = String.format(
                                "Hệ thống tự động phát hành hóa đơn tiền phòng kỳ %02d/%d cho phòng %s.\nTổng tiền hiện tại: %,d đ.\nHạn thanh toán: %s.%s",
                                curMonth, curYear, maPhong,
                                createdEntity.getTongTien() != null ? createdEntity.getTongTien().longValue() : 0L,
                                dueDate.format(VN_DATE_FMT),
                                utilityNote
                        );
                        thongBaoService.notifyPaymentEventToTenants(createdEntity, "HOA_DON_MOI", tieuDe, noiDung, null);
                        notificationsSent++;
                    }
                }
            } catch (Exception ex) {
                log.warn("[SystemAutomation] Không thể tự động lập hóa đơn kỳ {}/{} cho hợp đồng {}: {}",
                        curMonth, curYear, hd.getMaHopDong(), ex.getMessage());
            }
        }

        // 4. Quét phát hiện tháng bị SÓT chưa lập hóa đơn & tổng hợp hóa đơn CHƯA ĐÓNG TIỀN -> Báo ngay về Chuông Quản lý
        List<String> missingPeriodAlerts = new ArrayList<>();
        YearMonth currentYm = YearMonth.of(curYear, curMonth);
        YearMonth lookbackFloor = currentYm.minusMonths(5); // Kiểm tra tối đa 6 tháng gần nhất

        for (HopDong hd : allContracts) {
            TrangThaiHopDong st = hd.getTrangThai();
            if (st != TrangThaiHopDong.DANG_HIEU_LUC && st != TrangThaiHopDong.SAP_HET_HAN) {
                continue;
            }
            if (hd.getPhong() == null || hd.getNgayBatDau() == null || today.isBefore(hd.getNgayBatDau())) {
                continue;
            }
            YearMonth startYm = YearMonth.from(hd.getNgayBatDau());
            if (startYm.isBefore(lookbackFloor)) {
                startYm = lookbackFloor;
            }
            int payDay = hd.getNgayThanhToanHangThang() != null
                    ? Math.min(28, Math.max(1, hd.getNgayThanhToanHangThang()))
                    : 5;
            YearMonth endYm = (today.getDayOfMonth() >= payDay) ? currentYm : currentYm.minusMonths(1);
            if (startYm.isAfter(endYm)) {
                continue;
            }

            List<HoaDon> roomInvoices = hoaDonRepository.findByPhongId(hd.getPhong().getId());
            List<String> missingForRoom = new ArrayList<>();
            YearMonth cursor = startYm;
            while (!cursor.isAfter(endYm)) {
                int m = cursor.getMonthValue();
                int y = cursor.getYear();
                boolean hasInvoice = roomInvoices != null && roomInvoices.stream()
                        .anyMatch(inv -> inv.getTrangThai() != TrangThaiHoaDon.DA_HUY
                                && inv.getThang() != null && inv.getThang() == m
                                && inv.getNam() != null && inv.getNam() == y);
                if (!hasInvoice) {
                    missingForRoom.add(String.format("T%02d/%d", m, y));
                }
                cursor = cursor.plusMonths(1);
            }
            if (!missingForRoom.isEmpty()) {
                missingPeriodAlerts.add(String.format("Phòng %s sót %s",
                        hd.getPhong().getMaPhong(), String.join(", ", missingForRoom)));
            }
        }

        List<String> unpaidInvoiceAlerts = new ArrayList<>();
        List<HoaDon> unpaidAll = hoaDonRepository.findByTrangThaiIn(SCAN_INVOICE_STATUSES);
        if (unpaidAll != null) {
            for (HoaDon inv : unpaidAll) {
                BigDecimal paid = thanhToanRepository.sumSoTienByHoaDonId(inv.getId());
                if (paid == null) paid = BigDecimal.ZERO;
                BigDecimal total = inv.getTongTien() != null ? inv.getTongTien() : BigDecimal.ZERO;
                BigDecimal remain = total.subtract(paid);
                if (remain.compareTo(BigDecimal.ZERO) > 0) {
                    String maPhong = inv.getPhong() != null ? inv.getPhong().getMaPhong() : "-";
                    String stLabel = inv.getTrangThai() == TrangThaiHoaDon.QUA_HAN
                            ? "Quá hạn"
                            : (inv.getTrangThai() == TrangThaiHoaDon.THANH_TOAN_MOT_PHAN ? "Đóng 1 phần" : "Chưa đóng");
                    unpaidInvoiceAlerts.add(String.format("Phòng %s (T%02d/%d - %s): còn nợ %,d đ",
                            maPhong, inv.getThang(), inv.getNam(), stLabel, remain.longValue()));
                }
            }
        }

        if (!missingPeriodAlerts.isEmpty() || !unpaidInvoiceAlerts.isEmpty()) {
            String alertDateKey = today.format(VN_DATE_FMT);
            if (!thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                    "CANH_BAO_THU_TIEN", alertDateKey, startOfDay)) {
                StringBuilder sb = new StringBuilder();
                if (!missingPeriodAlerts.isEmpty()) {
                    sb.append("🔴 PHÁT HIỆN SÓT THÁNG CHƯA LẬP HÓA ĐƠN (").append(missingPeriodAlerts.size()).append(" phòng):\n");
                    for (String line : missingPeriodAlerts) {
                        sb.append("  • ").append(line).append("\n");
                    }
                }
                if (!unpaidInvoiceAlerts.isEmpty()) {
                    sb.append("🟠 CÁC THÁNG CHƯA ĐÓNG ĐỦ TIỀN (").append(unpaidInvoiceAlerts.size()).append(" hóa đơn):\n");
                    for (String line : unpaidInvoiceAlerts) {
                        sb.append("  • ").append(line).append("\n");
                    }
                }
                String alertTitle = String.format("Cảnh báo thu tiền & sót kỳ ngày %s (%d sót kỳ, %d chưa đóng)",
                        alertDateKey, missingPeriodAlerts.size(), unpaidInvoiceAlerts.size());
                thongBaoService.notifySystemAlertToManagers("CANH_BAO_THU_TIEN", alertTitle, sb.toString().trim());
                notificationsSent++;
            }
        }

        if (autoInvoicesCreated + overdueInvoicesUpdated + expiringContractsUpdated + expiredContractsUpdated > 0) {
            String summaryTitle = String.format("Tổng hợp quét tự động ngày %s", today.format(VN_DATE_FMT));
            String summaryBody = String.format(
                    "Kết quả rà soát hệ thống lúc %s:\n• Hóa đơn tự động lập mới: %d\n• Hóa đơn chuyển Quá hạn: %d\n• Hợp đồng chuyển Sắp hết hạn: %d\n• Hợp đồng chuyển Đã hết hạn: %d\n• Thông báo nhắc nhở đã phát hành: %d",
                    now.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")),
                    autoInvoicesCreated,
                    overdueInvoicesUpdated,
                    expiringContractsUpdated,
                    expiredContractsUpdated,
                    notificationsSent
            );
            thongBaoService.notifySystemAlertToManagers("HE_THONG_TU_DONG", summaryTitle, summaryBody);
        }

        String msg = String.format(
                "Đã quét xong: tự động lập %d hóa đơn mới, %d hóa đơn quá hạn, %d hợp đồng sắp hết hạn, %d hợp đồng hết hạn, phát hành %d thông báo.",
                autoInvoicesCreated, overdueInvoicesUpdated, expiringContractsUpdated, expiredContractsUpdated, notificationsSent);

        return AutomationRunResult.builder()
                .autoInvoicesCreated(autoInvoicesCreated)
                .overdueInvoicesUpdated(overdueInvoicesUpdated)
                .expiringContractsUpdated(expiringContractsUpdated)
                .expiredContractsUpdated(expiredContractsUpdated)
                .notificationsSent(notificationsSent)
                .ranAt(now)
                .message(msg)
                .build();
    }
}
