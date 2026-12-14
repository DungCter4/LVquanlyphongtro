package com.phongtro.service.impl;

import com.phongtro.dto.*;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.HopDongNguoiThue;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.HopDongNguoiThueRepository;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.security.JwtUtil;
import com.phongtro.service.AuthService;
import com.phongtro.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final List<TrangThaiHopDong> ACTIVE_CONTRACT_STATUSES =
            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN);

    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_OTP_ATTEMPTS = 5;

    private final NguoiDungRepository nguoiDungRepository;
    private final NguoiThueRepository nguoiThueRepository;
    private final HopDongRepository hopDongRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;

    private final ConcurrentHashMap<String, OtpEntry> otpStore = new ConcurrentHashMap<>();
    private final SecureRandom secureRandom = new SecureRandom();

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase(Locale.ROOT) : "";
        NguoiDung user = nguoiDungRepository.findByEmail(email)
                .orElseThrow(() -> new BusinessException("Email hoặc mật khẩu không chính xác!", HttpStatus.UNAUTHORIZED));

        if (!Boolean.TRUE.equals(user.getTrangThai())) {
            throw new BusinessException("Tài khoản của bạn đã bị khóa! Vui lòng liên hệ Quản trị viên.", HttpStatus.FORBIDDEN);
        }

        if (request.getMatKhau() == null || !passwordEncoder.matches(request.getMatKhau(), user.getMatKhau())) {
            throw new BusinessException("Email hoặc mật khẩu không chính xác!", HttpStatus.UNAUTHORIZED);
        }

        return buildLoginResponse(user);
    }

    @Override
    @Transactional
    public LoginResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (nguoiDungRepository.existsByEmail(email)) {
            throw new BusinessException("Email " + email + " đã được sử dụng trong hệ thống!", HttpStatus.CONFLICT);
        }

        NguoiDung newUser = NguoiDung.builder()
                .hoTen(request.getHoTen().trim())
                .email(email)
                .matKhau(passwordEncoder.encode(request.getMatKhau()))
                .soDienThoai(request.getSoDienThoai())
                .vaiTro(request.getVaiTro() != null ? request.getVaiTro() : VaiTro.NGUOI_THUE)
                .trangThai(true)
                .build();

        NguoiDung saved = nguoiDungRepository.save(newUser);
        return buildLoginResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse getCurrentUserProfile(String email) {
        NguoiDung user = findActiveUserByEmail(email);
        return buildLoginResponse(user);
    }

    @Override
    @Transactional
    public LoginResponse updateProfile(String email, UpdateProfileRequest request) {
        NguoiDung user = findActiveUserByEmail(email);
        String newName = request.getHoTen().trim();
        String newPhone = request.getSoDienThoai() != null ? request.getSoDienThoai().trim() : "";

        user.setHoTen(newName);
        user.setSoDienThoai(newPhone.isEmpty() ? null : newPhone);
        NguoiDung saved = nguoiDungRepository.save(user);

        // Đồng bộ tên & SĐT sang hồ sơ Người Thuê (nếu có liên kết)
        nguoiThueRepository.findByNguoiDungId(saved.getId()).ifPresent(nt -> {
            nt.setHoTen(newName);
            if (!newPhone.isEmpty()) {
                nt.setSoDienThoai(newPhone);
            }
            nguoiThueRepository.save(nt);
        });

        return buildLoginResponse(saved);
    }

    @Override
    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        NguoiDung user = findActiveUserByEmail(email);
        if (!passwordEncoder.matches(request.getMatKhauCu(), user.getMatKhau())) {
            throw new BusinessException("Mật khẩu hiện tại không chính xác!");
        }
        if (passwordEncoder.matches(request.getMatKhauMoi(), user.getMatKhau())) {
            throw new BusinessException("Mật khẩu mới phải khác với mật khẩu hiện tại!");
        }
        user.setMatKhau(passwordEncoder.encode(request.getMatKhauMoi()));
        nguoiDungRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public String sendForgotPasswordOtp(String email) {
        String normalizedEmail = email != null ? email.trim().toLowerCase(Locale.ROOT) : "";
        NguoiDung user = nguoiDungRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new BusinessException(
                        "Email này chưa được đăng ký tài khoản trong hệ thống!", HttpStatus.NOT_FOUND));

        if (!Boolean.TRUE.equals(user.getTrangThai())) {
            throw new BusinessException(
                    "Tài khoản này đang bị khóa! Vui lòng liên hệ Quản trị viên.", HttpStatus.FORBIDDEN);
        }

        String otpCode = String.format("%06d", secureRandom.nextInt(1_000_000));
        otpStore.put(normalizedEmail, new OtpEntry(
                otpCode,
                LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES),
                new AtomicInteger(0)
        ));

        String subject = "Mã OTP khôi phục mật khẩu - Phòng Trọ Xanh";
        String htmlContent = buildOtpEmailHtml(user.getHoTen(), otpCode);
        emailService.sendHtmlEmailAsync(List.of(user.getEmail()), subject, htmlContent);

        return "Đã gửi mã OTP gồm 6 chữ số tới " + user.getEmail() + ". Mã có hiệu lực trong " + OTP_EXPIRY_MINUTES + " phút.";
    }

    @Override
    @Transactional
    public void resetPasswordWithOtp(ForgotPasswordResetRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        OtpEntry entry = otpStore.get(normalizedEmail);
        if (entry == null) {
            throw new BusinessException("Bạn chưa yêu cầu mã OTP hoặc mã đã được sử dụng. Vui lòng bấm gửi mã mới!");
        }
        if (LocalDateTime.now().isAfter(entry.expiresAt())) {
            otpStore.remove(normalizedEmail);
            throw new BusinessException("Mã OTP đã hết hạn (quá " + OTP_EXPIRY_MINUTES + " phút). Vui lòng gửi lại mã mới!");
        }
        if (entry.attempts().incrementAndGet() > MAX_OTP_ATTEMPTS) {
            otpStore.remove(normalizedEmail);
            throw new BusinessException("Bạn đã nhập sai OTP quá " + MAX_OTP_ATTEMPTS + " lần. Vui lòng yêu cầu mã OTP mới!");
        }
        if (!entry.code().equals(request.getOtp().trim())) {
            throw new BusinessException("Mã OTP không chính xác! Vui lòng kiểm tra lại hộp thư Gmail.");
        }

        NguoiDung user = nguoiDungRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản: " + normalizedEmail));

        otpStore.remove(normalizedEmail);
        user.setMatKhau(passwordEncoder.encode(request.getMatKhauMoi()));
        nguoiDungRepository.save(user);
    }

    private NguoiDung findActiveUserByEmail(String email) {
        String normalized = email != null ? email.trim().toLowerCase(Locale.ROOT) : "";
        NguoiDung user = nguoiDungRepository.findByEmail(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản người dùng: " + normalized));
        if (!Boolean.TRUE.equals(user.getTrangThai())) {
            throw new BusinessException("Tài khoản của bạn đã bị khóa!", HttpStatus.FORBIDDEN);
        }
        return user;
    }

    private String buildOtpEmailHtml(String hoTen, String otpCode) {
        String safeName = hoTen != null
                ? hoTen.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                : "Bạn";
        return """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                  <div style="background:linear-gradient(135deg,#1d4ed8 0%%,#2563eb 100%%);color:#ffffff;padding:18px 24px;">
                    <div style="font-size:12px;opacity:0.9;text-transform:uppercase;letter-spacing:0.6px;">Phòng Trọ Xanh - Bảo mật tài khoản</div>
                    <h2 style="margin:6px 0 0;font-size:18px;">Mã OTP Khôi Phục Mật Khẩu</h2>
                  </div>
                  <div style="padding:24px;color:#334155;font-size:14px;line-height:1.6;">
                    <p style="margin:0 0 12px;">Xin chào <strong>%s</strong>,</p>
                    <p style="margin:0 0 16px;">Bạn vừa yêu cầu đặt lại mật khẩu trên hệ thống Quản lý Phòng Trọ. Vui lòng nhập mã xác nhận dưới đây để tiếp tục:</p>
                    <div style="text-align:center;margin:20px 0;">
                      <span style="display:inline-block;padding:14px 28px;font-size:28px;font-weight:800;letter-spacing:8px;color:#1d4ed8;background:#eff6ff;border:2px dashed #93c5fd;border-radius:10px;">
                        %s
                      </span>
                    </div>
                    <div style="padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;color:#92400e;font-size:13px;">
                      • Mã có hiệu lực trong <strong>%d phút</strong>.<br/>
                      • Tuyệt đối không chia sẻ mã này cho bất kỳ ai. Nếu không phải bạn thao tác, hãy bỏ qua email này.
                    </div>
                  </div>
                </div>
                """.formatted(safeName, otpCode, OTP_EXPIRY_MINUTES);
    }

    private LoginResponse buildLoginResponse(NguoiDung user) {
        String token = jwtUtil.generateToken(user);
        Long nguoiThueId = null;
        Long phongId = null;
        String maPhong = null;
        Boolean laNguoiDaiDien = null;

        if (user.getVaiTro() == VaiTro.NGUOI_THUE) {
            Optional<NguoiThue> tenantOpt = nguoiThueRepository.findByNguoiDungId(user.getId());
            if (tenantOpt.isPresent()) {
                nguoiThueId = tenantOpt.get().getId();
                Optional<HopDong> activeContract = hopDongRepository
                        .findFirstByNguoiDaiDienIdAndTrangThaiIn(tenantOpt.get().getId(), ACTIVE_CONTRACT_STATUSES);
                if (activeContract.isPresent()) {
                    phongId = activeContract.get().getPhong().getId();
                    maPhong = activeContract.get().getPhong().getMaPhong();
                    laNguoiDaiDien = true;
                } else {
                    Optional<HopDongNguoiThue> memberLink = hopDongNguoiThueRepository
                            .findByNguoiThueId(tenantOpt.get().getId())
                            .stream()
                            .filter(l -> ACTIVE_CONTRACT_STATUSES.contains(l.getHopDong().getTrangThai()))
                            .findFirst();
                    if (memberLink.isPresent()) {
                        HopDong hd = memberLink.get().getHopDong();
                        phongId = hd.getPhong().getId();
                        maPhong = hd.getPhong().getMaPhong();
                        laNguoiDaiDien = Boolean.TRUE.equals(memberLink.get().getLaNguoiDaiDien())
                                || (hd.getNguoiDaiDien() != null && hd.getNguoiDaiDien().getId().equals(nguoiThueId));
                    }
                }
            }
        }

        return LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .id(user.getId())
                .email(user.getEmail())
                .hoTen(user.getHoTen())
                .vaiTro(user.getVaiTro())
                .soDienThoai(user.getSoDienThoai())
                .nguoiThueId(nguoiThueId)
                .phongId(phongId)
                .maPhong(maPhong)
                .laNguoiDaiDien(laNguoiDaiDien)
                .build();
    }

    private record OtpEntry(String code, LocalDateTime expiresAt, AtomicInteger attempts) {
    }
}
