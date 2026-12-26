import React, { useState, useEffect, useMemo } from 'react';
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
  DatePicker,
  Row,
  Col,
  message,
  Alert,
  Tooltip,
  List,
  Dropdown,
  MenuProps,
  Radio,
  Divider,
} from 'antd';
import {
  PlusOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  CalendarOutlined,
  CrownOutlined,
  TeamOutlined,
  EditOutlined,
  LockOutlined,
  MoreOutlined,
  DollarOutlined,
  PrinterOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { HopDongItem } from '../../api/mockData';
import { hopDongApi, ThanhLyPreviewResponse } from '../../api/services';
import { TrangThaiHoaDon, TrangThaiHopDong, TrangThaiPhong, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { printContractA4 } from '../../utils/printDocument';

export const DanhSachHopDong: React.FC = () => {
  const { user, role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    hopDongList,
    phongList,
    nguoiThueList,
    hoaDonList,
    createHopDong,
    updateHopDong,
    liquidateHopDong,
    renewHopDong,
    updateThanhVienHopDong,
    deleteHopDong,
    getAvailableRoomsForContract,
  } = useData();

  const [searchText, setSearchText] = useState('');
  const [filterTrangThai, setFilterTrangThai] = useState<TrangThaiHopDong | 'ALL'>('ALL');
  const urlPhongIdRaw = searchParams.get('phongId');
  const parsedUrlPhongId = urlPhongIdRaw && !Number.isNaN(Number(urlPhongIdRaw)) ? Number(urlPhongIdRaw) : 'ALL';
  const [filterPhongId, setFilterPhongId] = useState<number | 'ALL'>(parsedUrlPhongId);

  useEffect(() => {
    setFilterPhongId(parsedUrlPhongId);
  }, [parsedUrlPhongId]);

  const handlePhongFilterChange = (val: number | 'ALL') => {
    setFilterPhongId(val);
    if (val === 'ALL') {
      setSearchParams({}, { replace: true });
    } else {
      const target = phongList.find((p) => p.id === val);
      setSearchParams(
        {
          phongId: String(val),
          ...(target?.maPhong ? { maPhong: target.maPhong } : {}),
        },
        { replace: true }
      );
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [depositManuallyEdited, setDepositManuallyEdited] = useState(false);
  const [bookingDepositHint, setBookingDepositHint] = useState<number | null>(null);
  const [viewContract, setViewContract] = useState<HopDongItem | null>(null);
  const [editContract, setEditContract] = useState<HopDongItem | null>(null);
  const [renewContract, setRenewContract] = useState<HopDongItem | null>(null);
  const [membersContract, setMembersContract] = useState<HopDongItem | null>(null);
  const [liquidateContract, setLiquidateContract] = useState<HopDongItem | null>(null);
  const [liquidatePreview, setLiquidatePreview] = useState<ThanhLyPreviewResponse | null>(null);
  const [liquidatePreviewLoading, setLiquidatePreviewLoading] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const [renewForm] = Form.useForm();
  const [membersForm] = Form.useForm();
  const [liquidateForm] = Form.useForm();

  const watchedCreatePhongId = Form.useWatch('phongId', form) as number | undefined;
  const watchedCreateRepId = Form.useWatch('nguoiDaiDienId', form) as number | undefined;
  const watchedCreateMembers = (Form.useWatch('thanhVienIds', form) as number[] | undefined) || [];

  const watchedEditRepId = Form.useWatch('nguoiDaiDienId', membersForm) as number | undefined;
  const watchedEditMembers = (Form.useWatch('thanhVienIds', membersForm) as number[] | undefined) || [];

  const watchedMatCoc = Boolean(Form.useWatch('matCoc', liquidateForm));
  const watchedBoiThuong = Number(Form.useWatch('tienBoiThuong', liquidateForm) || 0);

  const isTenant = role === VaiTro.NGUOI_THUE;
  const isManagerOrAdmin = role === VaiTro.QUAN_LY || role === VaiTro.ADMIN;

  const availableRooms = getAvailableRoomsForContract();

  const getContractStatusTag = (st: TrangThaiHopDong) => {
    switch (st) {
      case TrangThaiHopDong.DANG_HIEU_LUC:
        return <Tag color="success">Đang hiệu lực</Tag>;
      case TrangThaiHopDong.SAP_HET_HAN:
        return <Tag color="warning">Sắp hết hạn</Tag>;
      case TrangThaiHopDong.CHO_HIEU_LUC:
        return <Tag color="processing">Chờ hiệu lực</Tag>;
      case TrangThaiHopDong.DA_HET_HAN:
        return <Tag color="error">Đã hết hạn</Tag>;
      case TrangThaiHopDong.DA_THANH_LY:
        return <Tag color="default">Đã thanh lý</Tag>;
      case TrangThaiHopDong.DA_HUY:
        return <Tag color="error">Đã hủy</Tag>;
      default:
        return <Tag>{st}</Tag>;
    }
  };

  const handleOpenAdd = (prefillTenantId?: number, prefillPhongId?: number, prefillTienCoc?: number) => {
    form.resetFields();
    const prefilledRoom =
      prefillPhongId !== undefined
        ? availableRooms.find((r) => r.id === prefillPhongId) || availableRooms[0]
        : filterPhongId !== 'ALL'
          ? availableRooms.find((r) => r.id === filterPhongId) || availableRooms[0]
          : availableRooms[0];
    const startDate = dayjs();
    const defaultRent = prefilledRoom ? prefilledRoom.giaThue : 3500000;
    setDepositManuallyEdited(false);
    setBookingDepositHint(prefillTienCoc && prefillTienCoc > 0 ? prefillTienCoc : null);
    form.setFieldsValue({
      phongId: prefilledRoom ? prefilledRoom.id : undefined,
      nguoiDaiDienId: prefillTenantId,
      thanhVienIds: [],
      dates: [startDate, startDate.add(1, 'year')],
      tienThue: defaultRent,
      tienCoc: defaultRent * 2,
      chuKyThanhToan: 1,
      ngayThanhToanHangThang: 5,
      trangThai: TrangThaiHopDong.DANG_HIEU_LUC,
    });
    setIsModalOpen(true);
  };

  useEffect(() => {
    const state = location.state as {
      prefillTenantId?: number;
      prefillPhongId?: number;
      prefillTienCoc?: number;
    } | null;
    if ((state?.prefillTenantId || state?.prefillPhongId) && isManagerOrAdmin) {
      handleOpenAdd(state.prefillTenantId, state.prefillPhongId, state.prefillTienCoc);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleRoomChange = (phongId: number) => {
    const selected = phongList.find((p) => p.id === phongId);
    if (selected) {
      setDepositManuallyEdited(false);
      form.setFieldsValue({
        tienThue: selected.giaThue,
        tienCoc: selected.giaThue * 2,
        thanhVienIds: [],
      });
    }
  };

  const handleCreateRentChange = (val: number | null) => {
    if (!depositManuallyEdited && typeof val === 'number' && val >= 0) {
      form.setFieldValue('tienCoc', val * 2);
    }
  };

  const handleSave = async (values: any) => {
    const cleanMembers = ((values.thanhVienIds as number[]) || []).filter(
      (id) => id !== values.nguoiDaiDienId
    );
    const res = await createHopDong({
      phongId: values.phongId,
      maPhong: '',
      nguoiDaiDienId: values.nguoiDaiDienId,
      tenNguoiDaiDien: '',
      sdtNguoiDaiDien: '',
      thanhVienIds: cleanMembers,
      ngayBatDau: values.dates[0].format('YYYY-MM-DD'),
      ngayKetThuc: values.dates[1].format('YYYY-MM-DD'),
      tienThue: values.tienThue,
      tienCoc: values.tienCoc,
      chuKyThanhToan: values.chuKyThanhToan,
      ngayThanhToanHangThang: values.ngayThanhToanHangThang,
      trangThai: values.trangThai || TrangThaiHopDong.DANG_HIEU_LUC,
      quyDinh: values.quyDinh || 'Thanh toán định kỳ đúng hạn, giữ gìn vệ sinh chung.',
    });

    if (!res.success) {
      message.error(res.message);
      return;
    }

    message.success(
      'Tạo hợp đồng thành công! Trạng thái phòng và danh sách người ở đã được đồng bộ vào CSDL.'
    );
    setIsModalOpen(false);
  };

  const getContractDebt = (contract: HopDongItem) => {
    return hoaDonList
      .filter(
        (h) =>
          (h.phongId === contract.phongId || h.maPhong === contract.maPhong) &&
          h.trangThai !== TrangThaiHoaDon.DA_HUY &&
          h.trangThai !== TrangThaiHoaDon.DA_THANH_TOAN &&
          h.conLai > 0
      )
      .reduce((sum, h) => sum + Number(h.conLai || 0), 0);
  };

  const handleOpenLiquidateModal = (contract: HopDongItem) => {
    setLiquidateContract(contract);
    setLiquidatePreview(null);
    liquidateForm.resetFields();
    const today = dayjs(getTodayVNISO()).startOf('day');
    const daysLeft = dayjs(contract.ngayKetThuc).diff(today, 'day');
    liquidateForm.setFieldsValue({
      ngayTraPhong: today,
      matCoc: false,
      tienBoiThuong: 0,
      ghiChu:
        daysLeft <= 0
          ? 'Hết hạn hợp đồng, trả phòng đúng quy trình'
          : 'Thỏa thuận chấm dứt hợp đồng sớm',
    });
    setLiquidatePreviewLoading(true);
    hopDongApi
      .previewThanhLy(contract.id)
      .then((preview) => setLiquidatePreview(preview))
      .catch(() => setLiquidatePreview(null))
      .finally(() => setLiquidatePreviewLoading(false));
  };

  const handleSubmitLiquidate = async (values: any) => {
    if (!liquidateContract) return;
    const ngayTraStr = values.ngayTraPhong
      ? values.ngayTraPhong.format('YYYY-MM-DD')
      : getTodayVNISO();
    const res = await liquidateHopDong(
      liquidateContract.id,
      values.ghiChu,
      Number(values.tienBoiThuong || 0),
      Boolean(values.matCoc),
      ngayTraStr
    );
    if (res.success) {
      const finishedContractId = liquidateContract.id;
      setLiquidateContract(null);
      if (viewContract?.id === finishedContractId) {
        setViewContract(null);
      }
      if (res.data) {
        const fmt = (v: number) => `${new Intl.NumberFormat('vi-VN').format(v)} đ`;
        Modal.success({
          title: `Quyết toán thanh lý ${res.data.maHopDong} thành công`,
          content: (
            <div style={{ lineHeight: 2, marginTop: 8 }}>
              <div>• Phòng <strong>{res.data.maPhong}</strong> đã tự động chuyển về trạng thái <strong>TRỐNG</strong>.</div>
              <div>
                • Chính sách cọc:{' '}
                {res.data.matCoc ? (
                  <Tag color="error">Không hoàn cọc (Mất cọc)</Tag>
                ) : (
                  <Tag color="success">Hoàn cọc theo quyết toán</Tag>
                )}
              </div>
              <div>• Tiền cọc ban đầu: <strong>{fmt(res.data.tienCocBanDau)}</strong></div>
              {Number(res.data.khoanTreoQuyetToan || 0) > 0 ? (
                <>
                  <div>• Công nợ hóa đơn cũ: <strong style={{ color: '#dc2626' }}>{fmt(res.data.congNoHoaDonCu || 0)}</strong></div>
                  <div>
                    • Điện/nước &amp; sửa chữa còn treo ({res.data.maHoaDonQuyetToan || 'Quyết toán'}):{' '}
                    <strong style={{ color: '#ea580c' }}>{fmt(res.data.khoanTreoQuyetToan || 0)}</strong>
                  </div>
                  <div>• Tổng công nợ quyết toán: <strong style={{ color: '#dc2626' }}>{fmt(res.data.congNoConLai)}</strong></div>
                </>
              ) : (
                <div>• Công nợ hóa đơn: <strong style={{ color: '#dc2626' }}>{fmt(res.data.congNoConLai)}</strong></div>
              )}
              <div>• Tiền bồi thường hư hại: <strong style={{ color: '#d97706' }}>{fmt(res.data.tienBoiThuong)}</strong></div>
              <div>• Tiền hoàn trả lại khách: <strong style={{ color: '#059669' }}>{fmt(res.data.tienCocHoanTra)}</strong></div>
              {res.data.tongTienKhachPhaiDongThem > 0 && (
                <div>• Khách cần đóng thêm: <strong style={{ color: '#dc2626' }}>{fmt(res.data.tongTienKhachPhaiDongThem)}</strong></div>
              )}
            </div>
          ),
        });
      } else {
        message.success(res.message || 'Thanh lý hợp đồng thành công! Phòng đã được giải phóng sang trạng thái TRỐNG.');
      }
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = async (contractId: number) => {
    const res = await deleteHopDong(contractId);
    if (res.success) {
      message.success('Đã xóa hồ sơ hợp đồng!');
    } else {
      message.error(res.message);
    }
  };

  const getRenewBaseDate = (ngayKetThuc: string) => {
    const today = dayjs(getTodayVNISO()).startOf('day');
    const oldEnd = dayjs(ngayKetThuc).startOf('day');
    return oldEnd.isAfter(today, 'day') ? oldEnd : today;
  };

  const handleOpenRenew = (contract: HopDongItem) => {
    setRenewContract(contract);
    renewForm.resetFields();
    renewForm.setFieldsValue({
      ngayKetThucMoi: getRenewBaseDate(contract.ngayKetThuc).add(6, 'month'),
      tienThueMoi: contract.tienThue,
      ghiChu: '',
    });
  };

  const handleSaveRenew = async (values: any) => {
    if (!renewContract) return;
    const ngayMoiStr = values.ngayKetThucMoi.format('YYYY-MM-DD');
    const res = await renewHopDong(
      renewContract.id,
      ngayMoiStr,
      values.tienThueMoi ? Number(values.tienThueMoi) : undefined,
      values.ghiChu
    );
    if (res.success) {
      message.success(
        `Gia hạn hợp đồng ${renewContract.maHopDong} đến ngày ${formatDateVN(ngayMoiStr)} thành công!`
      );
      setRenewContract(null);
    } else {
      message.error(res.message);
    }
  };

  const handleOpenEdit = (contract: HopDongItem) => {
    setEditContract(contract);
    editForm.resetFields();
    editForm.setFieldsValue({
      tienThue: contract.tienThue,
      tienCoc: contract.tienCoc,
      chuKyThanhToan: contract.chuKyThanhToan || 1,
      ngayThanhToanHangThang: contract.ngayThanhToanHangThang || 5,
      quyDinh: contract.quyDinh || '',
    });
  };

  const handleSaveEdit = async (values: any) => {
    if (!editContract) return;
    const res = await updateHopDong(editContract.id, {
      tienThue: Number(values.tienThue),
      tienCoc: Number(values.tienCoc),
      chuKyThanhToan: Number(values.chuKyThanhToan),
      ngayThanhToanHangThang: Number(values.ngayThanhToanHangThang),
      quyDinh: values.quyDinh,
    });
    if (res.success) {
      message.success(
        `Đã cập nhật hợp đồng ${editContract.maHopDong} và gửi thông báo thay đổi (Cũ → Mới) đến người thuê!`
      );
      setEditContract(null);
      if (viewContract?.id === editContract.id && res.data) {
        setViewContract(res.data);
      }
    } else {
      message.error(res.message);
    }
  };

  const handleOpenMembersModal = (contract: HopDongItem) => {
    setMembersContract(contract);
    membersForm.resetFields();
    const coResidentIds = (contract.danhSachNguoiO || [])
      .filter((m) => !m.laNguoiDaiDien && m.nguoiThueId !== contract.nguoiDaiDienId)
      .map((m) => m.nguoiThueId);
    membersForm.setFieldsValue({
      nguoiDaiDienId: contract.nguoiDaiDienId,
      thanhVienIds: coResidentIds,
    });
  };

  const handleSaveMembers = async (values: any) => {
    if (!membersContract) return;
    const cleanCoResidents = ((values.thanhVienIds as number[]) || []).filter(
      (id) => id !== values.nguoiDaiDienId
    );
    const res = await updateThanhVienHopDong(
      membersContract.id,
      values.nguoiDaiDienId,
      cleanCoResidents
    );
    if (res.success) {
      message.success(
        `Đã cập nhật Người đại diện & danh sách ở chung cho hợp đồng ${membersContract.maHopDong}!`
      );
      setMembersContract(null);
      if (viewContract?.id === membersContract.id && res.data) {
        setViewContract(res.data);
      }
    } else {
      message.error(res.message);
    }
  };

  const filteredData = hopDongList.filter((c) => {
    // Nếu là khách thuê, chỉ xem hợp đồng của chính mình (cả người đại diện lẫn người ở chung)
    if (isTenant) {
      if (!user?.phongId && !user?.maPhong && !user?.nguoiThueId) {
        return false;
      }
      return (
        (user?.phongId != null && c.phongId === user.phongId) ||
        (user?.maPhong != null && c.maPhong === user.maPhong) ||
        (user?.nguoiThueId != null && c.nguoiDaiDienId === user.nguoiThueId) ||
        (user?.nguoiThueId != null && Boolean(c.danhSachNguoiO?.some((m) => m.nguoiThueId === user.nguoiThueId)))
      );
    }

    const memberNames = (c.danhSachNguoiO || []).map((m) => m.hoTen).join(' ');
    const matchSearch = matchesSearch(
      searchText,
      c.maHopDong,
      c.maPhong,
      c.tenNguoiDaiDien,
      memberNames
    );

    const matchPhong = filterPhongId === 'ALL' || c.phongId === filterPhongId;
    const matchStatus = filterTrangThai === 'ALL' || c.trangThai === filterTrangThai;

    return matchSearch && matchPhong && matchStatus;
  });

  const activeFilterRoomObj =
    filterPhongId !== 'ALL' ? phongList.find((p) => p.id === filterPhongId) : undefined;
  const activeFilterRoomName =
    activeFilterRoomObj?.maPhong || searchParams.get('maPhong') || (filterPhongId !== 'ALL' ? `#${filterPhongId}` : '');

  const contractSuggestions = useMemo(
    () =>
      hopDongList.map((c) => {
        const members = (c.danhSachNguoiO || []).map((m) => m.hoTen).join(', ');
        return {
          value: c.tenNguoiDaiDien || c.maHopDong,
          label: `${c.maHopDong} — ${c.tenNguoiDaiDien}`,
          subLabel: members || undefined,
          tag: c.maPhong,
          searchText: `${c.maPhong} ${members}`,
        };
      }),
    [hopDongList]
  );

  const columns = [
    {
      title: 'Mã HĐ',
      dataIndex: 'maHopDong',
      key: 'maHopDong',
      render: (text: string) => (
        <strong style={{ color: '#1d4ed8', whiteSpace: 'nowrap' }}>{text}</strong>
      ),
    },
    {
      title: 'Phòng',
      key: 'maPhong',
      render: (_: any, record: HopDongItem) => {
        const roomObj = phongList.find((p) => p.id === record.phongId);
        const maxCount = record.soNguoiToiDa ?? roomObj?.soNguoiToiDa;
        const currentCount = record.danhSachNguoiO?.length || 1;
        return (
          <div style={{ whiteSpace: 'nowrap' }}>
            <Tag color="blue" style={{ fontSize: 13, marginRight: 0 }}>{record.maPhong}</Tag>
            {maxCount != null && (
              <div style={{ fontSize: 11, color: currentCount >= maxCount ? '#d97706' : '#64748b', marginTop: 2 }}>
                {currentCount}/{maxCount} người
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Đại diện & Ở chung',
      key: 'nguoiThue',
      render: (_: any, record: HopDongItem) => {
        const coResidents = (record.danhSachNguoiO || []).filter(
          (m) => !m.laNguoiDaiDien && m.nguoiThueId !== record.nguoiDaiDienId
        );
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Tag color="gold" icon={<CrownOutlined />} style={{ margin: 0, fontSize: 11 }}>
                Đại diện
              </Tag>
              <span style={{ fontWeight: 600 }}>{record.tenNguoiDaiDien}</span>
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{record.sdtNguoiDaiDien}</div>
            {coResidents.length > 0 && (
              <div style={{ fontSize: 12, color: '#0e7490', marginTop: 4 }}>
                <Tag color="cyan" icon={<TeamOutlined />} style={{ fontSize: 11, marginRight: 4 }}>
                  Ở chung ({coResidents.length})
                </Tag>
                <span>{coResidents.map((m) => m.hoTen).join(', ')}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Thời hạn thuê',
      key: 'thoiHan',
      render: (_: any, record: HopDongItem) => {
        const daysLeft = dayjs(record.ngayKetThuc).diff(dayjs().startOf('day'), 'day');
        const isActive =
          record.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
          record.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
          record.trangThai === TrangThaiHopDong.DA_HET_HAN;
        return (
          <div>
            <div style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
              {formatDateVN(record.ngayBatDau)} <span style={{ color: '#94a3b8' }}>→</span> {formatDateVN(record.ngayKetThuc)}
            </div>
            {isActive && (
              <div
                style={{
                  fontSize: 11,
                  marginTop: 2,
                  color: daysLeft < 0 ? '#dc2626' : daysLeft <= 30 ? '#d97706' : '#059669',
                  fontWeight: 500,
                }}
              >
                {daysLeft < 0
                  ? `Quá hạn ${Math.abs(daysLeft)} ngày`
                  : daysLeft === 0
                  ? 'Hết hạn hôm nay'
                  : `Còn ${daysLeft} ngày`}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Giá thuê / Cọc',
      key: 'taiChinh',
      render: (_: any, record: HopDongItem) => (
        <div style={{ whiteSpace: 'nowrap' }}>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>
            {new Intl.NumberFormat('vi-VN').format(record.tienThue)} đ/tháng
          </div>
          <div style={{ fontSize: 12, color: '#059669', marginTop: 2 }}>
            Cọc: {new Intl.NumberFormat('vi-VN').format(record.tienCoc)} đ
          </div>
        </div>
      ),
    },
    {
      title: 'Đóng tiền',
      key: 'ngayThanhToanHangThang',
      render: (_: any, record: HopDongItem) => (
        <div style={{ whiteSpace: 'nowrap' }}>
          <div style={{ fontWeight: 500 }}>Ngày {record.ngayThanhToanHangThang} / tháng</div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Chu kỳ {record.chuKyThanhToan || 1} tháng</div>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (st: TrangThaiHopDong) => getContractStatusTag(st),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: HopDongItem) => {
        const canRenew =
          isManagerOrAdmin &&
          (record.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
            record.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
            record.trangThai === TrangThaiHopDong.DA_HET_HAN);

        const canEditOrManageMembers =
          isManagerOrAdmin &&
          (record.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
            record.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
            record.trangThai === TrangThaiHopDong.CHO_HIEU_LUC);

        const canLiquidate =
          isManagerOrAdmin &&
          (record.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
            record.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
            record.trangThai === TrangThaiHopDong.CHO_HIEU_LUC ||
            record.trangThai === TrangThaiHopDong.DA_HET_HAN);

        const canDelete =
          isManagerOrAdmin &&
          (record.trangThai === TrangThaiHopDong.DA_THANH_LY ||
            record.trangThai === TrangThaiHopDong.DA_HUY);

        const confirmDelete = () => {
          Modal.confirm({
            title: 'Xóa hồ sơ hợp đồng?',
            content: `Bạn có chắc muốn xóa vĩnh viễn hợp đồng ${record.maHopDong}?`,
            okText: 'Xóa',
            okButtonProps: { danger: true },
            cancelText: 'Hủy',
            onOk: () => handleDelete(record.id),
          });
        };

        const handlePrintContract = () => {
          const roomObj = phongList.find((p) => p.id === record.phongId);
          const landlordInfo =
            role === VaiTro.ADMIN || role === VaiTro.QUAN_LY
              ? { hoTen: user?.hoTen, soDienThoai: user?.soDienThoai, email: user?.email }
              : null;
          printContractA4(record, roomObj, landlordInfo);
        };

        const menuItems: MenuProps['items'] = [
          {
            key: 'print',
            icon: <PrinterOutlined />,
            label: 'In / Xuất PDF hợp đồng (A4)',
            onClick: handlePrintContract,
          },
        ];
        if (canEditOrManageMembers) {
          menuItems.push({
            key: 'members',
            icon: <TeamOutlined />,
            label: 'Thành viên (Đại diện & ở chung)',
            onClick: () => handleOpenMembersModal(record),
          });
        }
        if (canRenew) {
          menuItems.push({
            key: 'renew',
            icon: <CalendarOutlined />,
            label:
              record.trangThai === TrangThaiHopDong.SAP_HET_HAN
                ? 'Gia hạn hợp đồng (Sắp hết hạn)'
                : record.trangThai === TrangThaiHopDong.DA_HET_HAN
                  ? 'Gia hạn hợp đồng (Đã hết hạn)'
                  : 'Gia hạn hợp đồng',
            onClick: () => handleOpenRenew(record),
          });
        }
        if (canLiquidate) {
          if (menuItems.length > 0) menuItems.push({ type: 'divider' });
          menuItems.push({
            key: 'liquidate',
            icon: <CheckCircleOutlined style={{ color: '#059669' }} />,
            label: <span style={{ color: '#059669', fontWeight: 600 }}>Thanh lý &amp; hoàn cọc</span>,
            onClick: () => handleOpenLiquidateModal(record),
          });
        }
        if (canDelete) {
          if (menuItems.length > 0) menuItems.push({ type: 'divider' });
          menuItems.push({
            key: 'delete',
            icon: <DeleteOutlined />,
            label: 'Xóa hồ sơ hợp đồng',
            danger: true,
            onClick: confirmDelete,
          });
        }

        return (
          <Space size={6}>
            <Tooltip title="Xem chi tiết hợp đồng">
              <Button size="small" icon={<EyeOutlined />} onClick={() => setViewContract(record)} />
            </Tooltip>
            {canEditOrManageMembers && (
              <Tooltip title="Sửa hợp đồng (ngày đóng tiền, giá thuê, quy định)">
                <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)} />
              </Tooltip>
            )}
            {menuItems.length > 0 && (
              <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
                <Button size="small" icon={<MoreOutlined />}>
                  Khác
                </Button>
              </Dropdown>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#1e293b' }}>
            {isTenant ? 'Hợp Đồng Thuê Phòng Của Tôi' : 'Quản Lý Hợp Đồng Thuê Trọ'}
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isTenant
              ? 'Chi tiết các điều khoản, thời hạn hợp đồng, tiền cọc và ngày thanh toán hàng tháng'
              : 'Đồng bộ trạng thái phòng tự động khi ký hoặc thanh lý hợp đồng'}
          </p>
        </div>
        {/* Chỉ Quản lý / Admin mới có quyền lập hợp đồng mới */}
        {isManagerOrAdmin && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={() => handleOpenAdd()}>
            Lập hợp đồng mới
          </Button>
        )}
      </div>

      {!isTenant && filterPhongId !== 'ALL' && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16, borderRadius: 10 }}
          message={
            <span>
              Đang lọc riêng hợp đồng của <strong>Phòng {activeFilterRoomName}</strong>
            </span>
          }
          action={
            <Button size="small" type="primary" ghost onClick={() => handlePhongFilterChange('ALL')}>
              Xem tất cả phòng
            </Button>
          }
        />
      )}

      <Card style={{ marginBottom: 20, borderRadius: 12 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={isTenant ? 12 : 9}>
            <SearchSuggestInput
              placeholder="Tìm theo mã HĐ, mã phòng, người thuê..."
              value={searchText}
              onChange={setSearchText}
              suggestions={contractSuggestions}
            />
          </Col>
          {!isTenant && (
            <Col xs={24} md={7}>
              <Select
                style={{ width: '100%' }}
                value={filterPhongId}
                onChange={handlePhongFilterChange}
                options={[
                  { value: 'ALL', label: 'Tất cả phòng' },
                  ...phongList.map((p) => ({
                    value: p.id,
                    label: `Phòng ${p.maPhong} (${p.tenKhu})`,
                  })),
                ]}
              />
            </Col>
          )}
          <Col xs={24} md={isTenant ? 12 : 8}>
            <Select
              style={{ width: '100%' }}
              value={filterTrangThai}
              onChange={(val) => setFilterTrangThai(val)}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái hợp đồng' },
                { value: TrangThaiHopDong.DANG_HIEU_LUC, label: 'Đang hiệu lực' },
                { value: TrangThaiHopDong.SAP_HET_HAN, label: 'Sắp hết hạn' },
                { value: TrangThaiHopDong.CHO_HIEU_LUC, label: 'Chờ hiệu lực' },
                { value: TrangThaiHopDong.DA_HET_HAN, label: 'Đã hết hạn' },
                { value: TrangThaiHopDong.DA_THANH_LY, label: 'Đã thanh lý' },
                { value: TrangThaiHopDong.DA_HUY, label: 'Đã hủy' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      <Table
        columns={columns}
        dataSource={filteredData}
        rowKey="id"
        pagination={{ pageSize: 8 }}
        bordered
      />

      {/* Modal Lập Hợp Đồng Mới */}
      <Modal
        title={
          <div>
            <span>Lập Hợp Đồng Thuê Trọ Mới</span>
            <div style={{ fontSize: 13, fontWeight: 400, color: '#059669', marginTop: 4 }}>
              ✓ Hệ thống cho phép tạo hợp đồng với phòng đang TRỐNG hoặc ĐÃ ĐẶT CỌC giữ chỗ ({availableRooms.length} phòng khả dụng)
            </div>
          </div>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={680}
        destroyOnClose
      >
        {availableRooms.length === 0 ? (
          <Alert
            type="warning"
            showIcon
            message="Hiện không có phòng nào đang Trống hoặc Đã đặt cọc"
            description="Tất cả các phòng đều đang có người thuê hoặc đang bảo trì. Vui lòng thanh lý hợp đồng cũ hoặc cập nhật trạng thái phòng trước khi tạo hợp đồng mới."
            style={{ marginBottom: 16 }}
          />
        ) : (
          <Form form={form} layout="vertical" onFinish={handleSave}>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Chọn phòng thuê (Phòng Trống / Đã cọc)"
                  name="phongId"
                  rules={[{ required: true, message: 'Vui lòng chọn phòng trống' }]}
                >
                  <Select
                    placeholder="Chọn phòng còn trống"
                    onChange={handleRoomChange}
                    options={phongList.map((p) => {
                      const isSelectable =
                        p.trangThai === TrangThaiPhong.TRONG ||
                        p.trangThai === TrangThaiPhong.DA_DAT;
                      const statusLabels: Record<TrangThaiPhong, string> = {
                        [TrangThaiPhong.TRONG]: 'Trống - Sẵn sàng',
                        [TrangThaiPhong.DANG_THUE]: 'Đang thuê',
                        [TrangThaiPhong.DA_DAT]: 'Đã đặt cọc giữ chỗ',
                        [TrangThaiPhong.DANG_SUA_CHUA]: 'Đang sửa chữa',
                        [TrangThaiPhong.CHO_THANH_LY]: 'Chờ thanh lý',
                        [TrangThaiPhong.NGUNG_SU_DUNG]: 'Ngưng sử dụng',
                      };
                      return {
                        value: p.id,
                        disabled: !isSelectable,
                        label: `Phòng ${p.maPhong} - ${new Intl.NumberFormat('vi-VN').format(p.giaThue)} đ/tháng (Tối đa ${p.soNguoiToiDa} người) [${statusLabels[p.trangThai]}]`,
                      };
                    })}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Người đại diện thuê (Đứng tên hợp đồng)"
                  name="nguoiDaiDienId"
                  rules={[{ required: true, message: 'Vui lòng chọn người đại diện' }]}
                >
                  <Select
                    placeholder="Chọn người đại diện"
                    showSearch
                    optionFilterProp="label"
                    onChange={(repId: number) => {
                      const curMembers: number[] = form.getFieldValue('thanhVienIds') || [];
                      if (curMembers.includes(repId)) {
                        form.setFieldValue('thanhVienIds', curMembers.filter((id) => id !== repId));
                      }
                    }}
                    options={nguoiThueList.map((t) => ({
                      value: t.id,
                      disabled: Boolean(t.maPhong),
                      label: `${t.hoTen} (${t.soDienThoai}) - ${t.maPhong ? `Đang ở Phòng ${t.maPhong}` : 'Chưa có phòng'}`,
                    }))}
                  />
                </Form.Item>
              </Col>
            </Row>

            {(() => {
              const selectedRoom = phongList.find((p) => p.id === watchedCreatePhongId);
              const maxAllowed = selectedRoom?.soNguoiToiDa || 2;
              const filteredMembers = watchedCreateMembers.filter((id) => id !== watchedCreateRepId);
              const totalPeople = (watchedCreateRepId ? 1 : 0) + filteredMembers.length;
              const overLimit = totalPeople > maxAllowed;

              return (
                <Form.Item
                  label={
                    <span>
                      Thành viên ở chung (Không bắt buộc — Phòng {selectedRoom?.maPhong || ''} cho phép tối đa{' '}
                      <strong>{maxAllowed} người</strong>)
                    </span>
                  }
                  name="thanhVienIds"
                  extra={
                    <span style={{ color: overLimit ? '#dc2626' : '#0369a1', fontWeight: overLimit ? 600 : 400 }}>
                      Hiện chọn: {totalPeople}/{maxAllowed} người (gồm 1 đại diện + {filteredMembers.length} người ở chung).
                      {maxAllowed <= 1 ? ' Phòng này chỉ ở tối đa 1 người.' : ''}
                    </span>
                  }
                  rules={[
                    {
                      validator: (_, value: number[] | undefined) => {
                        const coCount = (value || []).filter((id) => id !== watchedCreateRepId).length;
                        const total = 1 + coCount;
                        if (total > maxAllowed) {
                          return Promise.reject(
                            new Error(
                              `Tổng số người ở (${total} người) vượt quá sức chứa tối đa của phòng (${maxAllowed} người)!`
                            )
                          );
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Select
                    mode="multiple"
                    allowClear
                    disabled={maxAllowed <= 1}
                    placeholder={
                      maxAllowed <= 1
                        ? 'Phòng đơn chỉ cho phép 1 người ở'
                        : `Chọn tối đa ${Math.max(0, maxAllowed - 1)} người ở chung`
                    }
                    optionFilterProp="label"
                    options={nguoiThueList
                      .filter((t) => t.id !== watchedCreateRepId)
                      .map((t) => ({
                        value: t.id,
                        disabled: Boolean(t.maPhong),
                        label: `${t.hoTen} (${t.soDienThoai})${t.maPhong ? ` - Đang ở Phòng ${t.maPhong}` : ''}`,
                      }))}
                  />
                </Form.Item>
              );
            })()}

            <Form.Item
              label="Thời hạn hợp đồng (Ngày bắt đầu - Ngày kết thúc)"
              name="dates"
              rules={[
                { required: true, message: 'Vui lòng chọn khoảng thời gian hợp đồng' },
                {
                  validator: (_, value) => {
                    if (!value || value.length !== 2) return Promise.resolve();
                    const today = dayjs(getTodayVNISO()).startOf('day');
                    if (value[0].isBefore(today, 'day') || value[1].isBefore(today, 'day')) {
                      return Promise.reject(new Error('Không được chọn ngày trong quá khứ!'));
                    }
                    if (!value[1].isAfter(value[0], 'day')) {
                      return Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu!'));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <DatePicker.RangePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                disabledDate={(current) =>
                  !!current && current.isBefore(dayjs(getTodayVNISO()), 'day')
                }
              />
            </Form.Item>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Giá thuê phòng (VNĐ/tháng)"
                  name="tienThue"
                  rules={[{ required: true, message: 'Vui lòng nhập tiền thuê' }]}
                >
                  <InputNumber<number>
                    style={{ width: '100%' }}
                    min={0}
                    step={100000}
                    formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(val) => Number((val || '').replace(/[^\d]/g, ''))}
                    onChange={(val) => handleCreateRentChange(typeof val === 'number' ? val : null)}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Tiền cọc giữ chân (VNĐ)"
                  name="tienCoc"
                  rules={[{ required: true, message: 'Vui lòng nhập tiền cọc' }]}
                  extra={
                    bookingDepositHint
                      ? `Mặc định 2× giá thuê (khách đã cọc giữ chỗ ${new Intl.NumberFormat('vi-VN').format(bookingDepositHint)} đ — có thể sửa)`
                      : 'Mặc định 2× giá thuê phòng (Admin/Quản lý có thể sửa)'
                  }
                >
                  <InputNumber<number>
                    style={{ width: '100%' }}
                    min={0}
                    step={100000}
                    formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(val) => Number((val || '').replace(/[^\d]/g, ''))}
                    onChange={() => setDepositManuallyEdited(true)}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item label="Chu kỳ thanh toán (tháng/lần)" name="chuKyThanhToan">
                  <InputNumber min={1} max={12} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Ngày thanh toán hàng tháng" name="ngayThanhToanHangThang">
                  <InputNumber min={1} max={28} style={{ width: '100%' }} addonBefore="Ngày" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Điều khoản & Quy định riêng" name="quyDinh">
              <Input.TextArea rows={3} placeholder="Quy định giờ giấc, vệ sinh, giữ gìn tài sản..." />
            </Form.Item>

            <div style={{ textAlign: 'right', marginTop: 16 }}>
              <Space>
                <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
                <Button type="primary" htmlType="submit">
                  Tạo hợp đồng & Cập nhật phòng
                </Button>
              </Space>
            </div>
          </Form>
        )}
      </Modal>

      {/* Modal Gia Hạn Hợp Đồng */}
      <Modal
        title={`Gia Hạn Hợp Đồng: ${renewContract?.maHopDong} (Phòng ${renewContract?.maPhong})`}
        open={!!renewContract}
        onCancel={() => setRenewContract(null)}
        footer={null}
        width={560}
        destroyOnClose
      >
        {renewContract && (
          <Form form={renewForm} layout="vertical" onFinish={handleSaveRenew}>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '12px 16px',
                marginBottom: 16,
                lineHeight: 1.8,
              }}
            >
              <div>
                <strong>Khách đại diện:</strong> {renewContract.tenNguoiDaiDien} ({renewContract.sdtNguoiDaiDien})
              </div>
              <div>
                <strong>Ngày kết thúc hiện tại:</strong>{' '}
                <Tag color="warning">{formatDateVN(renewContract.ngayKetThuc)}</Tag>
              </div>
              <div>
                <strong>Tiền thuê hiện tại:</strong>{' '}
                <strong>{new Intl.NumberFormat('vi-VN').format(renewContract.tienThue)} đ/tháng</strong>
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: '#64748b', marginRight: 8 }}>Chọn nhanh thời gian gia hạn:</span>
              <Space size="small">
                {[3, 6, 12].map((months) => (
                  <Button
                    key={months}
                    size="small"
                    onClick={() =>
                      renewForm.setFieldValue(
                        'ngayKetThucMoi',
                        getRenewBaseDate(renewContract.ngayKetThuc).add(months, 'month')
                      )
                    }
                  >
                    +{months} tháng
                  </Button>
                ))}
              </Space>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Ngày kết thúc mới"
                  name="ngayKetThucMoi"
                  rules={[
                    { required: true, message: 'Vui lòng chọn ngày kết thúc mới' },
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();
                        const today = dayjs(getTodayVNISO()).startOf('day');
                        const oldEnd = dayjs(renewContract.ngayKetThuc).startOf('day');
                        if (value.isBefore(today, 'day')) {
                          return Promise.reject(new Error('Không được chọn ngày trong quá khứ!'));
                        }
                        if (!value.isAfter(oldEnd, 'day')) {
                          return Promise.reject(
                            new Error(`Phải sau ngày kết thúc hiện tại (${formatDateVN(renewContract.ngayKetThuc)})!`)
                          );
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <DatePicker
                    style={{ width: '100%' }}
                    format="DD/MM/YYYY"
                    disabledDate={(current) => {
                      if (!current) return false;
                      const today = dayjs(getTodayVNISO()).startOf('day');
                      const oldEnd = dayjs(renewContract.ngayKetThuc).startOf('day');
                      return current.isBefore(today, 'day') || !current.isAfter(oldEnd, 'day');
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Tiền thuê mới (VNĐ/tháng)"
                  name="tienThueMoi"
                  rules={[{ required: true, message: 'Vui lòng nhập giá thuê' }]}
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={1000}
                    step={100000}
                    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Ghi chú gia hạn (không bắt buộc)" name="ghiChu">
              <Input.TextArea rows={2} placeholder="VD: Gia hạn thêm 6 tháng, giữ nguyên giá thuê và tiền cọc" />
            </Form.Item>

            <div style={{ textAlign: 'right', marginTop: 16 }}>
              <Space>
                <Button onClick={() => setRenewContract(null)}>Hủy</Button>
                <Button type="primary" htmlType="submit" icon={<CalendarOutlined />}>
                  Xác nhận gia hạn
                </Button>
              </Space>
            </div>
          </Form>
        )}
      </Modal>

      {/* Modal Quản Lý Người Đại Diện & Ở Chung */}
      <Modal
        title={
          <div>
            <span>
              Quản Lý Người Đại Diện &amp; Ở Chung — {membersContract?.maHopDong} (Phòng {membersContract?.maPhong})
            </span>
          </div>
        }
        open={!!membersContract}
        onCancel={() => setMembersContract(null)}
        footer={null}
        width={600}
        destroyOnClose
      >
        {membersContract && (() => {
          const roomObj = phongList.find((p) => p.id === membersContract.phongId);
          const maxAllowed = membersContract.soNguoiToiDa ?? roomObj?.soNguoiToiDa ?? 2;
          const cleanCoResidents = watchedEditMembers.filter((id) => id !== watchedEditRepId);
          const totalPeople = (watchedEditRepId ? 1 : 0) + cleanCoResidents.length;
          const overLimit = totalPeople > maxAllowed;

          return (
            <Form form={membersForm} layout="vertical" onFinish={handleSaveMembers}>
              <Alert
                type={overLimit ? 'error' : 'info'}
                showIcon
                style={{ marginBottom: 16 }}
                message={
                  <span>
                    Quy định phòng {membersContract.maPhong}: Tối đa <strong>{maxAllowed} người</strong> (1 Người đại diện + tối đa{' '}
                    <strong>{Math.max(0, maxAllowed - 1)}</strong> người ở chung)
                  </span>
                }
                description={
                  <span>
                    Đang chọn: <strong>{totalPeople} / {maxAllowed} người</strong> (1 đại diện + {cleanCoResidents.length} ở chung).
                    {overLimit ? ' Số lượng đang vượt mức tối đa của phòng!' : ''}
                  </span>
                }
              />

              <Form.Item
                label={
                  <span>
                    <CrownOutlined style={{ color: '#d97706', marginRight: 6 }} />
                    Người đại diện hợp đồng (Chịu trách nhiệm chính)
                  </span>
                }
                name="nguoiDaiDienId"
                rules={[{ required: true, message: 'Vui lòng chọn người đại diện' }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn người đại diện"
                  onChange={(newRepId: number) => {
                    const cur: number[] = membersForm.getFieldValue('thanhVienIds') || [];
                    if (cur.includes(newRepId)) {
                      membersForm.setFieldValue('thanhVienIds', cur.filter((id) => id !== newRepId));
                    }
                  }}
                  options={nguoiThueList.map((t) => {
                    const inOtherRoom = Boolean(t.maPhong) && t.hopDongId !== membersContract.id;
                    const isCurMember =
                      t.hopDongId === membersContract.id ||
                      Boolean(membersContract.danhSachNguoiO?.some((m) => m.nguoiThueId === t.id));
                    return {
                      value: t.id,
                      disabled: inOtherRoom,
                      label: `${t.hoTen} (${t.soDienThoai})${isCurMember ? ' [Thành viên phòng này]' : t.maPhong ? ` [Đang ở Phòng ${t.maPhong}]` : ' [Chưa có phòng]'}`,
                    };
                  })}
                />
              </Form.Item>

              <Form.Item
                label={
                  <span>
                    <TeamOutlined style={{ color: '#0891b2', marginRight: 6 }} />
                    Danh sách người ở chung (Tối đa {Math.max(0, maxAllowed - 1)} người)
                  </span>
                }
                name="thanhVienIds"
                rules={[
                  {
                    validator: (_, value: number[] | undefined) => {
                      const coCount = (value || []).filter((id) => id !== watchedEditRepId).length;
                      if (1 + coCount > maxAllowed) {
                        return Promise.reject(
                          new Error(
                            `Tổng số người ở (${1 + coCount} người) không được vượt quá ${maxAllowed} người!`
                          )
                        );
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Select
                  mode="multiple"
                  allowClear
                  disabled={maxAllowed <= 1}
                  optionFilterProp="label"
                  placeholder={
                    maxAllowed <= 1
                      ? 'Phòng chỉ cho phép 1 người ở (không thể thêm người ở chung)'
                      : `Chọn tối đa ${Math.max(0, maxAllowed - 1)} người ở chung`
                  }
                  options={nguoiThueList
                    .filter((t) => t.id !== watchedEditRepId)
                    .map((t) => {
                      const inOtherRoom = Boolean(t.maPhong) && t.hopDongId !== membersContract.id;
                      const isCurMember =
                        t.hopDongId === membersContract.id ||
                        Boolean(membersContract.danhSachNguoiO?.some((m) => m.nguoiThueId === t.id));
                      return {
                        value: t.id,
                        disabled: inOtherRoom,
                        label: `${t.hoTen} (${t.soDienThoai})${isCurMember ? ' [Đang ở phòng này]' : t.maPhong ? ` [Đang ở Phòng ${t.maPhong}]` : ''}`,
                      };
                    })}
                />
              </Form.Item>

              <div style={{ textAlign: 'right', marginTop: 16 }}>
                <Space>
                  <Button onClick={() => setMembersContract(null)}>Hủy</Button>
                  <Button type="primary" htmlType="submit" icon={<TeamOutlined />}>
                    Lưu người đại diện &amp; ở chung
                  </Button>
                </Space>
              </div>
            </Form>
          );
        })()}
      </Modal>

      {/* Modal Sửa Hợp Đồng (Khóa các trường cố định, chỉ sửa điều khoản cho phép) */}
      <Modal
        title={
          <div>
            <span>Sửa Hợp Đồng: {editContract?.maHopDong}</span>
            <div style={{ fontSize: 12, fontWeight: 400, color: '#64748b', marginTop: 2 }}>
              Điều chỉnh ngày đóng tiền, chu kỳ, đơn giá hoặc quy định cho các kỳ thu tiếp theo
            </div>
          </div>
        }
        open={!!editContract}
        onCancel={() => setEditContract(null)}
        footer={null}
        width={600}
        destroyOnClose
      >
        {editContract && (
          <Form form={editForm} layout="vertical" onFinish={handleSaveEdit}>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
                <LockOutlined style={{ marginRight: 6, color: '#64748b' }} />
                Thông tin cố định (được khóa để bảo toàn chứng từ &amp; lịch sử hóa đơn)
              </div>
              <Row gutter={[12, 8]}>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Mã hợp đồng</div>
                  <Input size="small" value={editContract.maHopDong} disabled prefix={<LockOutlined />} />
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Phòng thuê</div>
                  <Input size="small" value={`Phòng ${editContract.maPhong}`} disabled prefix={<LockOutlined />} />
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>
                    Người đại diện (Đổi tại mục Thành viên)
                  </div>
                  <Input
                    size="small"
                    value={`${editContract.tenNguoiDaiDien} (${editContract.sdtNguoiDaiDien})`}
                    disabled
                    prefix={<LockOutlined />}
                  />
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>
                    Thời hạn (Đổi tại mục Gia hạn)
                  </div>
                  <Input
                    size="small"
                    value={`${formatDateVN(editContract.ngayBatDau)} → ${formatDateVN(editContract.ngayKetThuc)}`}
                    disabled
                    prefix={<LockOutlined />}
                  />
                </Col>
              </Row>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Ngày đóng tiền hàng tháng (1 - 28)"
                  name="ngayThanhToanHangThang"
                  rules={[{ required: true, message: 'Vui lòng chọn ngày đóng tiền (1-28)' }]}
                >
                  <InputNumber min={1} max={28} style={{ width: '100%' }} addonBefore="Ngày" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Chu kỳ thanh toán (tháng/lần)"
                  name="chuKyThanhToan"
                  rules={[{ required: true, message: 'Vui lòng nhập chu kỳ thanh toán' }]}
                >
                  <InputNumber min={1} max={12} style={{ width: '100%' }} addonAfter="tháng" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Giá thuê phòng (VNĐ/tháng)"
                  name="tienThue"
                  rules={[{ required: true, message: 'Vui lòng nhập tiền thuê' }]}
                  extra="Chỉ áp dụng cho hóa đơn lập sau thời điểm sửa"
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={1000}
                    step={100000}
                    formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Tiền cọc giữ chỗ (VNĐ)"
                  name="tienCoc"
                  rules={[{ required: true, message: 'Vui lòng nhập tiền cọc' }]}
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={0}
                    step={100000}
                    formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Điều khoản & Quy định riêng" name="quyDinh">
              <Input.TextArea rows={3} placeholder="Quy định giờ giấc, vệ sinh, giữ gìn tài sản..." />
            </Form.Item>

            <div style={{ textAlign: 'right', marginTop: 16 }}>
              <Space>
                <Button onClick={() => setEditContract(null)}>Hủy</Button>
                <Button type="primary" htmlType="submit" icon={<EditOutlined />}>
                  Lưu điều chỉnh hợp đồng
                </Button>
              </Space>
            </div>
          </Form>
        )}
      </Modal>

      {/* Modal Quyết Toán Thanh Lý Hợp Đồng & Hoàn Cọc */}
      <Modal
        title={
          <div>
            <span>
              Quyết Toán Thanh Lý — {liquidateContract?.maHopDong} (Phòng {liquidateContract?.maPhong})
            </span>
            <div style={{ fontSize: 12, fontWeight: 400, color: '#64748b', marginTop: 2 }}>
              Đối soát công nợ, chi phí bồi thường hư hại, hoàn cọc và trả phòng về trạng thái Trống
            </div>
          </div>
        }
        open={!!liquidateContract}
        onCancel={() => setLiquidateContract(null)}
        footer={null}
        width={620}
        destroyOnClose
      >
        {liquidateContract && (() => {
          const today = dayjs(getTodayVNISO()).startOf('day');
          const daysLeft = dayjs(liquidateContract.ngayKetThuc).diff(today, 'day');
          const fmt = (v: number) => `${new Intl.NumberFormat('vi-VN').format(Math.max(0, v))} đ`;
          const tienCoc = Number(liquidateContract.tienCoc || 0);
          const congNoHoaDon = liquidatePreview ? liquidatePreview.congNoHoaDon : getContractDebt(liquidateContract);
          const khoanTreo = liquidatePreview ? liquidatePreview.tongKhoanTreo : 0;
          const congNo = congNoHoaDon + khoanTreo;
          const boiThuong = Math.max(0, watchedBoiThuong);

          let thucHoan = 0;
          let khachDongThem = 0;
          if (watchedMatCoc) {
            thucHoan = 0;
            khachDongThem = congNo + boiThuong;
          } else {
            const diff = tienCoc - congNo - boiThuong;
            if (diff >= 0) {
              thucHoan = diff;
              khachDongThem = 0;
            } else {
              thucHoan = 0;
              khachDongThem = Math.abs(diff);
            }
          }

          return (
            <Form form={liquidateForm} layout="vertical" onFinish={handleSubmitLiquidate}>
              {daysLeft > 0 ? (
                <Alert
                  type="warning"
                  showIcon
                  style={{ marginBottom: 16 }}
                  message={`Hợp đồng còn ${daysLeft} ngày (Hạn kết thúc: ${formatDateVN(liquidateContract.ngayKetThuc)})`}
                  description="Khách đang trả phòng TRƯỚC HẠN. Vui lòng chọn chính sách xử lý tiền cọc: hoàn lại theo thỏa thuận hoặc giữ cọc (Mất cọc)."
                />
              ) : (
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                  message={
                    daysLeft < 0
                      ? `Hợp đồng đã quá hạn ${Math.abs(daysLeft)} ngày (Hạn: ${formatDateVN(liquidateContract.ngayKetThuc)})`
                      : 'Hợp đồng kết thúc đúng ngày hôm nay'
                  }
                  description="Đủ điều kiện hoàn cọc theo quyết toán sau khi trừ công nợ hóa đơn và chi phí bồi thường (nếu có)."
                />
              )}

              <Form.Item
                label="Chính sách xử lý tiền cọc"
                name="matCoc"
                rules={[{ required: true }]}
              >
                <Radio.Group style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <Radio value={false}>
                    <strong>Hoàn cọc theo quyết toán</strong>{' '}
                    <span style={{ color: '#64748b', fontSize: 12 }}>
                      (Đúng hạn / trả sớm có thỏa thuận báo trước: Hoàn cọc = Cọc − Công nợ − Bồi thường)
                    </span>
                  </Radio>
                  <Radio value={true}>
                    <strong style={{ color: '#dc2626' }}>Không hoàn cọc (Mất 100% cọc)</strong>{' '}
                    <span style={{ color: '#64748b', fontSize: 12 }}>
                      (Trả phòng trước hạn không báo trước / vi phạm hợp đồng; khách vẫn phải đóng công nợ &amp; bồi thường nếu có)
                    </span>
                  </Radio>
                </Radio.Group>
              </Form.Item>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Ngày trả phòng thực tế" name="ngayTraPhong">
                    <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label="Tiền bồi thường hư hại (VNĐ)"
                    name="tienBoiThuong"
                    extra="Phí sửa chữa/đền bù thiết bị hư hỏng (nếu có)"
                  >
                    <InputNumber
                      style={{ width: '100%' }}
                      min={0}
                      step={50000}
                      formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item label="Ghi chú biên bản thanh lý" name="ghiChu">
                <Input.TextArea rows={2} placeholder="VD: Bàn giao đầy đủ chìa khóa, phòng sạch sẽ..." />
              </Form.Item>

              {liquidatePreview && liquidatePreview.tongKhoanTreo > 0 && (
                <Alert
                  type="warning"
                  showIcon
                  style={{ marginBottom: 16 }}
                  message={`Phát hiện ${fmt(liquidatePreview.tongKhoanTreo)} tiền điện/nước & sửa chữa còn treo chưa lập hóa đơn`}
                  description={
                    <div style={{ fontSize: 12.5, lineHeight: 1.7, marginTop: 4 }}>
                      {liquidatePreview.danhSachKhoanTreo.map((line, i) => (
                        <div key={i}>• {line}</div>
                      ))}
                      <div style={{ marginTop: 4, color: '#9a3412', fontWeight: 600 }}>
                        Khi bấm Xác nhận thanh lý, hệ thống sẽ tự lập hóa đơn quyết toán (QT-{liquidateContract.maHopDong}), cộng trực tiếp vào công nợ khấu trừ cọc và khóa các bản ghi này để không bị tính sang khách thuê mới.
                      </div>
                    </div>
                  }
                />
              )}

              {/* Bảng dự tính quyết toán trực tiếp */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  padding: '12px 16px',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                  <DollarOutlined style={{ marginRight: 6, color: '#059669' }} />
                  Dự tính quyết toán tài chính {liquidatePreviewLoading ? '(đang rà soát khoản treo...)' : ''}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                  <span>Tiền cọc ban đầu:</span>
                  <strong>{fmt(tienCoc)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                  <span>Công nợ hóa đơn chưa thanh toán:</span>
                  <strong style={{ color: '#dc2626' }}>− {fmt(congNoHoaDon)}</strong>
                </div>
                {khoanTreo > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                    <span>Điện/nước &amp; sửa chữa còn treo chưa lên HĐ:</span>
                    <strong style={{ color: '#ea580c' }}>− {fmt(khoanTreo)}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                  <span>Bồi thường hư hại tài sản:</span>
                  <strong style={{ color: '#d97706' }}>− {fmt(boiThuong)}</strong>
                </div>
                {watchedMatCoc && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                    <span>Chính sách mất cọc:</span>
                    <strong style={{ color: '#dc2626' }}>Không hoàn trả cọc</strong>
                  </div>
                )}
                <Divider style={{ margin: '8px 0' }} />
                {khachDongThem > 0 ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}>
                    <span>Khách cần đóng thêm:</span>
                    <span style={{ color: '#dc2626' }}>{fmt(khachDongThem)}</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}>
                    <span>Số tiền hoàn trả cho khách:</span>
                    <span style={{ color: '#059669' }}>{fmt(thucHoan)}</span>
                  </div>
                )}
              </div>

              <div style={{ textAlign: 'right' }}>
                <Space>
                  <Button onClick={() => setLiquidateContract(null)}>Hủy</Button>
                  <Button
                    type="primary"
                    htmlType="submit"
                    icon={<CheckCircleOutlined />}
                    style={{ background: '#10b981', borderColor: '#10b981' }}
                  >
                    Xác nhận thanh lý &amp; trả phòng
                  </Button>
                </Space>
              </div>
            </Form>
          );
        })()}
      </Modal>

      {/* Modal Xem Chi Tiết Hợp Đồng */}
      <Modal
        title={`Chi Tiết Hợp Đồng: ${viewContract?.maHopDong}`}
        open={!!viewContract}
        onCancel={() => setViewContract(null)}
        footer={[
          ...(viewContract
            ? [
                <Button
                  key="print"
                  icon={<PrinterOutlined />}
                  onClick={() => {
                    const roomObj = phongList.find((p) => p.id === viewContract.phongId);
                    const landlordInfo =
                      role === VaiTro.ADMIN || role === VaiTro.QUAN_LY
                        ? { hoTen: user?.hoTen, soDienThoai: user?.soDienThoai, email: user?.email }
                        : null;
                    printContractA4(viewContract, roomObj, landlordInfo);
                  }}
                >
                  In / Xuất PDF (A4)
                </Button>,
              ]
            : []),
          ...(isManagerOrAdmin &&
          viewContract &&
          (viewContract.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
            viewContract.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
            viewContract.trangThai === TrangThaiHopDong.CHO_HIEU_LUC)
            ? [
                <Button
                  key="edit"
                  icon={<EditOutlined />}
                  onClick={() => handleOpenEdit(viewContract)}
                >
                  Sửa hợp đồng
                </Button>,
                <Button
                  key="members"
                  icon={<TeamOutlined />}
                  onClick={() => handleOpenMembersModal(viewContract)}
                >
                  Thành viên (Đại diện / Ở chung)
                </Button>,
              ]
            : []),
          ...(isManagerOrAdmin &&
          viewContract &&
          (viewContract.trangThai === TrangThaiHopDong.DANG_HIEU_LUC ||
            viewContract.trangThai === TrangThaiHopDong.SAP_HET_HAN ||
            viewContract.trangThai === TrangThaiHopDong.CHO_HIEU_LUC ||
            viewContract.trangThai === TrangThaiHopDong.DA_HET_HAN)
            ? [
                <Button
                  key="liquidate"
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  style={{ background: '#10b981', borderColor: '#10b981' }}
                  onClick={() => handleOpenLiquidateModal(viewContract)}
                >
                  Thanh lý &amp; hoàn cọc
                </Button>,
              ]
            : []),
          <Button key="close" type="primary" onClick={() => setViewContract(null)}>
            Đóng
          </Button>,
        ]}
        width={680}
      >
        {viewContract && (() => {
          const roomObj = phongList.find((p) => p.id === viewContract.phongId);
          const maxCount = viewContract.soNguoiToiDa ?? roomObj?.soNguoiToiDa;
          const residents = viewContract.danhSachNguoiO && viewContract.danhSachNguoiO.length > 0
            ? viewContract.danhSachNguoiO
            : [
                {
                  nguoiThueId: viewContract.nguoiDaiDienId,
                  hoTen: viewContract.tenNguoiDaiDien,
                  soDienThoai: viewContract.sdtNguoiDaiDien,
                  laNguoiDaiDien: true,
                },
              ];

          return (
            <div style={{ lineHeight: 2 }}>
              <p><strong>Mã hợp đồng:</strong> {viewContract.maHopDong}</p>
              <p><strong>Phòng thuê:</strong> {viewContract.maPhong}</p>
              <p><strong>Thời hạn:</strong> Từ {formatDateVN(viewContract.ngayBatDau)} đến {formatDateVN(viewContract.ngayKetThuc)}</p>
              <p><strong>Tiền thuê:</strong> {new Intl.NumberFormat('vi-VN').format(viewContract.tienThue)} đ/tháng</p>
              <p><strong>Tiền cọc:</strong> {new Intl.NumberFormat('vi-VN').format(viewContract.tienCoc)} đ</p>
              <p><strong>Ngày thanh toán:</strong> Ngày {viewContract.ngayThanhToanHangThang} hàng tháng</p>
              <p><strong>Trạng thái:</strong> {getContractStatusTag(viewContract.trangThai)}</p>
              <p><strong>Quy định:</strong> {viewContract.quyDinh}</p>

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
    </div>
  );
};
