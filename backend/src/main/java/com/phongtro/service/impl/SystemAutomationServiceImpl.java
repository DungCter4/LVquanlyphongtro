package com.phongtro.service.impl;

import com.phongtro.dto.AutomationRunResult;
import com.phongtro.dto.ContractChangeItem;
import com.phongtro.dto.HoaDonRequest;
import com.phongtro.dto.HoaDonResponse;
import com.phongtro.entity.DangKyThue;
import com.phongtro.entity.HoaDon;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.Phong;
import com.phongtro.entity.ThanhToan;
import com.phongtro.enums.LoaiHoaDon;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiHoaDon;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.TrangThaiThanhToan;
import com.phongtro.enums.XuLyCoc;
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
import java.util.Locale;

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
    private final DangKyThueRepository dangKyThueRepository;
    private final ThongBaoRepository thongBaoRepository;
    private final ThongBaoService thongBaoService;
    private final HoaDonService hoaDonService;

    @Override
    @Transactional
    public AutomationRunResult runDailyChecks() {
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfDay = today.atStartOfDay();

        int upcomingRemindersSent = 0;
        int autoInvoicesCreated = 0;
        int overdueInvoicesUpdated = 0;
        int expiringContractsUpdated = 0;
        int expiredContractsUpdated = 0;
        int expiringDepositsCount = 0;
        int overdueDepositsCount = 0;
        int autoForfeitedDepositsCount = 0;
        int notificationsSent = 0;

        // 0. Dọn các phiên VNPay bỏ dở quá 15 phút (CHO_THANH_TOAN -> THAT_BAI)
        List<ThanhToan> staleVnpay = thanhToanRepository.findByTrangThaiAndKenhThanhToanAndNgayThanhToanBefore(
                TrangThaiThanhToan.CHO_THANH_TOAN, "VNPAY", now.minusMinutes(15));
        if (staleVnpay != null && !staleVnpay.isEmpty()) {
            for (ThanhToan tt : staleVnpay) {
                tt.setTrangThai(TrangThaiThanhToan.THAT_BAI);
                tt.setGhiChu("Phiên VNPay đã hết hạn (quá 15 phút)");
            }
            thanhToanRepository.saveAll(staleVnpay);
        }

        // 1. Quét hợp đồng sắp hết hạn (<= 30 ngày) và đã hết hạn
        LocalDate expiringThreshold = today.plusDays(30);
        List<HopDong> allContracts = hopDongRepository.findAll();
        if (allContracts == null) {
            allContracts = Collections.emptyList();
        }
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

        int curMonth = today.getMonthValue();
        int curYear = today.getYear();

        // 2. Nhắc trước ngày đóng tiền 1–5 ngày (gửi 1 lần duy nhất cho mỗi kỳ tháng)
        for (HopDong hd : allContracts) {
            TrangThaiHopDong st = hd.getTrangThai();
            if (st != TrangThaiHopDong.DANG_HIEU_LUC && st != TrangThaiHopDong.SAP_HET_HAN) {
                continue;
            }
            if (hd.getPhong() == null || hd.getNgayBatDau() == null) {
                continue;
            }
            int payDay = hd.getNgayThanhToanHangThang() != null
                    ? Math.min(28, Math.max(1, hd.getNgayThanhToanHangThang()))
                    : 5;
            LocalDate thisMonthPayDate = LocalDate.of(curYear, curMonth, payDay);
            LocalDate nextPayDate = today.isBefore(thisMonthPayDate) ? thisMonthPayDate : thisMonthPayDate.plusMonths(1);

            if (nextPayDate.isBefore(hd.getNgayBatDau())) {
                continue;
            }
            if (hd.getNgayKetThuc() != null && nextPayDate.isAfter(hd.getNgayKetThuc())) {
                continue;
            }
            long daysUntil = ChronoUnit.DAYS.between(today, nextPayDate);
            if (daysUntil < 1 || daysUntil > 5) {
                continue;
            }

            int targetMonth = nextPayDate.getMonthValue();
            int targetYear = nextPayDate.getYear();
            List<HoaDon> roomInvoices = hoaDonRepository.findByPhongId(hd.getPhong().getId());
            boolean alreadyPaidPeriod = roomInvoices != null && roomInvoices.stream()
                    .anyMatch(inv -> inv.getThang() != null && inv.getThang() == targetMonth
                            && inv.getNam() != null && inv.getNam() == targetYear
                            && inv.getTrangThai() == TrangThaiHoaDon.DA_THANH_TOAN);
            if (alreadyPaidPeriod) {
                continue;
            }

            String maPhong = hd.getPhong().getMaPhong() != null ? hd.getPhong().getMaPhong() : "-";
            String periodTag = String.format("T%02d/%d - Phòng %s", targetMonth, targetYear, maPhong);
            if (!thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                    "NHAC_SAP_DEN_HAN", periodTag, today.minusDays(7).atStartOfDay())) {
                String tieuDe = String.format("Sắp tới ngày đóng tiền %s (Hạn %s)",
                        periodTag, nextPayDate.format(VN_DATE_FMT));
                String noiDung = String.format(
                        "Còn %d ngày nữa là tới ngày thanh toán hóa đơn tiền phòng tháng %02d/%d của phòng %s (ngày %s).\nHệ thống sẽ tự động lập hóa đơn thu tiền vào đúng ngày đóng tiền.\nQuý khách vui lòng chuẩn bị thanh toán đúng hạn qua VNPay hoặc VietQR.",
                        daysUntil, targetMonth, targetYear, maPhong, nextPayDate.format(VN_DATE_FMT)
                );
                thongBaoService.notifyUpcomingPaymentToTenants(hd, tieuDe, noiDung);
                upcomingRemindersSent++;
                notificationsSent++;
            }
        }

        // 3. Tự động lập hóa đơn tháng hiện tại đúng ngày đóng tiền (chạy TRƯỚC bước quét quá hạn để chạy bù nếu bật máy trễ)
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
            if (hoaDonRepository.existsByHopDongIdAndThangAndNamAndLoaiHoaDonAndTrangThaiNot(
                    hd.getId(), curMonth, curYear, LoaiHoaDon.DINH_KY, TrangThaiHoaDon.DA_HUY)) {
                continue;
            }

            try {
                LocalDate scheduledDue = LocalDate.of(curYear, curMonth, payDay);
                LocalDate dueDate = (hd.getNgayBatDau().getYear() == curYear
                        && hd.getNgayBatDau().getMonthValue() == curMonth
                        && hd.getNgayBatDau().isAfter(scheduledDue))
                        ? hd.getNgayBatDau()
                        : scheduledDue;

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

        // 4. Quét hóa đơn đến hạn & quá hạn thanh toán (1 lần khi vừa quá hạn; 5 ngày nếu chưa đóng gì; 15 ngày nếu đóng 1 phần)
        List<HoaDon> candidateInvoices = hoaDonRepository.findByTrangThaiIn(SCAN_INVOICE_STATUSES);
        if (candidateInvoices != null) {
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

                String maHoaDon = hd.getMaHoaDon();
                String maPhong = hd.getPhong() != null ? hd.getPhong().getMaPhong() : "-";

                if (hd.getHanThanhToan().isEqual(today)) {
                    if (maHoaDon != null
                            && !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                                    "HOA_DON_MOI", maHoaDon, startOfDay)
                            && !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                                    "HOA_DON_DEN_HAN", maHoaDon, startOfDay)) {
                        String tieuDe = String.format("Đến hạn thanh toán %s - Phòng %s", maHoaDon, maPhong);
                        String noiDung = String.format(
                                "Hôm nay (%s) là hạn thanh toán hóa đơn kỳ %02d/%d của phòng %s.\nSố tiền còn phải đóng: %,d đ.\nVui lòng thanh toán qua VNPay hoặc VietQR trong mục Hóa đơn của tôi.",
                                hd.getHanThanhToan().format(VN_DATE_FMT),
                                hd.getThang(),
                                hd.getNam(),
                                maPhong,
                                conLai.longValue()
                        );
                        thongBaoService.notifyPaymentEventToTenants(hd, "HOA_DON_DEN_HAN", tieuDe, noiDung, null);
                        notificationsSent++;
                    }
                    continue;
                }

                // Đã quá hạn (hanThanhToan < today)
                if (hd.getTrangThai() == TrangThaiHoaDon.CHUA_THANH_TOAN
                        || hd.getTrangThai() == TrangThaiHoaDon.THANH_TOAN_MOT_PHAN) {
                    hd.setTrangThai(TrangThaiHoaDon.QUA_HAN);
                    hoaDonRepository.save(hd);
                    overdueInvoicesUpdated++;
                }

                if (maHoaDon == null) {
                    continue;
                }

                long overdueDays = ChronoUnit.DAYS.between(hd.getHanThanhToan(), today);
                boolean hasPartialPayment = daTra.compareTo(BigDecimal.ZERO) > 0;
                boolean everNotified = thongBaoRepository.existsByLoaiAndTieuDeContaining("HOA_DON_QUA_HAN", maHoaDon);

                boolean shouldNotify = false;
                if (!everNotified) {
                    shouldNotify = true;
                } else if (!hasPartialPayment) {
                    shouldNotify = !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                            "HOA_DON_QUA_HAN", maHoaDon, today.minusDays(4).atStartOfDay());
                } else {
                    boolean noRecentReminder = !thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                            "HOA_DON_QUA_HAN", maHoaDon, today.minusDays(14).atStartOfDay());
                    if (noRecentReminder) {
                        LocalDateTime lastPaymentAt = findLatestConfirmedPaymentDate(hd.getId());
                        shouldNotify = lastPaymentAt == null || !lastPaymentAt.toLocalDate().isAfter(today.minusDays(15));
                    }
                }

                if (shouldNotify) {
                    Locale vnLocale = Locale.forLanguageTag("vi-VN");
                    String tieuDe = String.format("Quá hạn %d ngày - Hóa đơn %s (Phòng %s)",
                            overdueDays, maHoaDon, maPhong);
                    String paymentSummary = hasPartialPayment
                            ? String.format(vnLocale, "\nĐã thanh toán: %,d đ • Còn thiếu: %,d đ.", daTra.longValue(), conLai.longValue())
                            : String.format(vnLocale, "\nSố tiền còn nợ: %,d đ.", conLai.longValue());
                    String noiDung = String.format(
                            "Hóa đơn kỳ %02d/%d của phòng %s đã quá hạn %d ngày (hạn đóng tiền: %s).%s\nVui lòng thanh toán sớm qua VNPay hoặc VietQR trong mục Hóa đơn của tôi.",
                            hd.getThang(),
                            hd.getNam(),
                            maPhong,
                            overdueDays,
                            hd.getHanThanhToan().format(VN_DATE_FMT),
                            paymentSummary
                    );
                    thongBaoService.notifyPaymentEventToTenants(hd, "HOA_DON_QUA_HAN", tieuDe, noiDung, null);
                    notificationsSent++;
                }
            }
        }

        // 5. Quét phát hiện tháng bị SÓT chưa lập hóa đơn & tổng hợp hóa đơn CHƯA ĐÓNG TIỀN -> Báo ngay về Chuông Quản lý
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
                                && inv.getLoaiHoaDon() != LoaiHoaDon.QUYET_TOAN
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
                    String stLabel;
                    if (inv.getHanThanhToan() != null && inv.getHanThanhToan().isBefore(today)) {
                        long overdueDays = ChronoUnit.DAYS.between(inv.getHanThanhToan(), today);
                        stLabel = "Quá hạn " + overdueDays + " ngày";
                    } else if (inv.getTrangThai() == TrangThaiHoaDon.THANH_TOAN_MOT_PHAN) {
                        stLabel = "Đóng 1 phần";
                    } else {
                        stLabel = "Chưa đóng";
                    }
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

        // 6. Quét phiếu đặt cọc giữ chỗ (Phương án B):
        //    • Trước hạn 1–2 ngày -> nhắc sắp hết hạn (COC_SAP_HET_HAN)
        //    • Quá hạn 1–3 ngày  -> cảnh báo hằng ngày cho quản lý & khách (COC_QUA_HAN)
        //    • Quá hạn > 3 ngày  -> tự động hủy (DA_HUY), đánh dấu mất cọc (MAT_COC), mở lại phòng TRONG
        List<DangKyThue> depositedBookings = dangKyThueRepository.findByTrangThai(TrangThaiDangKy.DA_COC);
        if (depositedBookings != null && !depositedBookings.isEmpty()) {
            Locale vnLocale = Locale.forLanguageTag("vi-VN");
            for (DangKyThue dk : depositedBookings) {
                LocalDate deadline = dk.getHanGiuCoc();
                if (deadline == null) {
                    continue;
                }
                Phong phong = dk.getPhong();
                String maPhong = phong != null && phong.getMaPhong() != null ? phong.getMaPhong() : "-";
                String guestName = dk.getNguoiThue() != null && dk.getNguoiThue().getHoTen() != null
                        ? dk.getNguoiThue().getHoTen()
                        : "Khách đặt phòng";
                String guestPhone = dk.getNguoiThue() != null && dk.getNguoiThue().getSoDienThoai() != null
                        ? dk.getNguoiThue().getSoDienThoai()
                        : "-";
                String bookingTag = "Đơn #" + dk.getId() + " - Phòng " + maPhong;
                long daysUntil = ChronoUnit.DAYS.between(today, deadline);
                long depositAmount = dk.getTienCoc() != null ? dk.getTienCoc().longValue() : 0L;

                if (daysUntil >= 1 && daysUntil <= 2) {
                    if (!thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                            "COC_SAP_HET_HAN", bookingTag, today.minusDays(2).atStartOfDay())) {
                        String guestMsg = String.format(vnLocale,
                                "Phiếu đặt cọc giữ phòng %s (tiền cọc %,d đ) chỉ còn %d ngày nữa là hết hạn (hạn chót: %s). " +
                                        "Quý khách vui lòng đến ký hợp đồng và nhận phòng đúng hạn. " +
                                        "Nếu quá hạn quá %d ngày không nhận phòng hoặc không gia hạn, hệ thống sẽ tự động hủy đơn và không hoàn lại tiền cọc.",
                                maPhong, depositAmount, daysUntil, deadline.format(VN_DATE_FMT),
                                DangKyThueServiceImpl.AUTO_FORFEIT_GRACE_DAYS);
                        thongBaoService.notifyBookingStatusToGuest(dk, guestMsg, null);

                        String mgrTitle = String.format("Cọc sắp hết hạn: %s (Còn %d ngày)", bookingTag, daysUntil);
                        String mgrBody = String.format(vnLocale,
                                "Khách %s (SĐT: %s) đã cọc %,d đ giữ phòng %s, hạn chót nhận phòng: %s (còn %d ngày).\nVui lòng liên hệ nhắc khách đến ký hợp đồng.",
                                guestName, guestPhone, depositAmount, maPhong, deadline.format(VN_DATE_FMT), daysUntil);
                        thongBaoService.notifySystemAlertToManagers("COC_SAP_HET_HAN", mgrTitle, mgrBody);

                        expiringDepositsCount++;
                        notificationsSent++;
                    }
                } else if (daysUntil < 0) {
                    long overdueDays = Math.abs(daysUntil);
                    if (overdueDays <= DangKyThueServiceImpl.AUTO_FORFEIT_GRACE_DAYS) {
                        long graceLeft = DangKyThueServiceImpl.AUTO_FORFEIT_GRACE_DAYS - overdueDays;
                        if (!thongBaoRepository.existsByLoaiAndTieuDeContainingAndNgayGuiAfter(
                                "COC_QUA_HAN", bookingTag, startOfDay)) {
                            String graceNote = graceLeft > 0
                                    ? String.format("Còn %d ngày ân hạn trước khi hệ thống tự động hủy đơn và tịch thu cọc.", graceLeft)
                                    : "Hôm nay là ngày ân hạn cuối cùng; nếu sang ngày mai chưa nhận phòng hoặc gia hạn, hệ thống sẽ tự động hủy đơn và tịch thu cọc.";
                            String guestMsg = String.format(vnLocale,
                                    "Phiếu đặt cọc giữ phòng %s (tiền cọc %,d đ) đã quá hạn %d ngày (hạn chót: %s). %s " +
                                            "Quý khách vui lòng liên hệ ngay quản lý để làm thủ tục nhận phòng hoặc xin gia hạn cọc.",
                                    maPhong, depositAmount, overdueDays, deadline.format(VN_DATE_FMT), graceNote);
                            thongBaoService.notifyBookingStatusToGuest(dk, guestMsg, null);

                            String mgrTitle = String.format("Cọc quá hạn %d ngày: %s", overdueDays, bookingTag);
                            String mgrBody = String.format(vnLocale,
                                    "Khách %s (SĐT: %s) đã quá hạn giữ cọc phòng %s %d ngày (hạn chót: %s, tiền cọc: %,d đ).\n%s\nVui lòng gia hạn cọc, lập hợp đồng hoặc hủy & xử lý cọc tại mục Đặt lịch & Đăng ký thuê.",
                                    guestName, guestPhone, maPhong, overdueDays, deadline.format(VN_DATE_FMT), depositAmount, graceNote);
                            thongBaoService.notifySystemAlertToManagers("COC_QUA_HAN", mgrTitle, mgrBody);

                            overdueDepositsCount++;
                            notificationsSent++;
                        }
                    } else {
                        // Quá hạn > 3 ngày -> Tự động hủy đơn, đánh dấu mất cọc & trả phòng về TRONG
                        dk.setTrangThai(TrangThaiDangKy.DA_HUY);
                        BigDecimal deposit = dk.getTienCoc() != null ? dk.getTienCoc() : BigDecimal.ZERO;
                        if (deposit.compareTo(BigDecimal.ZERO) > 0) {
                            dk.setXuLyCoc(XuLyCoc.MAT_COC);
                            dk.setSoTienMatCoc(deposit);
                            dk.setSoTienHoanCoc(BigDecimal.ZERO);
                        } else {
                            dk.setXuLyCoc(XuLyCoc.CHUA_XU_LY);
                            dk.setSoTienMatCoc(BigDecimal.ZERO);
                            dk.setSoTienHoanCoc(BigDecimal.ZERO);
                        }
                        dk.setLyDoHuy(String.format(
                                "Tự động hủy do quá hạn giữ cọc %d ngày (vượt ngưỡng %d ngày) không đến nhận phòng (mất cọc)",
                                overdueDays, DangKyThueServiceImpl.AUTO_FORFEIT_GRACE_DAYS));
                        dangKyThueRepository.save(dk);

                        if (phong != null && phong.getTrangThai() == TrangThaiPhong.DA_DAT
                                && !dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(
                                phong.getId(), TrangThaiDangKy.DA_COC, dk.getId())) {
                            phong.setTrangThai(TrangThaiPhong.TRONG);
                            phongRepository.save(phong);
                        }

                        String guestMsg = String.format(vnLocale,
                                "Phiếu đặt cọc giữ phòng %s đã bị hệ thống tự động hủy do quá hạn giữ cọc %d ngày (hạn chót: %s, vượt quá %d ngày ân hạn) không đến nhận phòng. " +
                                        "Khoản tiền cọc giữ chỗ %,d đ được ghi nhận mất cọc theo quy định và phòng %s đã được mở lại cho khách khác.",
                                maPhong, overdueDays, deadline.format(VN_DATE_FMT),
                                DangKyThueServiceImpl.AUTO_FORFEIT_GRACE_DAYS, depositAmount, maPhong);
                        thongBaoService.notifyBookingStatusToGuest(dk, guestMsg, null);

                        String mgrTitle = String.format("Tự động hủy cọc quá hạn: %s", bookingTag);
                        String mgrBody = String.format(vnLocale,
                                "Hệ thống đã tự động hủy phiếu đặt cọc #%d của khách %s (SĐT: %s) do quá hạn giữ cọc %d ngày (hạn chót: %s).\n" +
                                        "• Kết quả xử lý cọc: Mất cọc (%,d đ)\n• Trạng thái phòng %s: Đã tự động mở lại TRỐNG.",
                                dk.getId(), guestName, guestPhone, overdueDays,
                                deadline.format(VN_DATE_FMT), depositAmount, maPhong);
                        thongBaoService.notifySystemAlertToManagers("COC_TU_DONG_HUY", mgrTitle, mgrBody);

                        autoForfeitedDepositsCount++;
                        notificationsSent++;
                    }
                }
            }
        }

        if (upcomingRemindersSent + autoInvoicesCreated + overdueInvoicesUpdated
                + expiringContractsUpdated + expiredContractsUpdated
                + expiringDepositsCount + overdueDepositsCount + autoForfeitedDepositsCount > 0) {
            String summaryTitle = String.format("Tổng hợp quét tự động ngày %s", today.format(VN_DATE_FMT));
            String summaryBody = String.format(
                    "Kết quả rà soát hệ thống lúc %s:\n• Nhắc trước hạn (≤ 5 ngày): %d\n• Hóa đơn tự động lập mới: %d\n• Hóa đơn chuyển Quá hạn: %d\n• Hợp đồng chuyển Sắp hết hạn: %d\n• Hợp đồng chuyển Đã hết hạn: %d\n• Cọc sắp hết hạn (≤ 2 ngày): %d\n• Cọc quá hạn (1–3 ngày): %d\n• Cọc tự động hủy (mất cọc > 3 ngày): %d\n• Thông báo nhắc nhở đã phát hành: %d",
                    now.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")),
                    upcomingRemindersSent,
                    autoInvoicesCreated,
                    overdueInvoicesUpdated,
                    expiringContractsUpdated,
                    expiredContractsUpdated,
                    expiringDepositsCount,
                    overdueDepositsCount,
                    autoForfeitedDepositsCount,
                    notificationsSent
            );
            thongBaoService.notifySystemAlertToManagers("HE_THONG_TU_DONG", summaryTitle, summaryBody);
        }

        String msg = String.format(
                "Đã quét xong: nhắc trước hạn %d kỳ, tự động lập %d hóa đơn mới, %d hóa đơn quá hạn, %d hợp đồng sắp hết hạn, %d hợp đồng hết hạn, %d cọc sắp hết hạn, %d cọc quá hạn, %d cọc tự hủy, phát hành %d thông báo.",
                upcomingRemindersSent, autoInvoicesCreated, overdueInvoicesUpdated,
                expiringContractsUpdated, expiredContractsUpdated,
                expiringDepositsCount, overdueDepositsCount, autoForfeitedDepositsCount,
                notificationsSent);

        return AutomationRunResult.builder()
                .upcomingRemindersSent(upcomingRemindersSent)
                .autoInvoicesCreated(autoInvoicesCreated)
                .overdueInvoicesUpdated(overdueInvoicesUpdated)
                .expiringContractsUpdated(expiringContractsUpdated)
                .expiredContractsUpdated(expiredContractsUpdated)
                .expiringDepositsCount(expiringDepositsCount)
                .overdueDepositsCount(overdueDepositsCount)
                .autoForfeitedDepositsCount(autoForfeitedDepositsCount)
                .notificationsSent(notificationsSent)
                .ranAt(now)
                .message(msg)
                .build();
    }

    private LocalDateTime findLatestConfirmedPaymentDate(Long hoaDonId) {
        if (hoaDonId == null) {
            return null;
        }
        List<ThanhToan> payments = thanhToanRepository.findByHoaDonIdOrderByNgayThanhToanDesc(hoaDonId);
        if (payments == null || payments.isEmpty()) {
            return null;
        }
        for (ThanhToan tt : payments) {
            if (tt.getTrangThai() == null || tt.getTrangThai() == TrangThaiThanhToan.THANH_CONG) {
                if (tt.getNgayThanhToan() != null) {
                    return tt.getNgayThanhToan();
                }
            }
        }
        return null;
    }
}
