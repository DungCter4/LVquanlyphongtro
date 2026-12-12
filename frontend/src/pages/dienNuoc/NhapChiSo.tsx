import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Table,
  Button,
  Tag,
  Space,
  Card,
  Modal,
  Form,
  InputNumber,
  Select,
  Row,
  Col,
  Alert,
  Collapse,
  Segmented,
  Empty,
  message,
} from 'antd';
import {
  PlusOutlined,
  ThunderboltOutlined,
  LockOutlined,
  CalendarOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import {
  ChiSoDienNuocItem,
} from '../../api/mockData';
import { LoaiDienNuoc, VaiTro } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';

export const NhapChiSo: React.FC = () => {
  const { user, role } = useAuth();
  const { chiSoList: dataList, addChiSo, phongList } = useData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const isTenant = role === VaiTro.NGUOI_THUE;
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grouped' | 'flat'>('grouped');
  const [filterPeriod, setFilterPeriod] = useState<string>('ALL');
  const urlPhongIdRaw = searchParams.get('phongId');
  const parsedUrlPhongId =
    urlPhongIdRaw && !Number.isNaN(Number(urlPhongIdRaw)) ? Number(urlPhongIdRaw) : 'ALL';
  const [filterPhongId, setFilterPhongId] = useState<number | 'ALL'>(parsedUrlPhongId);
  const [filterLoai, setFilterLoai] = useState<LoaiDienNuoc | 'ALL'>('ALL');
  const [activeMonthKeys, setActiveMonthKeys] = useState<string[] | null>(null);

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

  const activeFilterRoomName =
    (filterPhongId !== 'ALL' && phongList.find((p) => p.id === filterPhongId)?.maPhong) ||
    searchParams.get('maPhong') ||
    (filterPhongId !== 'ALL' ? `#${filterPhongId}` : '');

  // Filter Data theo Role & sắp xếp chuẩn: Mới nhất (Năm/Tháng DESC) -> Mã phòng ASC -> Điện trước Nước sau
  const sortedDisplayData = useMemo(() => {
    const base = isTenant
      ? !user?.phongId && !user?.maPhong
        ? []
        : dataList.filter(
            (d) =>
              (user?.phongId != null && d.phongId === user.phongId) ||
              (user?.maPhong != null && d.maPhong === user.maPhong)
          )
      : dataList;

    return [...base].sort((a, b) => {
      if (b.nam !== a.nam) return b.nam - a.nam;
      if (b.thang !== a.thang) return b.thang - a.thang;
      const roomCmp = (a.maPhong || '').localeCompare(b.maPhong || '', 'vi', { numeric: true });
      if (roomCmp !== 0) return roomCmp;
      if (a.loai !== b.loai) return a.loai === LoaiDienNuoc.DIEN ? -1 : 1;
      return b.id - a.id;
    });
  }, [dataList, isTenant, user?.phongId, user?.maPhong]);

  const toPeriodKey = (nam: number, thang: number) =>
    `${nam}-${String(thang).padStart(2, '0')}`;

  const periodOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of sortedDisplayData) {
      const key = toPeriodKey(item.nam, item.thang);
      if (!seen.has(key)) {
        seen.set(key, `Tháng ${String(item.thang).padStart(2, '0')}/${item.nam}`);
      }
    }
    return Array.from(seen.entries()).map(([value, label]) => ({ value, label }));
  }, [sortedDisplayData]);

  const filteredData = useMemo(() => {
    return sortedDisplayData.filter((item) => {
      if (filterPeriod !== 'ALL' && toPeriodKey(item.nam, item.thang) !== filterPeriod) {
        return false;
      }
      if (filterPhongId !== 'ALL' && item.phongId !== filterPhongId) {
        return false;
      }
      if (filterLoai !== 'ALL' && item.loai !== filterLoai) {
        return false;
      }
      return true;
    });
  }, [sortedDisplayData, filterPeriod, filterPhongId, filterLoai]);

  const monthGroups = useMemo(() => {
    const groupMap = new Map<
      string,
      {
        key: string;
        thang: number;
        nam: number;
        label: string;
        items: ChiSoDienNuocItem[];
        roomIds: Set<number | string>;
        totalKwh: number;
        totalM3: number;
        totalAmount: number;
      }
    >();

    for (const item of filteredData) {
      const key = toPeriodKey(item.nam, item.thang);
      let grp = groupMap.get(key);
      if (!grp) {
        grp = {
          key,
          thang: item.thang,
          nam: item.nam,
          label: `Tháng ${String(item.thang).padStart(2, '0')}/${item.nam}`,
          items: [],
          roomIds: new Set<number | string>(),
          totalKwh: 0,
          totalM3: 0,
          totalAmount: 0,
        };
        groupMap.set(key, grp);
      }
      grp.items.push(item);
      grp.roomIds.add(item.phongId ?? item.maPhong);
      if (item.loai === LoaiDienNuoc.DIEN) {
        grp.totalKwh += Number(item.soTieuThu || 0);
      } else {
        grp.totalM3 += Number(item.soTieuThu || 0);
      }
      grp.totalAmount += Number(item.thanhTien || 0);
    }

    return Array.from(groupMap.values());
  }, [filteredData]);

  const effectiveActiveKeys =
    filterPeriod !== 'ALL'
      ? monthGroups.map((g) => g.key)
      : activeMonthKeys !== null
        ? activeMonthKeys
        : monthGroups.slice(0, monthGroups.length <= 3 ? 3 : 2).map((g) => g.key);

  // Watch form values for live calculation and rule validation
  const [liveConsumed, setLiveConsumed] = useState<number>(0);
  const [liveTotal, setLiveTotal] = useState<number>(0);
  const [ruleError, setRuleError] = useState<string | null>(null);
  const watchedPhongId = Form.useWatch('phongId', form);
  const watchedLoai = Form.useWatch('loai', form);

  const getLatestReadingMeta = (phongId?: number, loai?: LoaiDienNuoc) => {
    if (!phongId || !loai) return null;
    const matched = dataList
      .filter((d) => d.phongId === phongId && d.loai === loai)
      .sort((a, b) => (b.nam !== a.nam ? b.nam - a.nam : b.thang - a.thang));
    return matched.length > 0 ? matched[0] : null;
  };

  const getLatestOldReading = (phongId?: number, loai?: LoaiDienNuoc) => {
    return getLatestReadingMeta(phongId, loai)?.chiSoMoi ?? 0;
  };

  const latestMeta = getLatestReadingMeta(watchedPhongId, watchedLoai);

  const handleOpenAdd = () => {
    form.resetFields();
    setRuleError(null);
    setLiveConsumed(0);
    setLiveTotal(0);

    const now = new Date();
    const defaultPhongId =
      filterPhongId !== 'ALL'
        ? filterPhongId
        : phongList.find((p) => p.trangThai === 'DANG_THUE')?.id || phongList[0]?.id || 1;
    const latestOld = getLatestOldReading(defaultPhongId, LoaiDienNuoc.DIEN);

    form.setFieldsValue({
      phongId: defaultPhongId,
      thang: now.getMonth() + 1,
      nam: now.getFullYear(),
      loai: LoaiDienNuoc.DIEN,
      chiSoCu: latestOld,
      donGia: 3500,
    });
    setIsModalOpen(true);
  };

  const handleFormValuesChange = (changedValues: any, allValues: any) => {
    // Tự động điền chỉ số cũ kỳ trước (không cho sửa) và đơn giá khi đổi phòng hoặc đổi loại Điện/Nước
    if (changedValues.phongId !== undefined || changedValues.loai !== undefined) {
      const nextOld = getLatestOldReading(allValues.phongId, allValues.loai);
      const nextDonGia =
        changedValues.loai !== undefined
          ? allValues.loai === LoaiDienNuoc.DIEN
            ? 3500
            : 20000
          : allValues.donGia;
      form.setFieldsValue({ chiSoCu: nextOld, donGia: nextDonGia });
      allValues = { ...allValues, chiSoCu: nextOld, donGia: nextDonGia };
    }

    const { chiSoCu, chiSoMoi, donGia } = allValues;

    if (chiSoCu !== undefined && chiSoMoi !== undefined && chiSoMoi !== null) {
      if (Number(chiSoMoi) < Number(chiSoCu)) {
        setRuleError(
          `⚠️ VI PHẠM BUSINESS RULE: Chỉ số mới (${chiSoMoi}) KHÔNG ĐƯỢC nhỏ hơn chỉ số cũ (${chiSoCu})!`
        );
        setLiveConsumed(0);
        setLiveTotal(0);
      } else {
        setRuleError(null);
        const consumed = Number(chiSoMoi) - Number(chiSoCu);
        setLiveConsumed(consumed);
        const price = donGia || (allValues.loai === LoaiDienNuoc.DIEN ? 3500 : 20000);
        setLiveTotal(consumed * price);
      }
    } else {
      setRuleError(null);
      setLiveConsumed(0);
      setLiveTotal(0);
    }
  };

  const handleSave = async (values: any) => {
    // Kiểm tra lại quy tắc nghiệp vụ lần cuối
    if (Number(values.chiSoMoi) < Number(values.chiSoCu)) {
      message.error('Không thể lưu: Chỉ số mới không được nhỏ hơn chỉ số cũ!');
      return;
    }

    const selectedPhong = phongList.find((p) => p.id === values.phongId);
    const consumed = Number(values.chiSoMoi) - Number(values.chiSoCu);
    const total = consumed * Number(values.donGia);

    const res = await addChiSo({
      phongId: values.phongId,
      maPhong: selectedPhong ? selectedPhong.maPhong : 'A101',
      thang: values.thang,
      nam: values.nam,
      loai: values.loai,
      chiSoCu: values.chiSoCu,
      chiSoMoi: values.chiSoMoi,
      soTieuThu: consumed,
      donGia: values.donGia,
      thanhTien: total,
      ngayGhi: getTodayVNISO(),
      nguoiGhi: 'Quản lý / Nhân viên',
    });

    if (!res.success) {
      message.error(res.message);
      return;
    }

    message.success('Đã lưu chỉ số điện nước vào CSDL thành công!');
    setIsModalOpen(false);
  };

  const columns = [
    {
      title: 'Phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (mp: string) => <Tag color="blue" style={{ fontWeight: 600 }}>{mp}</Tag>,
    },
    {
      title: 'Tháng / Năm',
      key: 'thangNam',
      render: (_: any, r: ChiSoDienNuocItem) => `${r.thang}/${r.nam}`,
    },
    {
      title: 'Loại dịch vụ',
      dataIndex: 'loai',
      key: 'loai',
      render: (l: LoaiDienNuoc) =>
        l === LoaiDienNuoc.DIEN ? (
          <Tag color="gold" icon={<ThunderboltOutlined />}>Điện (kWh)</Tag>
        ) : (
          <Tag color="cyan">Nước (m³)</Tag>
        ),
    },
    {
      title: 'Chỉ số cũ',
      dataIndex: 'chiSoCu',
      key: 'chiSoCu',
    },
    {
      title: 'Chỉ số mới',
      dataIndex: 'chiSoMoi',
      key: 'chiSoMoi',
      render: (val: number) => <strong style={{ color: '#2563eb' }}>{val}</strong>,
    },
    {
      title: 'Tiêu thụ',
      dataIndex: 'soTieuThu',
      key: 'soTieuThu',
      render: (val: number, r: ChiSoDienNuocItem) => (
        <span style={{ fontWeight: 600 }}>
          {val} {r.loai === LoaiDienNuoc.DIEN ? 'kWh' : 'm³'}
        </span>
      ),
    },
    {
      title: 'Đơn giá',
      dataIndex: 'donGia',
      key: 'donGia',
      render: (val: number) => `${new Intl.NumberFormat('vi-VN').format(val)} đ`,
    },
    {
      title: 'Thành tiền',
      dataIndex: 'thanhTien',
      key: 'thanhTien',
      render: (val: number) => (
        <span style={{ color: '#059669', fontWeight: 700 }}>
          {new Intl.NumberFormat('vi-VN').format(val)} đ
        </span>
      ),
    },
    {
      title: 'Người ghi',
      dataIndex: 'nguoiGhi',
      key: 'nguoiGhi',
    },
    {
      title: 'Ngày ghi',
      dataIndex: 'ngayGhi',
      key: 'ngayGhi',
      render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{formatDateVN(d)}</span>,
    },
  ];

  const columnsGrouped = useMemo(
    () => columns.filter((col) => col.key !== 'thangNam'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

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
            {isTenant ? 'Chỉ Số Điện & Nước Phòng Của Bạn' : 'Quản Lý & Ghi Nhận Chỉ Số Điện Nước'}
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>
            {isTenant
              ? 'Chi tiết số kWh điện và m³ nước tiêu thụ hàng tháng để đối chiếu với hóa đơn'
              : 'Nhập chỉ số công tơ điện nước hàng tháng, kiểm tra tự động quy tắc nghiệp vụ'}
          </p>
        </div>
        {!isTenant && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={handleOpenAdd}>
            Ghi nhận chỉ số mới
          </Button>
        )}
      </div>

      <Card
        style={{
          marginBottom: 20,
          borderRadius: 12,
          background: '#f0fdf4',
          borderColor: '#bbf7d0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 24 }}>💡</div>
          <div>
            <div style={{ fontWeight: 600, color: '#166534' }}>
              Quy tắc nghiệp vụ cốt lõi (Business Rule)
            </div>
            <div style={{ color: '#15803d', fontSize: 13 }}>
              Hệ thống tự động kiểm tra: <strong>Chỉ số mới ≥ Chỉ số cũ</strong>. Chỉ số cũ được lấy cố định từ kỳ trước (không cho chỉnh sửa) và hệ thống sẽ chặn lưu nếu nhập chỉ số mới nhỏ hơn chỉ số cũ để chống sai sót hóa đơn.
            </div>
          </div>
        </div>
      </Card>

      {!isTenant && filterPhongId !== 'ALL' && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16, borderRadius: 10 }}
          message={
            <span>
              Đang lọc riêng chỉ số điện nước của <strong>Phòng {activeFilterRoomName}</strong>
            </span>
          }
          action={
            <Button size="small" type="primary" ghost onClick={() => handlePhongFilterChange('ALL')}>
              Xem tất cả phòng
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
            marginBottom: 16,
          }}
        >
          <Space wrap size={10}>
            <Select
              value={filterPeriod}
              onChange={(val) => setFilterPeriod(val)}
              style={{ width: 180 }}
              options={[{ value: 'ALL', label: 'Tất cả các tháng' }, ...periodOptions]}
            />
            {!isTenant && (
              <Select
                value={filterPhongId}
                onChange={handlePhongFilterChange}
                style={{ width: 190 }}
                options={[
                  { value: 'ALL', label: 'Tất cả phòng' },
                  ...phongList.map((p) => ({
                    value: p.id,
                    label: `Phòng ${p.maPhong} (${p.tenKhu})`,
                  })),
                ]}
              />
            )}
            <Select
              value={filterLoai}
              onChange={(val) => setFilterLoai(val)}
              style={{ width: 155 }}
              options={[
                { value: 'ALL', label: 'Điện & Nước' },
                { value: LoaiDienNuoc.DIEN, label: 'Chỉ xem Điện' },
                { value: LoaiDienNuoc.NUOC, label: 'Chỉ xem Nước' },
              ]}
            />
          </Space>

          <Segmented
            value={viewMode}
            onChange={(val) => setViewMode(val as 'grouped' | 'flat')}
            options={[
              {
                label: 'Gom theo tháng',
                value: 'grouped',
                icon: <AppstoreOutlined />,
              },
              {
                label: 'Bảng tổng hợp',
                value: 'flat',
                icon: <UnorderedListOutlined />,
              },
            ]}
          />
        </div>

        {filteredData.length === 0 ? (
          <Empty description="Chưa có dữ liệu chỉ số điện nước phù hợp" />
        ) : viewMode === 'grouped' ? (
          <Collapse
            activeKey={effectiveActiveKeys}
            onChange={(keys) => setActiveMonthKeys(keys as string[])}
            style={{ background: '#ffffff' }}
            items={monthGroups.map((group, idx) => ({
              key: group.key,
              label: (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    width: '100%',
                  }}
                >
                  <Space size={8}>
                    <CalendarOutlined style={{ color: '#2563eb' }} />
                    <strong style={{ fontSize: 15, color: '#0f172a' }}>{group.label}</strong>
                    {idx === 0 && filterPeriod === 'ALL' && (
                      <Tag color="blue" style={{ margin: 0 }}>
                        Mới nhất
                      </Tag>
                    )}
                    <Tag style={{ margin: 0 }}>{group.roomIds.size} phòng</Tag>
                  </Space>

                  <Space size={8} wrap>
                    {group.totalKwh > 0 && (
                      <Tag color="gold" style={{ margin: 0 }}>
                        Điện: <strong>{group.totalKwh} kWh</strong>
                      </Tag>
                    )}
                    {group.totalM3 > 0 && (
                      <Tag color="cyan" style={{ margin: 0 }}>
                        Nước: <strong>{group.totalM3} m³</strong>
                      </Tag>
                    )}
                    <Tag color="green" style={{ margin: 0, fontWeight: 700 }}>
                      Tổng: {new Intl.NumberFormat('vi-VN').format(group.totalAmount)} đ
                    </Tag>
                  </Space>
                </div>
              ),
              children: (
                <Table
                  columns={columnsGrouped}
                  dataSource={group.items}
                  rowKey="id"
                  size="middle"
                  pagination={false}
                />
              ),
            }))}
          />
        ) : (
          <Table
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            pagination={{ pageSize: 10 }}
          />
        )}
      </Card>

      {/* Modal Nhập chỉ số */}
      <Modal
        title="Ghi Nhận Chỉ Số Điện Nước Tháng"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={550}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onValuesChange={handleFormValuesChange}
          onFinish={handleSave}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Chọn phòng"
                name="phongId"
                rules={[{ required: true, message: 'Vui lòng chọn phòng' }]}
              >
                <Select
                  options={phongList.map((p) => ({
                    value: p.id,
                    label: `Phòng ${p.maPhong} (${p.tenKhu})`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Loại dịch vụ"
                name="loai"
                rules={[{ required: true }]}
              >
                <Select
                  options={[
                    { value: LoaiDienNuoc.DIEN, label: 'Điện (kWh)' },
                    { value: LoaiDienNuoc.NUOC, label: 'Nước (m³)' },
                  ]}
                  onChange={(val) => {
                    form.setFieldsValue({
                      donGia: val === LoaiDienNuoc.DIEN ? 3500 : 20000,
                    });
                  }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Tháng" name="thang" rules={[{ required: true }]}>
                <InputNumber min={1} max={12} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Năm" name="nam" rules={[{ required: true }]}>
                <InputNumber min={2020} max={2030} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={
                  <span>
                    Chỉ số cũ <LockOutlined style={{ color: '#64748b', marginLeft: 4 }} />
                  </span>
                }
                name="chiSoCu"
                extra={
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    {latestMeta
                      ? `Tự động khóa theo kỳ T${latestMeta.thang}/${latestMeta.nam}`
                      : 'Chưa có kỳ trước (mặc định 0)'}
                  </span>
                }
              >
                <InputNumber
                  min={0}
                  readOnly
                  disabled
                  controls={false}
                  style={{
                    width: '100%',
                    backgroundColor: '#f1f5f9',
                    color: '#0f172a',
                    fontWeight: 600,
                    cursor: 'not-allowed',
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Chỉ số mới"
                name="chiSoMoi"
                rules={[{ required: true, message: 'Nhập chỉ số mới' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Đơn giá (VNĐ)"
            name="donGia"
            rules={[{ required: true, message: 'Nhập đơn giá' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              step={500}
              formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            />
          </Form.Item>

          {ruleError ? (
            <Alert
              message={ruleError}
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
            />
          ) : (
            <div
              style={{
                background: '#f8fafc',
                padding: '12px 16px',
                borderRadius: 8,
                marginBottom: 16,
                border: '1px solid #e2e8f0',
              }}
            >
              <div>
                Số lượng tiêu thụ: <strong>{liveConsumed}</strong>
              </div>
              <div style={{ marginTop: 4, color: '#059669', fontWeight: 600, fontSize: 15 }}>
                Thành tiền tạm tính: {new Intl.NumberFormat('vi-VN').format(liveTotal)} đ
              </div>
            </div>
          )}

          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" disabled={!!ruleError}>
                Lưu chỉ số
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
