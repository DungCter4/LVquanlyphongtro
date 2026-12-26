import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Tooltip,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  DollarOutlined,
  FileTextOutlined,
  PhoneOutlined,
  ReloadOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { dangKyThueApi, DangKyThueItem } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { TrangThaiDangKy, VaiTro, XuLyCoc } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateTimeVN, formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { formatCurrencyVND } from '../../utils/formatCurrency';
import { DangKyDepositModal, MAX_DEPOSIT_HOLD_DAYS } from './DangKyDepositModal';
import { DangKyExtendModal } from './DangKyExtendModal';
import { DangKyCancelModal } from './DangKyCancelModal';

const fmtVnd = (n?: number | null) => formatCurrencyVND(n);
const DEFAULT_DEPOSIT_HOLD_DAYS = 7;
const AUTO_FORFEIT_GRACE_DAYS = 3;

export const DanhSachDangKyThue: React.FC = () => {
  const { role } = useAuth();
  const { refreshAllData, realtimeVersion, lastRealtimeEvent } = useData();
  const navigate = useNavigate();

  const [list, setList] = useState<DangKyThueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('ACTIVE');
  const [searchText, setSearchText] = useState('');

  const [depositItem, setDepositItem] = useState<DangKyThueItem | null>(null);
  const [extendItem, setExtendItem] = useState<DangKyThueItem | null>(null);
  const [cancelItem, setCancelItem] = useState<DangKyThueItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [depositForm] = Form.useForm();
  const [extendForm] = Form.useForm();
  const [cancelForm] = Form.useForm();

  const isManagerOrAdmin = role === VaiTro.ADMIN || role === VaiTro.QUAN_LY;
  const isStaffOrHigher = isManagerOrAdmin || role === VaiTro.NHAN_VIEN;

  const loadBookings = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      const data = await dangKyThueApi.getAll();
      setList(data);
    } catch (err) {
      if (!silent) {
        message.error(extractApiErrorMessage(err, 'Không thể tải danh sách đặt lịch thuê phòng!'));
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    if (realtimeVersion === 0) return;
    const domain = lastRealtimeEvent?.domain;
    if (!domain || ['DANG_KY_THUE', 'HOP_DONG', 'PHONG', 'AUTOMATION'].includes(domain)) {
      void loadBookings(true);
    }
  }, [realtimeVersion, lastRealtimeEvent, loadBookings]);

  const counts = useMemo(() => {
    const pending = list.filter((d) => d.trangThai === TrangThaiDangKy.CHO_XAC_NHAN).length;
    const confirmed = list.filter((d) => d.trangThai === TrangThaiDangKy.DA_XAC_NHAN).length;
    const depositedList = list.filter((d) => d.trangThai === TrangThaiDangKy.DA_COC);
    const deposited = depositedList.length;
    const overdueDeposits = depositedList.filter((d) => (d.soNgayQuaHanCoc || 0) > 0).length;
    const expiringDeposits = depositedList.filter(
      (d) =>
        (d.soNgayQuaHanCoc || 0) === 0 &&
        d.soNgayConLaiCoc != null &&
        d.soNgayConLaiCoc >= 0 &&
        d.soNgayConLaiCoc <= 2
    ).length;
    const contracted = list.filter((d) => d.trangThai === TrangThaiDangKy.DA_LAP_HOP_DONG).length;
    const cancelled = list.filter((d) => d.trangThai === TrangThaiDangKy.DA_HUY).length;
    const totalForfeited = list.reduce((sum, d) => sum + Number(d.soTienMatCoc || 0), 0);
    const totalRefunded = list.reduce((sum, d) => sum + Number(d.soTienHoanCoc || 0), 0);
    const totalHoldingDeposit = depositedList.reduce((sum, d) => sum + Number(d.tienCoc || 0), 0);

    return {
      all: list.length,
      active: pending + confirmed + deposited,
      pending,
      confirmed,
      deposited,
      overdueDeposits,
      expiringDeposits,
      contracted,
      cancelled,
      doneOrCancelled: contracted + cancelled,
      totalForfeited,
      totalRefunded,
      totalHoldingDeposit,
    };
  }, [list]);

  const bookingSuggestions = useMemo(
    () =>
      list.map((item) => ({
        value: item.hoTen,
        label: item.hoTen,
        subLabel: [item.soDienThoai, item.email].filter(Boolean).join(' • '),
        tag: item.maPhong,
        searchText: [item.maPhong, item.tenKhu, item.ghiChu].filter(Boolean).join(' '),
      })),
    [list]
  );

  const filteredList = useMemo(() => {
    return list.filter((item) => {
      const matchTab =
        activeTab === 'ALL'
          ? true
          : activeTab === 'ACTIVE'
            ? item.trangThai === TrangThaiDangKy.CHO_XAC_NHAN ||
              item.trangThai === TrangThaiDangKy.DA_XAC_NHAN ||
              item.trangThai === TrangThaiDangKy.DA_COC
            : item.trangThai === activeTab;
      const matchSearch = matchesSearch(
        searchText,
        item.maPhong,
        item.tenKhu,
        item.hoTen,
        item.soDienThoai,
        item.email,
        item.ghiChu,
        item.lyDoHuy
      );
      return matchTab && matchSearch;
    });
  }, [list, activeTab, searchText]);

  const handleConfirmViewing = async (item: DangKyThueItem) => {
    try {
      setActionLoading(true);
      await dangKyThueApi.updateStatus(item.id, { trangThai: TrangThaiDangKy.DA_XAC_NHAN });
      message.success(`Đã xác nhận lịch xem phòng ${item.maPhong} cho ${item.hoTen}!`);
      await Promise.all([loadBookings(), refreshAllData()]);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể xác nhận lịch xem phòng!'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenDepositModal = (item: DangKyThueItem) => {
    depositForm.resetFields();
    const today = dayjs(getTodayVNISO());
    const maxHold = today.add(MAX_DEPOSIT_HOLD_DAYS, 'day');
    let defaultDeadline = today.add(DEFAULT_DEPOSIT_HOLD_DAYS, 'day');

    if (item.ngayDuKienNhan) {
      const expected = dayjs(item.ngayDuKienNhan);
      if (expected.isValid() && !expected.isBefore(today, 'day') && !expected.isAfter(maxHold, 'day')) {
        defaultDeadline = expected;
      }
    }

    depositForm.setFieldsValue({
      tienCoc: item.tienCoc > 0 ? item.tienCoc : Math.round((item.giaThue || 3000000) * 0.5),
      hanGiuCoc: defaultDeadline,
      ghiChu: item.ghiChu || '',
    });
    setDepositItem(item);
  };

  const handleSaveDeposit = async (values: { tienCoc: number; hanGiuCoc?: Dayjs; ghiChu?: string }) => {
    if (!depositItem) return;
    try {
      setActionLoading(true);
      await dangKyThueApi.updateStatus(depositItem.id, {
        trangThai: TrangThaiDangKy.DA_COC,
        tienCoc: values.tienCoc,
        hanGiuCoc: values.hanGiuCoc ? values.hanGiuCoc.format('YYYY-MM-DD') : undefined,
        ghiChu: values.ghiChu,
      });
      message.success(`Đã nhận cọc giữ phòng ${depositItem.maPhong} đến ${values.hanGiuCoc?.format('DD/MM/YYYY') || '7 ngày tới'}!`);
      setDepositItem(null);
      await Promise.all([loadBookings(), refreshAllData()]);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể cập nhật đặt cọc giữ phòng!'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenExtendModal = (item: DangKyThueItem) => {
    extendForm.resetFields();
    const today = dayjs(getTodayVNISO());
    const currentDeadline = item.hanGiuCoc ? dayjs(item.hanGiuCoc) : today;
    const baseDate = currentDeadline.isAfter(today, 'day') ? currentDeadline : today;
    extendForm.setFieldsValue({
      hanGiuCocMoi: baseDate.add(DEFAULT_DEPOSIT_HOLD_DAYS, 'day'),
      ghiChu: '',
    });
    setExtendItem(item);
  };

  const handleSaveExtend = async (values: { hanGiuCocMoi: Dayjs; ghiChu?: string }) => {
    if (!extendItem) return;
    try {
      setActionLoading(true);
      await dangKyThueApi.extendDeposit(extendItem.id, {
        hanGiuCocMoi: values.hanGiuCocMoi.format('YYYY-MM-DD'),
        ghiChu: values.ghiChu,
      });
      message.success(
        `Đã gia hạn giữ cọc phòng ${extendItem.maPhong} đến ${values.hanGiuCocMoi.format('DD/MM/YYYY')}!`
      );
      setExtendItem(null);
      await Promise.all([loadBookings(), refreshAllData()]);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể gia hạn giữ cọc!'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenCancelModal = (item: DangKyThueItem) => {
    cancelForm.resetFields();
    const isDeposited = item.trangThai === TrangThaiDangKy.DA_COC && item.tienCoc > 0;
    cancelForm.setFieldsValue({
      xuLyCoc: isDeposited ? XuLyCoc.MAT_COC : undefined,
      soTienHoanCoc: isDeposited ? Math.round(item.tienCoc * 0.5) : undefined,
      lyDoHuy: '',
    });
    setCancelItem(item);
  };

  const handleSaveCancel = async (values: {
    lyDoHuy: string;
    xuLyCoc?: XuLyCoc;
    soTienHoanCoc?: number;
  }) => {
    if (!cancelItem) return;
    const isDeposited = cancelItem.trangThai === TrangThaiDangKy.DA_COC && cancelItem.tienCoc > 0;
    try {
      setActionLoading(true);
      await dangKyThueApi.updateStatus(cancelItem.id, {
        trangThai: TrangThaiDangKy.DA_HUY,
        lyDoHuy: values.lyDoHuy,
        xuLyCoc: isDeposited ? values.xuLyCoc : undefined,
        soTienHoanCoc:
          isDeposited && values.xuLyCoc === XuLyCoc.HOAN_MOT_PHAN ? values.soTienHoanCoc : undefined,
      });
      message.success(
        isDeposited
          ? `Đã hủy & xử lý tiền cọc phòng ${cancelItem.maPhong}, phòng đã mở lại Trống!`
          : `Đã hủy đơn đăng ký phòng ${cancelItem.maPhong}!`
      );
      setCancelItem(null);
      await Promise.all([loadBookings(), refreshAllData()]);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể hủy đơn đăng ký!'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await dangKyThueApi.delete(id);
      message.success('Đã xóa bản ghi đặt lịch khỏi danh sách!');
      await loadBookings();
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể xóa đơn đăng ký!'));
    }
  };

  const handleCreateContractFromBooking = (item: DangKyThueItem) => {
    navigate('/hop-dong', {
      state: {
        prefillTenantId: item.nguoiThueId,
        prefillPhongId: item.phongId,
        prefillTienCoc: item.tienCoc > 0 ? item.tienCoc : undefined,
      },
    });
  };

  const getStatusTag = (rec: DangKyThueItem) => {
    switch (rec.trangThai) {
      case TrangThaiDangKy.CHO_XAC_NHAN:
        return <Tag color="orange">Chờ xác nhận</Tag>;
      case TrangThaiDangKy.DA_XAC_NHAN:
        return <Tag color="blue">Đã xác nhận lịch</Tag>;
      case TrangThaiDangKy.DA_COC:
        return (rec.soNgayQuaHanCoc || 0) > 0 ? (
          <Tag color="error" icon={<WarningOutlined />}>
            Cọc quá hạn {rec.soNgayQuaHanCoc} ngày
          </Tag>
        ) : (
          <Tag color="purple">Đã cọc giữ phòng</Tag>
        );
      case TrangThaiDangKy.DA_LAP_HOP_DONG:
        return <Tag color="success">Đã lập hợp đồng</Tag>;
      case TrangThaiDangKy.DA_HUY:
        return <Tag color="default">Đã hủy</Tag>;
      default:
        return <Tag>{rec.trangThai}</Tag>;
    }
  };

  const renderDepositCountdown = (rec: DangKyThueItem) => {
    if (rec.trangThai !== TrangThaiDangKy.DA_COC || !rec.hanGiuCoc) return null;

    if ((rec.soNgayQuaHanCoc || 0) > 0) {
      const overdue = rec.soNgayQuaHanCoc || 0;
      const graceLeft = AUTO_FORFEIT_GRACE_DAYS - overdue;
      return (
        <div style={{ marginTop: 4 }}>
          <Tag color="red" style={{ margin: 0, fontWeight: 600 }}>
            Quá hạn {overdue} ngày
          </Tag>
          <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>
            {graceLeft > 0
              ? `Tự hủy mất cọc sau ${graceLeft} ngày nữa`
              : 'Hạn cuối ân hạn — tự hủy vào ngày mai'}
          </div>
        </div>
      );
    }

    if (rec.soNgayConLaiCoc === 0) {
      return (
        <Tag color="gold" style={{ marginTop: 4, fontWeight: 600 }}>
          Hạn cọc hôm nay
        </Tag>
      );
    }

    if (rec.soNgayConLaiCoc != null && rec.soNgayConLaiCoc <= 2) {
      return (
        <Tag color="orange" style={{ marginTop: 4 }}>
          Còn {rec.soNgayConLaiCoc} ngày
        </Tag>
      );
    }

    if (rec.soNgayConLaiCoc != null) {
      return (
        <Tag color="green" style={{ marginTop: 4 }}>
          Còn {rec.soNgayConLaiCoc} ngày
        </Tag>
      );
    }

    return null;
  };

  const renderDepositSettlementBadge = (rec: DangKyThueItem) => {
    if (rec.trangThai !== TrangThaiDangKy.DA_HUY || rec.tienCoc <= 0) return null;
    if (rec.xuLyCoc === XuLyCoc.MAT_COC) {
      return (
        <Tag color="red" style={{ marginTop: 4 }}>
          Mất cọc: {fmtVnd(rec.soTienMatCoc || rec.tienCoc)}
        </Tag>
      );
    }
    if (rec.xuLyCoc === XuLyCoc.HOAN_COC) {
      return (
        <Tag color="green" style={{ marginTop: 4 }}>
          Đã hoàn: {fmtVnd(rec.soTienHoanCoc || rec.tienCoc)}
        </Tag>
      );
    }
    if (rec.xuLyCoc === XuLyCoc.HOAN_MOT_PHAN) {
      return (
        <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Tag color="cyan" style={{ margin: 0, width: 'fit-content' }}>
            Hoàn: {fmtVnd(rec.soTienHoanCoc)}
          </Tag>
          <Tag color="volcano" style={{ margin: 0, width: 'fit-content' }}>
            Giữ lại: {fmtVnd(rec.soTienMatCoc)}
          </Tag>
        </div>
      );
    }
    return null;
  };

  const columns: ColumnsType<DangKyThueItem> = [
    {
      title: 'Phòng đăng ký',
      key: 'phong',
      width: 165,
      render: (_, rec) => (
        <div>
          <Space size={6}>
            <Tag color="blue" style={{ margin: 0, fontWeight: 700 }}>
              {rec.maPhong}
            </Tag>
            <span style={{ fontSize: 12, color: '#64748b' }}>{rec.tenKhu}</span>
          </Space>
          <div style={{ fontSize: 12, color: '#2563eb', fontWeight: 600, marginTop: 4 }}>
            {fmtVnd(rec.giaThue)}/tháng
          </div>
        </div>
      ),
    },
    {
      title: 'Khách đặt lịch',
      key: 'khach',
      width: 215,
      render: (_, rec) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{rec.hoTen}</div>
          <div style={{ fontSize: 12, color: '#475569' }}>
            <PhoneOutlined style={{ marginRight: 4 }} />
            {rec.soDienThoai} • {rec.soNguoiO} người
          </div>
          {rec.email && <div style={{ fontSize: 12, color: '#64748b' }}>{rec.email}</div>}
        </div>
      ),
    },
    {
      title: 'Lịch xem & Hạn giữ cọc',
      key: 'ngay',
      width: 215,
      render: (_, rec) => (
        <div style={{ fontSize: 12.5 }}>
          <div>
            Dự kiến: <strong>{rec.ngayDuKienNhan ? formatDateVN(rec.ngayDuKienNhan) : 'Linh hoạt'}</strong>
          </div>
          {rec.ngayDatCoc && (
            <div style={{ color: '#475569' }}>Ngày cọc: {formatDateVN(rec.ngayDatCoc)}</div>
          )}
          {rec.hanGiuCoc && (
            <div style={{ color: '#7c3aed', fontWeight: 600 }}>
              Hạn cọc: {formatDateVN(rec.hanGiuCoc)}
            </div>
          )}
          {renderDepositCountdown(rec)}
          {!rec.hanGiuCoc && (
            <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
              Gửi lúc: {rec.createdAt ? formatDateTimeVN(rec.createdAt) : formatDateVN(rec.ngayDangKy)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Tiền cọc giữ chỗ',
      dataIndex: 'tienCoc',
      key: 'tienCoc',
      width: 155,
      render: (v: number, rec) => (
        <div>
          {v > 0 ? (
            <strong style={{ color: '#7c3aed' }}>{fmtVnd(v)}</strong>
          ) : (
            <span style={{ color: '#94a3b8' }}>Chưa cọc</span>
          )}
          {renderDepositSettlementBadge(rec)}
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'trangThai',
      width: 155,
      render: (_, rec) => getStatusTag(rec),
    },
    {
      title: 'Ghi chú / Lý do',
      key: 'ghiChu',
      render: (_, rec) => (
        <div style={{ fontSize: 12, color: '#475569' }}>
          {rec.ghiChu && <div>{rec.ghiChu}</div>}
          {rec.lyDoHuy && <div style={{ color: '#dc2626' }}>Lý do hủy: {rec.lyDoHuy}</div>}
          {!rec.ghiChu && !rec.lyDoHuy && <span style={{ color: '#cbd5e1' }}>-</span>}
        </div>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 265,
      render: (_, rec) => {
        const isDeposited = rec.trangThai === TrangThaiDangKy.DA_COC;
        const canCancel =
          rec.trangThai !== TrangThaiDangKy.DA_LAP_HOP_DONG &&
          rec.trangThai !== TrangThaiDangKy.DA_HUY &&
          (isDeposited ? isManagerOrAdmin : isStaffOrHigher);

        return (
          <Space size={6} wrap>
            {isStaffOrHigher && rec.trangThai === TrangThaiDangKy.CHO_XAC_NHAN && (
              <Tooltip title="Xác nhận lịch hẹn xem phòng & gửi thông báo khách">
                <Button
                  size="small"
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  loading={actionLoading}
                  onClick={() => handleConfirmViewing(rec)}
                >
                  Xác nhận lịch
                </Button>
              </Tooltip>
            )}
            {isStaffOrHigher &&
              (rec.trangThai === TrangThaiDangKy.CHO_XAC_NHAN ||
                rec.trangThai === TrangThaiDangKy.DA_XAC_NHAN) && (
                <Tooltip title="Nhận tiền cọc & chốt hạn giữ phòng (mặc định 7 ngày)">
                  <Button
                    size="small"
                    icon={<DollarOutlined />}
                    style={{ color: '#7c3aed', borderColor: '#c4b5fd' }}
                    onClick={() => handleOpenDepositModal(rec)}
                  >
                    Nhận cọc
                  </Button>
                </Tooltip>
              )}
            {isManagerOrAdmin && isDeposited && (
              <Tooltip title="Gia hạn thêm thời gian giữ cọc cho khách">
                <Button
                  size="small"
                  icon={<ClockCircleOutlined />}
                  style={{ color: '#d97706', borderColor: '#fcd34d' }}
                  onClick={() => handleOpenExtendModal(rec)}
                >
                  Gia hạn cọc
                </Button>
              </Tooltip>
            )}
            {isManagerOrAdmin &&
              (rec.trangThai === TrangThaiDangKy.DA_XAC_NHAN || isDeposited) && (
                <Button
                  size="small"
                  type="primary"
                  style={{ background: '#059669', borderColor: '#059669' }}
                  icon={<FileTextOutlined />}
                  onClick={() => handleCreateContractFromBooking(rec)}
                >
                  Lập HĐ
                </Button>
              )}
            {canCancel && (
              <Button
                size="small"
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => handleOpenCancelModal(rec)}
              >
                {isDeposited ? 'Xử lý cọc / Hủy' : 'Hủy'}
              </Button>
            )}
            {isManagerOrAdmin &&
              (rec.trangThai === TrangThaiDangKy.DA_HUY ||
                rec.trangThai === TrangThaiDangKy.DA_LAP_HOP_DONG) && (
                <Popconfirm
                  title="Xóa lịch sử đơn đặt lịch này?"
                  description="Chỉ xóa bản ghi đặt lịch để dọn gọn danh sách, không ảnh hưởng hợp đồng hay phòng."
                  onConfirm={() => handleDelete(rec.id)}
                  okText="Xóa"
                  cancelText="Không"
                >
                  <Tooltip title="Xóa bản ghi đặt lịch đã xong / đã hủy">
                    <Button size="small" danger icon={<DeleteOutlined />}>
                      Xóa
                    </Button>
                  </Tooltip>
                </Popconfirm>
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
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#0f172a', fontSize: 22, fontWeight: 700 }}>
            Đặt Lịch Xem &amp; Đăng Ký Thuê Phòng
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>
            Tiếp nhận yêu cầu xem phòng từ /xem-phong, quản lý hạn giữ cọc (mặc định 7 ngày, tự hủy mất cọc sau 3 ngày quá hạn) và chuyển sang lập hợp đồng
          </p>
        </div>
        <Space>
          <Button icon={<CalendarOutlined />} onClick={() => navigate('/xem-phong')}>
            Mở trang /xem-phong
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => void loadBookings(false)} loading={loading}>
            Làm mới
          </Button>
        </Space>
      </div>

      <Row gutter={[14, 14]} style={{ marginBottom: 14 }}>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ borderRadius: 12 }}>
            <Statistic title="Chờ xác nhận" value={counts.pending} valueStyle={{ color: '#ea580c', fontWeight: 700 }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ borderRadius: 12 }}>
            <Statistic title="Đã xác nhận lịch" value={counts.confirmed} valueStyle={{ color: '#2563eb', fontWeight: 700 }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ borderRadius: 12 }}>
            <Statistic
              title="Đang giữ cọc"
              value={counts.deposited}
              valueStyle={{ color: counts.overdueDeposits > 0 ? '#dc2626' : '#7c3aed', fontWeight: 700 }}
              suffix={
                counts.overdueDeposits > 0 ? (
                  <Tag color="red" style={{ marginLeft: 6, fontSize: 11 }}>
                    {counts.overdueDeposits} quá hạn
                  </Tag>
                ) : counts.expiringDeposits > 0 ? (
                  <Tag color="orange" style={{ marginLeft: 6, fontSize: 11 }}>
                    {counts.expiringDeposits} sắp hết hạn
                  </Tag>
                ) : undefined
              }
            />
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
              Đang giữ: <strong>{fmtVnd(counts.totalHoldingDeposit)}</strong>
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ borderRadius: 12 }}>
            <Statistic
              title="Đã lập HĐ / Đã hủy"
              value={`${counts.contracted} / ${counts.cancelled}`}
              valueStyle={{ color: '#475569', fontWeight: 700, fontSize: 22 }}
            />
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
              Mất cọc: <strong style={{ color: '#dc2626' }}>{fmtVnd(counts.totalForfeited)}</strong> • Hoàn:{' '}
              <strong style={{ color: '#059669' }}>{fmtVnd(counts.totalRefunded)}</strong>
            </div>
          </Card>
        </Col>
      </Row>

      {counts.overdueDeposits > 0 && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 14, borderRadius: 10 }}
          message={`Cảnh báo: Hiện có ${counts.overdueDeposits} phiếu đặt cọc đã quá hạn nhận phòng!`}
          description="Theo quy định, nếu quá hạn hơn 3 ngày mà không gia hạn cọc hoặc không lập hợp đồng, hệ thống sẽ tự động hủy đơn, đánh dấu mất cọc và mở lại phòng Trống."
          action={
            <Button size="small" danger onClick={() => setActiveTab(TrangThaiDangKy.DA_COC)}>
              Xem phiếu đặt cọc
            </Button>
          }
        />
      )}

      <Card style={{ borderRadius: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 12,
          }}
        >
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            style={{ marginBottom: 0 }}
            items={[
              { key: 'ACTIVE', label: `Đang xử lý (${counts.active})` },
              { key: TrangThaiDangKy.CHO_XAC_NHAN, label: `Chờ xác nhận (${counts.pending})` },
              { key: TrangThaiDangKy.DA_XAC_NHAN, label: `Đã xác nhận (${counts.confirmed})` },
              {
                key: TrangThaiDangKy.DA_COC,
                label: (
                  <span>
                    Đã đặt cọc ({counts.deposited})
                    {counts.overdueDeposits > 0 && (
                      <Tag color="red" style={{ marginLeft: 6, marginRight: 0, fontSize: 11 }}>
                        {counts.overdueDeposits} quá hạn
                      </Tag>
                    )}
                  </span>
                ),
              },
              { key: TrangThaiDangKy.DA_LAP_HOP_DONG, label: `Đã lập HĐ (${counts.contracted})` },
              { key: TrangThaiDangKy.DA_HUY, label: `Đã hủy (${counts.cancelled})` },
              { key: 'ALL', label: `Tất cả (${counts.all})` },
            ]}
          />
          <SearchSuggestInput
            placeholder="Tìm mã phòng, tên khách, SĐT..."
            value={searchText}
            onChange={setSearchText}
            suggestions={bookingSuggestions}
            style={{ width: 260 }}
          />
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredList}
          loading={loading}
          size="small"
          pagination={{
            defaultPageSize: 5,
            showSizeChanger: true,
            pageSizeOptions: ['5', '10', '20'],
            showTotal: (total) => `Tổng ${total} đơn`,
          }}
          scroll={{ x: 1080 }}
        />
      </Card>

      <DangKyDepositModal
        depositItem={depositItem}
        form={depositForm}
        loading={actionLoading}
        onCancel={() => setDepositItem(null)}
        onFinish={handleSaveDeposit}
      />

      <DangKyExtendModal
        extendItem={extendItem}
        form={extendForm}
        loading={actionLoading}
        onCancel={() => setExtendItem(null)}
        onFinish={handleSaveExtend}
      />

      <DangKyCancelModal
        cancelItem={cancelItem}
        form={cancelForm}
        loading={actionLoading}
        onCancel={() => setCancelItem(null)}
        onFinish={handleSaveCancel}
      />
    </div>
  );
};
