import React, { useMemo, useState } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Table,
  Button,
  Tag,
  Space,
  Card,
  Input,
  Select,
  Modal,
  Form,
  InputNumber,
  Row,
  Col,
  message,
  Popconfirm,
  Alert,
  Tooltip,
  Radio,
} from 'antd';
import {
  PlusOutlined,
  ToolOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  EditOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import {
  YeuCauSuaChuaItem,
  NoiThatPhongItem,
} from '../../api/mockData';
import { VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateTimeVN } from '../../utils/formatDate';

type CompactStatus = 'MOI_GUI' | 'DANG_XU_LY' | 'DA_SUA' | 'DA_DONG';

const STATUS_ORDER: Record<CompactStatus, number> = {
  MOI_GUI: 0,
  DANG_XU_LY: 1,
  DA_SUA: 2,
  DA_DONG: 3,
};

function normalizeRepairStatus(st: string): CompactStatus {
  if (st === 'DA_TIEP_NHAN' || st === 'CHO_LINH_KIEN' || st === 'DANG_XU_LY') {
    return 'DANG_XU_LY';
  }
  if (st === 'DA_SUA') return 'DA_SUA';
  if (st === 'DA_DONG') return 'DA_DONG';
  return 'MOI_GUI';
}

export const DanhSachYeuCau: React.FC = () => {
  const { user, role } = useAuth();
  const { yeuCauList: requests, addYeuCau, updateYeuCau, phongList } = useData();
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const isTenant = role === VaiTro.NGUOI_THUE;
  const isStaff = role === VaiTro.NHAN_VIEN;
  const isManagerOrAdmin = role === VaiTro.QUAN_LY || role === VaiTro.ADMIN;

  // Modal gửi yêu cầu mới
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [lastAutoTitle, setLastAutoTitle] = useState('');
  const [selectedCreatePhongId, setSelectedCreatePhongId] = useState<number | undefined>(undefined);
  const [selectedThietBiKey, setSelectedThietBiKey] = useState<string | undefined>(undefined);

  const watchedPhongId = Form.useWatch('phongId', createForm);
  const watchedThietBiKey = Form.useWatch('thietBiKey', createForm);
  const effectivePhongId = selectedCreatePhongId ?? watchedPhongId ?? user?.phongId ?? phongList[0]?.id;
  const selectedRoomForCreate = phongList.find((p) => p.id === effectivePhongId);
  const roomInteriorList: NoiThatPhongItem[] = selectedRoomForCreate?.danhSachNoiThat || [];
  const effectiveThietBiKey = selectedThietBiKey ?? watchedThietBiKey;

  // Modal cập nhật xử lý
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedReq, setSelectedReq] = useState<YeuCauSuaChuaItem | null>(null);
  const [updateForm] = Form.useForm();
  const [updatePayer, setUpdatePayer] = useState<'CHU_TRO' | 'KHACH_THUE'>('CHU_TRO');

  const getStatusTag = (st: string) => {
    switch (normalizeRepairStatus(st)) {
      case 'MOI_GUI':
        return <Tag color="blue">Chờ xử lý</Tag>;
      case 'DANG_XU_LY':
        return <Tag color="processing">Đang sửa chữa</Tag>;
      case 'DA_SUA':
        return <Tag color="success">Hoàn thành</Tag>;
      case 'DA_DONG':
        return <Tag color="default">Đã đóng / Hủy</Tag>;
    }
  };

  const getPriorityTag = (p: string) => {
    switch (p) {
      case 'KHAN_CAP':
        return <Tag color="red">Khẩn cấp</Tag>;
      case 'CAO':
        return <Tag color="orange">Ưu tiên cao</Tag>;
      case 'TRUNG_BINH':
        return <Tag color="blue">Trung bình</Tag>;
      case 'THAP':
        return <Tag color="default">Thấp</Tag>;
      default:
        return <Tag>{p}</Tag>;
    }
  };

  const handleOpenCreate = () => {
    const defaultPhongId = user?.phongId || phongList[0]?.id || 1;
    createForm.resetFields();
    setLastAutoTitle('');
    setSelectedCreatePhongId(defaultPhongId);
    setSelectedThietBiKey(undefined);
    createForm.setFieldsValue({
      phongId: defaultPhongId,
      nguoiGui: user?.hoTen || 'Lê Hoàng Nam',
      sdtNguoiGui: user?.soDienThoai || '0934567890',
      mucDoUuTien: 'TRUNG_BINH',
      thietBiKey: undefined,
    });
    setIsCreateModalOpen(true);
  };

  const handleSelectDevice = (value: string) => {
    setSelectedThietBiKey(value);
    const currentTitle: string = createForm.getFieldValue('tieuDe') || '';
    if (value === 'OTHER') {
      if (lastAutoTitle && currentTitle === lastAutoTitle) {
        createForm.setFieldValue('tieuDe', '');
      }
      setLastAutoTitle('');
      return;
    }

    const matchedItem = roomInteriorList.find((item) =>
      item.taiSanPhongId ? `ASSET:${item.taiSanPhongId}` === value : `TEXT:${item.tenTaiSan}` === value
    );
    if (matchedItem) {
      const autoTitle = `${matchedItem.tenTaiSan} bị hỏng / cần bảo trì`;
      if (!currentTitle.trim() || currentTitle === lastAutoTitle) {
        createForm.setFieldValue('tieuDe', autoTitle);
        setLastAutoTitle(autoTitle);
      }
    }
  };

  const deviceSelectOptions = [
    ...(roomInteriorList.length > 0
      ? [
          {
            label: `Nội thất trang bị sẵn — Phòng ${selectedRoomForCreate?.maPhong || ''} (${roomInteriorList.length} mục)`,
            options: roomInteriorList.map((item) => {
              const optValue = item.taiSanPhongId
                ? `ASSET:${item.taiSanPhongId}`
                : `TEXT:${item.tenTaiSan}`;
              const isMaintaining = item.tinhTrang === 'HONG' || item.tinhTrang === 'MAT';
              const qtySuffix = item.soLuong > 1 ? ` (×${item.soLuong})` : '';
              return {
                value: optValue,
                label: `${item.tenTaiSan}${qtySuffix}`,
                isMaintaining,
                isOther: false,
              };
            }),
          },
        ]
      : []),
    {
      label: 'Phát sinh ngoài danh mục nội thất',
      options: [
        {
          value: 'OTHER',
          label: '🔧 Hư hại khác (tự nhập — tường, cửa, ống nước, ổ điện...)',
          isMaintaining: false,
          isOther: true,
        },
      ],
    },
  ];

  const handleSaveNew = async (values: any) => {
    const selectedPhong = phongList.find((p) => p.id === values.phongId);

    let taiSanPhongId: number | undefined;
    let tenThietBi: string | undefined;
    const rawKey: string | undefined = values.thietBiKey;
    if (rawKey && rawKey !== 'OTHER') {
      if (rawKey.startsWith('ASSET:')) {
        const assetId = Number(rawKey.replace('ASSET:', ''));
        const matched = selectedPhong?.danhSachNoiThat?.find((nt) => nt.taiSanPhongId === assetId);
        taiSanPhongId = assetId;
        tenThietBi = matched?.tenTaiSan;
      } else if (rawKey.startsWith('TEXT:')) {
        tenThietBi = rawKey.replace('TEXT:', '');
      }
    }

    const res = await addYeuCau({
      phongId: values.phongId,
      maPhong: selectedPhong ? selectedPhong.maPhong : 'A101',
      taiSanPhongId,
      tenThietBi,
      nguoiGui: values.nguoiGui,
      sdtNguoiGui: values.sdtNguoiGui,
      tieuDe: values.tieuDe,
      noiDung: values.noiDung,
      ngayGui: formatDateTimeVN(new Date()),
      trangThai: 'MOI_GUI',
      mucDoUuTien: values.mucDoUuTien,
      chiPhi: 0,
      nhanVienXuLy: 'Chưa phân công',
    });

    if (res.success) {
      message.success('Đã gửi yêu cầu sửa chữa và lưu vào CSDL thành công!');
      setIsCreateModalOpen(false);
    } else {
      message.error(res.message);
    }
  };

  const handleOpenUpdate = (req: YeuCauSuaChuaItem) => {
    const initPayer = req.benChiTra === 'KHACH_THUE' ? 'KHACH_THUE' : 'CHU_TRO';
    setSelectedReq(req);
    setUpdatePayer(initPayer);
    updateForm.resetFields();
    updateForm.setFieldsValue({
      trangThai: normalizeRepairStatus(req.trangThai),
      nhanVienXuLy: req.nhanVienXuLy || 'Nguyễn Văn Kỹ Thuật',
      chiPhi: req.chiPhi || 0,
      benChiTra: initPayer,
      ghiChu: req.ghiChu || '',
    });
    setIsUpdateModalOpen(true);
  };

  const handleQuickStatus = async (req: YeuCauSuaChuaItem, nextStatus: 'DANG_XU_LY' | 'DA_SUA') => {
    const res = await updateYeuCau({
      ...req,
      trangThai: nextStatus,
    });
    if (res.success) {
      if (nextStatus === 'DA_SUA') {
        message.success(
          req.tenThietBi
            ? `Đã hoàn thành sửa chữa! Nội thất '${req.tenThietBi}' đã tự động chuyển lại trạng thái Tốt.`
            : 'Đã đánh dấu hoàn thành sửa chữa!'
        );
      } else {
        message.success('Đã chuyển phiếu sang Đang sửa chữa!');
      }
    } else {
      message.error(res.message);
    }
  };

  const handleSaveUpdate = async (values: any) => {
    if (!selectedReq) return;

    const res = await updateYeuCau({
      ...selectedReq,
      trangThai: values.trangThai,
      nhanVienXuLy: values.nhanVienXuLy,
      chiPhi: values.chiPhi,
      benChiTra: values.benChiTra || 'CHU_TRO',
      ghiChu: values.ghiChu,
    });

    if (res.success) {
      message.success('Đã cập nhật tiến độ xử lý sự cố vào CSDL!');
      setIsUpdateModalOpen(false);
    } else {
      message.error(res.message);
    }
  };

  const repairSuggestions = useMemo(
    () =>
      requests.map((r) => ({
        value: r.tieuDe || r.maYeuCau,
        label: `${r.maYeuCau} — ${r.tieuDe}`,
        subLabel: [r.tenThietBi, r.nguoiGui].filter(Boolean).join(' • '),
        tag: r.maPhong,
        searchText: `${r.maPhong} ${r.tenThietBi || ''} ${r.nguoiGui || ''}`,
      })),
    [requests]
  );

  const filteredData = requests
    .filter((r) => {
      // Nếu là khách thuê, chỉ hiển thị yêu cầu sửa chữa phòng của mình (chưa thuê phòng -> trống)
      if (isTenant) {
        if (!user?.phongId && !user?.maPhong) {
          return false;
        }
        return (
          (user?.phongId != null && r.phongId === user.phongId) ||
          (user?.maPhong != null && r.maPhong === user.maPhong)
        );
      }

      const matchSearch = matchesSearch(
        searchText,
        r.maYeuCau,
        r.maPhong,
        r.tieuDe,
        r.nguoiGui,
        r.tenThietBi
      );
      const matchStatus = filterStatus === 'ALL' || normalizeRepairStatus(r.trangThai) === filterStatus;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      const oa = STATUS_ORDER[normalizeRepairStatus(a.trangThai)];
      const ob = STATUS_ORDER[normalizeRepairStatus(b.trangThai)];
      if (oa !== ob) return oa - ob;
      return b.id - a.id;
    });

  const columns = [
    {
      title: 'Mã sự cố',
      dataIndex: 'maYeuCau',
      key: 'maYeuCau',
      render: (text: string) => <strong style={{ color: '#1677ff' }}>{text}</strong>,
    },
    {
      title: 'Phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (mp: string) => <Tag color="blue">{mp}</Tag>,
    },
    {
      title: 'Người báo hỏng',
      key: 'nguoiGui',
      render: (_: any, r: YeuCauSuaChuaItem) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.nguoiGui}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>{r.sdtNguoiGui}</div>
        </div>
      ),
    },
    {
      title: 'Nội dung sự cố',
      key: 'noiDung',
      render: (_: any, r: YeuCauSuaChuaItem) => (
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <strong style={{ color: '#0f172a' }}>{r.tieuDe}</strong>
            {r.tenThietBi ? (
              <Tag color="orange" style={{ margin: 0, fontSize: 11 }}>
                Nội thất: {r.tenThietBi}
              </Tag>
            ) : (
              <Tag color="default" style={{ margin: 0, fontSize: 11 }}>
                Hư hại khác
              </Tag>
            )}
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{r.noiDung}</div>
          {r.ngayGui && (
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
              Gửi lúc: {formatDateTimeVN(r.ngayGui)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Mức độ',
      dataIndex: 'mucDoUuTien',
      key: 'mucDoUuTien',
      render: (p: string) => getPriorityTag(p),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (st: string) => getStatusTag(st),
    },
    {
      title: 'Kỹ thuật xử lý',
      dataIndex: 'nhanVienXuLy',
      key: 'nhanVienXuLy',
      render: (nv?: string) => nv || 'Chưa gán',
    },
    {
      title: 'Chi phí sửa',
      dataIndex: 'chiPhi',
      key: 'chiPhi',
      render: (cost: number | undefined, r: YeuCauSuaChuaItem) => {
        if (!cost || cost <= 0) {
          return <span style={{ color: '#94a3b8' }}>Miễn phí / Chưa có</span>;
        }
        const isTenantPay = r.benChiTra === 'KHACH_THUE';
        return (
          <div>
            <div style={{ fontWeight: 600, color: '#dc2626' }}>
              {new Intl.NumberFormat('vi-VN').format(cost)} đ
            </div>
            {isTenantPay ? (
              r.maHoaDon ? (
                <Tag color="success" style={{ margin: '4px 0 0 0', fontSize: 11 }}>
                  Khách chịu • Đã cộng {r.maHoaDon}
                </Tag>
              ) : normalizeRepairStatus(r.trangThai) === 'DA_SUA' ? (
                <Tag color="orange" style={{ margin: '4px 0 0 0', fontSize: 11 }}>
                  Khách chịu • Chờ cộng HĐ
                </Tag>
              ) : (
                <Tag color="orange" style={{ margin: '4px 0 0 0', fontSize: 11 }}>
                  Khách thuê chịu
                </Tag>
              )
            ) : (
              <Tag color="default" style={{ margin: '4px 0 0 0', fontSize: 11 }}>
                Chủ trọ chịu
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: YeuCauSuaChuaItem) => {
        if (isTenant) {
          return (
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleOpenUpdate(record)}
            >
              Xem tiến độ
            </Button>
          );
        }
        const norm = normalizeRepairStatus(record.trangThai);
        if (norm === 'MOI_GUI') {
          return (
            <Space size={6}>
              <Button
                size="small"
                type="primary"
                icon={<ToolOutlined />}
                onClick={() => handleQuickStatus(record, 'DANG_XU_LY')}
              >
                Nhận sửa
              </Button>
              <Popconfirm
                title="Xác nhận đã sửa xong sự cố này?"
                okText="Hoàn thành"
                cancelText="Hủy"
                onConfirm={() => handleQuickStatus(record, 'DA_SUA')}
              >
                <Button
                  size="small"
                  style={{ color: '#16a34a', borderColor: '#86efac' }}
                  icon={<CheckCircleOutlined />}
                >
                  Xong
                </Button>
              </Popconfirm>
              <Tooltip title="Cập nhật chi phí / chi tiết">
                <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenUpdate(record)} />
              </Tooltip>
            </Space>
          );
        }
        if (norm === 'DANG_XU_LY') {
          return (
            <Space size={6}>
              <Popconfirm
                title="Xác nhận đã sửa xong sự cố này?"
                okText="Hoàn thành"
                cancelText="Hủy"
                onConfirm={() => handleQuickStatus(record, 'DA_SUA')}
              >
                <Button
                  size="small"
                  type="primary"
                  style={{ background: '#16a34a', borderColor: '#16a34a' }}
                  icon={<CheckCircleOutlined />}
                >
                  Hoàn thành
                </Button>
              </Popconfirm>
              <Tooltip title="Cập nhật chi phí / chi tiết">
                <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenUpdate(record)} />
              </Tooltip>
            </Space>
          );
        }
        if (norm === 'DA_SUA') {
          return (
            <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenUpdate(record)}>
              Cập nhật
            </Button>
          );
        }
        return (
          <Button size="small" icon={<EyeOutlined />} onClick={() => handleOpenUpdate(record)}>
            Xem
          </Button>
        );
      },
    },
  ];

  return (
    <div>
      {/* Thông báo nếu khách thuê chưa có phòng */}
      {isTenant && !user?.phongId && !user?.maPhong && (
        <Alert
          type="info"
          showIcon
          message="Bạn chưa thuê phòng nào nên chưa phát sinh hoặc gửi được yêu cầu sửa chữa."
          style={{ marginBottom: 16, borderRadius: 8 }}
        />
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>
            {isTenant ? 'Yêu Cầu Sửa Chữa Thiết Bị Của Bạn' : 'Quản Lý Yêu Cầu Sửa Chữa & Báo Sự Cố'}
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isTenant
              ? 'Báo hỏng máy lạnh, vòi nước, bóng đèn... và theo dõi tiến độ điều phối thợ sửa chữa'
              : 'Tiếp nhận báo hỏng thiết bị phòng trọ, điều phối kỹ thuật và ghi nhận chi phí'}
          </p>
        </div>
        {(!isTenant || Boolean(user?.phongId || user?.maPhong)) && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={handleOpenCreate}
            style={{ borderRadius: 8, fontWeight: 600 }}
          >
            {isTenant ? 'Báo hỏng / Gửi yêu cầu mới' : 'Gửi yêu cầu sửa chữa mới'}
          </Button>
        )}
      </div>

      <Card style={{ marginBottom: 20, borderRadius: 12 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <SearchSuggestInput
              placeholder="Tìm theo mã sự cố, phòng, nội dung..."
              value={searchText}
              onChange={setSearchText}
              suggestions={repairSuggestions}
            />
          </Col>
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={filterStatus}
              onChange={(val) => setFilterStatus(val)}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái sự cố' },
                { value: 'MOI_GUI', label: 'Chờ xử lý' },
                { value: 'DANG_XU_LY', label: 'Đang sửa chữa' },
                { value: 'DA_SUA', label: 'Hoàn thành' },
                { value: 'DA_DONG', label: 'Đã đóng / Hủy' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Table columns={columns} dataSource={filteredData} rowKey="id" pagination={{ pageSize: 8 }} />
      </Card>

      {/* Modal Gửi Yêu Cầu Mới */}
      <Modal
        title="Gửi Yêu Cầu Sửa Chữa / Báo Hỏng Thiết Bị"
        open={isCreateModalOpen}
        onCancel={() => setIsCreateModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={createForm} layout="vertical" onFinish={handleSaveNew}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Chọn phòng gặp sự cố"
                name="phongId"
                rules={[{ required: true, message: 'Vui lòng chọn phòng' }]}
              >
                <Select
                  disabled={isTenant}
                  onChange={(val) => {
                    setSelectedCreatePhongId(val);
                    setSelectedThietBiKey(undefined);
                    createForm.setFieldValue('thietBiKey', undefined);
                    if (lastAutoTitle && createForm.getFieldValue('tieuDe') === lastAutoTitle) {
                      createForm.setFieldValue('tieuDe', '');
                    }
                    setLastAutoTitle('');
                  }}
                  options={phongList.map((p) => ({
                    value: p.id,
                    label: `Phòng ${p.maPhong} (${p.tenKhu})`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Mức độ ưu tiên" name="mucDoUuTien" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'KHAN_CAP', label: '🚨 Khẩn cấp (ngập nước, chập điện)' },
                    { value: 'CAO', label: '⚡ Ưu tiên cao' },
                    { value: 'TRUNG_BINH', label: '🔧 Trung bình' },
                    { value: 'THAP', label: '📌 Thấp' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Thiết bị / Nội thất gặp sự cố"
            name="thietBiKey"
            rules={[{ required: true, message: 'Vui lòng chọn nội thất trong phòng hoặc hư hại khác' }]}
          >
            <Select
              placeholder="Chọn nội thất có sẵn trong phòng hoặc hư hại khác..."
              onChange={handleSelectDevice}
              options={deviceSelectOptions}
              optionRender={(option) => {
                const data = option.data as {
                  label?: string;
                  isMaintaining?: boolean;
                  isOther?: boolean;
                };
                if (data.isOther) {
                  return <span>{data.label}</span>;
                }
                return (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span>{data.label}</span>
                    <Tag
                      color={data.isMaintaining ? 'orange' : 'green'}
                      style={{ margin: 0, fontSize: 11 }}
                    >
                      {data.isMaintaining ? 'Đang bảo trì' : 'Tốt'}
                    </Tag>
                  </div>
                );
              }}
            />
          </Form.Item>

          {effectiveThietBiKey && effectiveThietBiKey !== 'OTHER' && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 14 }}
              message="Thiết bị được chọn sẽ tự động chuyển sang trạng thái 'Đang bảo trì' trong Chi tiết phòng và trở lại 'Tốt' khi bảo trì hoàn tất."
            />
          )}
          {effectiveThietBiKey === 'OTHER' && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 14 }}
              message="Hư hại khác sẽ không làm thay đổi trạng thái các nội thất có sẵn của phòng."
            />
          )}

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Họ tên người báo" name="nguoiGui" rules={[{ required: true }]}>
                <Input placeholder="Nguyễn Văn A" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Số điện thoại liên hệ" name="sdtNguoiGui" rules={[{ required: true }]}>
                <Input placeholder="090..." />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Tiêu đề sự cố"
            name="tieuDe"
            rules={[{ required: true, message: 'Vui lòng nhập tóm tắt sự cố' }]}
          >
            <Input placeholder="Ví dụ: Máy lạnh không mát, vòi nước rò rỉ..." />
          </Form.Item>

          <Form.Item
            label="Mô tả hiện tượng chi tiết"
            name="noiDung"
            rules={[{ required: true, message: 'Vui lòng mô tả chi tiết' }]}
          >
            <Input.TextArea rows={3} placeholder="Mô tả vị trí hỏng, thời gian phát hiện, triệu chứng..." />
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsCreateModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit">
                Gửi yêu cầu
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* Modal Cập Nhật / Xem Tiến Độ Xử Lý */}
      <Modal
        title={isTenant ? `Tiến Độ Xử Lý Sự Cố: ${selectedReq?.maYeuCau} (${selectedReq?.maPhong})` : `Cập Nhật Xử Lý Sự Cố: ${selectedReq?.maYeuCau} (${selectedReq?.maPhong})`}
        open={isUpdateModalOpen}
        onCancel={() => setIsUpdateModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={updateForm}
          layout="vertical"
          onFinish={handleSaveUpdate}
          disabled={isTenant || (selectedReq != null && normalizeRepairStatus(selectedReq.trangThai) === 'DA_DONG')}
        >
          {selectedReq?.tenThietBi && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 14 }}
              message={
                <span>
                  Nội thất liên kết: <strong>{selectedReq.tenThietBi}</strong>. Khi chọn{' '}
                  <strong>Hoàn thành</strong> hoặc <strong>Đã đóng / Hủy</strong>, tình trạng nội thất sẽ tự
                  động khôi phục về <strong>Tốt</strong>.
                </span>
              }
            />
          )}
          <Form.Item label="Trạng thái xử lý" name="trangThai" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'MOI_GUI', label: 'Chờ xử lý' },
                { value: 'DANG_XU_LY', label: 'Đang sửa chữa' },
                { value: 'DA_SUA', label: 'Hoàn thành (Đã sửa xong)' },
                { value: 'DA_DONG', label: 'Đã đóng / Hủy yêu cầu' },
              ]}
            />
          </Form.Item>

          <Form.Item label="Nhân viên / Thợ phụ trách" name="nhanVienXuLy">
            <Input placeholder="Nguyễn Văn Kỹ Thuật" />
          </Form.Item>

          <Form.Item label="Chi phí sửa chữa (VNĐ)" name="chiPhi">
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              step={10000}
              disabled={Boolean(selectedReq?.maHoaDon)}
              formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            />
          </Form.Item>

          <Form.Item label="Bên chi trả chi phí sửa chữa" name="benChiTra">
            <Radio.Group
              disabled={Boolean(selectedReq?.maHoaDon)}
              onChange={(e) => setUpdatePayer(e.target.value)}
            >
              <Radio value="CHU_TRO">Chủ trọ chịu (hao mòn / bảo trì định kỳ)</Radio>
              <Radio value="KHACH_THUE">Khách thuê chịu (cộng vào hóa đơn tháng)</Radio>
            </Radio.Group>
          </Form.Item>

          {selectedReq?.maHoaDon ? (
            <Alert
              type="success"
              showIcon
              style={{ marginBottom: 14 }}
              message={`Đã kết chuyển vào hóa đơn ${selectedReq.maHoaDon} (không thể sửa chi phí và bên chi trả).`}
            />
          ) : (
            updatePayer === 'KHACH_THUE' && (
              <Alert
                type="warning"
                showIcon
                style={{ marginBottom: 14 }}
                message="Khi phiếu ở trạng thái Hoàn thành (chi phí > 0), hệ thống sẽ tự động cộng khoản này vào Hóa đơn tháng tiếp theo của phòng."
              />
            )
          )}

          <Form.Item label="Ghi chú kỹ thuật / Tiến độ" name="ghiChu">
            <Input.TextArea rows={2} placeholder="Chi tiết linh kiện thay thế, bảo hành..." />
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsUpdateModalOpen(false)}>
                {isTenant || (selectedReq != null && normalizeRepairStatus(selectedReq.trangThai) === 'DA_DONG')
                  ? 'Đóng'
                  : 'Hủy'}
              </Button>
              {!isTenant && !(selectedReq != null && normalizeRepairStatus(selectedReq.trangThai) === 'DA_DONG') && (
                <Button type="primary" htmlType="submit">
                  Lưu tiến độ
                </Button>
              )}
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
