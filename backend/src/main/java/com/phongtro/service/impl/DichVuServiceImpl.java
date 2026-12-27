package com.phongtro.service.impl;

import com.phongtro.dto.DichVuDTO;
import com.phongtro.dto.DichVuPhongRequest;
import com.phongtro.entity.DichVu;
import com.phongtro.entity.DichVuPhong;
import com.phongtro.entity.Phong;
import com.phongtro.enums.DonViTinh;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.DichVuPhongRepository;
import com.phongtro.repository.DichVuRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.service.DichVuService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DichVuServiceImpl implements DichVuService {

    private final DichVuRepository dichVuRepository;
    private final DichVuPhongRepository dichVuPhongRepository;
    private final PhongRepository phongRepository;

    @Override
    @Transactional(readOnly = true)
    public List<DichVuDTO> getAll() {
        return dichVuRepository.findAll().stream().map(this::toDTO).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public DichVuDTO getById(Long id) {
        DichVu dv = dichVuRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dịch vụ", id));
        return toDTO(dv);
    }

    @Override
    @Transactional
    public DichVuDTO create(DichVuDTO dto) {
        validateUnitSupported(dto.getDonViTinh());
        if (dichVuRepository.existsByTenDichVuIgnoreCase(dto.getTenDichVu().trim())) {
            throw new BusinessException("Dịch vụ '" + dto.getTenDichVu().trim() + "' đã tồn tại!");
        }
        DichVu entity = DichVu.builder()
                .tenDichVu(dto.getTenDichVu().trim())
                .donGia(dto.getDonGia())
                .donViTinh(dto.getDonViTinh())
                .moTa(dto.getMoTa())
                .trangThai(dto.getTrangThai() != null ? dto.getTrangThai() : true)
                .build();
        return toDTO(dichVuRepository.save(entity));
    }

    @Override
    @Transactional
    public DichVuDTO update(Long id, DichVuDTO dto) {
        validateUnitSupported(dto.getDonViTinh());
        DichVu existing = dichVuRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dịch vụ", id));
        existing.setTenDichVu(dto.getTenDichVu().trim());
        existing.setDonGia(dto.getDonGia());
        existing.setDonViTinh(dto.getDonViTinh());
        existing.setMoTa(dto.getMoTa());
        if (dto.getTrangThai() != null) {
            existing.setTrangThai(dto.getTrangThai());
        }
        return toDTO(dichVuRepository.save(existing));
    }

    @SuppressWarnings("deprecation")
    private void validateUnitSupported(DonViTinh donViTinh) {
        if (donViTinh == null || donViTinh == DonViTinh.LAN) {
            throw new BusinessException(
                    "Đơn vị tính 'Theo Lần' không được hỗ trợ. Vui lòng chọn Theo Tháng, Theo Người hoặc Theo Số Lượng!");
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        if (!dichVuRepository.existsById(id)) {
            throw new ResourceNotFoundException("Dịch vụ", id);
        }
        if (dichVuPhongRepository.existsByDichVuId(id)) {
            throw new BusinessException("Không thể xóa dịch vụ đang có phòng đăng ký sử dụng! Hãy tắt trạng thái cung cấp thay vì xóa.");
        }
        dichVuRepository.deleteById(id);
    }

    @Override
    @Transactional
    public void dangKyDichVuChoPhong(DichVuPhongRequest request) {
        Phong phong = phongRepository.findById(request.getPhongId())
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", request.getPhongId()));
        DichVu dichVu = dichVuRepository.findById(request.getDichVuId())
                .orElseThrow(() -> new ResourceNotFoundException("Dịch vụ", request.getDichVuId()));

        if (!Boolean.TRUE.equals(dichVu.getTrangThai())) {
            throw new BusinessException("Dịch vụ '" + dichVu.getTenDichVu() + "' hiện đang tạm ngưng cung cấp!");
        }

        boolean alreadyRegistered = dichVuPhongRepository.findByPhongIdAndNgayKetThucIsNull(phong.getId())
                .stream()
                .anyMatch(existing -> existing.getDichVu() != null
                        && existing.getDichVu().getId().equals(dichVu.getId()));
        if (alreadyRegistered) {
            throw new BusinessException(String.format(
                    "Phòng %s hiện đã đăng ký dịch vụ '%s' rồi!",
                    phong.getMaPhong(), dichVu.getTenDichVu()));
        }

        int normalizedQty = (dichVu.getDonViTinh() == DonViTinh.SO_LUONG
                && request.getSoLuong() != null && request.getSoLuong() > 0)
                ? request.getSoLuong()
                : 1;

        DichVuPhong dvp = DichVuPhong.builder()
                .phong(phong)
                .dichVu(dichVu)
                .soLuong(normalizedQty)
                .ngayBatDau(request.getNgayBatDau() != null ? request.getNgayBatDau() : LocalDate.now())
                .build();
        dichVuPhongRepository.save(dvp);
    }

    @Override
    @Transactional
    public void capNhatSoLuongDichVuPhong(Long dichVuPhongId, Integer soLuong) {
        if (soLuong == null || soLuong < 1) {
            throw new BusinessException("Số lượng sử dụng tối thiểu phải là 1!");
        }
        DichVuPhong dvp = dichVuPhongRepository.findById(dichVuPhongId)
                .orElseThrow(() -> new ResourceNotFoundException("Đăng ký dịch vụ phòng", dichVuPhongId));
        if (dvp.getNgayKetThuc() != null) {
            throw new BusinessException("Dịch vụ này đã ngừng sử dụng cho phòng, không thể chỉnh số lượng!");
        }

        DichVu dv = dvp.getDichVu();
        if (dv != null && dv.getDonViTinh() == DonViTinh.NGUOI) {
            throw new BusinessException(
                    "Dịch vụ tính theo người sẽ tự động nhân theo số cư dân thực tế trong phòng, không cần chỉnh thủ công!");
        }
        if (dv != null && dv.getDonViTinh() == DonViTinh.THANG) {
            throw new BusinessException("Dịch vụ tính theo tháng cố định theo phòng (SL = 1)!");
        }

        dvp.setSoLuong(soLuong);
        dichVuPhongRepository.save(dvp);
    }

    @Override
    @Transactional
    public void huyDichVuPhong(Long dichVuPhongId) {
        DichVuPhong dvp = dichVuPhongRepository.findById(dichVuPhongId)
                .orElseThrow(() -> new ResourceNotFoundException("Đăng ký dịch vụ phòng", dichVuPhongId));
        dvp.setNgayKetThuc(LocalDate.now());
        dichVuPhongRepository.save(dvp);
    }

    private DichVuDTO toDTO(DichVu dv) {
        return DichVuDTO.builder()
                .id(dv.getId())
                .tenDichVu(dv.getTenDichVu())
                .donGia(dv.getDonGia())
                .donViTinh(dv.getDonViTinh())
                .moTa(dv.getMoTa())
                .trangThai(dv.getTrangThai())
                .build();
    }
}
