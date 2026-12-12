package com.phongtro.service.impl;

import com.phongtro.dto.KhuNhaDTO;
import com.phongtro.entity.KhuNha;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.KhuNhaRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.service.KhuNhaService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class KhuNhaServiceImpl implements KhuNhaService {

    private final KhuNhaRepository khuNhaRepository;
    private final PhongRepository phongRepository;

    @Override
    @Transactional(readOnly = true)
    public List<KhuNhaDTO> getAll() {
        return khuNhaRepository.findAll().stream().map(this::toDTO).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public KhuNhaDTO getById(Long id) {
        KhuNha khu = khuNhaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Khu nhà", id));
        return toDTO(khu);
    }

    @Override
    @Transactional
    public KhuNhaDTO create(KhuNhaDTO dto) {
        KhuNha khu = KhuNha.builder()
                .tenKhu(dto.getTenKhu().trim())
                .diaChi(dto.getDiaChi())
                .moTa(dto.getMoTa())
                .trangThai(dto.getTrangThai() != null ? dto.getTrangThai() : true)
                .build();
        return toDTO(khuNhaRepository.save(khu));
    }

    @Override
    @Transactional
    public KhuNhaDTO update(Long id, KhuNhaDTO dto) {
        KhuNha khu = khuNhaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Khu nhà", id));
        khu.setTenKhu(dto.getTenKhu().trim());
        khu.setDiaChi(dto.getDiaChi());
        khu.setMoTa(dto.getMoTa());
        if (dto.getTrangThai() != null) {
            khu.setTrangThai(dto.getTrangThai());
        }
        return toDTO(khuNhaRepository.save(khu));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        if (!khuNhaRepository.existsById(id)) {
            throw new ResourceNotFoundException("Khu nhà", id);
        }
        if (phongRepository.existsByKhuNhaId(id)) {
            throw new BusinessException("Không thể xóa khu nhà đang có phòng trọ trực thuộc! Vui lòng xóa hoặc chuyển các phòng trước.");
        }
        khuNhaRepository.deleteById(id);
    }

    private KhuNhaDTO toDTO(KhuNha khu) {
        return KhuNhaDTO.builder()
                .id(khu.getId())
                .tenKhu(khu.getTenKhu())
                .diaChi(khu.getDiaChi())
                .moTa(khu.getMoTa())
                .trangThai(khu.getTrangThai())
                .build();
    }
}
