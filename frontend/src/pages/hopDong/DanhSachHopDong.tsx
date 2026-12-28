import React, { useState, useEffect, useMemo } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Table,
  Button,
  Tag,
  Space,
  Card,
  Select,
  Modal,
  Alert,
  Form,
  Row,
  Col,
  message,
  Tooltip,
  Dropdown,
  MenuProps,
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
  MoreOutlined,
  PrinterOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { HopDongItem } from '../../api/mockData';
import { hopDongApi, ThanhLyPreviewResponse } from '../../api/services';
import { TrangThaiHoaDon, TrangThaiHopDong, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { printContractA4 } from '../../utils/printDocument';
import { HopDongCreateModal } from './HopDongCreateModal';
import { HopDongRenewModal } from './HopDongRenewModal';
import { HopDongMembersModal } from './HopDongMembersModal';
import { HopDongEditModal } from './HopDongEditModal';
import { HopDongLiquidateModal } from './HopDongLiquidateModal';
import { HopDongDetailModal } from './HopDongDetailModal';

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
      chuKyThanhToan: 1,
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

  const loadLiquidatePreview = (contractId: number, ngayTraIso: string) => {
    setLiquidatePreviewLoading(true);
    hopDongApi
      .previewThanhLy(contractId, ngayTraIso)
      .then((preview) => setLiquidatePreview(preview))
      .catch(() => setLiquidatePreview(null))
      .finally(() => setLiquidatePreviewLoading(false));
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
      xacNhanBoQuaThieuDuLieu: false,
      tienBoiThuong: 0,
      ghiChu:
        daysLeft <= 0
          ? 'Hết hạn hợp đồng, trả phòng đúng quy trình'
          : 'Thỏa thuận chấm dứt hợp đồng sớm',
    });
    loadLiquidatePreview(contract.id, today.format('YYYY-MM-DD'));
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
      ngayTraStr,
      Boolean(values.xacNhanBoQuaThieuDuLieu)
    );
    if (res.success) {
      const finishedContractId = liquidateContract.id;
      setLiquidateContract(null);
      if (viewContract?.id === finishedContractId) {
        setViewContract(null);
      }
      if (res.data) {
        const fmt = (v: number) => `${new Intl.NumberFormat('vi-VN').format(v)} đ`;
        const tongNoTruoc = Number(res.data.tongCongNoTruocKhauTru ?? res.data.congNoConLai ?? 0);
        const daKhauTruCoc = Number(res.data.soTienCocDaKhauTru || 0);
        const noSauKhauTru = Number(res.data.congNoConLai || 0);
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
              {Number(res.data.khoanTreoQuyetToan || 0) > 0 && (
                <>
                  <div>• Công nợ hóa đơn cũ: <strong style={{ color: '#dc2626' }}>{fmt(res.data.congNoHoaDonCu || 0)}</strong></div>
                  <div>
                    • Điện/nước &amp; sửa chữa còn treo ({res.data.maHoaDonQuyetToan || 'Quyết toán'}):{' '}
                    <strong style={{ color: '#ea580c' }}>{fmt(res.data.khoanTreoQuyetToan || 0)}</strong>
                  </div>
                </>
              )}
              <div>• Tổng công nợ trước khấu trừ: <strong style={{ color: '#dc2626' }}>{fmt(tongNoTruoc)}</strong></div>
              {daKhauTruCoc > 0 && (
                <div>
                  • Đã khấu trừ từ tiền cọc:{' '}
                  <strong style={{ color: '#0284c7' }}>− {fmt(daKhauTruCoc)}</strong>
                </div>
              )}
              <div>
                • Công nợ hóa đơn còn lại sau thanh lý:{' '}
                <strong style={{ color: noSauKhauTru > 0 ? '#dc2626' : '#059669' }}>
                  {fmt(noSauKhauTru)}
                </strong>
              </div>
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
      chuKyThanhToan: 1,
      ngayThanhToanHangThang: contract.ngayThanhToanHangThang || 5,
      quyDinh: contract.quyDinh || '',
    });
  };

  const handleSaveEdit = async (values: any) => {
    if (!editContract) return;
    const res = await updateHopDong(editContract.id, {
      tienThue: Number(values.tienThue),
      tienCoc: Number(values.tienCoc),
      chuKyThanhToan: 1,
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

      <HopDongCreateModal
        open={isModalOpen}
        form={form}
        availableRooms={availableRooms}
        phongList={phongList}
        nguoiThueList={nguoiThueList}
        bookingDepositHint={bookingDepositHint}
        onCancel={() => setIsModalOpen(false)}
        onFinish={handleSave}
        onRoomChange={handleRoomChange}
        onCreateRentChange={handleCreateRentChange}
        onDepositEdited={() => setDepositManuallyEdited(true)}
      />

      <HopDongRenewModal
        contract={renewContract}
        form={renewForm}
        getRenewBaseDate={getRenewBaseDate}
        onCancel={() => setRenewContract(null)}
        onFinish={handleSaveRenew}
      />

      <HopDongMembersModal
        contract={membersContract}
        form={membersForm}
        phongList={phongList}
        nguoiThueList={nguoiThueList}
        onCancel={() => setMembersContract(null)}
        onFinish={handleSaveMembers}
      />

      <HopDongEditModal
        contract={editContract}
        form={editForm}
        onCancel={() => setEditContract(null)}
        onFinish={handleSaveEdit}
      />

      <HopDongLiquidateModal
        contract={liquidateContract}
        form={liquidateForm}
        liquidatePreview={liquidatePreview}
        liquidatePreviewLoading={liquidatePreviewLoading}
        getContractDebt={getContractDebt}
        onChangeNgayTraPhong={(ngayTraIso) => {
          if (liquidateContract) {
            loadLiquidatePreview(liquidateContract.id, ngayTraIso);
          }
        }}
        onNavigate={(path) => navigate(path)}
        onCancel={() => setLiquidateContract(null)}
        onFinish={handleSubmitLiquidate}
      />

      <HopDongDetailModal
        contract={viewContract}
        phongList={phongList}
        role={role}
        isManagerOrAdmin={isManagerOrAdmin}
        currentUser={user}
        getContractStatusTag={getContractStatusTag}
        onClose={() => setViewContract(null)}
        onOpenEdit={handleOpenEdit}
        onOpenMembers={handleOpenMembersModal}
        onOpenLiquidate={handleOpenLiquidateModal}
      />
    </div>
  );
};
