package com.phongtro.service.impl;

import com.phongtro.dto.DangKyThueResponse;
import com.phongtro.dto.DangKyThueUpdateStatusRequest;
import com.phongtro.dto.ExtendBookingDepositRequest;
import com.phongtro.dto.PublicDangKyThueRequest;
import com.phongtro.entity.DangKyThue;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.VaiTro;
import com.phongtro.enums.XuLyCoc;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.DangKyThueRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.service.DangKyThueService;
import com.phongtro.service.EmailService;
import com.phongtro.service.ThongBaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class DangKyThueServiceImpl implements DangKyThueService {

    public static final int DEFAULT_DEPOSIT_HOLD_DAYS = 7;
    public static final int MAX_DEPOSIT_HOLD_DAYS = 30;
    public static final int MAX_EXTEND_HOLD_DAYS = 60;
    public static final int AUTO_FORFEIT_GRACE_DAYS = 3;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter VN_DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final DangKyThueRepository dangKyThueRepository;
    private final PhongRepository phongRepository;
    private final NguoiThueRepository nguoiThueRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final ThongBaoService thongBaoService;
    private final EmailService emailService;

    @Override
    @Transactional
    public DangKyThueResponse createPublicBooking(PublicDangKyThueRequest request, String authenticatedEmail) {
        Phong phong = phongRepository.findById(request.getPhongId())
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", request.getPhongId()));

        if (phong.getTrangThai() != TrangThaiPhong.TRONG
                && phong.getTrangThai() != TrangThaiPhong.CHO_THANH_LY) {
            throw new BusinessException(String.format(
                    "Phòng %s hiện không mở đăng ký thuê (trạng thái hiện tại: %s)!",
                    phong.getMaPhong(), phong.getTrangThai()));
        }

        Integer soNguoiO = request.getSoNguoiO();
        if (soNguoiO != null) {
            if (soNguoiO < 1) {
                throw new BusinessException("Số người dự kiến ở phải lớn hơn hoặc bằng 1!");
            }
            if (phong.getSoNguoiToiDa() != null && soNguoiO > phong.getSoNguoiToiDa()) {
                throw new BusinessException(String.format(
                        "Số người ở (%d người) vượt quá sức chứa tối đa của phòng %s (%d người)!",
                        soNguoiO, phong.getMaPhong(), phong.getSoNguoiToiDa()));
            }
        }

        String cleanedName = request.getHoTen().trim();
        String cleanedPhone = request.getSoDienThoai().trim();
        String cleanedEmail = (request.getEmail() != null && !request.getEmail().isBlank())
                ? request.getEmail().trim().toLowerCase()
                : null;
        String cleanedCccd = (request.getCccd() != null && !request.getCccd().isBlank())
                ? request.getCccd().trim()
                : null;

        NguoiThue nguoiThue = resolveOrCreateGuestTenant(
                cleanedName, cleanedPhone, cleanedEmail, cleanedCccd, authenticatedEmail);

        LocalDate ngayDuKienNhan = request.getNgayDuKienNhan() != null
                ? request.getNgayDuKienNhan()
                : LocalDate.now().plusDays(3);

        DangKyThue saved = dangKyThueRepository.save(DangKyThue.builder()
                .nguoiThue(nguoiThue)
                .phong(phong)
                .ngayDangKy(LocalDate.now())
                .ngayDuKienNhan(ngayDuKienNhan)
                .tienCoc(BigDecimal.ZERO)
                .trangThai(TrangThaiDangKy.CHO_XAC_NHAN)
                .ghiChu(request.getGhiChu() != null ? request.getGhiChu().trim() : null)
                .hoTenKhach(cleanedName)
                .soDienThoaiKhach(cleanedPhone)
                .emailKhach(cleanedEmail)
                .soNguoiO(soNguoiO != null ? soNguoiO : 1)
                .build());

        thongBaoService.notifyBookingCreatedToManagers(saved);

        if (cleanedEmail != null && cleanedEmail.contains("@")) {
            String subject = String.format("Phòng Trọ Xanh - Đã tiếp nhận lịch xem phòng %s", phong.getMaPhong());
            String html = buildGuestReceiptHtml(phong, cleanedName, cleanedPhone, ngayDuKienNhan, saved.getSoNguoiO());
            emailService.sendHtmlEmailAsync(List.of(cleanedEmail), subject, html);
        }

        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DangKyThueResponse> getAll(TrangThaiDangKy trangThai, Long phongId) {
        List<DangKyThue> list = (trangThai != null)
                ? dangKyThueRepository.findByTrangThaiOrderByCreatedAtDescIdDesc(trangThai)
                : dangKyThueRepository.findAllByOrderByCreatedAtDescIdDesc();

        return list.stream()
                .filter(d -> phongId == null || (d.getPhong() != null && phongId.equals(d.getPhong().getId())))
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public DangKyThueResponse updateStatus(Long id, DangKyThueUpdateStatusRequest request, String actorEmail) {
        DangKyThue booking = dangKyThueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Đăng ký thuê", id));

        if (booking.getTrangThai() == TrangThaiDangKy.DA_LAP_HOP_DONG) {
            throw new BusinessException("Đơn đăng ký này đã lập hợp đồng, không thể thay đổi trạng thái!");
        }

        Phong phong = booking.getPhong();
        TrangThaiDangKy previousStatus = booking.getTrangThai();
        TrangThaiDangKy newStatus = request.getTrangThai();
        NguoiDung actor = (actorEmail != null) ? nguoiDungRepository.findByEmail(actorEmail).orElse(null) : null;
        LocalDate today = LocalDate.now();

        if (newStatus == TrangThaiDangKy.DA_COC) {
            if (phong.getTrangThai() == TrangThaiPhong.DANG_THUE
                    || phong.getTrangThai() == TrangThaiPhong.DANG_SUA_CHUA
                    || phong.getTrangThai() == TrangThaiPhong.NGUNG_SU_DUNG) {
                throw new BusinessException(String.format(
                        "Không thể giữ chỗ/đặt cọc vì phòng %s đang ở trạng thái %s!",
                        phong.getMaPhong(), phong.getTrangThai()));
            }
            if (dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(
                    phong.getId(), TrangThaiDangKy.DA_COC, booking.getId())) {
                throw new BusinessException(String.format(
                        "Phòng %s đã có khách khác đặt cọc giữ chỗ trước!", phong.getMaPhong()));
            }
            if (request.getTienCoc() != null) {
                if (request.getTienCoc().compareTo(BigDecimal.ZERO) < 0) {
                    throw new BusinessException("Tiền cọc giữ chỗ không được âm!");
                }
                booking.setTienCoc(request.getTienCoc());
            } else if (booking.getTienCoc() == null) {
                booking.setTienCoc(BigDecimal.ZERO);
            }

            LocalDate hanGiuCoc;
            if (request.getHanGiuCoc() != null) {
                if (request.getHanGiuCoc().isBefore(today)) {
                    throw new BusinessException("Hạn giữ cọc không được nhỏ hơn ngày hôm nay!");
                }
                if (request.getHanGiuCoc().isAfter(today.plusDays(MAX_DEPOSIT_HOLD_DAYS))) {
                    throw new BusinessException(String.format(
                            "Hạn giữ cọc tối đa là %d ngày kể từ hôm nay!", MAX_DEPOSIT_HOLD_DAYS));
                }
                hanGiuCoc = request.getHanGiuCoc();
            } else if (booking.getNgayDuKienNhan() != null
                    && !booking.getNgayDuKienNhan().isBefore(today)
                    && !booking.getNgayDuKienNhan().isAfter(today.plusDays(MAX_DEPOSIT_HOLD_DAYS))) {
                hanGiuCoc = booking.getNgayDuKienNhan();
            } else {
                hanGiuCoc = today.plusDays(DEFAULT_DEPOSIT_HOLD_DAYS);
            }

            booking.setNgayDatCoc(today);
            booking.setHanGiuCoc(hanGiuCoc);
            booking.setXuLyCoc(XuLyCoc.CHUA_XU_LY);
            booking.setSoTienHoanCoc(BigDecimal.ZERO);
            booking.setSoTienMatCoc(BigDecimal.ZERO);

            if (phong.getTrangThai() == TrangThaiPhong.TRONG) {
                phong.setTrangThai(TrangThaiPhong.DA_DAT);
                phongRepository.save(phong);
            }
        } else if (newStatus == TrangThaiDangKy.DA_HUY) {
            if (previousStatus == TrangThaiDangKy.DA_COC) {
                if (actor != null && actor.getVaiTro() == VaiTro.NHAN_VIEN) {
                    throw new BusinessException(
                            "Chỉ Quản trị viên hoặc Chủ trọ / Quản lý mới có quyền hủy và xử lý mất cọc / hoàn cọc!",
                            HttpStatus.FORBIDDEN);
                }
                BigDecimal tienCoc = booking.getTienCoc() != null ? booking.getTienCoc() : BigDecimal.ZERO;
                if (tienCoc.compareTo(BigDecimal.ZERO) > 0) {
                    XuLyCoc xuLy = (request.getXuLyCoc() != null && request.getXuLyCoc() != XuLyCoc.CHUA_XU_LY)
                            ? request.getXuLyCoc()
                            : XuLyCoc.MAT_COC;
                    if (xuLy == XuLyCoc.MAT_COC) {
                        booking.setXuLyCoc(XuLyCoc.MAT_COC);
                        booking.setSoTienMatCoc(tienCoc);
                        booking.setSoTienHoanCoc(BigDecimal.ZERO);
                    } else if (xuLy == XuLyCoc.HOAN_COC) {
                        booking.setXuLyCoc(XuLyCoc.HOAN_COC);
                        booking.setSoTienHoanCoc(tienCoc);
                        booking.setSoTienMatCoc(BigDecimal.ZERO);
                    } else if (xuLy == XuLyCoc.HOAN_MOT_PHAN) {
                        BigDecimal hoan = request.getSoTienHoanCoc();
                        if (hoan == null || hoan.compareTo(BigDecimal.ZERO) <= 0 || hoan.compareTo(tienCoc) >= 0) {
                            throw new BusinessException(
                                    "Số tiền hoàn cọc một phần phải lớn hơn 0 và nhỏ hơn số tiền cọc đã thu!");
                        }
                        booking.setXuLyCoc(XuLyCoc.HOAN_MOT_PHAN);
                        booking.setSoTienHoanCoc(hoan);
                        booking.setSoTienMatCoc(tienCoc.subtract(hoan));
                    }
                }
            }
            String reason = (request.getLyDoHuy() != null && !request.getLyDoHuy().isBlank())
                    ? request.getLyDoHuy().trim()
                    : (booking.getXuLyCoc() == XuLyCoc.MAT_COC
                            ? "Khách không đến nhận phòng đúng hạn (bỏ cọc)"
                            : null);
            booking.setLyDoHuy(reason);
            if (phong.getTrangThai() == TrangThaiPhong.DA_DAT
                    && !dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(
                            phong.getId(), TrangThaiDangKy.DA_COC, booking.getId())) {
                phong.setTrangThai(TrangThaiPhong.TRONG);
                phongRepository.save(phong);
            }
        } else if (newStatus == TrangThaiDangKy.DA_XAC_NHAN && previousStatus == TrangThaiDangKy.DA_COC) {
            if (phong.getTrangThai() == TrangThaiPhong.DA_DAT
                    && !dangKyThueRepository.existsByPhongIdAndTrangThaiAndIdNot(
                            phong.getId(), TrangThaiDangKy.DA_COC, booking.getId())) {
                phong.setTrangThai(TrangThaiPhong.TRONG);
                phongRepository.save(phong);
            }
        }

        if (request.getGhiChu() != null && !request.getGhiChu().isBlank()) {
            booking.setGhiChu(request.getGhiChu().trim());
        }

        booking.setTrangThai(newStatus);
        DangKyThue saved = dangKyThueRepository.save(booking);

        String detailMessage = buildStatusDetailMessage(saved);
        thongBaoService.notifyBookingStatusToGuest(saved, detailMessage, actor);

        return toResponse(saved);
    }

    @Override
    @Transactional
    public DangKyThueResponse extendDeposit(Long id, ExtendBookingDepositRequest request, String actorEmail) {
        DangKyThue booking = dangKyThueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Đăng ký thuê", id));

        if (booking.getTrangThai() != TrangThaiDangKy.DA_COC) {
            throw new BusinessException("Chỉ có thể gia hạn giữ cọc đối với đơn đang ở trạng thái Đã đặt cọc!");
        }

        LocalDate today = LocalDate.now();
        LocalDate newDeadline = request.getHanGiuCocMoi();
        if (newDeadline == null) {
            throw new BusinessException("Vui lòng chọn hạn giữ cọc mới!");
        }
        if (newDeadline.isBefore(today)) {
            throw new BusinessException("Hạn giữ cọc mới không được nhỏ hơn ngày hôm nay!");
        }
        if (booking.getHanGiuCoc() != null && !newDeadline.isAfter(booking.getHanGiuCoc())) {
            throw new BusinessException(String.format(
                    "Hạn giữ cọc mới phải lớn hơn hạn giữ cọc hiện tại (%s)!",
                    booking.getHanGiuCoc().format(VN_DATE_FMT)));
        }
        if (newDeadline.isAfter(today.plusDays(MAX_EXTEND_HOLD_DAYS))) {
            throw new BusinessException(String.format(
                    "Hạn giữ cọc mới không được vượt quá %d ngày kể từ hôm nay!", MAX_EXTEND_HOLD_DAYS));
        }

        LocalDate oldDeadline = booking.getHanGiuCoc();
        booking.setHanGiuCoc(newDeadline);
        if (booking.getNgayDatCoc() == null) {
            booking.setNgayDatCoc(booking.getNgayDangKy() != null ? booking.getNgayDangKy() : today);
        }
        if (request.getGhiChu() != null && !request.getGhiChu().isBlank()) {
            String extra = request.getGhiChu().trim();
            booking.setGhiChu((booking.getGhiChu() != null && !booking.getGhiChu().isBlank())
                    ? booking.getGhiChu() + " | Gia hạn: " + extra
                    : "Gia hạn: " + extra);
        }

        DangKyThue saved = dangKyThueRepository.save(booking);
        NguoiDung actor = (actorEmail != null) ? nguoiDungRepository.findByEmail(actorEmail).orElse(null) : null;
        String maPhong = saved.getPhong() != null ? saved.getPhong().getMaPhong() : "-";
        String oldStr = oldDeadline != null ? oldDeadline.format(VN_DATE_FMT) : "Chưa đặt";
        String detail = String.format(
                "Ban quản lý đã gia hạn thời gian giữ cọc phòng %s cho bạn.\nHạn giữ cọc cũ: %s → Hạn giữ cọc mới: %s.%s\nVui lòng đến ký hợp đồng nhận phòng đúng hạn để tránh phát sinh mất cọc.",
                maPhong,
                oldStr,
                newDeadline.format(VN_DATE_FMT),
                (request.getGhiChu() != null && !request.getGhiChu().isBlank()) ? "\nGhi chú: " + request.getGhiChu().trim() : ""
        );
        thongBaoService.notifyBookingStatusToGuest(saved, detail, actor);

        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        DangKyThue booking = dangKyThueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Đăng ký thuê", id));
        if (booking.getTrangThai() != TrangThaiDangKy.DA_HUY
                && booking.getTrangThai() != TrangThaiDangKy.DA_LAP_HOP_DONG) {
            throw new BusinessException(
                    "Chỉ được xóa các đơn đã lập hợp đồng hoặc đã hủy! Với đơn đang giữ cọc/chờ xử lý, vui lòng bấm Hủy trước.");
        }
        dangKyThueRepository.delete(booking);
    }

    private NguoiThue resolveOrCreateGuestTenant(
            String hoTen,
            String phone,
            String email,
            String cccd,
            String authenticatedEmail) {

        NguoiDung loggedInUser = null;
        if (authenticatedEmail != null && !authenticatedEmail.isBlank()) {
            loggedInUser = nguoiDungRepository.findByEmail(authenticatedEmail.trim()).orElse(null);
            if (loggedInUser != null) {
                Optional<NguoiThue> byUser = nguoiThueRepository.findByNguoiDungId(loggedInUser.getId());
                if (byUser.isPresent()) {
                    return byUser.get();
                }
            }
        }

        Optional<NguoiThue> byPhone = nguoiThueRepository.findBySoDienThoai(phone);
        if (byPhone.isPresent()) {
            return byPhone.get();
        }

        if (email != null) {
            Optional<NguoiThue> byEmail = nguoiThueRepository.findByEmail(email);
            if (byEmail.isPresent()) {
                return byEmail.get();
            }
        }

        if (cccd != null) {
            Optional<NguoiThue> byCccd = nguoiThueRepository.findByCccd(cccd);
            if (byCccd.isPresent()) {
                return byCccd.get();
            }
        }

        String resolvedCccd = (cccd != null && !nguoiThueRepository.existsByCccd(cccd))
                ? cccd
                : generateTempCccd(phone);

        return nguoiThueRepository.save(NguoiThue.builder()
                .hoTen(hoTen)
                .cccd(resolvedCccd)
                .soDienThoai(phone)
                .email(email)
                .trangThai("MOI_TAO")
                .nguoiDung(loggedInUser)
                .build());
    }

    private String generateTempCccd(String phone) {
        String digits = phone.replaceAll("\\D+", "");
        if (digits.length() > 12) {
            digits = digits.substring(digits.length() - 12);
        }
        String base = "DK" + (digits.isEmpty() ? String.valueOf(System.currentTimeMillis() % 1_000_000_000L) : digits);
        if (base.length() > 20) {
            base = base.substring(0, 20);
        }
        if (!nguoiThueRepository.existsByCccd(base)) {
            return base;
        }
        String candidate;
        do {
            String prefix = base.length() > 14 ? base.substring(0, 14) : base;
            int suffix = 1000 + RANDOM.nextInt(9000);
            candidate = prefix + "-" + suffix;
        } while (nguoiThueRepository.existsByCccd(candidate));
        return candidate;
    }

    private String buildStatusDetailMessage(DangKyThue d) {
        String maPhong = d.getPhong() != null ? d.getPhong().getMaPhong() : "-";
        String dateStr = d.getNgayDuKienNhan() != null ? d.getNgayDuKienNhan().format(VN_DATE_FMT) : "Linh hoạt";
        String holdDueStr = d.getHanGiuCoc() != null ? d.getHanGiuCoc().format(VN_DATE_FMT) : dateStr;
        return switch (d.getTrangThai()) {
            case DA_XAC_NHAN -> String.format(
                    "Ban quản lý đã xác nhận lịch xem phòng %s cho bạn (Ngày dự kiến: %s).\nVui lòng đến đúng hẹn hoặc liên hệ chủ trọ khi cần dời lịch.",
                    maPhong, dateStr);
            case DA_COC -> String.format(
                    "Phòng %s đã được xác nhận đặt cọc giữ chỗ thành công với số tiền %,d đ.\nHạn chót giữ cọc & nhận phòng: %s.\nLưu ý: Nếu quá hạn quá %d ngày mà không đến ký hợp đồng hoặc không liên hệ gia hạn, hệ thống sẽ tự động hủy giữ phòng (mất cọc) và mở lại phòng.",
                    maPhong,
                    d.getTienCoc() != null ? d.getTienCoc().longValue() : 0L,
                    holdDueStr,
                    AUTO_FORFEIT_GRACE_DAYS);
            case DA_HUY -> {
                String depositInfo = "";
                if (d.getXuLyCoc() == XuLyCoc.MAT_COC && d.getSoTienMatCoc() != null && d.getSoTienMatCoc().compareTo(BigDecimal.ZERO) > 0) {
                    depositInfo = String.format("\nXử lý tiền cọc: Tịch thu tiền cọc %,d đ do không nhận phòng / bỏ cọc.", d.getSoTienMatCoc().longValue());
                } else if (d.getXuLyCoc() == XuLyCoc.HOAN_COC && d.getSoTienHoanCoc() != null && d.getSoTienHoanCoc().compareTo(BigDecimal.ZERO) > 0) {
                    depositInfo = String.format("\nXử lý tiền cọc: Hoàn trả 100%% tiền cọc (%,d đ) cho khách.", d.getSoTienHoanCoc().longValue());
                } else if (d.getXuLyCoc() == XuLyCoc.HOAN_MOT_PHAN) {
                    depositInfo = String.format("\nXử lý tiền cọc: Hoàn trả %,d đ • Giữ lại %,d đ.",
                            d.getSoTienHoanCoc() != null ? d.getSoTienHoanCoc().longValue() : 0L,
                            d.getSoTienMatCoc() != null ? d.getSoTienMatCoc().longValue() : 0L);
                }
                yield String.format(
                        "Yêu cầu đặt lịch / đăng ký thuê phòng %s đã bị hủy.%s%s",
                        maPhong,
                        depositInfo,
                        (d.getLyDoHuy() != null && !d.getLyDoHuy().isBlank()) ? "\nLý do: " + d.getLyDoHuy() : "");
            }
            default -> String.format("Trạng thái đăng ký thuê phòng %s đã được cập nhật.", maPhong);
        };
    }

    private String buildGuestReceiptHtml(
            Phong phong,
            String guestName,
            String phone,
            LocalDate ngayDuKien,
            Integer soNguoiO) {
        String khu = phong.getKhuNha() != null ? phong.getKhuNha().getTenKhu() : "";
        String dateStr = ngayDuKien != null ? ngayDuKien.format(VN_DATE_FMT) : "Linh hoạt";
        return """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
                  <div style="background:linear-gradient(135deg,#047857 0%%,#059669 100%%);color:#ffffff;padding:18px 24px;">
                    <div style="font-size:12px;opacity:0.9;">PHÒNG TRỌ XANH</div>
                    <h2 style="margin:6px 0 0;font-size:18px;">Đã tiếp nhận lịch hẹn xem phòng %s</h2>
                  </div>
                  <div style="padding:20px 24px;color:#334155;font-size:14px;line-height:1.6;">
                    <p>Xin chào <strong>%s</strong>,</p>
                    <p>Hệ thống đã ghi nhận yêu cầu xem phòng / đăng ký thuê của bạn với thông tin sau:</p>
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;margin:12px 0;">
                      <div><strong>Phòng:</strong> %s (%s)</div>
                      <div><strong>Số điện thoại liên hệ:</strong> %s</div>
                      <div><strong>Ngày dự kiến xem/nhận phòng:</strong> %s</div>
                      <div><strong>Số người dự kiến ở:</strong> %d người</div>
                    </div>
                    <p style="margin-top:12px;">Chủ trọ / Ban quản lý sẽ liên hệ xác nhận trong thời gian sớm nhất.</p>
                  </div>
                </div>
                """.formatted(
                escapeHtml(phong.getMaPhong()),
                escapeHtml(guestName),
                escapeHtml(phong.getMaPhong()),
                escapeHtml(khu),
                escapeHtml(phone),
                escapeHtml(dateStr),
                soNguoiO != null ? soNguoiO : 1
        );
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private DangKyThueResponse toResponse(DangKyThue d) {
        Phong p = d.getPhong();
        NguoiThue nt = d.getNguoiThue();
        String hoTen = (d.getHoTenKhach() != null && !d.getHoTenKhach().isBlank())
                ? d.getHoTenKhach()
                : (nt != null ? nt.getHoTen() : "");
        String phone = (d.getSoDienThoaiKhach() != null && !d.getSoDienThoaiKhach().isBlank())
                ? d.getSoDienThoaiKhach()
                : (nt != null ? nt.getSoDienThoai() : "");
        String email = (d.getEmailKhach() != null && !d.getEmailKhach().isBlank())
                ? d.getEmailKhach()
                : (nt != null ? nt.getEmail() : null);

        Long soNgayConLaiCoc = null;
        Long soNgayQuaHanCoc = 0L;
        if (d.getTrangThai() == TrangThaiDangKy.DA_COC && d.getHanGiuCoc() != null) {
            long diff = ChronoUnit.DAYS.between(LocalDate.now(), d.getHanGiuCoc());
            soNgayConLaiCoc = diff;
            soNgayQuaHanCoc = diff < 0 ? Math.abs(diff) : 0L;
        }

        return DangKyThueResponse.builder()
                .id(d.getId())
                .phongId(p != null ? p.getId() : null)
                .maPhong(p != null ? p.getMaPhong() : "")
                .tenPhong(p != null ? p.getTenPhong() : "")
                .tenKhu(p != null && p.getKhuNha() != null ? p.getKhuNha().getTenKhu() : null)
                .giaThue(p != null ? p.getGiaThue() : BigDecimal.ZERO)
                .trangThaiPhong(p != null ? p.getTrangThai() : null)
                .soNguoiToiDa(p != null ? p.getSoNguoiToiDa() : null)
                .nguoiThueId(nt != null ? nt.getId() : null)
                .hoTen(hoTen)
                .soDienThoai(phone)
                .email(email)
                .cccd(nt != null ? nt.getCccd() : null)
                .ngayDangKy(d.getNgayDangKy())
                .ngayDuKienNhan(d.getNgayDuKienNhan())
                .soNguoiO(d.getSoNguoiO() != null ? d.getSoNguoiO() : 1)
                .tienCoc(d.getTienCoc() != null ? d.getTienCoc() : BigDecimal.ZERO)
                .ngayDatCoc(d.getNgayDatCoc())
                .hanGiuCoc(d.getHanGiuCoc())
                .xuLyCoc(d.getXuLyCoc() != null ? d.getXuLyCoc() : XuLyCoc.CHUA_XU_LY)
                .soTienHoanCoc(d.getSoTienHoanCoc() != null ? d.getSoTienHoanCoc() : BigDecimal.ZERO)
                .soTienMatCoc(d.getSoTienMatCoc() != null ? d.getSoTienMatCoc() : BigDecimal.ZERO)
                .soNgayConLaiCoc(soNgayConLaiCoc)
                .soNgayQuaHanCoc(soNgayQuaHanCoc)
                .trangThai(d.getTrangThai())
                .ghiChu(d.getGhiChu())
                .lyDoHuy(d.getLyDoHuy())
                .createdAt(d.getCreatedAt())
                .updatedAt(d.getUpdatedAt())
                .build();
    }
}
