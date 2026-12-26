import React from 'react';
import { Button, Card, Col, Progress, Row, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowRightOutlined,
  HomeOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { HopDongItem, PhongItem } from '../../api/mockData';
import { TrangThaiPhong } from '../../types';
import { OperationsKpiSummary, cardSurfaceStyle, formatVND } from './dashboardTypes';

interface DashboardOperationsTabProps {
  kpi: OperationsKpiSummary;
  scopedPhongs: PhongItem[];
  attentionContracts: HopDongItem[];
  contractColumns: ColumnsType<HopDongItem>;
  getStatusColor: (st: TrangThaiPhong) => string;
  getStatusText: (st: TrangThaiPhong) => string;
  onNavigate: (path: string) => void;
}

export const DashboardOperationsTab: React.FC<DashboardOperationsTabProps> = ({
  kpi,
  scopedPhongs,
  attentionContracts,
  contractColumns,
  getStatusColor,
  getStatusText,
  onNavigate,
}) => (
  <div>
    <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
      <Col xs={24} sm={12} lg={6}>
        <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>TỔNG SỐ PHÒNG</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 6 }}>
            {kpi.totalRooms} phòng
          </div>
          <Progress percent={kpi.occupancyRate} size="small" strokeColor="#2563eb" style={{ marginTop: 8 }} />
          <div style={{ fontSize: 12, color: '#64748b' }}>Tỷ lệ lấp đầy: {kpi.occupancyRate}%</div>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>PHÒNG ĐANG THUÊ</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#2563eb', marginTop: 6 }}>
            {kpi.occupiedRooms} phòng
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
            Đã cọc chờ nhận: <Tag color="purple">{kpi.reservedRooms} phòng</Tag>
          </div>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>PHÒNG ĐANG TRỐNG</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#10b981', marginTop: 6 }}>
            {kpi.vacantRooms} phòng
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
            Sẵn sàng đón khách vào ở ngay
          </div>
        </Card>
      </Col>

      <Col xs={24} sm={12} lg={6}>
        <Card bordered={false} style={{ ...cardSurfaceStyle, height: '100%' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>ĐANG SỬA CHỮA / BẢO TRÌ</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#f97316', marginTop: 6 }}>
            {kpi.repairingRooms} phòng
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
            Cần nghiệm thu trước khi mở thuê
          </div>
        </Card>
      </Col>
    </Row>

    <Card bordered={false} style={{ ...cardSurfaceStyle, marginBottom: 20 }} title="Thao Tác Nghiệp Vụ Nhanh">
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Button
            block
            size="large"
            icon={<HomeOutlined style={{ color: '#2563eb' }} />}
            onClick={() => onNavigate('/phong')}
            style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
          >
            Xem phòng trọ
          </Button>
        </Col>
        <Col xs={12} sm={6}>
          <Button
            block
            size="large"
            icon={<WalletOutlined style={{ color: '#059669' }} />}
            onClick={() => onNavigate('/hoa-don')}
            style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
          >
            Hóa đơn & Thu tiền
          </Button>
        </Col>
        <Col xs={12} sm={6}>
          <Button
            block
            size="large"
            icon={<ThunderboltOutlined style={{ color: '#d97706' }} />}
            onClick={() => onNavigate('/dien-nuoc')}
            style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
          >
            Ghi chỉ số điện nước
          </Button>
        </Col>
        <Col xs={12} sm={6}>
          <Button
            block
            size="large"
            icon={<ToolOutlined style={{ color: '#dc2626' }} />}
            onClick={() => onNavigate('/sua-chua')}
            style={{ height: 48, borderRadius: 10, fontWeight: 600 }}
          >
            Báo hỏng & Sửa chữa
          </Button>
        </Col>
      </Row>
    </Card>

    <Card
      bordered={false}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span>Sơ Đồ Trạng Thái Phòng Trọ Trực Quan</span>
          <Space size="middle" wrap>
            <span style={{ fontSize: 12 }}>
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#10b981', marginRight: 4 }} />
              Trống
            </span>
            <span style={{ fontSize: 12 }}>
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#3b82f6', marginRight: 4 }} />
              Đang thuê
            </span>
            <span style={{ fontSize: 12 }}>
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#8b5cf6', marginRight: 4 }} />
              Đã đặt
            </span>
            <span style={{ fontSize: 12 }}>
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#f97316', marginRight: 4 }} />
              Sửa chữa
            </span>
            <span style={{ fontSize: 12 }}>
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#eab308', marginRight: 4 }} />
              Chờ thanh lý
            </span>
            <span style={{ fontSize: 12 }}>
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#ef4444', marginRight: 4 }} />
              Ngưng dùng
            </span>
          </Space>
        </div>
      }
      style={{ ...cardSurfaceStyle, marginBottom: 20 }}
      extra={
        <Button type="link" onClick={() => onNavigate('/phong')}>
          Xem danh sách phòng <ArrowRightOutlined />
        </Button>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
        {scopedPhongs.map((p) => {
          const color = getStatusColor(p.trangThai);
          return (
            <div
              key={p.id}
              onClick={() => onNavigate('/phong')}
              style={{
                border: `2px solid ${color}`,
                borderRadius: 12,
                padding: '12px 14px',
                background: '#fff',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 16, color: '#1e293b' }}>{p.maPhong}</strong>
                <Tag color={color} style={{ margin: 0, fontWeight: 500, fontSize: 11 }}>
                  {getStatusText(p.trangThai)}
                </Tag>
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                {p.tenKhu} - Tầng {p.tang}
              </div>
              <div style={{ marginTop: 4, fontWeight: 600, color: '#0f172a', fontSize: 13 }}>
                {formatVND(p.giaThue)}/tháng
              </div>
              {(p.danhSachNguoiO && p.danhSachNguoiO.length > 0) ||
              (p.nguoiDangO && p.nguoiDangO.length > 0) ? (
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 11,
                    color: '#3b82f6',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {p.nguoiDaiDienTen
                    ? `👑 ${p.nguoiDaiDienTen} (${p.danhSachNguoiO?.length || p.nguoiDangO?.length || 1}/${p.soNguoiToiDa})`
                    : `👤 ${p.nguoiDangO?.join(', ')}`}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </Card>

    <Card
      bordered={false}
      title="Hợp Đồng Cần Chú Ý (Sắp Hết Hạn / Quá Hạn Chưa Thanh Lý)"
      style={cardSurfaceStyle}
      extra={
        <Button type="link" onClick={() => onNavigate('/hop-dong')}>
          Xem tất cả hợp đồng <ArrowRightOutlined />
        </Button>
      }
    >
      <Table
        dataSource={attentionContracts}
        columns={contractColumns}
        rowKey="id"
        pagination={false}
        size="middle"
        locale={{
          emptyText: 'Hiện không có hợp đồng nào sắp hết hạn hoặc quá hạn cần thanh lý',
        }}
      />
    </Card>
  </div>
);
