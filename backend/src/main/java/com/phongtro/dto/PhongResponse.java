package com.phongtro.dto;

import com.phongtro.enums.TrangThaiPhong;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhongResponse {
    private Long id;
    private Long khuNhaId;
    private String tenKhu;
    private String diaChiKhu;
    private String maPhong;
    private String tenPhong;
    private Integer tang;
    private BigDecimal dienTich;
    private BigDecimal giaThue;
    private Integer soNguoiToiDa;
    private TrangThaiPhong trangThai;
    private String moTa;
    private String noiThat;
    private String hinhAnh;
    private List<HinhAnhPhongDTO> hinhAnhList;
    private List<NoiThatPhongDTO> danhSachNoiThat;
    private List<String> nguoiDangO;
    private Integer soNguoiHienTai;
    private Long nguoiDaiDienId;
    private String nguoiDaiDienTen;
    private List<ThanhVienPhongDTO> danhSachNguoiO;
    private HopDongHienTaiDTO hopDongHienTai;
    private List<DichVuPhongDTO> danhSachDichVu;
}
