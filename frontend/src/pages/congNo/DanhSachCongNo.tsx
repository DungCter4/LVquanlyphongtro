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
  Row,
  Col,
  Statistic,
  message,
  Modal,
  Alert,
} from 'antd';
import {
  DollarOutlined,
  WarningOutlined,
  BellOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { HoaDonItem } from '../../api/mockData';
import { hoaDonApi } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { TrangThaiHoaDon, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useNavigate } from 'react-router-dom';
import { formatDateVN } from '../../utils/formatDate';

export const DanhSachCongNo: React.FC = () => {
  const { role } = useAuth();
  const navigate = useNavigate();
  const { hoaDonList: invoices } = useData();
  const [searchText, setSearchText] = useState('');
  const [filterDebtOnly, setFilterDebtOnly] = useState<boolean>(true);

  // Modal gửi thông báo nhắc nợ (gửi thật lên Chuông Web + Gmail)
  const [reminderModal, setReminderModal] = useState<HoaDonItem | null>(null);
  const [reminderText, setReminderText] = useState('');
  const [sendingReminder, setSendingReminder] = useState(false);

  // Chỉ tính các hóa đơn hợp lệ (loại trừ DA_HUY)
  const validInvoices = useMemo(
    () => invoices.filter((inv) => inv.trangThai !== TrangThaiHoaDon.DA_HUY),
    [invoices]
  );

  const debtSuggestions = useMemo(
    () =>
      (filterDebtOnly ? validInvoices.filter((i) => i.conLai > 0) : validInvoices).map((inv) => ({
        value: inv.tenNguoiThue || inv.maPhong,
        label: `${inv.tenNguoiThue} — ${inv.maHoaDon}`,
        subLabel: `Phòng ${inv.maPhong} • Kỳ ${inv.thang}/${inv.nam}`,
        tag: inv.maPhong,
        searchText: `${inv.maHoaDon} ${inv.maPhong} T${inv.thang}/${inv.nam}`,
      })),
    [validInvoices, filterDebtOnly]
  );

  if (role === VaiTro.NGUOI_THUE) {
    return (
      <Card style={{ borderRadius: 12, textAlign: 'center', padding: '40px 20px' }}>
        <Alert
          type="warning"
          showIcon
          message="Giới Hạn Phân Quyền (RBAC)"
          description="Trang theo dõi danh sách công nợ toàn tòa nhà chỉ dành cho Chủ trọ và Nhân viên. Bạn có thể tra cứu hóa đơn và công nợ phòng mình tại trang Hóa đơn."
          style={{ maxWidth: 600, margin: '0 auto 20px auto', textAlign: 'left' }}
        />
        <Button type="primary" onClick={() => navigate('/hoa-don')}>
          Xem hóa đơn phòng của bạn
        </Button>
      </Card>
    );
  }

  // Lọc chỉ những hóa đơn hợp lệ còn nợ tiền
  const filteredData = validInvoices.filter((inv) => {
    const matchSearch = matchesSearch(searchText, inv.maPhong, inv.tenNguoiThue, inv.maHoaDon);
    const matchDebt = filterDebtOnly ? inv.conLai > 0 : true;
    return matchSearch && matchDebt;
  });

  // Tổng số tiền nợ (chỉ tính hóa đơn hợp lệ, không tính DA_HUY)
  const totalDebt = validInvoices.reduce((sum, inv) => sum + inv.conLai, 0);
  const debtRoomsCount = validInvoices.filter((inv) => inv.conLai > 0).length;

  const openReminderModal = (inv: HoaDonItem) => {
    const amountFmt = new Intl.NumberFormat('vi-VN').format(inv.conLai);
    const dueFmt = formatDateVN(inv.hanThanhToan);
    setReminderText(
      `Kính gửi ${inv.tenNguoiThue} (Phòng ${inv.maPhong}),\nHóa đơn kỳ tháng ${inv.thang}/${inv.nam} (${inv.maHoaDon}) hiện còn nợ ${amountFmt} đ.\nHạn thanh toán đến ngày ${dueFmt}. Xin quý khách thanh toán sớm qua cổng VNPay hoặc chuyển khoản VietQR trong mục Hóa đơn để đảm bảo dịch vụ không bị gián đoạn. Trân trọng!`
    );
    setReminderModal(inv);
  };

  const handleSendReminder = async (inv: HoaDonItem) => {
    try {
      setSendingReminder(true);
      const res = await hoaDonApi.nhacNo(inv.id, reminderText);
      message.success(res.message || `Đã gửi nhắc nợ tới ${inv.tenNguoiThue}!`);
      setReminderModal(null);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể gửi thông báo nhắc nợ!'));
    } finally {
      setSendingReminder(false);
    }
  };

  const columns = [
    {
      title: 'Mã phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (text: string) => <Tag color="blue" style={{ fontWeight: 700, fontSize: 13 }}>{text}</Tag>,
    },
    {
      title: 'Khu nhà',
      dataIndex: 'tenKhu',
      key: 'tenKhu',
    },
    {
      title: 'Khách thuê đại diện',
      key: 'khachThue',
      render: (_: any, r: HoaDonItem) => (
        <div>
          <strong style={{ color: '#0f172a' }}>{r.tenNguoiThue}</strong>
          <div style={{ fontSize: 12, color: '#64748b' }}>{r.sdtNguoiThue}</div>
        </div>
      ),
    },
    {
      title: 'Kỳ nợ',
      key: 'kyNo',
      render: (_: any, r: HoaDonItem) => `Tháng ${r.thang}/${r.nam}`,
    },
    {
      title: 'Tổng tiền phát sinh',
      dataIndex: 'tongTien',
      key: 'tongTien',
      render: (v: number) => `${new Intl.NumberFormat('vi-VN').format(v)} đ`,
    },
    {
      title: 'Đã thanh toán',
      dataIndex: 'daThanhToan',
      key: 'daThanhToan',
      render: (v: number) => (
        <span style={{ color: '#16a34a', fontWeight: 600 }}>
          {new Intl.NumberFormat('vi-VN').format(v)} đ
        </span>
      ),
    },
    {
      title: 'Số tiền còn nợ',
      dataIndex: 'conLai',
      key: 'conLai',
      render: (v: number) =>
        v > 0 ? (
          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 15 }}>
            {new Intl.NumberFormat('vi-VN').format(v)} đ
          </span>
        ) : (
          <Tag color="success">Hết nợ (0 đ)</Tag>
        ),
    },
    {
      title: 'Hạn thanh toán',
      dataIndex: 'hanThanhToan',
      key: 'hanThanhToan',
      render: (d: string, r: HoaDonItem) => (
        <span style={{ color: r.conLai > 0 ? '#b91c1c' : '#334155', whiteSpace: 'nowrap' }}>
          {formatDateVN(d)}
        </span>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: HoaDonItem) => (
        <Space>
          {record.conLai > 0 ? (
            <Button
              size="small"
              icon={<BellOutlined />}
              onClick={() => openReminderModal(record)}
              style={{ color: '#d97706', borderColor: '#fcd34d' }}
            >
              Nhắc nợ
            </Button>
          ) : (
            <Tag color="green">Đã tất toán</Tag>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Theo Dõi & Quản Lý Công Nợ Tiền Phòng</h2>
        <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
          Thống kê các khoản nợ tiền phòng, tiền điện nước chưa thu và gửi thông báo đôn đốc thu hồi nợ
        </p>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} md={12}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
              border: '1px solid #fecaca',
            }}
          >
            <Statistic
              title={<span style={{ color: '#991b1b', fontWeight: 600 }}>TỔNG CÔNG NỢ TOÀN KHU TRỌ</span>}
              value={totalDebt}
              formatter={(v) => `${new Intl.NumberFormat('vi-VN').format(Number(v))} đ`}
              valueStyle={{ color: '#b91c1c', fontWeight: 700 }}
              prefix={<WarningOutlined />}
            />
            <div style={{ marginTop: 8, color: '#dc2626', fontSize: 13 }}>
              Cần thu hồi sớm để đảm bảo dòng tiền vận hành khu trọ
            </div>
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
              border: '1px solid #bfdbfe',
            }}
          >
            <Statistic
              title={<span style={{ color: '#1e40af', fontWeight: 600 }}>SỐ PHÒNG ĐANG CÒN NỢ TIỀN</span>}
              value={debtRoomsCount}
              suffix="phòng"
              valueStyle={{ color: '#1d4ed8', fontWeight: 700 }}
              prefix={<DollarOutlined />}
            />
            <div style={{ marginTop: 8, color: '#2563eb', fontSize: 13 }}>
              Gồm phòng chưa thanh toán và phòng mới trả một phần
            </div>
          </Card>
        </Col>
      </Row>

      <Card style={{ marginBottom: 20, borderRadius: 12 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <SearchSuggestInput
              placeholder="Tìm theo mã phòng, mã hóa đơn, tên khách thuê..."
              value={searchText}
              onChange={setSearchText}
              suggestions={debtSuggestions}
            />
          </Col>
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={filterDebtOnly ? 'DEBT' : 'ALL'}
              onChange={(val) => setFilterDebtOnly(val === 'DEBT')}
              options={[
                { value: 'DEBT', label: 'Chỉ hiện các phòng đang nợ tiền (> 0 đ)' },
                { value: 'ALL', label: 'Hiện tất cả các phòng (Kể cả đã trả hết)' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Table columns={columns} dataSource={filteredData} rowKey="id" pagination={{ pageSize: 8 }} />
      </Card>

      {/* Modal Nhắc nợ */}
      <Modal
        title={`Gửi Thông Báo Nhắc Nợ: Phòng ${reminderModal?.maPhong}`}
        open={!!reminderModal}
        onCancel={() => setReminderModal(null)}
        footer={[
          <Button key="cancel" onClick={() => setReminderModal(null)}>
            Hủy
          </Button>,
          <Button
            key="send"
            type="primary"
            loading={sendingReminder}
            icon={<BellOutlined />}
            onClick={() => reminderModal && handleSendReminder(reminderModal)}
            style={{ background: '#d97706', borderColor: '#d97706' }}
          >
            Gửi nhắc nợ (Chuông + Gmail)
          </Button>,
        ]}
      >
        {reminderModal && (
          <div style={{ lineHeight: 1.8 }}>
            <p><strong>Khách thuê:</strong> {reminderModal.tenNguoiThue} ({reminderModal.sdtNguoiThue})</p>
            <p><strong>Kỳ hóa đơn:</strong> Tháng {reminderModal.thang}/{reminderModal.nam} ({reminderModal.maHoaDon})</p>
            <p>
              <strong>Số tiền nợ:</strong>{' '}
              <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 16 }}>
                {new Intl.NumberFormat('vi-VN').format(reminderModal.conLai)} đ
              </span>
            </p>
            <p><strong>Hạn thanh toán:</strong> {formatDateVN(reminderModal.hanThanhToan)}</p>

            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 600, marginBottom: 6, color: '#92400e', fontSize: 13 }}>
                Nội dung nhắc nợ (gửi đồng thời lên Chuông Web &amp; Gmail khách thuê):
              </div>
              <Input.TextArea
                rows={4}
                value={reminderText}
                onChange={(e) => setReminderText(e.target.value)}
                placeholder="Nhập lời nhắn nhắc đóng tiền..."
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
