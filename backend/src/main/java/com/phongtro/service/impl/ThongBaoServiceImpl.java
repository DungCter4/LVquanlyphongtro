package com.phongtro.service.impl;

import com.phongtro.dto.ContractChangeItem;
import com.phongtro.dto.ThongBaoResponse;
import com.phongtro.entity.*;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.*;
import com.phongtro.service.EmailService;
import com.phongtro.service.ThongBaoService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ThongBaoServiceImpl implements ThongBaoService {

    private static final DateTimeFormatter VN_DATETIME_FORMATTER =
            DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");

    private final ThongBaoRepository thongBaoRepository;
    private final ThongBaoNguoiNhanRepository thongBaoNguoiNhanRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final EmailService emailService;

    @Override
    @Transactional(readOnly = true)
    public List<ThongBaoResponse> getMyNotifications(String email) {
        NguoiDung user = findUserByEmail(email);
        return thongBaoNguoiNhanRepository.findByNguoiNhanIdWithDetails(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long countUnread(String email) {
        NguoiDung user = findUserByEmail(email);
        return thongBaoNguoiNhanRepository.countByNguoiNhanIdAndDaDocFalse(user.getId());
    }

    @Override
    @Transactional
    public void markAsRead(Long recipientRecordId, String email) {
        NguoiDung user = findUserByEmail(email);
        ThongBaoNguoiNhan record = thongBaoNguoiNhanRepository.findByIdAndNguoiNhanId(recipientRecordId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Thông báo", recipientRecordId));

        if (!Boolean.TRUE.equals(record.getDaDoc())) {
            record.setDaDoc(true);
            record.setNgayDoc(LocalDateTime.now());
            thongBaoNguoiNhanRepository.save(record);
        }
    }

    @Override
    @Transactional
    public void markAllAsRead(String email) {
        NguoiDung user = findUserByEmail(email);
        List<ThongBaoNguoiNhan> unreadList = thongBaoNguoiNhanRepository.findByNguoiNhanIdAndDaDocFalse(user.getId());
        if (unreadList.isEmpty()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        for (ThongBaoNguoiNhan item : unreadList) {
            item.setDaDoc(true);
            item.setNgayDoc(now);
        }
        thongBaoNguoiNhanRepository.saveAll(unreadList);
    }

    @Override
    @Transactional
    public void notifyContractChange(
            HopDong hopDong,
            String loai,
            String tieuDe,
            String tomTat,
            List<ContractChangeItem> changes,
            NguoiDung actor,
            Collection<NguoiThue> extraTenants) {

        if (hopDong == null) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();
        String actorName = (actor != null && actor.getHoTen() != null && !actor.getHoTen().isBlank())
                ? actor.getHoTen()
                : "Ban quản lý";
        String maHopDong = hopDong.getMaHopDong() != null ? hopDong.getMaHopDong() : "";
        String maPhong = (hopDong.getPhong() != null && hopDong.getPhong().getMaPhong() != null)
                ? hopDong.getPhong().getMaPhong()
                : "";

        RecipientResolution recipients = resolveRecipients(hopDong, extraTenants);
        String webBody = buildWebNotificationText(maHopDong, maPhong, tomTat, changes, actorName, now);

        ThongBao thongBao = thongBaoRepository.save(ThongBao.builder()
                .tieuDe(truncateTitle(tieuDe))
                .noiDung(webBody)
                .loai(loai)
                .nguoiGui(actor)
                .ngayGui(now)
                .trangThai(true)
                .build());

        if (!recipients.webUsers().isEmpty()) {
            List<ThongBaoNguoiNhan> links = new ArrayList<>();
            for (NguoiDung user : recipients.webUsers().values()) {
                links.add(ThongBaoNguoiNhan.builder()
                        .thongBao(thongBao)
                        .nguoiNhan(user)
                        .daDoc(false)
                        .build());
            }
            thongBaoNguoiNhanRepository.saveAll(links);
        } else {
            log.debug("[THONG-BAO] Hợp đồng {} chưa có tài khoản người dùng nào liên kết để hiển thị trên Web.", maHopDong);
        }

        if (!recipients.emailAddresses().isEmpty()) {
            String htmlEmail = buildHtmlEmail(tieuDe, maHopDong, maPhong, tomTat, changes, actorName, now);
            emailService.sendHtmlEmailAsync(new ArrayList<>(recipients.emailAddresses()), tieuDe, htmlEmail);
        }
    }

    private RecipientResolution resolveRecipients(HopDong hopDong, Collection<NguoiThue> extraTenants) {
        List<NguoiThue> allTenants = new ArrayList<>();
        if (hopDong.getNguoiDaiDien() != null) {
            allTenants.add(hopDong.getNguoiDaiDien());
        }
        if (hopDong.getId() != null) {
            List<HopDongNguoiThue> memberLinks = hopDongNguoiThueRepository.findByHopDongId(hopDong.getId());
            if (memberLinks != null) {
                for (HopDongNguoiThue link : memberLinks) {
                    if (link.getNguoiThue() != null) {
                        allTenants.add(link.getNguoiThue());
                    }
                }
            }
        }
        if (extraTenants != null) {
            for (NguoiThue extra : extraTenants) {
                if (extra != null) {
                    allTenants.add(extra);
                }
            }
        }

        Map<Long, NguoiDung> webUsers = new LinkedHashMap<>();
        Set<String> emailAddresses = new LinkedHashSet<>();

        for (NguoiThue tenant : allTenants) {
            NguoiDung account = tenant.getNguoiDung();
            if (account == null && tenant.getEmail() != null && !tenant.getEmail().isBlank()) {
                account = nguoiDungRepository.findByEmail(tenant.getEmail().trim()).orElse(null);
            }

            if (account != null && account.getId() != null) {
                webUsers.putIfAbsent(account.getId(), account);
                addValidEmail(emailAddresses, account.getEmail());
            }
            addValidEmail(emailAddresses, tenant.getEmail());
        }

        return new RecipientResolution(webUsers, emailAddresses);
    }

    private void addValidEmail(Set<String> target, String email) {
        if (email != null) {
            String cleaned = email.trim();
            if (!cleaned.isEmpty() && cleaned.contains("@")) {
                target.add(cleaned.toLowerCase());
            }
        }
    }

    private String buildWebNotificationText(
            String maHopDong,
            String maPhong,
            String tomTat,
            List<ContractChangeItem> changes,
            String actorName,
            LocalDateTime timestamp) {

        StringBuilder sb = new StringBuilder();
        sb.append("Phòng: ").append(maPhong.isEmpty() ? "-" : maPhong)
          .append(" | Mã HĐ: ").append(maHopDong.isEmpty() ? "-" : maHopDong).append("\n");
        sb.append("Người thực hiện: ").append(actorName)
          .append(" (").append(timestamp.format(VN_DATETIME_FORMATTER)).append(")\n");

        if (tomTat != null && !tomTat.isBlank()) {
            sb.append(tomTat.trim()).append("\n");
        }
        if (changes != null) {
            for (ContractChangeItem item : changes) {
                sb.append("• ")
                  .append(item.getTruong())
                  .append(": ")
                  .append(item.getGiaTriCu())
                  .append(" → ")
                  .append(item.getGiaTriMoi())
                  .append("\n");
            }
        }
        sb.append("Lưu ý: Nếu có thắc mắc về thay đổi này, vui lòng liên hệ Chủ trọ / Ban quản lý để trao đổi trực tiếp.");
        return sb.toString();
    }

    private String buildHtmlEmail(
            String tieuDe,
            String maHopDong,
            String maPhong,
            String tomTat,
            List<ContractChangeItem> changes,
            String actorName,
            LocalDateTime timestamp) {

        StringBuilder rows = new StringBuilder();
        if (changes != null) {
            for (ContractChangeItem item : changes) {
                rows.append("<tr>")
                    .append("<td style='padding:10px 12px;border:1px solid #e2e8f0;font-weight:600;color:#1e293b;'>")
                    .append(escapeHtml(item.getTruong())).append("</td>")
                    .append("<td style='padding:10px 12px;border:1px solid #e2e8f0;background:#fef2f2;color:#b91c1c;'>")
                    .append(escapeHtml(item.getGiaTriCu())).append("</td>")
                    .append("<td style='padding:10px 12px;border:1px solid #e2e8f0;background:#ecfdf5;color:#047857;font-weight:700;'>")
                    .append(escapeHtml(item.getGiaTriMoi())).append("</td>")
                    .append("</tr>");
            }
        }

        return """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
                  <div style="background:linear-gradient(135deg,#1d4ed8 0%%,#2563eb 100%%);color:#ffffff;padding:18px 24px;">
                    <div style="font-size:12px;opacity:0.9;text-transform:uppercase;letter-spacing:0.6px;">Hệ thống Quản lý Phòng Trọ</div>
                    <h2 style="margin:6px 0 0;font-size:18px;line-height:1.4;">%s</h2>
                  </div>
                  <div style="padding:20px 24px;color:#334155;font-size:14px;line-height:1.6;">
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;margin-bottom:16px;">
                      <div><strong>Phòng:</strong> %s &nbsp;|&nbsp; <strong>Mã hợp đồng:</strong> %s</div>
                      <div><strong>Người thực hiện:</strong> %s &nbsp;|&nbsp; <strong>Thời gian:</strong> %s</div>
                    </div>
                    <p style="margin:0 0 12px;">%s</p>
                    <table style="width:100%%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
                      <thead>
                        <tr style="background:#f1f5f9;text-align:left;">
                          <th style="padding:10px 12px;border:1px solid #e2e8f0;color:#0f172a;">Hạng mục</th>
                          <th style="padding:10px 12px;border:1px solid #e2e8f0;color:#991b1b;">Trước khi sửa (Cũ)</th>
                          <th style="padding:10px 12px;border:1px solid #e2e8f0;color:#065f46;">Sau khi sửa (Mới)</th>
                        </tr>
                      </thead>
                      <tbody>
                        %s
                      </tbody>
                    </table>
                    <div style="padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;color:#92400e;font-size:13px;">
                      Thông báo này được gửi tự động nhằm đảm bảo tính minh bạch hợp đồng thuê trọ. Nếu có thắc mắc, vui lòng liên hệ trực tiếp Chủ trọ / Ban quản lý hoặc kiểm tra trong mục <strong>Hợp đồng của tôi</strong> trên hệ thống.
                    </div>
                  </div>
                </div>
                """.formatted(
                escapeHtml(tieuDe),
                escapeHtml(maPhong.isEmpty() ? "-" : maPhong),
                escapeHtml(maHopDong.isEmpty() ? "-" : maHopDong),
                escapeHtml(actorName),
                escapeHtml(timestamp.format(VN_DATETIME_FORMATTER)),
                escapeHtml(tomTat != null ? tomTat : ""),
                rows.toString()
        );
    }

    private String escapeHtml(String input) {
        if (input == null) {
            return "";
        }
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private String truncateTitle(String title) {
        if (title == null || title.isBlank()) {
            return "Thông báo cập nhật hợp đồng";
        }
        return title.length() > 200 ? title.substring(0, 197) + "..." : title;
    }

    private NguoiDung findUserByEmail(String email) {
        return nguoiDungRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản người dùng: " + email));
    }

    private ThongBaoResponse toResponse(ThongBaoNguoiNhan record) {
        ThongBao tb = record.getThongBao();
        String senderName = (tb.getNguoiGui() != null && tb.getNguoiGui().getHoTen() != null)
                ? tb.getNguoiGui().getHoTen()
                : "Ban quản lý";

        return ThongBaoResponse.builder()
                .id(record.getId())
                .thongBaoId(tb.getId())
                .tieuDe(tb.getTieuDe())
                .noiDung(tb.getNoiDung())
                .loai(tb.getLoai())
                .tenNguoiGui(senderName)
                .ngayGui(tb.getNgayGui())
                .daDoc(Boolean.TRUE.equals(record.getDaDoc()))
                .ngayDoc(record.getNgayDoc())
                .build();
    }

    private record RecipientResolution(Map<Long, NguoiDung> webUsers, Set<String> emailAddresses) {
    }
}
