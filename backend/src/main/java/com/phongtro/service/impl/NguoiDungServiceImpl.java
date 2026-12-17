package com.phongtro.service.impl;

import com.phongtro.dto.CreateNguoiDungRequest;
import com.phongtro.dto.NguoiDungResponse;
import com.phongtro.dto.ResetPasswordRequest;
import com.phongtro.dto.UpdateNguoiDungRequest;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.PhienDangNhap;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.repository.PhienDangNhapRepository;
import com.phongtro.service.NguoiDungService;
import com.phongtro.service.RealtimeSseService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class NguoiDungServiceImpl implements NguoiDungService {

    private static final List<TrangThaiHopDong> ACTIVE_CONTRACT_STATUSES = List.of(
            TrangThaiHopDong.DANG_HIEU_LUC,
            TrangThaiHopDong.SAP_HET_HAN,
            TrangThaiHopDong.CHO_HIEU_LUC
    );

    private final NguoiDungRepository nguoiDungRepository;
    private final NguoiThueRepository nguoiThueRepository;
    private final HopDongRepository hopDongRepository;
    private final PasswordEncoder passwordEncoder;

    @Autowired(required = false)
    private RealtimeSseService realtimeSseService;

    @Autowired(required = false)
    private PhienDangNhapRepository phienDangNhapRepository;

    @Override
    @Transactional(readOnly = true)
    public List<NguoiDungResponse> getAll(VaiTro filterRole, String callerEmail, VaiTro callerRole) {
        ensureCanAccessAccountManagement(callerRole);

        List<NguoiDung> users = filterRole != null
                ? nguoiDungRepository.findByVaiTro(filterRole)
                : nguoiDungRepository.findAll();

        // QUAN_LY chỉ được phép xem tài khoản cấp dưới: NHAN_VIEN và NGUOI_THUE
        if (callerRole == VaiTro.QUAN_LY) {
            users = users.stream()
                    .filter(u -> u.getVaiTro() == VaiTro.NHAN_VIEN || u.getVaiTro() == VaiTro.NGUOI_THUE)
                    .toList();
        }

        return users.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public NguoiDungResponse create(CreateNguoiDungRequest request, String callerEmail, VaiTro callerRole) {
        ensureCanAccessAccountManagement(callerRole);
        ensureCanManageTargetRole(callerRole, request.getVaiTro());

        String email = request.getEmail().trim().toLowerCase();
        if (Boolean.TRUE.equals(nguoiDungRepository.existsByEmail(email))) {
            throw new BusinessException("Email " + email + " đã tồn tại trong hệ thống!", HttpStatus.CONFLICT);
        }

        if (request.getMatKhau() == null || request.getMatKhau().trim().length() < 6) {
            throw new BusinessException("Mật khẩu phải có ít nhất 6 ký tự!");
        }

        NguoiDung newUser = NguoiDung.builder()
                .hoTen(request.getHoTen().trim())
                .email(email)
                .matKhau(passwordEncoder.encode(request.getMatKhau().trim()))
                .soDienThoai(request.getSoDienThoai() != null ? request.getSoDienThoai().trim() : null)
                .vaiTro(request.getVaiTro())
                .trangThai(true)
                .build();

        NguoiDung saved = nguoiDungRepository.save(newUser);

        // Nếu tạo tài khoản NGUOI_THUE và đã có hồ sơ nguoi_thue cùng email chưa gắn tài khoản -> tự động liên kết
        if (saved.getVaiTro() == VaiTro.NGUOI_THUE) {
            nguoiThueRepository.findByEmail(email).ifPresent(tenant -> {
                if (tenant.getNguoiDung() == null) {
                    tenant.setNguoiDung(saved);
                    nguoiThueRepository.save(tenant);
                }
            });
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public NguoiDungResponse update(Long id, UpdateNguoiDungRequest request, String callerEmail, VaiTro callerRole) {
        ensureCanAccessAccountManagement(callerRole);

        NguoiDung target = nguoiDungRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tài khoản", id));

        boolean isSelf = callerEmail != null && callerEmail.equalsIgnoreCase(target.getEmail());

        if (!isSelf) {
            ensureCanManageTargetRole(callerRole, target.getVaiTro());
        }

        if (request.getVaiTro() != null && request.getVaiTro() != target.getVaiTro()) {
            if (isSelf) {
                throw new BusinessException("Bạn không thể tự thay đổi vai trò của chính tài khoản đang đăng nhập!");
            }
            ensureCanManageTargetRole(callerRole, request.getVaiTro());
            target.setVaiTro(request.getVaiTro());
        }

        if (request.getTrangThai() != null) {
            if (isSelf && Boolean.FALSE.equals(request.getTrangThai())) {
                throw new BusinessException("Bạn không thể tự khóa tài khoản đang đăng nhập!");
            }
            target.setTrangThai(request.getTrangThai());
        }

        target.setHoTen(request.getHoTen().trim());
        target.setSoDienThoai(request.getSoDienThoai() != null ? request.getSoDienThoai().trim() : null);

        return toResponse(nguoiDungRepository.save(target));
    }

    @Override
    @Transactional
    public NguoiDungResponse toggleTrangThai(Long id, String callerEmail, VaiTro callerRole) {
        ensureCanAccessAccountManagement(callerRole);

        NguoiDung target = nguoiDungRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tài khoản", id));

        if (callerEmail != null && callerEmail.equalsIgnoreCase(target.getEmail())) {
            throw new BusinessException("Bạn không thể tự khóa tài khoản đang đăng nhập!");
        }

        ensureCanManageTargetRole(callerRole, target.getVaiTro());

        target.setTrangThai(!Boolean.TRUE.equals(target.getTrangThai()));
        NguoiDung saved = nguoiDungRepository.save(target);
        if (!Boolean.TRUE.equals(saved.getTrangThai())) {
            if (phienDangNhapRepository != null) {
                List<PhienDangNhap> sessions = phienDangNhapRepository.findByNguoiDungIdAndDaThuHoiFalse(saved.getId());
                if (!sessions.isEmpty()) {
                    LocalDateTime now = LocalDateTime.now();
                    for (PhienDangNhap s : sessions) {
                        s.setDaThuHoi(true);
                        s.setNgayThuHoi(now);
                    }
                    phienDangNhapRepository.saveAll(sessions);
                }
            }
            if (realtimeSseService != null) {
                String targetEmail = saved.getEmail();
                realtimeSseService.publishAfterCommit(() -> realtimeSseService.disconnectUser(
                        targetEmail,
                        "Tài khoản của bạn đã bị Quản trị viên khóa!"
                ));
            }
        }
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void resetPassword(Long id, ResetPasswordRequest request, String callerEmail, VaiTro callerRole) {
        ensureCanAccessAccountManagement(callerRole);

        NguoiDung target = nguoiDungRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tài khoản", id));

        boolean isSelf = callerEmail != null && callerEmail.equalsIgnoreCase(target.getEmail());
        if (!isSelf) {
            ensureCanManageTargetRole(callerRole, target.getVaiTro());
        }

        if (request.getMatKhauMoi() == null || request.getMatKhauMoi().trim().length() < 6) {
            throw new BusinessException("Mật khẩu mới phải có ít nhất 6 ký tự!");
        }

        target.setMatKhau(passwordEncoder.encode(request.getMatKhauMoi().trim()));
        nguoiDungRepository.save(target);
    }

    @Override
    @Transactional
    public void delete(Long id, String callerEmail, VaiTro callerRole) {
        ensureCanAccessAccountManagement(callerRole);

        NguoiDung target = nguoiDungRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tài khoản", id));

        if (callerEmail != null && callerEmail.equalsIgnoreCase(target.getEmail())) {
            throw new BusinessException("Bạn không thể tự xóa tài khoản đang đăng nhập!");
        }

        ensureCanManageTargetRole(callerRole, target.getVaiTro());

        // Kiểm tra nếu tài khoản gắn với khách thuê đang có hợp đồng hiệu lực -> chặn xóa (khuyên khóa tài khoản)
        Optional<NguoiThue> linkedTenantOpt = nguoiThueRepository.findByNguoiDungId(target.getId());
        if (linkedTenantOpt.isPresent()) {
            NguoiThue tenant = linkedTenantOpt.get();
            if (hopDongRepository.existsByNguoiDaiDienIdAndTrangThaiIn(tenant.getId(), ACTIVE_CONTRACT_STATUSES)) {
                throw new BusinessException(
                        "Tài khoản này đang gắn với khách thuê có hợp đồng hiệu lực! Hãy sử dụng chức năng Khóa tài khoản thay vì xóa.");
            }
            tenant.setNguoiDung(null);
            nguoiThueRepository.save(tenant);
        }

        String targetEmail = target.getEmail();
        if (phienDangNhapRepository != null) {
            phienDangNhapRepository.deleteByNguoiDungId(id);
        }
        nguoiDungRepository.deleteById(id);
        if (realtimeSseService != null && targetEmail != null) {
            realtimeSseService.publishAfterCommit(() -> realtimeSseService.disconnectUser(
                    targetEmail,
                    "Tài khoản của bạn đã bị xóa khỏi hệ thống!"
            ));
        }
    }

    private void ensureCanAccessAccountManagement(VaiTro callerRole) {
        if (callerRole != VaiTro.ADMIN && callerRole != VaiTro.QUAN_LY) {
            throw new BusinessException("Bạn không có quyền truy cập quản lý tài khoản!", HttpStatus.FORBIDDEN);
        }
    }

    /**
     * Quy tắc chống leo thang đặc quyền (Privilege Escalation):
     * - ADMIN: quản lý toàn bộ 4 vai trò (ADMIN, QUAN_LY, NHAN_VIEN, NGUOI_THUE).
     * - QUAN_LY: chỉ quản lý cấp dưới (NHAN_VIEN, NGUOI_THUE).
     */
    private void ensureCanManageTargetRole(VaiTro callerRole, VaiTro targetRole) {
        if (callerRole == VaiTro.ADMIN) {
            return;
        }
        if (callerRole == VaiTro.QUAN_LY
                && (targetRole == VaiTro.NHAN_VIEN || targetRole == VaiTro.NGUOI_THUE)) {
            return;
        }
        throw new BusinessException(
                "Chủ trọ / Quản lý chỉ được phép tạo và quản lý tài khoản Nhân viên hoặc Khách thuê!",
                HttpStatus.FORBIDDEN);
    }

    private NguoiDungResponse toResponse(NguoiDung user) {
        Long nguoiThueId = null;
        String maPhong = null;

        if (user.getVaiTro() == VaiTro.NGUOI_THUE) {
            Optional<NguoiThue> tenantOpt = nguoiThueRepository.findByNguoiDungId(user.getId());
            if (tenantOpt.isPresent()) {
                nguoiThueId = tenantOpt.get().getId();
                Optional<HopDong> activeContract = hopDongRepository
                        .findFirstByNguoiDaiDienIdAndTrangThaiIn(nguoiThueId, ACTIVE_CONTRACT_STATUSES);
                if (activeContract.isPresent()) {
                    maPhong = activeContract.get().getPhong().getMaPhong();
                }
            }
        }

        return NguoiDungResponse.builder()
                .id(user.getId())
                .hoTen(user.getHoTen())
                .email(user.getEmail())
                .soDienThoai(user.getSoDienThoai())
                .vaiTro(user.getVaiTro())
                .trangThai(user.getTrangThai())
                .createdAt(user.getCreatedAt())
                .nguoiThueId(nguoiThueId)
                .maPhong(maPhong)
                .build();
    }
}
