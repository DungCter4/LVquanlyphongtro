package com.phongtro.service.impl;

import com.phongtro.dto.ChiSoDienNuocRequest;
import com.phongtro.dto.ChiSoDienNuocResponse;
import com.phongtro.entity.ChiSoDienNuoc;
import com.phongtro.entity.Phong;
import com.phongtro.exception.BusinessException;
import com.phongtro.exception.ResourceNotFoundException;
import com.phongtro.repository.ChiSoDienNuocRepository;
import com.phongtro.repository.PhongRepository;
import com.phongtro.service.ChiSoDienNuocService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ChiSoDienNuocServiceImpl implements ChiSoDienNuocService {

    private final ChiSoDienNuocRepository chiSoDienNuocRepository;
    private final PhongRepository phongRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ChiSoDienNuocResponse> getAll(Long phongId, Integer thang, Integer nam) {
        List<ChiSoDienNuoc> list;
        if (phongId != null && thang != null && nam != null) {
            list = chiSoDienNuocRepository.findByPhongIdAndThangAndNam(phongId, thang, nam);
        } else if (phongId != null) {
            list = chiSoDienNuocRepository.findByPhongId(phongId);
        } else {
            list = chiSoDienNuocRepository.findAll();
        }
        return list.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public ChiSoDienNuocResponse create(ChiSoDienNuocRequest request) {
        Phong phong = phongRepository.findById(request.getPhongId())
                .orElseThrow(() -> new ResourceNotFoundException("Phòng", request.getPhongId()));

        // 1. BUSINESS RULE CỐT LÕI (RULES.md): Chỉ số mới BẮT BUỘC >= Chỉ số cũ và đơn giá > 0
        if (request.getDonGia() == null || request.getDonGia().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Đơn giá điện nước phải lớn hơn 0!");
        }
        if (request.getChiSoCu().compareTo(BigDecimal.ZERO) < 0 || request.getChiSoMoi().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Chỉ số điện nước không được mang giá trị âm!");
        }
        if (request.getChiSoMoi().compareTo(request.getChiSoCu()) < 0) {
            throw new BusinessException(String.format(
                    "Vi phạm quy tắc nghiệp vụ: Chỉ số mới (%s) KHÔNG ĐƯỢC nhỏ hơn chỉ số cũ (%s)!",
                    request.getChiSoMoi().stripTrailingZeros().toPlainString(),
                    request.getChiSoCu().stripTrailingZeros().toPlainString()));
        }

        // 2. Chống ghi trùng chỉ số cùng phòng, cùng kỳ, cùng loại
        if (chiSoDienNuocRepository.existsByPhongIdAndThangAndNamAndLoai(
                request.getPhongId(), request.getThang(), request.getNam(), request.getLoai())) {
            throw new BusinessException(String.format(
                    "Phòng %s đã được ghi chỉ số %s cho kỳ tháng %d/%d!",
                    phong.getMaPhong(), request.getLoai(), request.getThang(), request.getNam()));
        }

        // 3. Kiểm tra tính liên tục với kỳ gần nhất trước đó (nếu kỳ mới sau kỳ gần nhất)
        Optional<ChiSoDienNuoc> latestOpt = chiSoDienNuocRepository
                .findTopByPhongIdAndLoaiOrderByNamDescThangDesc(request.getPhongId(), request.getLoai());
        if (latestOpt.isPresent()) {
            ChiSoDienNuoc prev = latestOpt.get();
            boolean isAfterPrev = request.getNam() > prev.getNam()
                    || (request.getNam().equals(prev.getNam()) && request.getThang() > prev.getThang());
            if (isAfterPrev && request.getChiSoCu().compareTo(prev.getChiSoMoi()) != 0) {
                throw new BusinessException(String.format(
                        "Chỉ số cũ (%s) phải khớp chính xác với chỉ số mới đã chốt ở kỳ trước (%s - T%d/%d) và không được phép chỉnh sửa!",
                        request.getChiSoCu().stripTrailingZeros().toPlainString(),
                        prev.getChiSoMoi().stripTrailingZeros().toPlainString(),
                        prev.getThang(), prev.getNam()));
            }
        }

        // 4. Tính số tiêu thụ và thành tiền tự động
        BigDecimal soTieuThu = request.getChiSoMoi().subtract(request.getChiSoCu());
        BigDecimal thanhTien = soTieuThu.multiply(request.getDonGia());

        ChiSoDienNuoc entity = ChiSoDienNuoc.builder()
                .phong(phong)
                .thang(request.getThang())
                .nam(request.getNam())
                .loai(request.getLoai())
                .chiSoCu(request.getChiSoCu())
                .chiSoMoi(request.getChiSoMoi())
                .soTieuThu(soTieuThu)
                .donGia(request.getDonGia())
                .thanhTien(thanhTien)
                .nguoiGhi(request.getNguoiGhi() != null ? request.getNguoiGhi() : "Nhân viên ghi số")
                .ngayGhi(request.getNgayGhi() != null ? request.getNgayGhi() : LocalDate.now())
                .build();

        return toResponse(chiSoDienNuocRepository.save(entity));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        ChiSoDienNuoc item = chiSoDienNuocRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Chỉ số điện nước", id));
        if (item.getHoaDon() != null) {
            throw new BusinessException(String.format(
                    "Không thể xóa chỉ số điện nước đã kết chuyển vào hóa đơn %s!",
                    item.getHoaDon().getMaHoaDon()));
        }
        chiSoDienNuocRepository.delete(item);
    }

    private ChiSoDienNuocResponse toResponse(ChiSoDienNuoc item) {
        return ChiSoDienNuocResponse.builder()
                .id(item.getId())
                .phongId(item.getPhong().getId())
                .maPhong(item.getPhong().getMaPhong())
                .thang(item.getThang())
                .nam(item.getNam())
                .loai(item.getLoai())
                .chiSoCu(item.getChiSoCu())
                .chiSoMoi(item.getChiSoMoi())
                .soTieuThu(item.getSoTieuThu())
                .donGia(item.getDonGia())
                .thanhTien(item.getThanhTien())
                .nguoiGhi(item.getNguoiGhi())
                .ngayGhi(item.getNgayGhi())
                .hoaDonId(item.getHoaDon() != null ? item.getHoaDon().getId() : null)
                .maHoaDon(item.getHoaDon() != null ? item.getHoaDon().getMaHoaDon() : null)
                .build();
    }
}
