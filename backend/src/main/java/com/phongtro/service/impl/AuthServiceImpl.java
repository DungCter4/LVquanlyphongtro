package com.phongtro.service.impl;

import com.phongtro.dto.LoginRequest;
import com.phongtro.dto.LoginResponse;
import com.phongtro.dto.RegisterRequest;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.HopDongNguoiThue;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.repository.HopDongNguoiThueRepository;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.security.JwtUtil;
import com.phongtro.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final List<TrangThaiHopDong> ACTIVE_CONTRACT_STATUSES =
            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN);

    private final NguoiDungRepository nguoiDungRepository;
    private final NguoiThueRepository nguoiThueRepository;
    private final HopDongRepository hopDongRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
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
        String email = request.getEmail().trim().toLowerCase();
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
}
