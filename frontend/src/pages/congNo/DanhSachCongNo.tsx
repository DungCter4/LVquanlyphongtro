import React, { useState } from 'react';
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
  SearchOutlined,
  DollarOutlined,
  WarningOutlined,
  BellOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { HoaDonItem } from '../../api/mockData';
import { VaiTro } from '../../types';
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

  // Modal gửi thông báo nhắc nợ
  const [reminderModal, setReminderModal] = useState<HoaDonItem | null>(null);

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

  // Lọc chỉ những phòng còn nợ tiền
  const filteredData = invoices.filter((inv) => {
    const matchSearch =
      inv.maPhong.toLowerCase().includes(searchText.toLowerCase()) ||
      inv.tenNguoiThue.toLowerCase().includes(searchText.toLowerCase()) ||
      inv.maHoaDon.toLowerCase().includes(searchText.toLowerCase());
    const matchDebt = filterDebtOnly ? inv.conLai > 0 : true;
    return matchSearch && matchDebt;
  });

  // Tổng số tiền nợ
  const totalDebt = invoices.reduce((sum, inv) => sum + inv.conLai, 0);
  const debtRoomsCount = invoices.filter((inv) => inv.conLai > 0).length;

  const handleSendReminder = (inv: HoaDonItem) => {
    message.success(
      `Đã gửi tin nhắn nhắc nợ tới ${inv.tenNguoiThue} (${inv.sdtNguoiThue}) thành công!`
    );
    setReminderModal(null);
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
              onClick={() => setReminderModal(record)}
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
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm theo mã phòng, tên khách thuê..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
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
            icon={<BellOutlined />}
            onClick={() => reminderModal && handleSendReminder(reminderModal)}
            style={{ background: '#d97706', borderColor: '#d97706' }}
          >
            Gửi nhắc nợ ngay
          </Button>,
        ]}
      >
        {reminderModal && (
          <div style={{ lineHeight: 1.8 }}>
            <p><strong>Khách thuê:</strong> {reminderModal.tenNguoiThue} ({reminderModal.sdtNguoiThue})</p>
            <p><strong>Kỳ hóa đơn:</strong> Tháng {reminderModal.thang}/{reminderModal.nam}</p>
            <p>
              <strong>Số tiền nợ:</strong>{' '}
              <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 16 }}>
                {new Intl.NumberFormat('vi-VN').format(reminderModal.conLai)} đ
              </span>
            </p>
            <p><strong>Hạn thanh toán:</strong> {formatDateVN(reminderModal.hanThanhToan)}</p>

            <div
              style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                padding: '12px 14px',
                borderRadius: 8,
                marginTop: 12,
                fontSize: 13,
                color: '#92400e',
              }}
            >
              <strong>Nội dung tin nhắn mẫu gửi khách:</strong>
              <div style={{ marginTop: 4 }}>
                "Kính gửi {reminderModal.tenNguoiThue} (Phòng {reminderModal.maPhong}), tiền phòng và điện nước tháng {reminderModal.thang}/{reminderModal.nam} hiện còn nợ {new Intl.NumberFormat('vi-VN').format(reminderModal.conLai)}đ. Hạn thanh toán đến ngày {formatDateVN(reminderModal.hanThanhToan)}. Xin quý khách thanh toán sớm để đảm bảo dịch vụ không bị gián đoạn. Trân trọng!"
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
