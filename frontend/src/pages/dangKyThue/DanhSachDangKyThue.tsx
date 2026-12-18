import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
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
  CloseCircleOutlined,
  DeleteOutlined,
  DollarOutlined,
  FileTextOutlined,
  PhoneOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { dangKyThueApi, DangKyThueItem } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { TrangThaiDangKy, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateTimeVN, formatDateVN } from '../../utils/formatDate';

const fmtVnd = (n?: number | null) => `${new Intl.NumberFormat('vi-VN').format(Number(n || 0))} đ`;

export const DanhSachDangKyThue: React.FC = () => {
  const { role } = useAuth();
  const { refreshAllData, realtimeVersion, lastRealtimeEvent } = useData();
  const navigate = useNavigate();

  const [list, setList] = useState<DangKyThueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('ACTIVE');
  const [searchText, setSearchText] = useState('');

  const [depositItem, setDepositItem] = useState<DangKyThueItem | null>(null);
  const [cancelItem, setCancelItem] = useState<DangKyThueItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [depositForm] = Form.useForm();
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
    const deposited = list.filter((d) => d.trangThai === TrangThaiDangKy.DA_COC).length;
    const contracted = list.filter((d) => d.trangThai === TrangThaiDangKy.DA_LAP_HOP_DONG).length;
    const cancelled = list.filter((d) => d.trangThai === TrangThaiDangKy.DA_HUY).length;
    return {
      all: list.length,
      active: pending + confirmed + deposited,
      pending,
      confirmed,
      deposited,
      contracted,
      cancelled,
      doneOrCancelled: contracted + cancelled,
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
        item.ghiChu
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
    depositForm.setFieldsValue({
      tienCoc: item.tienCoc > 0 ? item.tienCoc : Math.round((item.giaThue || 3000000) * 0.5),
      ghiChu: item.ghiChu || '',
    });
    setDepositItem(item);
  };

  const handleSaveDeposit = async (values: { tienCoc: number; ghiChu?: string }) => {
    if (!depositItem) return;
    try {
      setActionLoading(true);
      await dangKyThueApi.updateStatus(depositItem.id, {
        trangThai: TrangThaiDangKy.DA_COC,
        tienCoc: values.tienCoc,
        ghiChu: values.ghiChu,
      });
      message.success(`Đã giữ chỗ phòng ${depositItem.maPhong} (Đã đặt cọc)!`);
      setDepositItem(null);
      await Promise.all([loadBookings(), refreshAllData()]);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể cập nhật đặt cọc giữ phòng!'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenCancelModal = (item: DangKyThueItem) => {
    cancelForm.resetFields();
    setCancelItem(item);
  };

  const handleSaveCancel = async (values: { lyDoHuy: string }) => {
    if (!cancelItem) return;
    try {
      setActionLoading(true);
      await dangKyThueApi.updateStatus(cancelItem.id, {
        trangThai: TrangThaiDangKy.DA_HUY,
        lyDoHuy: values.lyDoHuy,
      });
      message.success(`Đã hủy đơn đăng ký phòng ${cancelItem.maPhong}!`);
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
      message.success('Đã xóa đơn đăng ký đã hủy!');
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

  const getStatusTag = (st: TrangThaiDangKy) => {
    switch (st) {
      case TrangThaiDangKy.CHO_XAC_NHAN:
        return <Tag color="orange">Chờ xác nhận</Tag>;
      case TrangThaiDangKy.DA_XAC_NHAN:
        return <Tag color="blue">Đã xác nhận lịch</Tag>;
      case TrangThaiDangKy.DA_COC:
        return <Tag color="purple">Đã cọc giữ phòng</Tag>;
      case TrangThaiDangKy.DA_LAP_HOP_DONG:
        return <Tag color="success">Đã lập hợp đồng</Tag>;
      case TrangThaiDangKy.DA_HUY:
        return <Tag color="default">Đã hủy</Tag>;
      default:
        return <Tag>{st}</Tag>;
    }
  };

  const columns: ColumnsType<DangKyThueItem> = [
    {
      title: 'Phòng đăng ký',
      key: 'phong',
      width: 170,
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
      width: 230,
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
      title: 'Lịch xem / Nhận phòng',
      key: 'ngay',
      width: 185,
      render: (_, rec) => (
        <div style={{ fontSize: 13 }}>
          <div>
            Dự kiến: <strong>{rec.ngayDuKienNhan ? formatDateVN(rec.ngayDuKienNhan) : 'Linh hoạt'}</strong>
          </div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            Gửi lúc: {rec.createdAt ? formatDateTimeVN(rec.createdAt) : formatDateVN(rec.ngayDangKy)}
          </div>
        </div>
      ),
    },
    {
      title: 'Tiền cọc giữ chỗ',
      dataIndex: 'tienCoc',
      key: 'tienCoc',
      width: 135,
      render: (v: number) =>
        v > 0 ? <strong style={{ color: '#7c3aed' }}>{fmtVnd(v)}</strong> : <span style={{ color: '#94a3b8' }}>Chưa cọc</span>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 145,
      render: (st: TrangThaiDangKy) => getStatusTag(st),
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
      width: 245,
      render: (_, rec) => (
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
              <Tooltip title="Nhận tiền cọc giữ phòng (chuyển phòng sang Đã đặt cọc)">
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
          {isManagerOrAdmin &&
            (rec.trangThai === TrangThaiDangKy.DA_XAC_NHAN ||
              rec.trangThai === TrangThaiDangKy.DA_COC) && (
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
          {isStaffOrHigher &&
            rec.trangThai !== TrangThaiDangKy.DA_LAP_HOP_DONG &&
            rec.trangThai !== TrangThaiDangKy.DA_HUY && (
              <Button
                size="small"
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => handleOpenCancelModal(rec)}
              >
                Hủy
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
      ),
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
            Tiếp nhận yêu cầu xem phòng từ trang công khai /xem-phong, xác nhận lịch hẹn, giữ cọc và chuyển sang lập hợp đồng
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

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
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
            <Statistic title="Đã cọc giữ phòng" value={counts.deposited} valueStyle={{ color: '#7c3aed', fontWeight: 700 }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ borderRadius: 12 }}>
            <Statistic title="Đã lập HĐ / Hủy" value={counts.doneOrCancelled} valueStyle={{ color: '#475569', fontWeight: 700 }} />
          </Card>
        </Col>
      </Row>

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
              { key: TrangThaiDangKy.DA_COC, label: `Đã đặt cọc (${counts.deposited})` },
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
          scroll={{ x: 960 }}
        />
      </Card>

      {/* Modal Đặt cọc giữ phòng */}
      <Modal
        open={!!depositItem}
        onCancel={() => setDepositItem(null)}
        footer={null}
        destroyOnClose
        title={`Nhận Tiền Cọc Giữ Phòng ${depositItem?.maPhong}`}
      >
        <Form form={depositForm} layout="vertical" onFinish={handleSaveDeposit}>
          <Form.Item
            label="Số tiền cọc giữ chỗ (VNĐ)"
            name="tienCoc"
            rules={[{ required: true, message: 'Vui lòng nhập số tiền cọc!' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              step={100000}
              formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            />
          </Form.Item>
          <Form.Item label="Ghi chú giữ phòng" name="ghiChu">
            <Input.TextArea rows={2} placeholder="VD: Khách chuyển cọc giữ phòng đến hết cuối tuần..." />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setDepositItem(null)}>Đóng</Button>
              <Button type="primary" htmlType="submit" loading={actionLoading}>
                Xác nhận đặt cọc &amp; Giữ phòng
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* Modal Hủy / Từ chối đơn */}
      <Modal
        open={!!cancelItem}
        onCancel={() => setCancelItem(null)}
        footer={null}
        destroyOnClose
        title={`Hủy Đơn Đăng Ký Phòng ${cancelItem?.maPhong}`}
      >
        <Form form={cancelForm} layout="vertical" onFinish={handleSaveCancel}>
          <Form.Item
            label="Lý do hủy / từ chối"
            name="lyDoHuy"
            rules={[{ required: true, message: 'Vui lòng nhập lý do hủy để thông báo cho khách!' }]}
          >
            <Input.TextArea rows={3} placeholder="VD: Khách đổi lịch, hoặc phòng đã được chốt cho khách khác..." />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setCancelItem(null)}>Đóng</Button>
              <Button danger type="primary" htmlType="submit" loading={actionLoading}>
                Xác nhận hủy đơn
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
