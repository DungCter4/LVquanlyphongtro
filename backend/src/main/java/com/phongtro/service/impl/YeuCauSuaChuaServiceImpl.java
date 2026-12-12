package com.phongtro.service.impl;

import com.phongtro.dto.CapNhatSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaRequest;
import com.phongtro.dto.YeuCauSuaChuaResponse;
import com.phongtro.entity.HopDong;
import com.phongtro.entity.NguoiDung;
import com.phongtro.entity.NguoiThue;
import com.phongtro.entity.Phong;
import com.phongtro.entity.TaiSan;
import com.phongtro.entity.TaiSanPhong;
import com.phongtro.entity.YeuCauSuaChua;
import com.phongtro.enums.TrangThaiHopDong;
import com.phongtro.enums.TrangThaiSuaChua;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.HopDongRepository;
import com.phongtro.repository.NguoiDungRepository;
import com.phongtro.repository.NguoiThueRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.repository.TaiSanPhongRepository;
import com.phongtro.repository.TaiSanRepository;
import com.phongtro.repository.YeuCauSuaChuaRepository;
import com.phongtro.service.YeuCauSuaChuaService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class YeuCauSuaChuaServiceImpl implements YeuCauSuaChuaService {

    private final YeuCauSuaChuaRepository yeuCauSuaChuaRepository;
    private final PhongRepository phongRepository;
    private final NguoiThueRepository nguoiThueRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final HopDongRepository hopDongRepository;
    private final TaiSanPhongRepository taiSanPhongRepository;
    private final TaiSanRepository taiSanRepository;

    private TrangThaiSuaChua normalizeStatus(TrangThaiSuaChua status) {
        if (status == TrangThaiSuaChua.DA_TIEP_NHAN || status == TrangThaiSuaChua.CHO_LINH_KIEN) {
            return TrangThaiSuaChua.DANG_XU_LY;
        }
        return status;
    }

    @Override
    @Transactional(readOnly = true)
    public List<YeuCauSuaChuaResponse> getAll(Long phongId, TrangThaiSuaChua trangThai) {
        TrangThaiSuaChua targetStatus = trangThai != null ? normalizeStatus(trangThai) : null;
        List<YeuCauSuaChua> list;
        if (phongId != null) {
            list = yeuCauSuaChuaRepository.findByPhongId(phongId);
            if (targetStatus != null) {
                list = list.stream()
                        .filter(y -> normalizeStatus(y.getTrangThai()) == targetStatus)
                        .toList();
            }
        } else if (targetStatus == TrangThaiSuaChua.DANG_XU_LY) {
            list = yeuCauSuaChuaRepository.findAll().stream()
                    .filter(y -> normalizeStatus(y.getTrangThai()) == TrangThaiSuaChua.DANG_XU_LY)
                    .toList();
        } else if (targetStatus != null) {
            list = yeuCauSuaChuaRepository.findByTrangThai(targetStatus);
        } else {
            list = yeuCauSuaChuaRepository.findAll();
        }
        return list.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public YeuCauSuaChuaResponse getById(Long id) {
        YeuCauSuaChua entity = yeuCauSuaChuaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Yêu cầu sửa chữa", id));
        return toResponse(entity);
    }

    @Override
    @Transactional
    public YeuCauSuaChuaResponse create(YeuCauSuaChuaRequest request) {
        Phong phong = phongRepository.findById(request.getPhongId())
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", request.getPhongId()));

        NguoiThue nguoiGui = null;
        if (request.getNguoiGuiId() != null) {
            nguoiGui = nguoiThueRepository.findById(request.getNguoiGuiId())
                    .orElseGet(() -> nguoiThueRepository.findByNguoiDungId(request.getNguoiGuiId()).orElse(null));
        }
        if (nguoiGui == null) {
            nguoiGui = hopDongRepository.findFirstByPhongIdAndTrangThaiIn(
                            phong.getId(),
                            List.of(TrangThaiHopDong.DANG_HIEU_LUC, TrangThaiHopDong.SAP_HET_HAN))
                    .map(HopDong::getNguoiDaiDien)
                    .orElse(null);
        }
        if (nguoiGui == null) {
            nguoiGui = nguoiThueRepository.findAll().stream().findFirst()
                    .orElseThrow(() -> new BusinessException("Chưa có hồ sơ người thuê để gắn với yêu cầu sửa chữa!"));
        }

        String maYeuCau;
        do {
            maYeuCau = "SC-" + LocalDate.now().getYear() + "-" + (100 + new Random().nextInt(900));
        } while (yeuCauSuaChuaRepository.findByMaYeuCau(maYeuCau).isPresent());

        TaiSanPhong linkedAsset = null;
        String resolvedDeviceName = request.getTenThietBi() != null && !request.getTenThietBi().isBlank()
                ? request.getTenThietBi().trim()
                : null;

        if (request.getTaiSanPhongId() != null) {
            TaiSanPhong tsp = taiSanPhongRepository.findById(request.getTaiSanPhongId())
                    .orElseThrow(() -> new ResourceNotFoundException("Tài sản phòng", request.getTaiSanPhongId()));
            if (tsp.getPhong() != null && !tsp.getPhong().getId().equals(phong.getId())) {
                throw new BusinessException("Thiết bị/nội thất được chọn không thuộc phòng " + phong.getMaPhong() + "!");
            }
            linkedAsset = tsp;
            if (tsp.getTaiSan() != null) {
                resolvedDeviceName = tsp.getTaiSan().getTenTaiSan();
            }
        } else if (resolvedDeviceName != null) {
            String targetName = resolvedDeviceName;
            linkedAsset = taiSanPhongRepository.findByPhongId(phong.getId()).stream()
                    .filter(tsp -> tsp.getTaiSan() != null
                            && tsp.getTaiSan().getTenTaiSan() != null
                            && tsp.getTaiSan().getTenTaiSan().trim().equalsIgnoreCase(targetName))
                    .findFirst()
                    .orElse(null);

            if (linkedAsset == null) {
                TaiSan taiSan = taiSanRepository.findFirstByTenTaiSanIgnoreCase(targetName)
                        .orElseGet(() -> taiSanRepository.save(TaiSan.builder()
                                .tenTaiSan(targetName)
                                .moTa("Trang bị sẵn trong phòng")
                                .giaTri(BigDecimal.ZERO)
                                .trangThai(true)
                                .build()));
                linkedAsset = TaiSanPhong.builder()
                        .phong(phong)
                        .taiSan(taiSan)
                        .soLuong(1)
                        .tinhTrang("TOT")
                        .ghiChu(taiSan.getMoTa())
                        .build();
            }
        }

        if (linkedAsset != null) {
            linkedAsset.setTinhTrang("HONG");
            linkedAsset.setGhiChu(buildMaintenanceNote(request.getNoiDung(), maYeuCau));
            linkedAsset = taiSanPhongRepository.save(linkedAsset);
        }

        YeuCauSuaChua entity = YeuCauSuaChua.builder()
                .maYeuCau(maYeuCau)
                .phong(phong)
                .taiSanPhong(linkedAsset)
                .tenThietBi(resolvedDeviceName)
                .nguoiGui(nguoiGui)
                .noiDung(request.getNoiDung().trim())
                .hinhAnh(request.getHinhAnh())
                .chiPhi(BigDecimal.ZERO)
                .benChiTra("CHU_TRO")
                .trangThai(TrangThaiSuaChua.MOI_GUI)
                .ngayGui(LocalDateTime.now())
                .build();

        return toResponse(yeuCauSuaChuaRepository.save(entity));
    }

    private static final EnumSet<TrangThaiSuaChua> CLOSED_STATES =
            EnumSet.of(TrangThaiSuaChua.DA_SUA, TrangThaiSuaChua.DA_DONG);

    private String buildMaintenanceNote(String noiDung, String maYeuCau) {
        String clean = noiDung != null ? noiDung.trim() : "";
        if (clean.startsWith("[")) {
            int closeIdx = clean.indexOf(']');
            if (closeIdx > 0 && closeIdx + 1 < clean.length()) {
                String title = clean.substring(1, closeIdx).trim();
                String body = clean.substring(closeIdx + 1).trim();
                clean = body.isEmpty() ? title : title + ": " + body;
            }
        }
        if (clean.length() > 95) {
            clean = clean.substring(0, 92) + "...";
        }
        return clean.isEmpty() ? "Đang bảo trì (" + maYeuCau + ")" : clean;
    }

    private void restoreAssetIfNoOtherOpenRequest(YeuCauSuaChua yc) {
        TaiSanPhong tsp = yc.getTaiSanPhong();
        if (tsp == null) {
            return;
        }
        boolean hasOtherOpen = yc.getId() != null && yeuCauSuaChuaRepository
                .existsByTaiSanPhongIdAndIdNotAndTrangThaiNotIn(tsp.getId(), yc.getId(), CLOSED_STATES);
        if (!hasOtherOpen) {
            tsp.setTinhTrang("TOT");
            String defaultDesc = tsp.getTaiSan() != null ? tsp.getTaiSan().getMoTa() : null;
            tsp.setGhiChu(defaultDesc != null && !defaultDesc.isBlank()
                    ? defaultDesc
                    : "Hoạt động tốt (đã bảo trì xong)");
            taiSanPhongRepository.save(tsp);
        }
    }

    @Override
    @Transactional
    public YeuCauSuaChuaResponse capNhat(Long id, CapNhatSuaChuaRequest request) {
        YeuCauSuaChua existing = yeuCauSuaChuaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Yêu cầu sửa chữa", id));

        if (existing.getTrangThai() == TrangThaiSuaChua.DA_DONG) {
            throw new BusinessException("Yêu cầu sửa chữa " + existing.getMaYeuCau() + " đã đóng, không thể chỉnh sửa thêm!");
        }

        String currentPayer = existing.getBenChiTra() != null ? existing.getBenChiTra() : "CHU_TRO";
        String targetPayer = currentPayer;
        if (request.getBenChiTra() != null && !request.getBenChiTra().isBlank()) {
            String normalizedPayer = request.getBenChiTra().trim().toUpperCase();
            if (!"CHU_TRO".equals(normalizedPayer) && !"KHACH_THUE".equals(normalizedPayer)) {
                throw new BusinessException("Bên chi trả không hợp lệ (chỉ chấp nhận CHU_TRO hoặc KHACH_THUE)!");
            }
            targetPayer = normalizedPayer;
        }

        if (existing.getHoaDon() != null) {
            if (request.getChiPhi() != null && existing.getChiPhi() != null
                    && request.getChiPhi().compareTo(existing.getChiPhi()) != 0) {
                throw new BusinessException(String.format(
                        "Phiếu %s đã được cộng vào hóa đơn %s, không thể thay đổi chi phí sửa chữa!",
                        existing.getMaYeuCau(), existing.getHoaDon().getMaHoaDon()));
            }
            if (!targetPayer.equals(currentPayer)) {
                throw new BusinessException(String.format(
                        "Phiếu %s đã được cộng vào hóa đơn %s, không thể thay đổi bên chi trả!",
                        existing.getMaYeuCau(), existing.getHoaDon().getMaHoaDon()));
            }
        }
        existing.setBenChiTra(targetPayer);

        if (request.getChiPhi() != null) {
            if (request.getChiPhi().compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessException("Chi phí sửa chữa không được âm!");
            }
            existing.setChiPhi(request.getChiPhi());
        }

        if (request.getNhanVienXuLyId() != null) {
            NguoiDung nv = nguoiDungRepository.findById(request.getNhanVienXuLyId())
                    .orElseThrow(() -> new ResourceNotFoundException("Nhân viên xử lý", request.getNhanVienXuLyId()));
            existing.setNhanVienXuLy(nv);
        }

        TrangThaiSuaChua targetStatus = normalizeStatus(request.getTrangThai());
        existing.setTrangThai(targetStatus);
        if (CLOSED_STATES.contains(targetStatus)) {
            if (existing.getNgayHoanThanh() == null) {
                existing.setNgayHoanThanh(LocalDateTime.now());
            }
            restoreAssetIfNoOtherOpenRequest(existing);
        } else if (existing.getTaiSanPhong() != null && !"HONG".equals(existing.getTaiSanPhong().getTinhTrang())) {
            TaiSanPhong tsp = existing.getTaiSanPhong();
            tsp.setTinhTrang("HONG");
            taiSanPhongRepository.save(tsp);
        }

        return toResponse(yeuCauSuaChuaRepository.save(existing));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        YeuCauSuaChua existing = yeuCauSuaChuaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Yêu cầu sửa chữa", id));
        if (existing.getTrangThai() != TrangThaiSuaChua.MOI_GUI && existing.getTrangThai() != TrangThaiSuaChua.DA_DONG) {
            throw new BusinessException("Chỉ có thể xóa yêu cầu khi mới gửi hoặc đã đóng!");
        }
        restoreAssetIfNoOtherOpenRequest(existing);
        yeuCauSuaChuaRepository.deleteById(id);
    }

    private YeuCauSuaChuaResponse toResponse(YeuCauSuaChua yc) {
        String tenThietBi = yc.getTenThietBi();
        if ((tenThietBi == null || tenThietBi.isBlank())
                && yc.getTaiSanPhong() != null
                && yc.getTaiSanPhong().getTaiSan() != null) {
            tenThietBi = yc.getTaiSanPhong().getTaiSan().getTenTaiSan();
        }
        return YeuCauSuaChuaResponse.builder()
                .id(yc.getId())
                .maYeuCau(yc.getMaYeuCau())
                .phongId(yc.getPhong().getId())
                .maPhong(yc.getPhong().getMaPhong())
                .taiSanPhongId(yc.getTaiSanPhong() != null ? yc.getTaiSanPhong().getId() : null)
                .tenThietBi(tenThietBi)
                .nguoiGuiId(yc.getNguoiGui().getId())
                .tenNguoiGui(yc.getNguoiGui().getHoTen())
                .sdtNguoiGui(yc.getNguoiGui().getSoDienThoai())
                .noiDung(yc.getNoiDung())
                .hinhAnh(yc.getHinhAnh())
                .nhanVienXuLyId(yc.getNhanVienXuLy() != null ? yc.getNhanVienXuLy().getId() : null)
                .tenNhanVienXuLy(yc.getNhanVienXuLy() != null ? yc.getNhanVienXuLy().getHoTen() : "Chưa phân công")
                .chiPhi(yc.getChiPhi())
                .benChiTra(yc.getBenChiTra() != null ? yc.getBenChiTra() : "CHU_TRO")
                .hoaDonId(yc.getHoaDon() != null ? yc.getHoaDon().getId() : null)
                .maHoaDon(yc.getHoaDon() != null ? yc.getHoaDon().getMaHoaDon() : null)
                .trangThai(normalizeStatus(yc.getTrangThai()))
                .ngayGui(yc.getNgayGui())
                .ngayHoanThanh(yc.getNgayHoanThanh())
                .build();
    }
}
