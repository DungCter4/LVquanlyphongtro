package com.phongtro.service.impl;

import com.phongtro.dto.AddHinhAnhRequest;
import com.phongtro.dto.DichVuPhongDTO;
import com.phongtro.dto.HinhAnhPhongDTO;
import com.phongtro.dto.HopDongHienTaiDTO;
import com.phongtro.dto.NoiThatPhongDTO;
import com.phongtro.dto.PhongRequest;
import com.phongtro.dto.PhongResponse;
import com.phongtro.dto.ThanhVienPhongDTO;
import com.phongtro.entity.DichVu;
import com.phongtro.entity.DichVuPhong;
import com.phongtro.entity.HinhAnhPhong;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.HopDongNguoiThue;
import com.phongtro.entity.KhuNha;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.entity.TaiSanPhong;
import com.phongtro.enums.DonViTinh;
import com.phongtro.enums.TrangThaiDangKy;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.*;
import com.phongtro.service.PhongService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PhongServiceImpl implements PhongService {

    private static final List<TrangThaiHopDong> ACTIVE_CONTRACT_STATUSES =
            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN);

    private static final List<TrangThaiHopDong> BLOCKING_CONTRACT_STATUSES =
            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN, TrangThaiHopDong.CHO_HIEU_LUC);

    private static final List<TrangThaiHopDong> DETAIL_CONTRACT_STATUSES =
            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN, TrangThaiHopDong.CHO_HIEU_LUC, TrangThaiHopDong.DA_HET_HAN);

    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");
    private static final Path ROOM_UPLOAD_DIR = Paths.get("uploads", "rooms").toAbsolutePath().normalize();

    private final PhongRepository phongRepository;
    private final KhuNhaRepository khuNhaRepository;
    private final HopDongRepository hopDongRepository;
    private final HopDongNguoiThueRepository hopDongNguoiThueRepository;
    private final HoaDonRepository hoaDonRepository;
    private final HinhAnhPhongRepository hinhAnhPhongRepository;
    private final TaiSanPhongRepository taiSanPhongRepository;
    private final DichVuPhongRepository dichVuPhongRepository;
    private final DangKyThueRepository dangKyThueRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PhongResponse> getAll(Long khuNhaId, TrangThaiPhong trangThai) {
        return toResponseList(fetchFilteredRooms(khuNhaId, trangThai), true);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PhongResponse> getPublicRooms(Long khuNhaId, TrangThaiPhong trangThai) {
        List<Phong> rooms = fetchFilteredRooms(khuNhaId, trangThai).stream()
                .filter(p -> p.getTrangThai() != TrangThaiPhong.NGUNG_SU_DUNG)
                .toList();
        return toResponseList(rooms, false);
    }

    private List<Phong> fetchFilteredRooms(Long khuNhaId, TrangThaiPhong trangThai) {
        if (khuNhaId != null && trangThai != null) {
            return phongRepository.findByKhuNhaIdAndTrangThai(khuNhaId, trangThai);
        } else if (khuNhaId != null) {
            return phongRepository.findByKhuNhaId(khuNhaId);
        } else if (trangThai != null) {
            return phongRepository.findByTrangThai(trangThai);
        }
        return phongRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PhongResponse> getAvailableRoomsForContract() {
        List<Phong> vacantRooms = phongRepository.findByTrangThai(TrangThaiPhong.TRONG);
        if (vacantRooms.isEmpty()) {
            return Collections.emptyList();
        }
        List<Long> vacantIds = vacantRooms.stream().map(Phong::getId).toList();
        Set<Long> blockedRoomIds = hopDongRepository
                .findByPhongIdInAndTrangThaiIn(vacantIds, BLOCKING_CONTRACT_STATUSES)
                .stream()
                .map(hd -> hd.getPhong().getId())
                .collect(Collectors.toSet());
        List<Phong> available = vacantRooms.stream()
                .filter(p -> !blockedRoomIds.contains(p.getId()))
                .toList();
        return toResponseList(available, true);
    }

    @Override
    @Transactional(readOnly = true)
    public PhongResponse getById(Long id) {
        Phong phong = phongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", id));
        return toResponse(phong, true);
    }

    @Override
    @Transactional
    public PhongResponse create(PhongRequest request) {
        KhuNha khuNha = khuNhaRepository.findById(request.getKhuNhaId())
                .orElseThrow(() -> new ResourceNotFoundException("Khu nhà", request.getKhuNhaId()));

        String maPhong = request.getMaPhong().trim().toUpperCase();
        if (phongRepository.existsByMaPhongIgnoreCase(maPhong)) {
            throw new BusinessException("Mã phòng " + maPhong + " đã tồn tại trong hệ thống!");
        }

        // Phòng mới tạo không thể ở trạng thái DANG_THUE khi chưa có hợp đồng
        TrangThaiPhong initialStatus = request.getTrangThai() != null ? request.getTrangThai() : TrangThaiPhong.TRONG;
        if (initialStatus == TrangThaiPhong.DANG_THUE || initialStatus == TrangThaiPhong.CHO_THANH_LY) {
            throw new BusinessException("Phòng mới tạo chưa có hợp đồng nên không thể đặt trạng thái " + initialStatus + "!");
        }

        Phong phong = Phong.builder()
                .khuNha(khuNha)
                .maPhong(maPhong)
                .tenPhong(request.getTenPhong() != null && !request.getTenPhong().isBlank()
                        ? request.getTenPhong().trim()
                        : "Phòng " + maPhong)
                .tang(request.getTang() != null ? request.getTang() : 1)
                .dienTich(request.getDienTich())
                .giaThue(request.getGiaThue())
                .soNguoiToiDa(request.getSoNguoiToiDa() != null ? request.getSoNguoiToiDa() : 2)
                .trangThai(initialStatus)
                .moTa(request.getMoTa())
                .noiThat(request.getNoiThat())
                .hinhAnh(request.getHinhAnh())
                .build();

        Phong saved = phongRepository.save(phong);
        if (request.getHinhAnh() != null && !request.getHinhAnh().isBlank()) {
            hinhAnhPhongRepository.save(HinhAnhPhong.builder()
                    .phong(saved)
                    .url(request.getHinhAnh().trim())
                    .moTa("Ảnh đại diện phòng " + saved.getMaPhong())
                    .laAnhBia(true)
                    .thuTu(1)
                    .build());
        }

        return toResponse(saved, true);
    }

    @Override
    @Transactional
    public PhongResponse update(Long id, PhongRequest request) {
        Phong existing = phongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", id));

        KhuNha khuNha = khuNhaRepository.findById(request.getKhuNhaId())
                .orElseThrow(() -> new ResourceNotFoundException("Khu nhà", request.getKhuNhaId()));

        String maPhongMoi = request.getMaPhong().trim().toUpperCase();
        if (!existing.getMaPhong().equalsIgnoreCase(maPhongMoi)
                && phongRepository.existsByMaPhongIgnoreCase(maPhongMoi)) {
            throw new BusinessException("Mã phòng " + maPhongMoi + " đã tồn tại trong hệ thống!");
        }

        // BỌC LOGIC ĐỒNG BỘ TRẠNG THÁI PHÒNG <-> HỢP ĐỒNG
        boolean hasActiveContract = hopDongRepository.existsByPhongIdAndTrangThaiIn(id, ACTIVE_CONTRACT_STATUSES);
        TrangThaiPhong newStatus = request.getTrangThai() != null ? request.getTrangThai() : existing.getTrangThai();
        validateStatusTransition(existing, hasActiveContract, newStatus);

        // Kiểm tra sức chứa tối đa không nhỏ hơn số khách đang ở thực tế
        if (hasActiveContract && request.getSoNguoiToiDa() != null) {
            Optional<HopDong> activeHd = hopDongRepository.findFirstByPhongIdAndTrangThaiIn(id, ACTIVE_CONTRACT_STATUSES);
            if (activeHd.isPresent()) {
                int currentOccupants = hopDongNguoiThueRepository.findByHopDongId(activeHd.get().getId()).size();
                int actualOccupants = Math.max(currentOccupants, 1);
                if (request.getSoNguoiToiDa() < actualOccupants) {
                    throw new BusinessException(String.format(
                            "Số người tối đa (%d) không được nhỏ hơn số khách đang ở thực tế (%d người) trong phòng %s!",
                            request.getSoNguoiToiDa(), actualOccupants, existing.getMaPhong()));
                }
            }
        }

        existing.setKhuNha(khuNha);
        existing.setMaPhong(maPhongMoi);
        if (request.getTenPhong() != null) existing.setTenPhong(request.getTenPhong().trim());
        if (request.getTang() != null) existing.setTang(request.getTang());
        if (request.getDienTich() != null) existing.setDienTich(request.getDienTich());
        if (request.getGiaThue() != null) existing.setGiaThue(request.getGiaThue());
        if (request.getSoNguoiToiDa() != null) existing.setSoNguoiToiDa(request.getSoNguoiToiDa());
        existing.setTrangThai(newStatus);
        existing.setMoTa(request.getMoTa());
        if (request.getNoiThat() != null) existing.setNoiThat(request.getNoiThat());
        if (request.getHinhAnh() != null) existing.setHinhAnh(request.getHinhAnh());

        return toResponse(phongRepository.save(existing), true);
    }

    @Override
    @Transactional
    public PhongResponse updateStatus(Long id, TrangThaiPhong newStatus) {
        if (newStatus == null) {
            throw new BusinessException("Vui lòng chọn trạng thái phòng hợp lệ!");
        }
        Phong existing = phongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", id));

        boolean hasActiveContract = hopDongRepository.existsByPhongIdAndTrangThaiIn(id, ACTIVE_CONTRACT_STATUSES);
        validateStatusTransition(existing, hasActiveContract, newStatus);

        existing.setTrangThai(newStatus);
        return toResponse(phongRepository.save(existing), true);
    }

    private void validateStatusTransition(Phong existing, boolean hasActiveContract, TrangThaiPhong newStatus) {
        if (hasActiveContract && newStatus != TrangThaiPhong.DANG_THUE && newStatus != TrangThaiPhong.CHO_THANH_LY) {
            throw new BusinessException(String.format(
                    "Phòng %s đang có hợp đồng hiệu lực! Không thể tự đổi trạng thái sang %s. Vui lòng thanh lý hoặc hủy hợp đồng trước.",
                    existing.getMaPhong(), newStatus));
        }

        if (!hasActiveContract && newStatus == TrangThaiPhong.DANG_THUE) {
            throw new BusinessException(String.format(
                    "Phòng %s chưa có hợp đồng hiệu lực! Không thể tự chuyển sang ĐANG THUÊ. Vui lòng lập hợp đồng mới.",
                    existing.getMaPhong()));
        }

        boolean hasActiveDeposit = dangKyThueRepository != null
                && dangKyThueRepository.existsByPhongIdAndTrangThai(existing.getId(), TrangThaiDangKy.DA_COC);
        if (hasActiveDeposit && newStatus != TrangThaiPhong.DA_DAT) {
            throw new BusinessException(String.format(
                    "Phòng %s đang có đơn đặt cọc giữ chỗ (Đã đặt cọc)! Không thể tự đổi trạng thái sang %s. Vui lòng vào mục Đặt lịch & Đăng ký thuê để xử lý / hoàn cọc đơn đặt trước.",
                    existing.getMaPhong(), newStatus));
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Phong phong = phongRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", id));

        if (phong.getTrangThai() == TrangThaiPhong.DANG_THUE || phong.getTrangThai() == TrangThaiPhong.DA_DAT) {
            throw new BusinessException(String.format(
                    "Không thể xóa phòng %s vì phòng đang ở trạng thái %s!", phong.getMaPhong(), phong.getTrangThai()));
        }

        if (hopDongRepository.existsByPhongIdAndTrangThaiIn(id, BLOCKING_CONTRACT_STATUSES)) {
            throw new BusinessException(String.format(
                    "Phòng %s đang có hợp đồng hiệu lực hoặc chờ hiệu lực! Vui lòng thanh lý/hủy hợp đồng trước.",
                    phong.getMaPhong()));
        }

        if (hoaDonRepository.existsByPhongId(id) || !hopDongRepository.findByPhongId(id).isEmpty()) {
            throw new BusinessException(String.format(
                    "Phòng %s đã có lịch sử hợp đồng/hóa đơn lưu trữ. Không thể xóa cứng, hãy chuyển trạng thái sang NGUNG_SU_DUNG.",
                    phong.getMaPhong()));
        }

        hinhAnhPhongRepository.deleteByPhongId(id);
        phongRepository.deleteById(id);
    }

    @Override
    @Transactional
    public PhongResponse addImageUrl(Long phongId, AddHinhAnhRequest request) {
        Phong phong = phongRepository.findById(phongId)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", phongId));

        String url = request.getUrl() != null ? request.getUrl().trim() : "";
        if (url.isBlank()) {
            throw new BusinessException("Đường dẫn ảnh không được để trống!");
        }
        if (!url.startsWith("http://") && !url.startsWith("https://") && !url.startsWith("/")) {
            throw new BusinessException("Đường dẫn ảnh không hợp lệ (phải bắt đầu bằng http://, https:// hoặc /)");
        }

        List<HinhAnhPhong> existing = hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(phongId);
        boolean shouldBeCover = existing.isEmpty() || Boolean.TRUE.equals(request.getLaAnhBia());
        if (shouldBeCover && !existing.isEmpty()) {
            for (HinhAnhPhong img : existing) {
                if (Boolean.TRUE.equals(img.getLaAnhBia())) {
                    img.setLaAnhBia(false);
                    hinhAnhPhongRepository.save(img);
                }
            }
        }

        HinhAnhPhong newImg = HinhAnhPhong.builder()
                .phong(phong)
                .url(url)
                .moTa(request.getMoTa() != null && !request.getMoTa().isBlank() ? request.getMoTa().trim() : null)
                .laAnhBia(shouldBeCover)
                .thuTu(existing.size() + 1)
                .build();
        hinhAnhPhongRepository.save(newImg);

        if (shouldBeCover) {
            phong.setHinhAnh(url);
            phongRepository.save(phong);
        }

        return toResponse(phong, true);
    }

    @Override
    @Transactional
    public PhongResponse uploadImages(Long phongId, List<MultipartFile> files, String moTa) {
        Phong phong = phongRepository.findById(phongId)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", phongId));

        if (files == null || files.isEmpty()) {
            throw new BusinessException("Vui lòng chọn ít nhất một tệp hình ảnh!");
        }

        try {
            Files.createDirectories(ROOM_UPLOAD_DIR);
        } catch (IOException e) {
            throw new BusinessException("Không thể khởi tạo thư mục lưu trữ hình ảnh!");
        }

        List<HinhAnhPhong> existing = hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(phongId);
        boolean hasCover = existing.stream().anyMatch(img -> Boolean.TRUE.equals(img.getLaAnhBia()));
        int nextOrder = existing.size() + 1;

        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) continue;

            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "photo.jpg";
            String ext = "";
            int dotIdx = originalName.lastIndexOf('.');
            if (dotIdx >= 0) {
                ext = originalName.substring(dotIdx).toLowerCase();
            }
            if (!ALLOWED_IMAGE_EXTENSIONS.contains(ext)) {
                throw new BusinessException("Chỉ hỗ trợ ảnh định dạng JPG, JPEG, PNG, WEBP hoặc GIF!");
            }

            String storedName = "phong-" + phongId + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12) + ext;
            Path targetPath = ROOM_UPLOAD_DIR.resolve(storedName).normalize();
            if (!targetPath.startsWith(ROOM_UPLOAD_DIR)) {
                throw new BusinessException("Tên tệp không hợp lệ!");
            }

            try {
                Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                throw new BusinessException("Không thể lưu tệp ảnh " + originalName + ": " + e.getMessage());
            }

            String publicUrl = "/api/uploads/rooms/" + storedName;
            boolean isCover = !hasCover;
            HinhAnhPhong img = HinhAnhPhong.builder()
                    .phong(phong)
                    .url(publicUrl)
                    .moTa(moTa != null && !moTa.isBlank() ? moTa.trim() : null)
                    .laAnhBia(isCover)
                    .thuTu(nextOrder++)
                    .build();
            hinhAnhPhongRepository.save(img);

            if (isCover) {
                hasCover = true;
                phong.setHinhAnh(publicUrl);
                phongRepository.save(phong);
            }
        }

        return toResponse(phong, true);
    }

    @Override
    @Transactional
    public PhongResponse setCoverImage(Long phongId, Long imageId) {
        Phong phong = phongRepository.findById(phongId)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", phongId));

        List<HinhAnhPhong> images = hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(phongId);
        HinhAnhPhong target = images.stream()
                .filter(img -> img.getId().equals(imageId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Hình ảnh phòng", imageId));

        for (HinhAnhPhong img : images) {
            boolean isTarget = img.getId().equals(imageId);
            if (!Objects.equals(img.getLaAnhBia(), isTarget)) {
                img.setLaAnhBia(isTarget);
                hinhAnhPhongRepository.save(img);
            }
        }

        phong.setHinhAnh(target.getUrl());
        phongRepository.save(phong);
        return toResponse(phong, true);
    }

    @Override
    @Transactional
    public PhongResponse deleteImage(Long phongId, Long imageId) {
        Phong phong = phongRepository.findById(phongId)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", phongId));

        HinhAnhPhong target = hinhAnhPhongRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("Hình ảnh phòng", imageId));

        if (!target.getPhong().getId().equals(phongId)) {
            throw new BusinessException("Hình ảnh này không thuộc phòng " + phong.getMaPhong() + "!");
        }

        String deletedUrl = target.getUrl();
        boolean wasCover = Boolean.TRUE.equals(target.getLaAnhBia());
        hinhAnhPhongRepository.delete(target);

        // Xóa tệp ảnh vật lý nếu là ảnh được upload lên máy chủ
        if (deletedUrl != null && deletedUrl.startsWith("/api/uploads/rooms/")) {
            String fileName = deletedUrl.substring("/api/uploads/rooms/".length());
            Path filePath = ROOM_UPLOAD_DIR.resolve(fileName).normalize();
            if (filePath.startsWith(ROOM_UPLOAD_DIR)) {
                try {
                    Files.deleteIfExists(filePath);
                } catch (IOException ignored) {
                }
            }
        }

        // Đồng bộ lại ảnh bìa nếu ảnh vừa xóa là ảnh bìa
        List<HinhAnhPhong> remaining = hinhAnhPhongRepository.findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(phongId);
        if (remaining.isEmpty()) {
            phong.setHinhAnh(null);
            phongRepository.save(phong);
        } else if (wasCover || Objects.equals(phong.getHinhAnh(), deletedUrl)) {
            HinhAnhPhong newCover = remaining.get(0);
            newCover.setLaAnhBia(true);
            hinhAnhPhongRepository.save(newCover);
            phong.setHinhAnh(newCover.getUrl());
            phongRepository.save(phong);
        }

        return toResponse(phong, true);
    }

    private List<PhongResponse> toResponseList(List<Phong> rooms, boolean includeOccupants) {
        if (rooms == null || rooms.isEmpty()) {
            return Collections.emptyList();
        }
        if (rooms.size() == 1) {
            return List.of(toResponse(rooms.get(0), includeOccupants));
        }

        List<Long> roomIds = rooms.stream().map(Phong::getId).toList();
        Map<Long, List<HinhAnhPhong>> imagesByRoom = hinhAnhPhongRepository
                .findByPhongIdInOrderByLaAnhBiaDescThuTuAscIdAsc(roomIds)
                .stream()
                .collect(Collectors.groupingBy(img -> img.getPhong().getId()));
        Map<Long, List<TaiSanPhong>> assetsByRoom = taiSanPhongRepository
                .findByPhongIdIn(roomIds)
                .stream()
                .collect(Collectors.groupingBy(tsp -> tsp.getPhong().getId()));

        Map<Long, HopDong> selectedContractByRoom = Collections.emptyMap();
        Map<Long, List<HopDongNguoiThue>> membersByContract = Collections.emptyMap();
        Map<Long, List<DichVuPhong>> servicesByRoom = Collections.emptyMap();

        if (includeOccupants) {
            Map<Long, List<HopDong>> contractsByRoom = hopDongRepository
                    .findByPhongIdInAndTrangThaiIn(roomIds, DETAIL_CONTRACT_STATUSES)
                    .stream()
                    .collect(Collectors.groupingBy(hd -> hd.getPhong().getId()));

            Map<Long, HopDong> chosen = new HashMap<>();
            List<Long> selectedContractIds = new ArrayList<>();
            for (Phong p : rooms) {
                List<HopDong> roomContracts = contractsByRoom.getOrDefault(p.getId(), Collections.emptyList());
                Optional<HopDong> picked = roomContracts.stream()
                        .filter(hd -> BLOCKING_CONTRACT_STATUSES.contains(hd.getTrangThai()))
                        .findFirst();
                if (picked.isEmpty() && (p.getTrangThai() == TrangThaiPhong.DANG_THUE
                        || p.getTrangThai() == TrangThaiPhong.CHO_THANH_LY)) {
                    picked = roomContracts.stream()
                            .filter(hd -> hd.getTrangThai() == TrangThaiHopDong.DA_HET_HAN)
                            .max(Comparator.comparing(HopDong::getId));
                }
                if (picked.isPresent()) {
                    HopDong hd = picked.get();
                    chosen.put(p.getId(), hd);
                    selectedContractIds.add(hd.getId());
                }
            }
            selectedContractByRoom = chosen;

            if (!selectedContractIds.isEmpty()) {
                membersByContract = hopDongNguoiThueRepository
                        .findByHopDongIdIn(selectedContractIds)
                        .stream()
                        .collect(Collectors.groupingBy(m -> m.getHopDong().getId()));
            }
            servicesByRoom = dichVuPhongRepository
                    .findByPhongIdInAndNgayKetThucIsNull(roomIds)
                    .stream()
                    .collect(Collectors.groupingBy(dvp -> dvp.getPhong().getId()));
        }

        List<PhongResponse> responses = new ArrayList<>(rooms.size());
        for (Phong p : rooms) {
            HopDong hd = includeOccupants ? selectedContractByRoom.get(p.getId()) : null;
            List<HopDongNguoiThue> members = (hd != null)
                    ? membersByContract.getOrDefault(hd.getId(), Collections.emptyList())
                    : Collections.emptyList();
            List<DichVuPhong> roomServices = includeOccupants
                    ? servicesByRoom.getOrDefault(p.getId(), Collections.emptyList())
                    : Collections.emptyList();
            responses.add(buildPhongResponse(
                    p,
                    includeOccupants,
                    Optional.ofNullable(hd),
                    members,
                    roomServices,
                    imagesByRoom.getOrDefault(p.getId(), Collections.emptyList()),
                    assetsByRoom.getOrDefault(p.getId(), Collections.emptyList())
            ));
        }
        return responses;
    }

    private PhongResponse toResponse(Phong phong, boolean includeOccupants) {
        Optional<HopDong> activeContractOpt = Optional.empty();
        List<HopDongNguoiThue> members = Collections.emptyList();
        List<DichVuPhong> roomServices = Collections.emptyList();

        if (includeOccupants) {
            activeContractOpt = hopDongRepository
                    .findFirstByPhongIdAndTrangThaiIn(phong.getId(), BLOCKING_CONTRACT_STATUSES);

            if (activeContractOpt.isEmpty() && (phong.getTrangThai() == TrangThaiPhong.DANG_THUE
                    || phong.getTrangThai() == TrangThaiPhong.CHO_THANH_LY)) {
                activeContractOpt = hopDongRepository.findByPhongId(phong.getId()).stream()
                        .filter(h -> h.getTrangThai() == TrangThaiHopDong.DA_HET_HAN)
                        .max(Comparator.comparing(HopDong::getId));
            }

            if (activeContractOpt.isPresent()) {
                members = hopDongNguoiThueRepository.findByHopDongId(activeContractOpt.get().getId());
            }
            roomServices = dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(phong.getId());
        }

        List<HinhAnhPhong> imageEntities = hinhAnhPhongRepository
                .findByPhongIdOrderByLaAnhBiaDescThuTuAscIdAsc(phong.getId());
        List<TaiSanPhong> assets = taiSanPhongRepository.findByPhongId(phong.getId());

        return buildPhongResponse(phong, includeOccupants, activeContractOpt, members, roomServices, imageEntities, assets);
    }

    private PhongResponse buildPhongResponse(
            Phong phong,
            boolean includeOccupants,
            Optional<HopDong> activeContractOpt,
            List<HopDongNguoiThue> members,
            List<DichVuPhong> roomServices,
            List<HinhAnhPhong> imageEntities,
            List<TaiSanPhong> assets
    ) {
        List<String> nguoiDangO = Collections.emptyList();
        List<ThanhVienPhongDTO> danhSachNguoiO = Collections.emptyList();
        Long nguoiDaiDienId = null;
        String nguoiDaiDienTen = null;
        int soNguoiHienTai = 0;
        HopDongHienTaiDTO hopDongHienTai = null;
        List<DichVuPhongDTO> danhSachDichVu = Collections.emptyList();

        if (includeOccupants) {
            if (activeContractOpt.isPresent()) {
                HopDong hd = activeContractOpt.get();
                hopDongHienTai = HopDongHienTaiDTO.builder()
                        .id(hd.getId())
                        .maHopDong(hd.getMaHopDong())
                        .ngayBatDau(hd.getNgayBatDau())
                        .ngayKetThuc(hd.getNgayKetThuc())
                        .tienThue(hd.getTienThue())
                        .tienCoc(hd.getTienCoc())
                        .chuKyThanhToan(hd.getChuKyThanhToan())
                        .ngayThanhToanHangThang(hd.getNgayThanhToanHangThang())
                        .trangThai(hd.getTrangThai())
                        .quyDinh(hd.getQuyDinh())
                        .build();

                Map<Long, ThanhVienPhongDTO> memberMap = new LinkedHashMap<>();

                if (hd.getNguoiDaiDien() != null) {
                    NguoiThue rep = hd.getNguoiDaiDien();
                    nguoiDaiDienId = rep.getId();
                    nguoiDaiDienTen = rep.getHoTen();
                    memberMap.put(rep.getId(), ThanhVienPhongDTO.builder()
                            .nguoiThueId(rep.getId())
                            .hoTen(rep.getHoTen())
                            .soDienThoai(rep.getSoDienThoai())
                            .cccd(rep.getCccd())
                            .email(rep.getEmail())
                            .laNguoiDaiDien(true)
                            .coTaiKhoan(rep.getNguoiDung() != null)
                            .build());
                }

                for (HopDongNguoiThue m : members) {
                    NguoiThue nt = m.getNguoiThue();
                    if (nt == null || memberMap.containsKey(nt.getId())) {
                        continue;
                    }
                    boolean isRep = Boolean.TRUE.equals(m.getLaNguoiDaiDien())
                            || (hd.getNguoiDaiDien() != null && hd.getNguoiDaiDien().getId().equals(nt.getId()));
                    memberMap.put(nt.getId(), ThanhVienPhongDTO.builder()
                            .nguoiThueId(nt.getId())
                            .hoTen(nt.getHoTen())
                            .soDienThoai(nt.getSoDienThoai())
                            .cccd(nt.getCccd())
                            .email(nt.getEmail())
                            .laNguoiDaiDien(isRep)
                            .coTaiKhoan(nt.getNguoiDung() != null)
                            .build());
                }

                danhSachNguoiO = memberMap.values().stream()
                        .sorted(Comparator.comparing(m -> !Boolean.TRUE.equals(m.getLaNguoiDaiDien())))
                        .toList();
                nguoiDangO = danhSachNguoiO.stream().map(ThanhVienPhongDTO::getHoTen).toList();
                soNguoiHienTai = danhSachNguoiO.size();
            }

            if (roomServices != null && !roomServices.isEmpty()) {
                List<DichVuPhongDTO> mappedServices = new ArrayList<>();
                for (DichVuPhong dvp : roomServices) {
                    DichVu dv = dvp.getDichVu();
                    if (dv == null) continue;
                    DonViTinh unit = dv.getDonViTinh() != null ? dv.getDonViTinh() : DonViTinh.THANG;
                    int qty;
                    if (unit == DonViTinh.NGUOI) {
                        qty = hopDongHienTai != null ? Math.max(1, soNguoiHienTai) : 0;
                    } else if (unit == DonViTinh.THANG) {
                        qty = 1;
                    } else {
                        qty = (dvp.getSoLuong() != null && dvp.getSoLuong() > 0) ? dvp.getSoLuong() : 1;
                    }
                    BigDecimal donGia = dv.getDonGia() != null ? dv.getDonGia() : BigDecimal.ZERO;
                    mappedServices.add(DichVuPhongDTO.builder()
                            .id(dvp.getId())
                            .dichVuId(dv.getId())
                            .tenDichVu(dv.getTenDichVu())
                            .donGia(donGia)
                            .donViTinh(unit.name())
                            .soLuong(qty)
                            .thanhTien(donGia.multiply(BigDecimal.valueOf(qty)))
                            .ngayBatDau(dvp.getNgayBatDau())
                            .trangThaiDichVu(Boolean.TRUE.equals(dv.getTrangThai()))
                            .build());
                }
                danhSachDichVu = mappedServices;
            }
        }

        List<HinhAnhPhongDTO> hinhAnhList = imageEntities.stream()
                .map(img -> HinhAnhPhongDTO.builder()
                        .id(img.getId())
                        .url(img.getUrl())
                        .moTa(img.getMoTa())
                        .laAnhBia(Boolean.TRUE.equals(img.getLaAnhBia()))
                        .thuTu(img.getThuTu())
                        .build())
                .toList();

        String coverUrl = !hinhAnhList.isEmpty()
                ? hinhAnhList.get(0).getUrl()
                : phong.getHinhAnh();

        // Tổng hợp nội thất từ bảng tai_san_phong + danh sách nội thất mô tả trên phòng (chống trùng lặp)
        List<NoiThatPhongDTO> danhSachNoiThat = new ArrayList<>();
        Set<String> seenNames = new LinkedHashSet<>();

        for (TaiSanPhong tsp : assets) {
            if (tsp.getTaiSan() != null) {
                String name = tsp.getTaiSan().getTenTaiSan();
                seenNames.add(name.trim().toLowerCase());
                danhSachNoiThat.add(NoiThatPhongDTO.builder()
                        .taiSanPhongId(tsp.getId())
                        .tenTaiSan(name)
                        .soLuong(tsp.getSoLuong() != null ? tsp.getSoLuong() : 1)
                        .tinhTrang(tsp.getTinhTrang() != null ? tsp.getTinhTrang() : "TOT")
                        .ghiChu(tsp.getGhiChu() != null ? tsp.getGhiChu() : tsp.getTaiSan().getMoTa())
                        .build());
            }
        }

        if (phong.getNoiThat() != null && !phong.getNoiThat().isBlank()) {
            String[] tokens = phong.getNoiThat().split("[,;\\n]");
            for (String token : tokens) {
                String item = token.trim();
                String normalized = item.toLowerCase();
                if (!item.isEmpty() && !isDuplicateInteriorItem(normalized, seenNames)) {
                    seenNames.add(normalized);
                    danhSachNoiThat.add(NoiThatPhongDTO.builder()
                            .tenTaiSan(item)
                            .soLuong(1)
                            .tinhTrang("TOT")
                            .ghiChu("Trang bị sẵn trong phòng")
                            .build());
                }
            }
        }

        return PhongResponse.builder()
                .id(phong.getId())
                .khuNhaId(phong.getKhuNha() != null ? phong.getKhuNha().getId() : null)
                .tenKhu(phong.getKhuNha() != null ? phong.getKhuNha().getTenKhu() : null)
                .diaChiKhu(phong.getKhuNha() != null ? phong.getKhuNha().getDiaChi() : null)
                .maPhong(phong.getMaPhong())
                .tenPhong(phong.getTenPhong())
                .tang(phong.getTang())
                .dienTich(phong.getDienTich())
                .giaThue(phong.getGiaThue())
                .soNguoiToiDa(phong.getSoNguoiToiDa())
                .trangThai(phong.getTrangThai())
                .moTa(phong.getMoTa())
                .noiThat(phong.getNoiThat())
                .hinhAnh(coverUrl)
                .hinhAnhList(hinhAnhList)
                .danhSachNoiThat(danhSachNoiThat)
                .nguoiDangO(nguoiDangO)
                .soNguoiHienTai(soNguoiHienTai)
                .nguoiDaiDienId(nguoiDaiDienId)
                .nguoiDaiDienTen(nguoiDaiDienTen)
                .danhSachNguoiO(danhSachNguoiO)
                .hopDongHienTai(hopDongHienTai)
                .danhSachDichVu(danhSachDichVu)
                .build();
    }

    private boolean isDuplicateInteriorItem(String candidateLower, Set<String> seenNames) {
        if (seenNames.contains(candidateLower)) {
            return true;
        }
        for (String existing : seenNames) {
            if (candidateLower.contains(existing) || existing.contains(candidateLower)) {
                return true;
            }
            if ((candidateLower.contains("nóng lạnh") || candidateLower.contains("nước nóng"))
                    && (existing.contains("nóng lạnh") || existing.contains("nước nóng"))) {
                return true;
            }
            if ((candidateLower.contains("máy lạnh") || candidateLower.contains("điều hòa"))
                    && (existing.contains("máy lạnh") || existing.contains("điều hòa"))) {
                return true;
            }
        }
        return false;
    }
}
