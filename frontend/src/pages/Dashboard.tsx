import React from 'react';
import { Row, Col, Card, Statistic, Tag, Button } from 'antd';
import {
  HomeOutlined,
  ToolOutlined,
  DollarOutlined,
  ArrowRightOutlined,
  ThunderboltOutlined,
  QrcodeOutlined,
  FileTextOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { TrangThaiPhong, VaiTro } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { formatDateVN } from '../utils/formatDate';
import { AdminFinancialDashboard } from '../components/AdminFinancialDashboard';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const {
    phongList,
    hopDongList,
    hoaDonList,
    yeuCauList,
    dashboardStats,
  } = useData();

  const isTenant = role === VaiTro.NGUOI_THUE;
  const isStaff = role === VaiTro.NHAN_VIEN;

  // Thống kê chung phòng từ Backend (/api/dashboard/thong-ke) + Global Store (cho Tenant & Staff)
  const totalRooms = dashboardStats?.tongSoPhong ?? phongList.length;
  const occupiedRooms = dashboardStats?.phongDangThue ?? phongList.filter((p) => p.trangThai === TrangThaiPhong.DANG_THUE).length;
  const vacantRooms = dashboardStats?.phongTrong ?? phongList.filter((p) => p.trangThai === TrangThaiPhong.TRONG).length;
  const occupancyRate = dashboardStats?.tyLeLapDay ?? (totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0);

  const unpaidInvoicesCount = dashboardStats?.soHoaDonChuaThanhToan ?? hoaDonList.filter((h) => h.conLai > 0).length;
  const pendingRepairsCount =
    dashboardStats?.soYeuCauSuaChuaChuaXong ??
    yeuCauList.filter((r) => r.trangThai !== 'DA_SUA' && r.trangThai !== 'DA_DONG').length;

  // =========================================================================
  // GIAO DIỆN 1: DÀNH CHO KHÁCH THUÊ (TENANT PORTAL DASHBOARD)
  // =========================================================================
  if (isTenant) {
    const tenantHasRoom = Boolean(user?.phongId || user?.maPhong);
    const tenantRoom = tenantHasRoom
      ? phongList.find((p) => (user?.phongId != null && p.id === user.phongId) || p.maPhong === user?.maPhong)
      : undefined;
    const tenantInvoice = tenantHasRoom
      ? hoaDonList.find((h) => (user?.phongId != null && h.phongId === user.phongId) || h.maPhong === user?.maPhong)
      : undefined;
    const tenantContract = tenantHasRoom
      ? hopDongList.find((h) => (user?.phongId != null && h.phongId === user.phongId) || h.maPhong === user?.maPhong)
      : undefined;
    const tenantRequests = tenantHasRoom
      ? yeuCauList.filter((r) => (user?.phongId != null && r.phongId === user.phongId) || r.maPhong === user?.maPhong)
      : [];

    if (!tenantHasRoom) {
      return (
        <div>
          <div
            style={{
              background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
              borderRadius: 16,
              padding: '28px 32px',
              color: '#fff',
              marginBottom: 24,
              boxShadow: '0 4px 12px rgba(37,99,235,0.2)',
            }}
          >
            <Row align="middle" justify="space-between" gutter={[16, 16]}>
              <Col xs={24} md={16}>
                <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.85 }}>
                  CỔNG THÔNG TIN KHÁCH THUÊ TRỌ
                </div>
                <h2 style={{ margin: '6px 0 8px 0', color: '#fff', fontSize: 24 }}>
                  Xin chào, {user?.hoTen || 'Khách thuê'}!
                </h2>
                <p style={{ margin: 0, opacity: 0.92, fontSize: 14 }}>
                  Tài khoản của bạn hiện <strong>chưa thuê phòng nào</strong>. Bạn có thể xem hình ảnh thực tế, giá thuê và nội thất các phòng đang trống để chọn phòng phù hợp!
                </p>
              </Col>
              <Col xs={24} md={8} style={{ textAlign: 'right' }}>
                <Button
                  size="large"
                  type="default"
                  icon={<HomeOutlined style={{ color: '#1d4ed8' }} />}
                  onClick={() => navigate('/xem-phong')}
                  style={{ fontWeight: 700, borderRadius: 10, height: 46 }}
                >
                  Xem phòng đang trống ({vacantRooms})
                </Button>
              </Col>
            </Row>
          </div>

          <Card style={{ borderRadius: 14, textAlign: 'center', padding: '32px 20px' }}>
            <HomeOutlined style={{ fontSize: 42, color: '#94a3b8', marginBottom: 12 }} />
            <h3 style={{ margin: '0 0 8px 0', color: '#0f172a' }}>Phòng của bạn đang trống</h3>
            <p style={{ color: '#64748b', maxWidth: 480, margin: '0 auto 20px auto' }}>
              Khi bạn ký hợp đồng thuê phòng với Chủ trọ, thông tin phòng ở, hợp đồng, chỉ số điện nước và hóa đơn hàng tháng sẽ tự động hiển thị tại đây.
            </p>
            <Button
              type="primary"
              size="large"
              icon={<ArrowRightOutlined />}
              onClick={() => navigate('/xem-phong')}
              style={{ borderRadius: 10, fontWeight: 600 }}
            >
              Khám phá danh sách phòng trọ ngay
            </Button>
          </Card>
        </div>
      );
    }

    return (
      <div>
        {/* Banner Chào Mừng Cư Dân */}
        <div
          style={{
            background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
            borderRadius: 16,
            padding: '24px 28px',
            color: '#fff',
            marginBottom: 24,
            boxShadow: '0 4px 12px rgba(37,99,235,0.2)',
          }}
        >
          <Row align="middle" justify="space-between">
            <Col xs={24} md={16}>
              <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.85 }}>
                CỔNG THÔNG TIN KHÁCH THUÊ TRỌ
              </div>
              <h2 style={{ margin: '6px 0 8px 0', color: '#fff', fontSize: 24 }}>
                Xin chào, {user?.hoTen || 'Lê Hoàng Nam'}!
              </h2>
              <p style={{ margin: 0, opacity: 0.9, fontSize: 14 }}>
                Bạn đang thuê <strong>Phòng {tenantRoom?.maPhong}</strong> ({tenantRoom?.tenKhu} • Tầng {tenantRoom?.tang} • {tenantRoom?.dienTich} m²)
                {user?.laNguoiDaiDien === true && (
                  <Tag color="gold" style={{ marginLeft: 8, fontWeight: 600 }}>Người đại diện</Tag>
                )}
                {user?.laNguoiDaiDien === false && (
                  <Tag color="cyan" style={{ marginLeft: 8, fontWeight: 600 }}>Ở chung</Tag>
                )}
              </p>
            </Col>
            <Col xs={24} md={8} style={{ textAlign: 'right', marginTop: 12 }}>
              <Button
                size="large"
                type="default"
                icon={<QrcodeOutlined style={{ color: '#1d4ed8' }} />}
                onClick={() => navigate('/hoa-don')}
                style={{ fontWeight: 700, borderRadius: 10, height: 46 }}
              >
                Thanh Toán Hóa Đơn QR
              </Button>
            </Col>
          </Row>
        </div>

        {/* 4 Cards Thông Tin Cá Nhân Hóa Của Khách Thuê */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          {/* Card 1: Hóa đơn tháng hiện tại */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              bordered={false}
              style={{
                borderRadius: 12,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                borderTop: (tenantInvoice?.conLai ?? 0) > 0 ? '4px solid #ef4444' : '4px solid #10b981',
                height: '100%',
              }}
            >
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>HÓA ĐƠN KỲ NÀY</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: (tenantInvoice?.conLai ?? 0) > 0 ? '#ef4444' : '#10b981', marginTop: 8 }}>
                {tenantInvoice ? `${new Intl.NumberFormat('vi-VN').format(tenantInvoice.conLai)} đ` : '0 đ'}
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                {(tenantInvoice?.conLai ?? 0) === 0 ? (
                  <Tag color="success">Đã thanh toán đầy đủ</Tag>
                ) : (
                  <Tag color="error">
                    Hạn chót: {tenantInvoice?.hanThanhToan ? formatDateVN(tenantInvoice.hanThanhToan) : 'Ngày 05 hàng tháng'}
                  </Tag>
                )}
              </div>
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/hoa-don')}
                style={{ padding: 0, marginTop: 12, fontWeight: 600 }}
              >
                Xem chi tiết hóa đơn →
              </Button>
            </Card>
          </Col>

          {/* Card 2: Tiền cọc & Hợp đồng */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              bordered={false}
              style={{
                borderRadius: 12,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                borderTop: '4px solid #3b82f6',
                height: '100%',
              }}
            >
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>TIỀN CỌC GIỮ CHỖ</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#059669', marginTop: 8 }}>
                {tenantContract ? `${new Intl.NumberFormat('vi-VN').format(tenantContract.tienCoc)} đ` : '0 đ'}
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                Hết hạn: <strong>{tenantContract?.ngayKetThuc ? formatDateVN(tenantContract.ngayKetThuc) : 'Chưa có'}</strong>
              </div>
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/hop-dong')}
                style={{ padding: 0, marginTop: 12, fontWeight: 600 }}
              >
                Xem hợp đồng thuê →
              </Button>
            </Card>
          </Col>

          {/* Card 3: Yêu cầu sửa chữa */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              bordered={false}
              style={{
                borderRadius: 12,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                borderTop: '4px solid #f97316',
                height: '100%',
              }}
            >
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>SỰ CỐ ĐÃ BÁO</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#f97316', marginTop: 8 }}>
                {tenantRequests.length} yêu cầu
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                {tenantRequests.length > 0 ? (
                  <Tag color="processing">1 việc đang kỹ thuật xử lý</Tag>
                ) : (
                  <Tag color="success">Không có sự cố</Tag>
                )}
              </div>
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/sua-chua')}
                style={{ padding: 0, marginTop: 12, fontWeight: 600 }}
              >
                Gửi báo hỏng mới →
              </Button>
            </Card>
          </Col>

          {/* Card 4: Giá điện nước đang áp dụng */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              bordered={false}
              style={{
                borderRadius: 12,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                borderTop: '4px solid #8b5cf6',
                height: '100%',
              }}
            >
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>ĐƠN GIÁ ĐIỆN NƯỚC</div>
              <div style={{ marginTop: 8, fontSize: 14 }}>
                ⚡ Điện: <strong>3.500 đ / kWh</strong>
              </div>
              <div style={{ marginTop: 4, fontSize: 14 }}>
                💧 Nước: <strong>20.000 đ / m³</strong>
              </div>
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/dien-nuoc')}
                style={{ padding: 0, marginTop: 12, fontWeight: 600 }}
              >
                Xem lịch sử chỉ số →
              </Button>
            </Card>
          </Col>
        </Row>

        {/* Lối tắt dịch vụ tiện ích */}
        <Card title="Tiện Ích & Dịch Vụ Cư Dân Nhanh" style={{ borderRadius: 12 }}>
          <Row gutter={[16, 16]}>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<QrcodeOutlined style={{ color: '#2563eb' }} />}
                onClick={() => navigate('/hoa-don')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Đóng tiền phòng
              </Button>
            </Col>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<ToolOutlined style={{ color: '#ea580c' }} />}
                onClick={() => navigate('/sua-chua')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Báo hỏng thiết bị
              </Button>
            </Col>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<FileTextOutlined style={{ color: '#059669' }} />}
                onClick={() => navigate('/hop-dong')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Xem hợp đồng
              </Button>
            </Col>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<HomeOutlined style={{ color: '#7c3aed' }} />}
                onClick={() => navigate('/phong')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Thông tin phòng
              </Button>
            </Col>
          </Row>
        </Card>
      </div>
    );
  }

  // =========================================================================
  // GIAO DIỆN 2: DÀNH CHO NHÂN VIÊN VẬN HÀNH (STAFF DASHBOARD)
  // =========================================================================
  if (isStaff) {
    return (
      <div>
        {/* Banner Nhân Viên */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 100%)',
            borderRadius: 16,
            padding: '24px 28px',
            color: '#fff',
            marginBottom: 24,
            boxShadow: '0 4px 12px rgba(13,148,136,0.2)',
          }}
        >
          <Row align="middle" justify="space-between">
            <Col xs={24} md={18}>
              <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.85 }}>
                BẢNG VẬN HÀNH CÔNG VIỆC NHÂN VIÊN
              </div>
              <h2 style={{ margin: '6px 0 8px 0', color: '#fff', fontSize: 24 }}>
                Xin chào, {user?.hoTen || 'Trần Văn Thu'}!
              </h2>
              <p style={{ margin: 0, opacity: 0.9, fontSize: 14 }}>
                Tập trung thực hiện 3 nhiệm vụ chính: <strong>Ghi số điện nước định kỳ</strong>, <strong>Thu tiền hóa đơn</strong> và <strong>Kiểm tra xử lý sự cố thiết bị</strong>.
              </p>
            </Col>
          </Row>
        </div>

        {/* 4 Cards Nhiệm vụ vận hành */}
        <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <Statistic
                title="Phòng cần ghi điện nước"
                value={occupiedRooms}
                prefix={<ThunderboltOutlined style={{ color: '#d97706', marginRight: 8 }} />}
                suffix="phòng"
              />
              <div style={{ marginTop: 8, fontSize: 13, color: '#64748b' }}>
                Hạn chốt: Ngày 30 hàng tháng
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <Statistic
                title="Hóa đơn chờ thu tiền"
                value={unpaidInvoicesCount}
                valueStyle={{ color: '#2563eb' }}
                prefix={<DollarOutlined style={{ color: '#2563eb', marginRight: 8 }} />}
                suffix="hóa đơn"
              />
              <div style={{ marginTop: 8, fontSize: 13, color: '#64748b' }}>
                Cần thu tiền mặt hoặc xác nhận CK
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <Statistic
                title="Sự cố kỹ thuật cần sửa"
                value={pendingRepairsCount}
                valueStyle={{ color: '#f97316' }}
                prefix={<ToolOutlined style={{ color: '#f97316', marginRight: 8 }} />}
                suffix="yêu cầu"
              />
              <div style={{ marginTop: 8, fontSize: 13, color: '#64748b' }}>
                Đang xử lý & chờ mua linh kiện
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <Statistic
                title="Phòng đang có khách ở"
                value={occupiedRooms}
                valueStyle={{ color: '#10b981' }}
                prefix={<HomeOutlined style={{ color: '#10b981', marginRight: 8 }} />}
                suffix={`/ ${totalRooms} phòng`}
              />
              <div style={{ marginTop: 8, fontSize: 13, color: '#64748b' }}>
                Tỷ lệ lấp đầy: <strong>{occupancyRate}%</strong>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Lối tắt thao tác cho nhân viên */}
        <Card style={{ borderRadius: 12, marginBottom: 24 }} title="Thao Tác Nghiệp Vụ Vận Hành">
          <Row gutter={[16, 16]}>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<ThunderboltOutlined style={{ color: '#d97706' }} />}
                onClick={() => navigate('/dien-nuoc')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Ghi số điện nước
              </Button>
            </Col>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<DollarOutlined style={{ color: '#059669' }} />}
                onClick={() => navigate('/hoa-don')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Thu tiền & In phiếu
              </Button>
            </Col>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<ToolOutlined style={{ color: '#dc2626' }} />}
                onClick={() => navigate('/sua-chua')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Xử lý sự cố kỹ thuật
              </Button>
            </Col>
            <Col xs={12} sm={6}>
              <Button
                block
                size="large"
                icon={<UserOutlined style={{ color: '#2563eb' }} />}
                onClick={() => navigate('/nguoi-thue')}
                style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
              >
                Tra cứu người thuê
              </Button>
            </Col>
          </Row>
        </Card>
      </div>
    );
  }

  // =========================================================================
  // GIAO DIỆN 3: DÀNH CHO CHỦ TRỌ & ADMIN (FULL FINANCIAL & OPS DASHBOARD)
  // =========================================================================
  return <AdminFinancialDashboard dashboardStats={dashboardStats} />;
};
