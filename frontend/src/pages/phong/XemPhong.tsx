import React, { useState, useEffect, useMemo } from 'react';
import { SearchSuggestInput } from '../../components/SearchSuggestInput';
import { matchesSearch } from '../../utils/vietnameseSearch';
import {
  Row,
  Col,
  Card,
  Tag,
  Button,
  Input,
  Select,
  Space,
  Spin,
  Empty,
  Alert,
  Segmented,
  Modal,
  Form,
  InputNumber,
  DatePicker,
  message,
  Grid,
} from 'antd';
import {
  EyeOutlined,
  PictureOutlined,
  LoginOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  CheckCircleOutlined,
  ArrowLeftOutlined,
  CalendarOutlined,
  UserOutlined,
  MailOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { PhongItem, KhuNhaItem } from '../../api/mockData';
import { publicApi } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { TrangThaiPhong } from '../../types';
import { getTodayVNISO } from '../../utils/formatDate';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { PhongDetailModal } from '../../components/PhongDetailModal';

export const XemPhong: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { realtimeVersion, lastRealtimeEvent } = useData();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState<PhongItem[]>([]);
  const [khuList, setKhuList] = useState<KhuNhaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchText, setSearchText] = useState('');
  const [filterKhu, setFilterKhu] = useState<number | 'ALL'>('ALL');
  const [filterStatus, setFilterStatus] = useState<'TRONG' | 'ALL'>('ALL');
  const [filterPrice, setFilterPrice] = useState<string>('ALL');

  const [selectedRoom, setSelectedRoom] = useState<PhongItem | null>(null);
  const [bookingRoom, setBookingRoom] = useState<PhongItem | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingForm] = Form.useForm();
  const screens = Grid.useBreakpoint();
  const isCompactMobile = screens.sm === false;

  const handleOpenBooking = (room: PhongItem) => {
    bookingForm.resetFields();
    bookingForm.setFieldsValue({
      hoTen: user?.hoTen || '',
      soDienThoai: user?.soDienThoai || '',
      email: user?.email || '',
      ngayDuKienNhan: dayjs(getTodayVNISO()).add(1, 'day'),
      soNguoiO: 1,
    });
    setBookingRoom(room);
  };

  const handleSubmitBooking = async (values: any) => {
    if (!bookingRoom) return;
    try {
      setBookingSubmitting(true);
      const created = await publicApi.submitBooking({
        phongId: bookingRoom.id,
        hoTen: values.hoTen,
        soDienThoai: values.soDienThoai,
        email: values.email,
        cccd: values.cccd,
        ngayDuKienNhan: values.ngayDuKienNhan ? values.ngayDuKienNhan.format('YYYY-MM-DD') : undefined,
        soNguoiO: values.soNguoiO,
        ghiChu: values.ghiChu,
      });
      const bookedMaPhong = bookingRoom.maPhong;
      setBookingRoom(null);
      bookingForm.resetFields();
      Modal.success({
        title: `Đã gửi đặt lịch xem phòng ${bookedMaPhong}!`,
        content: (
          <div style={{ lineHeight: 1.7 }}>
            <div>• Khách hàng: <strong>{created.hoTen}</strong> ({created.soDienThoai})</div>
            <div>• Phòng quan tâm: <strong>{created.maPhong}</strong></div>
            <div>
              • Ngày dự kiến xem / nhận phòng:{' '}
              <strong>
                {created.ngayDuKienNhan
                  ? dayjs(created.ngayDuKienNhan).format('DD/MM/YYYY')
                  : 'Linh hoạt'}
              </strong>
            </div>
            <div style={{ marginTop: 6, color: '#059669' }}>
              Chủ trọ / Ban quản lý đã nhận thông báo và sẽ liên hệ xác nhận trong thời gian sớm nhất.
            </div>
          </div>
        ),
      });
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể gửi yêu cầu đặt lịch. Vui lòng thử lại!'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  const loadRooms = async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const [roomData, khuData] = await Promise.all([
        publicApi.getRooms(),
        publicApi.getKhuNha(),
      ]);
      // Sắp xếp phòng TRỐNG lên đầu cho khách dễ chọn
      const sorted = [...roomData].sort((a, b) => {
        if (a.trangThai === TrangThaiPhong.TRONG && b.trangThai !== TrangThaiPhong.TRONG) return -1;
        if (a.trangThai !== TrangThaiPhong.TRONG && b.trangThai === TrangThaiPhong.TRONG) return 1;
        return a.maPhong.localeCompare(b.maPhong);
      });
      setRooms(sorted);
      setKhuList(khuData);
    } catch (err) {
      if (!silent) {
        setError(extractApiErrorMessage(err, 'Không thể tải danh sách phòng. Vui lòng kiểm tra máy chủ Backend.'));
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    if (!isAuthenticated || realtimeVersion === 0) return;
    const domain = lastRealtimeEvent?.domain;
    if (!domain || ['PHONG', 'KHU_NHA', 'DANG_KY_THUE', 'HOP_DONG'].includes(domain)) {
      void loadRooms(true);
    }
  }, [isAuthenticated, realtimeVersion, lastRealtimeEvent]);

  const vacantCount = rooms.filter((r) => r.trangThai === TrangThaiPhong.TRONG).length;

  const roomSuggestions = useMemo(
    () =>
      rooms.map((r) => ({
        value: r.maPhong,
        label: `${r.maPhong} — ${r.tenPhong}`,
        subLabel: [r.tenKhu, r.noiThat].filter(Boolean).join(' • '),
        tag: r.maPhong,
        searchText: [r.moTa, r.noiThat, r.tenKhu].filter(Boolean).join(' '),
      })),
    [rooms]
  );

  const filteredRooms = rooms.filter((r) => {
    const matchSearch = matchesSearch(
      searchText,
      r.maPhong,
      r.tenPhong,
      r.tenKhu,
      r.moTa,
      r.noiThat
    );
    const matchKhu = filterKhu === 'ALL' || r.khuNhaId === filterKhu;
    const matchStatus = filterStatus === 'ALL' || r.trangThai === TrangThaiPhong.TRONG;
    let matchPrice = true;
    if (filterPrice === 'UNDER_3M') matchPrice = r.giaThue < 3000000;
    else if (filterPrice === '3M_4M') matchPrice = r.giaThue >= 3000000 && r.giaThue <= 4000000;
    else if (filterPrice === 'OVER_4M') matchPrice = r.giaThue > 4000000;
    return matchSearch && matchKhu && matchStatus && matchPrice;
  });

  const getStatusPill = (st: TrangThaiPhong) => {
    switch (st) {
      case TrangThaiPhong.TRONG:
        return { text: 'Còn trống', bg: '#10b981', color: '#fff' };
      case TrangThaiPhong.DA_DAT:
        return { text: 'Đã đặt cọc', bg: '#8b5cf6', color: '#fff' };
      case TrangThaiPhong.DANG_THUE:
        return { text: 'Đang cho thuê', bg: '#3b82f6', color: '#fff' };
      case TrangThaiPhong.DANG_SUA_CHUA:
        return { text: 'Đang bảo trì', bg: '#f97316', color: '#fff' };
      case TrangThaiPhong.CHO_THANH_LY:
        return { text: 'Sắp trống', bg: '#eab308', color: '#fff' };
      default:
        return { text: st, bg: '#64748b', color: '#fff' };
    }
  };

  const pageBody = (
    <div style={{ maxWidth: isAuthenticated ? '100%' : 1240, margin: '0 auto' }}>
      {/* Banner tiêu đề tinh gọn, thoáng mắt */}
      <div
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)',
          border: '1px solid #e2e8f0',
          borderRadius: 16,
          padding: '22px 26px',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a' }}>
              Khám Phá Phòng Trọ
            </h2>
            <Tag
              color="success"
              icon={<CheckCircleOutlined />}
              style={{ borderRadius: 20, padding: '2px 10px', fontWeight: 600, fontSize: 13 }}
            >
              {vacantCount} phòng đang trống
            </Tag>
          </div>
          <p style={{ margin: '6px 0 0 0', color: '#64748b', fontSize: 14 }}>
            Xem hình ảnh thực tế từng phòng, diện tích, giá thuê minh bạch và danh sách nội thất trang bị sẵn
          </p>
        </div>

        <Space>
          <Button
            icon={<PhoneOutlined />}
            href="tel:0901234567"
            style={{ borderRadius: 10, fontWeight: 600, color: '#059669', borderColor: '#86efac' }}
          >
            Liên hệ xem phòng: 0901.234.567
          </Button>
        </Space>
      </div>

      {/* Thanh bộ lọc gọn gàng 1 hàng */}
      <Card
        style={{ marginBottom: 22, borderRadius: 14, border: '1px solid #e2e8f0' }}
        bodyStyle={{ padding: '14px 18px' }}
      >
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} md={8}>
            <SearchSuggestInput
              placeholder="Tìm mã phòng, gác lửng, ban công, máy lạnh..."
              value={searchText}
              onChange={setSearchText}
              suggestions={roomSuggestions}
            />
          </Col>
          <Col xs={12} md={5}>
            <Select
              style={{ width: '100%' }}
              value={filterKhu}
              onChange={(v) => setFilterKhu(v)}
              options={[
                { value: 'ALL', label: 'Tất cả khu nhà' },
                ...khuList.map((k) => ({ value: k.id, label: k.tenKhu })),
              ]}
            />
          </Col>
          <Col xs={12} md={5}>
            <Select
              style={{ width: '100%' }}
              value={filterPrice}
              onChange={(v) => setFilterPrice(v)}
              options={[
                { value: 'ALL', label: 'Mọi mức giá' },
                { value: 'UNDER_3M', label: 'Dưới 3 triệu / tháng' },
                { value: '3M_4M', label: '3 triệu – 4 triệu' },
                { value: 'OVER_4M', label: 'Trên 4 triệu / tháng' },
              ]}
            />
          </Col>
          <Col xs={24} md={6} style={{ textAlign: 'right' }}>
            <Segmented
              block
              value={filterStatus}
              onChange={(v) => setFilterStatus(v as 'TRONG' | 'ALL')}
              options={[
                { value: 'ALL', label: `Tất cả (${rooms.length})` },
                { value: 'TRONG', label: `Phòng trống (${vacantCount})` },
              ]}
            />
          </Col>
        </Row>
      </Card>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Không thể tải danh sách phòng"
          description={error}
          style={{ marginBottom: 20, borderRadius: 12 }}
          action={
            <Button size="small" onClick={() => void loadRooms(false)}>
              Thử lại
            </Button>
          }
        />
      )}

      {/* Lưới thẻ phòng thoáng, đẹp, có ảnh thật */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <Spin size="large" tip="Đang tải danh sách phòng..." />
        </div>
      ) : filteredRooms.length === 0 ? (
        <Card style={{ borderRadius: 14, padding: '40px 16px', textAlign: 'center' }}>
          <Empty description="Không tìm thấy phòng phù hợp với bộ lọc hiện tại" />
          <Button
            style={{ marginTop: 12 }}
            onClick={() => {
              setSearchText('');
              setFilterKhu('ALL');
              setFilterPrice('ALL');
              setFilterStatus('ALL');
            }}
          >
            Xóa bộ lọc
          </Button>
        </Card>
      ) : (
        <Row gutter={[20, 20]}>
          {filteredRooms.map((room) => {
            const cover = room.hinhAnh || room.hinhAnhList?.[0]?.url || '/images/rooms/room-1.jpg';
            const photoCount = room.hinhAnhList?.length || (room.hinhAnh ? 1 : 0);
            const pill = getStatusPill(room.trangThai);
            const topInterior = (room.danhSachNoiThat || []).slice(0, 3);
            const extraCount = Math.max(0, (room.danhSachNoiThat || []).length - 3);

            return (
              <Col xs={24} sm={12} lg={8} key={room.id}>
                <Card
                  hoverable
                  onClick={() => setSelectedRoom(room)}
                  style={{
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                  bodyStyle={{ padding: 18, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                  cover={
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '16 / 10',
                        overflow: 'hidden',
                        background: '#e2e8f0',
                      }}
                    >
                      <img
                        src={cover}
                        alt={room.tenPhong || room.maPhong}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          transition: 'transform 0.35s ease',
                        }}
                      />

                      {/* Tag trạng thái nổi gọn góc trên trái */}
                      <span
                        style={{
                          position: 'absolute',
                          top: 12,
                          left: 12,
                          background: pill.bg,
                          color: pill.color,
                          fontSize: 12,
                          fontWeight: 700,
                          padding: '4px 12px',
                          borderRadius: 20,
                          boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                        }}
                      >
                        {pill.text}
                      </span>

                      {/* Số lượng ảnh góc dưới phải */}
                      {photoCount > 0 && (
                        <span
                          style={{
                            position: 'absolute',
                            bottom: 10,
                            right: 10,
                            background: 'rgba(15, 23, 42, 0.72)',
                            color: '#fff',
                            fontSize: 12,
                            fontWeight: 600,
                            padding: '3px 10px',
                            borderRadius: 16,
                            backdropFilter: 'blur(4px)',
                          }}
                        >
                          <PictureOutlined style={{ marginRight: 4 }} />
                          {photoCount} ảnh
                        </span>
                      )}
                    </div>
                  }
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                      <span style={{ fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                        {room.tenPhong || `Phòng ${room.maPhong}`}
                      </span>
                      <span style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                        {room.tenKhu} • Tầng {room.tang}
                      </span>
                    </div>

                    <div style={{ marginTop: 8, fontSize: 19, fontWeight: 800, color: '#1d4ed8' }}>
                      {new Intl.NumberFormat('vi-VN').format(room.giaThue)} đ
                      <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}> /tháng</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: 14,
                        marginTop: 8,
                        fontSize: 13,
                        color: '#475569',
                      }}
                    >
                      <span>📐 {room.dienTich} m²</span>
                      <span>👥 Tối đa {room.soNguoiToiDa} người</span>
                    </div>

                    {room.diaChiKhu && (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 12,
                          color: '#64748b',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        <EnvironmentOutlined style={{ marginRight: 4, color: '#94a3b8' }} />
                        {room.diaChiKhu}
                      </div>
                    )}

                    {/* Tối đa 3 tiện nghi nổi bật để thẻ gọn gàng không rối */}
                    {topInterior.length > 0 && (
                      <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {topInterior.map((item, idx) => (
                          <Tag
                            key={idx}
                            style={{
                              margin: 0,
                              borderRadius: 6,
                              background: '#f1f5f9',
                              border: 'none',
                              color: '#334155',
                              fontSize: 12,
                            }}
                          >
                            {item.tenTaiSan}
                          </Tag>
                        ))}
                        {extraCount > 0 && (
                          <Tag
                            style={{
                              margin: 0,
                              borderRadius: 6,
                              background: '#eff6ff',
                              border: 'none',
                              color: '#2563eb',
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            +{extraCount} tiện nghi
                          </Tag>
                        )}
                      </div>
                    )}
                  </div>

                  {(room.trangThai === TrangThaiPhong.TRONG ||
                    room.trangThai === TrangThaiPhong.CHO_THANH_LY) ? (
                    <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                      <Button
                        icon={<EyeOutlined />}
                        style={{ flex: 1, borderRadius: 10, fontWeight: 600, height: 38 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedRoom(room);
                        }}
                      >
                        Chi tiết
                      </Button>
                      <Button
                        type="primary"
                        icon={<CalendarOutlined />}
                        style={{ flex: 1.3, borderRadius: 10, fontWeight: 600, height: 38 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenBooking(room);
                        }}
                      >
                        Đặt lịch xem
                      </Button>
                    </div>
                  ) : (
                    <Button
                      block
                      icon={<EyeOutlined />}
                      style={{ marginTop: 16, borderRadius: 10, fontWeight: 600, height: 38 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRoom(room);
                      }}
                    >
                      Xem ảnh &amp; Chi tiết nội thất
                    </Button>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      {/* Modal chi tiết nhiều ảnh & nội thất */}
      <PhongDetailModal
        phong={selectedRoom}
        open={!!selectedRoom}
        onClose={() => setSelectedRoom(null)}
        showOccupants={false}
        isPublicGuest
        onBookRoom={(phong) => {
          setSelectedRoom(null);
          handleOpenBooking(phong);
        }}
      />

      {/* Modal Đặt lịch xem phòng / Đăng ký thuê */}
      <Modal
        open={!!bookingRoom}
        onCancel={() => setBookingRoom(null)}
        footer={null}
        width={540}
        destroyOnClose
        title={
          <Space size={8}>
            <CalendarOutlined style={{ color: '#2563eb' }} />
            <span>
              Đặt Lịch Xem / Đăng Ký Thuê Phòng{' '}
              <Tag color="blue" style={{ marginLeft: 4 }}>
                {bookingRoom?.maPhong}
              </Tag>
            </span>
          </Space>
        }
      >
        {bookingRoom && (
          <Form form={bookingForm} layout="vertical" onFinish={handleSubmitBooking}>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '10px 14px',
                marginBottom: 14,
                fontSize: 13,
              }}
            >
              <div>
                <strong>{bookingRoom.tenPhong || `Phòng ${bookingRoom.maPhong}`}</strong> ({bookingRoom.tenKhu})
              </div>
              <div style={{ color: '#2563eb', fontWeight: 700, marginTop: 2 }}>
                {new Intl.NumberFormat('vi-VN').format(bookingRoom.giaThue)} đ/tháng • Tối đa{' '}
                {bookingRoom.soNguoiToiDa} người • {bookingRoom.dienTich} m²
              </div>
            </div>

            <Row gutter={12}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Họ và tên"
                  name="hoTen"
                  rules={[{ required: true, message: 'Vui lòng nhập họ tên!' }]}
                >
                  <Input prefix={<UserOutlined />} placeholder="VD: Nguyễn Văn A" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Số điện thoại"
                  name="soDienThoai"
                  rules={[{ required: true, message: 'Vui lòng nhập số điện thoại!' }]}
                >
                  <Input prefix={<PhoneOutlined />} placeholder="VD: 0901234567" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={12}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Email nhận xác nhận (nếu có)"
                  name="email"
                  rules={[{ type: 'email', message: 'Email không hợp lệ!' }]}
                >
                  <Input prefix={<MailOutlined />} placeholder="example@gmail.com" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label="Số CCCD (Không bắt buộc)" name="cccd">
                  <Input placeholder="Có thể bổ sung khi đến xem phòng" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={12}>
              <Col xs={24} sm={12}>
                <Form.Item label="Ngày dự kiến xem / nhận phòng" name="ngayDuKienNhan">
                  <DatePicker
                    style={{ width: '100%' }}
                    format="DD/MM/YYYY"
                    disabledDate={(current) =>
                      !!current && current.isBefore(dayjs(getTodayVNISO()), 'day')
                    }
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label={`Số người ở (Tối đa ${bookingRoom.soNguoiToiDa})`} name="soNguoiO">
                  <InputNumber
                    min={1}
                    max={bookingRoom.soNguoiToiDa || 4}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Ghi chú thêm (Giờ hẹn xem phòng, nhu cầu xe máy...)" name="ghiChu">
              <Input.TextArea rows={3} placeholder="VD: Mình muốn qua xem phòng lúc 17h30 chiều mai..." />
            </Form.Item>

            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 14, borderRadius: 10, fontSize: 12 }}
              message="Quy định giữ chỗ sau khi đặt cọc"
              description="Khi bạn chốt cọc giữ phòng, thời hạn giữ cọc mặc định là 7 ngày (hoặc theo ngày dự kiến nhận phòng đã thỏa thuận, tối đa 30 ngày). Nếu quá hạn giữ cọc hơn 3 ngày không đến ký hợp đồng hoặc không liên hệ gia hạn, hệ thống sẽ tự động hủy giữ phòng và không hoàn lại tiền cọc."
            />

            <div style={{ textAlign: 'right', marginTop: 10 }}>
              <Space>
                <Button onClick={() => setBookingRoom(null)}>Hủy</Button>
                <Button type="primary" htmlType="submit" loading={bookingSubmitting} icon={<CalendarOutlined />}>
                  Gửi yêu cầu đặt lịch
                </Button>
              </Space>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );

  // Nếu đã đăng nhập -> được bọc sẵn trong MainLayout bởi App.tsx
  if (isAuthenticated) {
    return pageBody;
  }

  // Nếu chưa đăng nhập -> giao diện công khai gọn đẹp với thanh điều hướng cố định trên đầu
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', maxWidth: '100vw', overflowX: 'hidden' }}>
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 64,
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid #e2e8f0',
          zIndex: 100,
          padding: isCompactMobile ? '0 12px' : '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: isCompactMobile ? 8 : 12, cursor: 'pointer', minWidth: 0 }}
          onClick={() => navigate('/xem-phong')}
        >
          <div
            style={{
              width: isCompactMobile ? 34 : 38,
              height: isCompactMobile ? 34 : 38,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: isCompactMobile ? 18 : 20,
              flexShrink: 0,
            }}
          >
            🏠
          </div>
          <div style={{ lineHeight: 1.2, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: isCompactMobile ? 13.5 : 15, color: '#0f172a', whiteSpace: 'nowrap' }}>
              PHÒNG TRỌ XANH
            </div>
            <div style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>
              Xem phòng trực tuyến
            </div>
          </div>
        </div>

        <Space size={isCompactMobile ? 6 : 8} style={{ flexShrink: 0 }}>
          <Button
            icon={<ArrowLeftOutlined />}
            aria-label="Quay lại"
            onClick={() => navigate('/login')}
            style={{ borderRadius: 10 }}
          >
            {!isCompactMobile && 'Quay lại'}
          </Button>
          <Button
            type="primary"
            icon={<LoginOutlined />}
            onClick={() => navigate('/login')}
            style={{ borderRadius: 10, fontWeight: 600 }}
          >
            Đăng nhập
          </Button>
        </Space>
      </header>

      <main style={{ padding: isCompactMobile ? '78px 12px 28px 12px' : '88px 24px 40px 24px' }}>{pageBody}</main>
    </div>
  );
};
