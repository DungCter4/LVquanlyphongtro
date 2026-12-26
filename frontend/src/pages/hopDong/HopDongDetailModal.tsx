import React from 'react';
import { Button, List, Modal, Tag } from 'antd';
import { CheckCircleOutlined, CrownOutlined, EditOutlined, PrinterOutlined, TeamOutlined } from '@ant-design/icons';
import { HopDongItem, PhongItem } from '../../api/mockData';
import { TrangThaiHopDong, VaiTro } from '../../types';
import { formatDateVN } from '../../utils/formatDate';
import { formatCurrencyVND } from '../../utils/formatCurrency';
import { printContractA4 } from '../../utils/printDocument';

interface HopDongDetailModalProps {
  contract: HopDongItem | null;
  phongList: PhongItem[];
  role: VaiTro | null;
  isManagerOrAdmin: boolean;
  currentUser?: { hoTen?: string; soDienThoai?: string; email?: string } | null;
  getContractStatusTag: (status: TrangThaiHopDong) => React.ReactNode;
  onClose: () => void;
  onOpenEdit: (c: HopDongItem) => void;
  onOpenMembers: (c: HopDongItem) => void;
  onOpenLiquidate: (c: HopDongItem) => void;
}

export const HopDongDetailModal: React.FC<HopDongDetailModalProps> = ({
  contract,
  phongList,
  role,
  isManagerOrAdmin,
  currentUser,
  getContractStatusTag,
  onClose,
  onOpenEdit,
  onOpenMembers,
  onOpenLiquidate,
}) => (
  <Modal
    title={`Chi Tiết Hợp Đồng: ${contract?.maHopDong}`}
    open={!!contract}
    onCancel={onClose}
    footer={[
      ...(contract
        ? [
            <Button
              key="print"
              icon={<PrinterOutlined />}
              onClick={() => {
                const roomObj = phongList.find((p) => p.id === contract.phongId);
                const landlordInfo =
                  role === VaiTro.ADMIN || role === VaiTro.QUAN_LY
                    ? { hoTen: currentUser?.hoTen, soDienThoai: currentUser?.soDienThoai, email: currentUser?.email }
                    : null;
                printContractA4(contract, roomObj, landlordInfo);
              }}
            >
              In / Xuất PDF (A4)
            </Button>,
          ]
        : []),
      ...(isManagerOrAdmin &&
      contract &&
      (contract.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
        contract.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
        contract.trangThai === TrangThaiHopDong.CHO_HIEU_LUC)
        ? [
            <Button key="edit" icon={<EditOutlined />} onClick={() => onOpenEdit(contract)}>
              Sửa hợp đồng
            </Button>,
            <Button key="members" icon={<TeamOutlined />} onClick={() => onOpenMembers(contract)}>
              Thành viên (Đại diện / Ở chung)
            </Button>,
          ]
        : []),
      ...(isManagerOrAdmin &&
      contract &&
      (contract.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
        contract.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
        contract.trangThai === TrangThaiHopDong.CHO_HIEU_LUC ||
        contract.trangThai === TrangThaiHopDong.DA_HET_HAN)
        ? [
            <Button
              key="liquidate"
              type="primary"
              icon={<CheckCircleOutlined />}
              style={{ background: '#10b981', borderColor: '#10b981' }}
              onClick={() => onOpenLiquidate(contract)}
            >
              Thanh lý &amp; hoàn cọc
            </Button>,
          ]
        : []),
      <Button key="close" type="primary" onClick={onClose}>
        Đóng
      </Button>,
    ]}
    width={680}
  >
    {contract && (() => {
      const roomObj = phongList.find((p) => p.id === contract.phongId);
      const maxCount = contract.soNguoiToiDa ?? roomObj?.soNguoiToiDa;
      const residents =
        contract.danhSachNguoiO && contract.danhSachNguoiO.length > 0
          ? contract.danhSachNguoiO
          : [
              {
                nguoiThueId: contract.nguoiDaiDienId,
                hoTen: contract.tenNguoiDaiDien,
                soDienThoai: contract.sdtNguoiDaiDien,
                laNguoiDaiDien: true,
              },
            ];

      return (
        <div style={{ lineHeight: 2 }}>
          <p><strong>Mã hợp đồng:</strong> {contract.maHopDong}</p>
          <p><strong>Phòng thuê:</strong> {contract.maPhong}</p>
          <p><strong>Thời hạn:</strong> Từ {formatDateVN(contract.ngayBatDau)} đến {formatDateVN(contract.ngayKetThuc)}</p>
          <p><strong>Tiền thuê:</strong> {formatCurrencyVND(contract.tienThue)}/tháng</p>
          <p><strong>Tiền cọc:</strong> {formatCurrencyVND(contract.tienCoc)}</p>
          <p><strong>Ngày thanh toán:</strong> Ngày {contract.ngayThanhToanHangThang} hàng tháng</p>
          <p><strong>Trạng thái:</strong> {getContractStatusTag(contract.trangThai)}</p>
          <p><strong>Quy định:</strong> {contract.quyDinh}</p>

          <div
            style={{
              marginTop: 12,
              padding: '12px 14px',
              background: '#f8fafc',
              borderRadius: 10,
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#0f172a' }}>
              Cư dân trong hợp đồng ({residents.length}
              {maxCount ? ` / ${maxCount}` : ''} người)
            </div>
            <List
              size="small"
              dataSource={residents}
              renderItem={(m) => (
                <List.Item style={{ padding: '6px 0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <div>
                      <strong>{m.hoTen}</strong>
                      {m.soDienThoai && (
                        <span style={{ color: '#64748b', marginLeft: 8, fontSize: 12 }}>
                          ({m.soDienThoai})
                        </span>
                      )}
                    </div>
                    {m.laNguoiDaiDien ? (
                      <Tag color="gold" icon={<CrownOutlined />}>
                        Người đại diện
                      </Tag>
                    ) : (
                      <Tag color="cyan" icon={<TeamOutlined />}>
                        Ở chung
                      </Tag>
                    )}
                  </div>
                </List.Item>
              )}
            />
          </div>
        </div>
      );
    })()}
  </Modal>
);
