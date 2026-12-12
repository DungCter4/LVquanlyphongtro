package com.phongtro.service.impl;

import com.phongtro.dto.NguoiThueRequest;
import com.phongtro.dto.NguoiThueResponse;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.HopDongNguoiThue;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.entity.TraPhong;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.enums.VaiTro;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.DangKyThueRepository;
import com.phongtro.repository.HopDongNguoiThueRepository;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.repository.TraPhongRepository;
import com.phongtro.repository.YeuCauSuaChuaRepository;
import com.phongtro.service.NguoiThueService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class NguoiThueServiceImpl implements NguoiThueService {

    private static final List<TrangThaiHopDong> ACTIVE_CONTRACT_STATUSES =
            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN, TrangThaiHopDong.CHO_HIEU_LUC);

    private final NguoiThueRepository nguoiThueRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final HopDongRepository hopDongRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final PhongRepository phongRepository;
    private final YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    private final DangKyThueRepository dangKyThueRepository;
    private final TraPhongRepository traPhongRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional(readOnly = true)
    public List<NguoiThueResponse> getAll() {
        return nguoiThueRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public NguoiThueResponse getById(Long id) {
        NguoiThue nt = nguoiThueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Người thuê", id));
        return toResponse(nt);
    }

    @Override
    @Transactional
    public NguoiThueResponse create(NguoiThueRequest request) {
        String cccd = request.getCccd().trim();
        if (nguoiThueRepository.existsByCccd(cccd)) {
            throw new BusinessException("Số CCCD/CMND " + cccd + " đã tồn tại trong hệ thống!");
        }

        NguoiDung nguoiDung = null;
        if (request.getNguoiDungId() != null) {
            nguoiDung = nguoiDungRepository.findById(request.getNguoiDungId())
                    .orElseThrow(() -> new ResourceNotFoundException("Tài khoản người dùng", request.getNguoiDungId()));
        } else if (Boolean.TRUE.equals(request.getCapTaiKhoan())) {
            nguoiDung = createLinkedTenantAccount(request.getHoTen(), request.getEmail(), request.getSoDienThoai(), request.getMatKhau());
        }

        String initialStatus = request.getPhongId() != null
                ? "DANG_THUE"
                : (request.getTrangThai() != null ? request.getTrangThai() : "DA_TRA");

        NguoiThue tenant = NguoiThue.builder()
                .hoTen(request.getHoTen().trim())
                .cccd(cccd)
                .ngaySinh(request.getNgaySinh())
                .gioiTinh(request.getGioiTinh() != null ? request.getGioiTinh() : "NAM")
                .soDienThoai(request.getSoDienThoai().trim())
                .email(request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null)
                .diaChiThuongTru(request.getDiaChiThuongTru())
                .nguoiLienHeKhanCap(request.getNguoiLienHeKhanCap())
                .sdtKhanCap(request.getSdtKhanCap())
                .trangThai(initialStatus)
                .nguoiDung(nguoiDung)
                .build();

        NguoiThue saved = nguoiThueRepository.save(tenant);
        if (request.getPhongId() != null) {
            assignTenantToRoom(saved, request.getPhongId(), request.getLaNguoiDaiDien());
            saved = nguoiThueRepository.save(saved);
        }

        return toResponse(saved);
    }

    private NguoiDung createLinkedTenantAccount(String hoTen, String rawEmail, String sdt, String rawPassword) {
        if (rawEmail == null || rawEmail.isBlank()) {
            throw new BusinessException("Vui lòng nhập Email để cấp tài khoản đăng nhập cho khách thuê!");
        }
        String email = rawEmail.trim().toLowerCase();
        if (Boolean.TRUE.equals(nguoiDungRepository.existsByEmail(email))) {
            throw new BusinessException("Email " + email + " đã có tài khoản đăng nhập trong hệ thống!", HttpStatus.CONFLICT);
        }
        String matKhau = (rawPassword != null && !rawPassword.isBlank()) ? rawPassword.trim() : "123456";
        if (matKhau.length() < 6) {
            throw new BusinessException("Mật khẩu cấp cho khách thuê phải có ít nhất 6 ký tự!");
        }
        NguoiDung account = NguoiDung.builder()
                .hoTen(hoTen.trim())
                .email(email)
                .matKhau(passwordEncoder.encode(matKhau))
                .soDienThoai(sdt != null ? sdt.trim() : null)
                .vaiTro(VaiTro.NGUOI_THUE)
                .trangThai(true)
                .build();
        return nguoiDungRepository.save(account);
    }

    @Override
    @Transactional
    public NguoiThueResponse update(Long id, NguoiThueRequest request) {
        NguoiThue existing = nguoiThueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Người thuê", id));

        String cccdMoi = request.getCccd().trim();
        if (!existing.getCccd().equals(cccdMoi) && nguoiThueRepository.existsByCccd(cccdMoi)) {
            throw new BusinessException("Số CCCD/CMND " + cccdMoi + " đã được sử dụng bởi người thuê khác!");
        }

        existing.setHoTen(request.getHoTen().trim());
        existing.setCccd(cccdMoi);
        existing.setNgaySinh(request.getNgaySinh());
        if (request.getGioiTinh() != null) existing.setGioiTinh(request.getGioiTinh());
        existing.setSoDienThoai(request.getSoDienThoai().trim());
        existing.setEmail(request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null);
        existing.setDiaChiThuongTru(request.getDiaChiThuongTru());
        existing.setNguoiLienHeKhanCap(request.getNguoiLienHeKhanCap());
        existing.setSdtKhanCap(request.getSdtKhanCap());
        if (request.getTrangThai() != null) existing.setTrangThai(request.getTrangThai());

        // Nếu khách cũ chưa có tài khoản đăng nhập và người quản lý chọn cấp tài khoản ngay
        if (existing.getNguoiDung() == null && Boolean.TRUE.equals(request.getCapTaiKhoan())) {
            NguoiDung account = createLinkedTenantAccount(
                    request.getHoTen(), request.getEmail(), request.getSoDienThoai(), request.getMatKhau());
            existing.setNguoiDung(account);
        }

        NguoiThue saved = nguoiThueRepository.save(existing);

        if (request.getPhongId() != null) {
            assignTenantToRoom(saved, request.getPhongId(), request.getLaNguoiDaiDien());
            saved = nguoiThueRepository.save(saved);
        } else if (Boolean.TRUE.equals(request.getCapNhatPhong())) {
            detachTenantFromActiveRooms(saved);
            saved = nguoiThueRepository.save(saved);
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        NguoiThue tenant = nguoiThueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Người thuê", id));

        if (hopDongRepository.existsByNguoiDaiDienIdAndTrangThaiIn(id, ACTIVE_CONTRACT_STATUSES)) {
            throw new BusinessException(String.format(
                    "Khách thuê %s đang đứng tên hợp đồng có hiệu lực! Cần thanh lý hợp đồng trước khi xóa.",
                    tenant.getHoTen()));
        }

        List<HopDongNguoiThue> allLinks = hopDongNguoiThueRepository.findByNguoiThueId(id);
        boolean inActiveContract = allLinks.stream()
                .anyMatch(link -> link.getHopDong() != null && ACTIVE_CONTRACT_STATUSES.contains(link.getHopDong().getTrangThai()));
        if (inActiveContract) {
            throw new BusinessException(String.format(
                    "Khách thuê %s đang là thành viên của hợp đồng có hiệu lực! Không thể xóa.",
                    tenant.getHoTen()));
        }

        if (!hopDongRepository.findByNguoiDaiDienId(id).isEmpty() || !allLinks.isEmpty()) {
            throw new BusinessException(String.format(
                    "Không thể xóa khách thuê cũ %s vì đã có lịch sử hợp đồng/hóa đơn trong hệ thống! Bạn có thể lọc ẩn tại tab Hiện tại hoặc khóa tài khoản đăng nhập của khách.",
                    tenant.getHoTen()));
        }

        if (!yeuCauSuaChuaRepository.findByNguoiGuiId(id).isEmpty()) {
            throw new BusinessException(String.format(
                    "Không thể xóa khách thuê %s vì đã có lịch sử yêu cầu bảo trì/sửa chữa liên kết!",
                    tenant.getHoTen()));
        }

        if (!dangKyThueRepository.findByNguoiThueId(id).isEmpty()) {
            throw new BusinessException(String.format(
                    "Không thể xóa khách thuê %s vì đã có hồ sơ đăng ký thuê liên kết!",
                    tenant.getHoTen()));
        }

        nguoiThueRepository.deleteById(id);
    }

    /**
     * Gán khách thuê vào một phòng đang có hợp đồng hiệu lực (làm Người ở chung hoặc chuyển đổi Người đại diện).
     * Kiểm tra chặt chẽ giới hạn số người tối đa cho phép của phòng.
     */
    private void assignTenantToRoom(NguoiThue tenant, Long phongId, Boolean makeRepFlag) {
        Phong targetRoom = phongRepository.findById(phongId)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", phongId));

        HopDong targetContract = hopDongRepository
                .findFirstByPhongIdAndTrangThaiIn(targetRoom.getId(), ACTIVE_CONTRACT_STATUSES)
                .orElseThrow(() -> new BusinessException(String.format(
                        "Phòng %s hiện chưa có hợp đồng hiệu lực (trạng thái: %s)! Vui lòng lập hợp đồng thuê cho phòng này trước khi gán người ở.",
                        targetRoom.getMaPhong(), getTrangThaiPhongLabel(targetRoom.getTrangThai()))));

        // Chặn chuyển phòng trực tiếp nếu khách đang là Người đại diện của phòng khác
        Optional<HopDong> otherRepContract = hopDongRepository
                .findFirstByNguoiDaiDienIdAndTrangThaiIn(tenant.getId(), ACTIVE_CONTRACT_STATUSES)
                .filter(h -> !h.getId().equals(targetContract.getId()));
        if (otherRepContract.isPresent()) {
            HopDong other = otherRepContract.get();
            throw new BusinessException(String.format(
                    "Khách thuê %s đang là Người đại diện của phòng %s (%s). Vui lòng đổi người đại diện hoặc thanh lý hợp đồng đó trước khi chuyển phòng!",
                    tenant.getHoTen(),
                    other.getPhong() != null ? other.getPhong().getMaPhong() : "?",
                    other.getMaHopDong()));
        }

        // Gỡ liên kết ở chung cũ nếu khách đang ở chung ở phòng khác
        List<HopDongNguoiThue> previousLinks = hopDongNguoiThueRepository.findByNguoiThueId(tenant.getId());
        for (HopDongNguoiThue prev : previousLinks) {
            if (prev.getHopDong() != null
                    && !prev.getHopDong().getId().equals(targetContract.getId())
                    && ACTIVE_CONTRACT_STATUSES.contains(prev.getHopDong().getTrangThai())) {
                hopDongNguoiThueRepository.delete(prev);
            }
        }

        List<HopDongNguoiThue> existingLinks = hopDongNguoiThueRepository.findByHopDongId(targetContract.getId());
        Set<Long> currentMemberIds = new LinkedHashSet<>();
        if (targetContract.getNguoiDaiDien() != null) {
            currentMemberIds.add(targetContract.getNguoiDaiDien().getId());
        }
        for (HopDongNguoiThue link : existingLinks) {
            if (link.getNguoiThue() != null) {
                currentMemberIds.add(link.getNguoiThue().getId());
            }
        }

        boolean alreadyInTarget = currentMemberIds.contains(tenant.getId());
        if (!alreadyInTarget) {
            Integer maxPeople = targetRoom.getSoNguoiToiDa();
            if (maxPeople != null && currentMemberIds.size() >= maxPeople) {
                throw new BusinessException(String.format(
                        "Phòng %s đã đủ số người tối đa cho phép (%d/%d người)! Không thể thêm người ở chung.",
                        targetRoom.getMaPhong(), currentMemberIds.size(), maxPeople));
            }
        }

        boolean isCurrentlyRep = targetContract.getNguoiDaiDien() != null
                && targetContract.getNguoiDaiDien().getId().equals(tenant.getId());

        if (Boolean.TRUE.equals(makeRepFlag)) {
            promoteToRepresentative(targetContract, existingLinks, tenant);
        } else {
            if (isCurrentlyRep && Boolean.FALSE.equals(makeRepFlag)) {
                throw new BusinessException(String.format(
                        "Khách thuê %s đang là Người đại diện của hợp đồng %s. Hãy chỉ định thành viên khác làm Người đại diện mới trước khi chuyển sang Ở chung!",
                        tenant.getHoTen(), targetContract.getMaHopDong()));
            }
            if (!alreadyInTarget) {
                hopDongNguoiThueRepository.save(HopDongNguoiThue.builder()
                        .hopDong(targetContract)
                        .nguoiThue(tenant)
                        .laNguoiDaiDien(false)
                        .build());
            }
        }

        tenant.setTrangThai("DANG_THUE");
    }

    private void promoteToRepresentative(HopDong targetContract, List<HopDongNguoiThue> existingLinks, NguoiThue newRep) {
        NguoiThue oldRep = targetContract.getNguoiDaiDien();
        boolean oldRepHasLink = false;
        boolean newRepHasLink = false;

        for (HopDongNguoiThue link : existingLinks) {
            if (link.getNguoiThue() == null) continue;
            Long memberId = link.getNguoiThue().getId();
            if (oldRep != null && memberId.equals(oldRep.getId())) {
                oldRepHasLink = true;
            }
            if (memberId.equals(newRep.getId())) {
                newRepHasLink = true;
                link.setLaNguoiDaiDien(true);
            } else {
                link.setLaNguoiDaiDien(false);
            }
            hopDongNguoiThueRepository.save(link);
        }

        // Bảo toàn người đại diện cũ thành người ở chung nếu trước đó chưa có bản ghi bảng nối
        if (oldRep != null && !oldRep.getId().equals(newRep.getId()) && !oldRepHasLink) {
            hopDongNguoiThueRepository.save(HopDongNguoiThue.builder()
                    .hopDong(targetContract)
                    .nguoiThue(oldRep)
                    .laNguoiDaiDien(false)
                    .build());
        }

        if (!newRepHasLink) {
            hopDongNguoiThueRepository.save(HopDongNguoiThue.builder()
                    .hopDong(targetContract)
                    .nguoiThue(newRep)
                    .laNguoiDaiDien(true)
                    .build());
        }

        targetContract.setNguoiDaiDien(newRep);
        hopDongRepository.save(targetContract);
    }

    private void detachTenantFromActiveRooms(NguoiThue tenant) {
        Optional<HopDong> repContract = hopDongRepository
                .findFirstByNguoiDaiDienIdAndTrangThaiIn(tenant.getId(), ACTIVE_CONTRACT_STATUSES);
        if (repContract.isPresent()) {
            HopDong hd = repContract.get();
            throw new BusinessException(String.format(
                    "Khách thuê %s đang là Người đại diện của phòng %s (%s). Không thể gỡ khỏi phòng khi chưa đổi Người đại diện hoặc chưa thanh lý hợp đồng!",
                    tenant.getHoTen(),
                    hd.getPhong() != null ? hd.getPhong().getMaPhong() : "?",
                    hd.getMaHopDong()));
        }

        List<HopDongNguoiThue> links = hopDongNguoiThueRepository.findByNguoiThueId(tenant.getId());
        for (HopDongNguoiThue link : links) {
            if (link.getHopDong() != null && ACTIVE_CONTRACT_STATUSES.contains(link.getHopDong().getTrangThai())) {
                hopDongNguoiThueRepository.delete(link);
            }
        }
        tenant.setTrangThai("DA_TRA");
    }

    private String getTrangThaiPhongLabel(TrangThaiPhong st) {
        if (st == null) return "Không xác định";
        return switch (st) {
            case TRONG -> "Trống";
            case DANG_THUE -> "Đang thuê";
            case DA_DAT -> "Đã đặt cọc";
            case DANG_SUA_CHUA -> "Đang sửa chữa";
            case CHO_THANH_LY -> "Chờ thanh lý";
            case NGUNG_SU_DUNG -> "Ngưng sử dụng";
        };
    }

    private int compareContractsMostRecentFirst(HopDong a, HopDong b) {
        if (a.getNgayKetThuc() != null || b.getNgayKetThuc() != null) {
            if (a.getNgayKetThuc() == null) return 1;
            if (b.getNgayKetThuc() == null) return -1;
            int cmpEnd = b.getNgayKetThuc().compareTo(a.getNgayKetThuc());
            if (cmpEnd != 0) return cmpEnd;
        }
        if (a.getUpdatedAt() != null || b.getUpdatedAt() != null) {
            if (a.getUpdatedAt() == null) return 1;
            if (b.getUpdatedAt() == null) return -1;
            int cmpUpdated = b.getUpdatedAt().compareTo(a.getUpdatedAt());
            if (cmpUpdated != 0) return cmpUpdated;
        }
        long idA = a.getId() != null ? a.getId() : 0L;
        long idB = b.getId() != null ? b.getId() : 0L;
        return Long.compare(idB, idA);
    }

    private NguoiThueResponse toResponse(NguoiThue nt) {
        Long phongId = null;
        String maPhong = null;
        Long hopDongId = null;
        String maHopDong = null;
        Boolean laNguoiDaiDien = null;
        String tenNguoiDaiDien = null;
        HopDong activeHopDong = null;

        Optional<HopDong> activeContract = hopDongRepository
                .findFirstByNguoiDaiDienIdAndTrangThaiIn(nt.getId(), ACTIVE_CONTRACT_STATUSES);
        List<HopDongNguoiThue> memberLinks = hopDongNguoiThueRepository.findByNguoiThueId(nt.getId());

        if (activeContract.isPresent()) {
            HopDong hd = activeContract.get();
            activeHopDong = hd;
            if (hd.getPhong() != null) {
                phongId = hd.getPhong().getId();
                maPhong = hd.getPhong().getMaPhong();
            }
            hopDongId = hd.getId();
            maHopDong = hd.getMaHopDong();
            laNguoiDaiDien = true;
            tenNguoiDaiDien = nt.getHoTen();
        } else {
            Optional<HopDongNguoiThue> memberLink = memberLinks.stream()
                    .filter(link -> link.getHopDong() != null
                            && ACTIVE_CONTRACT_STATUSES.contains(link.getHopDong().getTrangThai()))
                    .findFirst();
            if (memberLink.isPresent()) {
                HopDong hd = memberLink.get().getHopDong();
                activeHopDong = hd;
                if (hd.getPhong() != null) {
                    phongId = hd.getPhong().getId();
                    maPhong = hd.getPhong().getMaPhong();
                }
                hopDongId = hd.getId();
                maHopDong = hd.getMaHopDong();
                laNguoiDaiDien = Boolean.TRUE.equals(memberLink.get().getLaNguoiDaiDien())
                        || (hd.getNguoiDaiDien() != null && hd.getNguoiDaiDien().getId().equals(nt.getId()));
                tenNguoiDaiDien = hd.getNguoiDaiDien() != null ? hd.getNguoiDaiDien().getHoTen() : null;
            }
        }

        Map<Long, HopDong> allContractsById = new LinkedHashMap<>();
        if (activeHopDong != null && activeHopDong.getId() != null) {
            allContractsById.put(activeHopDong.getId(), activeHopDong);
        }
        for (HopDong repHd : hopDongRepository.findByNguoiDaiDienId(nt.getId())) {
            if (repHd != null && repHd.getId() != null) {
                allContractsById.putIfAbsent(repHd.getId(), repHd);
            }
        }
        for (HopDongNguoiThue link : memberLinks) {
            if (link.getHopDong() != null && link.getHopDong().getId() != null) {
                allContractsById.putIfAbsent(link.getHopDong().getId(), link.getHopDong());
            }
        }

        int tongSoHopDong = allContractsById.size();
        LocalDate ngayBatDauThue = activeHopDong != null ? activeHopDong.getNgayBatDau() : null;
        String phanLoai;
        String maPhongCuGanNhat = null;
        LocalDate ngayTraPhongGanNhat = null;

        if (activeHopDong != null) {
            phanLoai = "DANG_THUE";
        } else if (tongSoHopDong > 0) {
            phanLoai = "KHACH_CU";
            HopDong latestPast = allContractsById.values().stream()
                    .filter(h -> !ACTIVE_CONTRACT_STATUSES.contains(h.getTrangThai()))
                    .sorted(this::compareContractsMostRecentFirst)
                    .findFirst()
                    .orElseGet(() -> allContractsById.values().stream()
                            .sorted(this::compareContractsMostRecentFirst)
                            .findFirst()
                            .orElse(null));
            if (latestPast != null) {
                maPhongCuGanNhat = latestPast.getPhong() != null ? latestPast.getPhong().getMaPhong() : null;
                ngayTraPhongGanNhat = traPhongRepository.findByHopDongId(latestPast.getId())
                        .map(TraPhong::getNgayTraPhong)
                        .orElseGet(() -> latestPast.getTrangThai() == TrangThaiHopDong.DA_THANH_LY && latestPast.getUpdatedAt() != null
                                ? latestPast.getUpdatedAt().toLocalDate()
                                : latestPast.getNgayKetThuc());
            }
        } else {
            phanLoai = "KHACH_MOI";
        }

        boolean hasRepair = !yeuCauSuaChuaRepository.findByNguoiGuiId(nt.getId()).isEmpty();
        boolean hasDangKy = !dangKyThueRepository.findByNguoiThueId(nt.getId()).isEmpty();
        boolean coTheXoa;
        String lyDoKhongTheXoa = null;
        if ("DANG_THUE".equals(phanLoai)) {
            coTheXoa = false;
            lyDoKhongTheXoa = "Khách đang ở theo hợp đồng hiệu lực, không thể xóa.";
        } else if ("KHACH_CU".equals(phanLoai)) {
            coTheXoa = false;
            lyDoKhongTheXoa = "Khách thuê cũ đã có lịch sử hợp đồng/hóa đơn — không cho xóa để bảo toàn dữ liệu DB.";
        } else if (hasRepair || hasDangKy) {
            coTheXoa = false;
            lyDoKhongTheXoa = "Khách đã phát sinh phiếu bảo trì hoặc đăng ký thuê liên kết, không thể xóa.";
        } else {
            coTheXoa = true;
        }

        return NguoiThueResponse.builder()
                .id(nt.getId())
                .hoTen(nt.getHoTen())
                .cccd(nt.getCccd())
                .ngaySinh(nt.getNgaySinh())
                .gioiTinh(nt.getGioiTinh())
                .soDienThoai(nt.getSoDienThoai())
                .email(nt.getEmail())
                .diaChiThuongTru(nt.getDiaChiThuongTru())
                .nguoiLienHeKhanCap(nt.getNguoiLienHeKhanCap())
                .sdtKhanCap(nt.getSdtKhanCap())
                .trangThai(nt.getTrangThai())
                .nguoiDungId(nt.getNguoiDung() != null ? nt.getNguoiDung().getId() : null)
                .coTaiKhoan(nt.getNguoiDung() != null)
                .taiKhoanHoatDong(nt.getNguoiDung() != null ? Boolean.TRUE.equals(nt.getNguoiDung().getTrangThai()) : null)
                .phongId(phongId)
                .maPhong(maPhong)
                .hopDongId(hopDongId)
                .maHopDong(maHopDong)
                .laNguoiDaiDien(laNguoiDaiDien)
                .tenNguoiDaiDien(tenNguoiDaiDien)
                .phanLoai(phanLoai)
                .tongSoHopDong(tongSoHopDong)
                .ngayBatDauThue(ngayBatDauThue)
                .maPhongCuGanNhat(maPhongCuGanNhat)
                .ngayTraPhongGanNhat(ngayTraPhongGanNhat)
                .ngayTao(nt.getCreatedAt())
                .coTheXoa(coTheXoa)
                .lyDoKhongTheXoa(lyDoKhongTheXoa)
                .build();
    }
}
