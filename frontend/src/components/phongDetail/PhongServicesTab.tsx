import React from 'react';
import { Button, Empty, InputNumber, Popconfirm, Select, Space, Table, Tag } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { DichVuItem, DichVuPhongItem, PhongItem } from '../../api/mockData';
import { formatDateVN } from '../../utils/formatDate';
import { formatCurrencyVND } from '../../utils/formatCurrency';

const getUnitLabel = (unit: string) => {
  switch (unit) {
    case 'THANG':
      return 'Theo Tháng';
    case 'NGUOI':
      return 'Theo Người';
    case 'SO_LUONG':
      return 'Theo Số Lượng';
    default:
      return unit || 'Theo Tháng';
  }
};

interface PhongServicesTabProps {
  phong: PhongItem;
  servicesList: DichVuPhongItem[];
  activeServicesTotal: number;
  availableServicesToAdd: DichVuItem[];
  selectedDichVuId: number | undefined;
  selectedCatalogService: DichVuItem | undefined;
  effectiveAddQty: number;
  isAddQtyEditable: boolean;
  currentResidentCount: number;
  serviceLoading: boolean;
  canManageServices: boolean;
  hasRegisterHandler: boolean;
  hasUpdateQtyHandler: boolean;
  hasCancelHandler: boolean;
  onSelectDichVu: (id: number | undefined) => void;
  onChangeQty: (qty: number) => void;
  onAddService: () => void;
  onChangeServiceQty: (id: number, qty: number) => void;
  onRemoveService: (id: number) => void;
}

export const PhongServicesTab: React.FC<PhongServicesTabProps> = ({
  phong,
  servicesList,
  activeServicesTotal,
  availableServicesToAdd,
  selectedDichVuId,
  selectedCatalogService,
  effectiveAddQty,
  isAddQtyEditable,
  currentResidentCount,
  serviceLoading,
  canManageServices,
  hasRegisterHandler,
  hasUpdateQtyHandler,
  hasCancelHandler,
  onSelectDichVu,
  onChangeQty,
  onAddService,
  onChangeServiceQty,
  onRemoveService,
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
    {canManageServices && hasRegisterHandler && (
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 10,
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <span style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>
          Đăng ký thêm dịch vụ:
        </span>
        <Select
          placeholder={
            availableServicesToAdd.length > 0
              ? 'Chọn dịch vụ để gắn cho phòng...'
              : 'Phòng đã đăng ký đủ dịch vụ đang hoạt động'
          }
          value={selectedDichVuId}
          onChange={onSelectDichVu}
          disabled={availableServicesToAdd.length === 0}
          style={{ minWidth: 260, flex: 1 }}
          options={availableServicesToAdd.map((dv) => ({
            value: dv.id,
            label: `${dv.tenDichVu} — ${formatCurrencyVND(dv.donGia)} (${getUnitLabel(dv.donViTinh)})`,
          }))}
        />
        <InputNumber
          min={1}
          max={20}
          value={effectiveAddQty}
          disabled={!isAddQtyEditable}
          onChange={(v) => onChangeQty(Number(v || 1))}
          addonBefore="SL"
          style={{ width: 110 }}
        />
        <Button
          type="primary"
          icon={<PlusOutlined />}
          loading={serviceLoading}
          disabled={!selectedDichVuId}
          onClick={onAddService}
        >
          Thêm dịch vụ
        </Button>
        {selectedCatalogService && !isAddQtyEditable && (
          <div style={{ width: '100%', fontSize: 12, color: '#0369a1' }}>
            {selectedCatalogService.donViTinh === 'NGUOI'
              ? `Dịch vụ Theo Người sẽ tự động tính theo số cư dân thực tế của phòng (hiện tại: ${currentResidentCount} người).`
              : 'Dịch vụ Theo Tháng áp dụng trọn gói cố định theo phòng (SL = 1).'}
          </div>
        )}
      </div>
    )}

    {servicesList.length === 0 ? (
      <div
        style={{
          padding: '32px 16px',
          background: '#f8fafc',
          borderRadius: 10,
          border: '1px dashed #cbd5e1',
        }}
      >
        <Empty description="Phòng này chưa đăng ký dịch vụ tiện ích nào" />
      </div>
    ) : (
      <>
        <Table
          dataSource={servicesList}
          rowKey="id"
          size="small"
          pagination={false}
          columns={[
            {
              title: 'Dịch vụ',
              dataIndex: 'tenDichVu',
              key: 'tenDichVu',
              render: (name: string, r: DichVuPhongItem) => (
                <Space size={6}>
                  <strong style={{ color: '#0f172a' }}>{name}</strong>
                  {!r.trangThaiDichVu && <Tag color="default">Tạm ngưng</Tag>}
                </Space>
              ),
            },
            {
              title: 'Đơn vị tính',
              dataIndex: 'donViTinh',
              key: 'donViTinh',
              render: (u: string) => (
                <Tag color={u === 'NGUOI' ? 'green' : u === 'SO_LUONG' ? 'orange' : 'blue'}>
                  {getUnitLabel(u)}
                </Tag>
              ),
            },
            {
              title: 'Số lượng',
              dataIndex: 'soLuong',
              key: 'soLuong',
              align: 'center' as const,
              render: (qty: number, r: DichVuPhongItem) => {
                if (r.donViTinh === 'NGUOI') {
                  return (
                    <Tag color="cyan" style={{ margin: 0, fontWeight: 600 }}>
                      Tự động ({qty} người)
                    </Tag>
                  );
                }
                if (r.donViTinh === 'THANG') {
                  return <span style={{ color: '#475569', fontSize: 12 }}>1 phòng</span>;
                }
                if (canManageServices && hasUpdateQtyHandler) {
                  return (
                    <Space size={4}>
                      <Button
                        size="small"
                        disabled={serviceLoading || qty <= 1}
                        onClick={() => onChangeServiceQty(r.id, qty - 1)}
                        style={{ minWidth: 24, padding: '0 6px' }}
                      >
                        -
                      </Button>
                      <strong style={{ minWidth: 22, display: 'inline-block', textAlign: 'center' }}>
                        {qty}
                      </strong>
                      <Button
                        size="small"
                        disabled={serviceLoading}
                        onClick={() => onChangeServiceQty(r.id, qty + 1)}
                        style={{ minWidth: 24, padding: '0 6px' }}
                      >
                        +
                      </Button>
                    </Space>
                  );
                }
                return <strong>{qty}</strong>;
              },
            },
            {
              title: 'Đơn giá',
              dataIndex: 'donGia',
              key: 'donGia',
              render: (v: number) => formatCurrencyVND(v),
            },
            {
              title: 'Thành tiền / tháng',
              dataIndex: 'thanhTien',
              key: 'thanhTien',
              render: (v: number) => (
                <strong style={{ color: '#059669' }}>{formatCurrencyVND(v)}</strong>
              ),
            },
            {
              title: 'Ngày bắt đầu',
              dataIndex: 'ngayBatDau',
              key: 'ngayBatDau',
              render: (d?: string) => formatDateVN(d),
            },
            ...(canManageServices && hasCancelHandler
              ? [
                  {
                    title: 'Thao tác',
                    key: 'action',
                    render: (_: unknown, r: DichVuPhongItem) => (
                      <Popconfirm
                        title={`Ngừng dịch vụ "${r.tenDichVu}" cho phòng ${phong.maPhong}?`}
                        okText="Ngừng dùng"
                        cancelText="Hủy"
                        onConfirm={() => onRemoveService(r.id)}
                      >
                        <Button size="small" danger icon={<DeleteOutlined />} loading={serviceLoading}>
                          Ngừng
                        </Button>
                      </Popconfirm>
                    ),
                  },
                ]
              : []),
          ]}
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: 8,
            padding: '10px 14px',
          }}
        >
          <span style={{ color: '#166534', fontSize: 13 }}>
            Tổng phí dịch vụ cố định hàng tháng (chưa gồm điện nước theo chỉ số):
          </span>
          <strong style={{ color: '#059669', fontSize: 16 }}>
            {formatCurrencyVND(activeServicesTotal)}
          </strong>
        </div>
        <div style={{ fontSize: 12, color: '#64748b' }}>
          • <strong>Theo Người:</strong> tự động nhân theo số cư dân thực tế trong phòng |{' '}
          <strong>Theo Số Lượng</strong> (vd: Giữ xe): bấm <strong>+/-</strong> để chỉnh số lượng |{' '}
          <strong>Theo Tháng:</strong> cố định trọn gói theo phòng.
        </div>
      </>
    )}
  </div>
);
