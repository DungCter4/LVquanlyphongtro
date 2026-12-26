import React from 'react';
import { Button, Col, Empty, Image, Row, Space, Tag } from 'antd';
import {
  CheckCircleOutlined,
  ExpandOutlined,
  HomeOutlined,
  LeftOutlined,
  PictureOutlined,
  RightOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { PhongItem } from '../../api/mockData';

interface GalleryItem {
  id?: number;
  url: string;
  moTa?: string;
  laAnhBia?: boolean;
}

interface PhongMediaTabProps {
  phong: PhongItem;
  gallery: GalleryItem[];
  safeIdx: number;
  interiorList: NonNullable<PhongItem['danhSachNoiThat']>;
  onSelectIndex: (idx: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

export const PhongMediaTab: React.FC<PhongMediaTabProps> = ({
  phong,
  gallery,
  safeIdx,
  interiorList,
  onSelectIndex,
  onPrev,
  onNext,
}) => {
  const currentImg = gallery[safeIdx];

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        {gallery.length > 0 ? (
          <Image.PreviewGroup items={gallery.map((g) => g.url)}>
            <div
              style={{
                position: 'relative',
                borderRadius: 14,
                overflow: 'hidden',
                background: '#0f172a',
                aspectRatio: '16 / 9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                src={currentImg.url}
                alt={currentImg.moTa || phong.tenPhong}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
                wrapperStyle={{ width: '100%', height: '100%' }}
                preview={{
                  mask: (
                    <Space>
                      <ExpandOutlined /> Phóng to ảnh
                    </Space>
                  ),
                }}
              />

              {gallery.length > 1 && (
                <>
                  <Button
                    shape="circle"
                    icon={<LeftOutlined />}
                    onClick={onPrev}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#fff',
                      border: 'none',
                      zIndex: 2,
                    }}
                  />
                  <Button
                    shape="circle"
                    icon={<RightOutlined />}
                    onClick={onNext}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#fff',
                      border: 'none',
                      zIndex: 2,
                    }}
                  />
                </>
              )}

              <div
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: 12,
                  right: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  pointerEvents: 'none',
                  gap: 10,
                }}
              >
                {currentImg.moTa ? (
                  <span
                    style={{
                      background: 'rgba(15, 23, 42, 0.72)',
                      color: '#fff',
                      padding: '4px 12px',
                      borderRadius: 20,
                      fontSize: 12,
                      backdropFilter: 'blur(4px)',
                    }}
                  >
                    {currentImg.moTa}
                  </span>
                ) : (
                  <span />
                )}
                <span
                  style={{
                    background: 'rgba(15, 23, 42, 0.75)',
                    color: '#fff',
                    padding: '4px 10px',
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <PictureOutlined style={{ marginRight: 5 }} />
                  {safeIdx + 1} / {gallery.length}
                </span>
              </div>
            </div>

            {gallery.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  marginTop: 10,
                  overflowX: 'auto',
                  paddingBottom: 4,
                }}
              >
                {gallery.map((img, idx) => (
                  <div
                    key={img.id || idx}
                    onClick={() => onSelectIndex(idx)}
                    style={{
                      width: 96,
                      height: 62,
                      borderRadius: 8,
                      overflow: 'hidden',
                      flexShrink: 0,
                      cursor: 'pointer',
                      border: idx === safeIdx ? '2.5px solid #2563eb' : '2px solid transparent',
                      opacity: idx === safeIdx ? 1 : 0.7,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <img
                      src={img.url}
                      alt={img.moTa || `Ảnh ${idx + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                ))}
              </div>
            )}
          </Image.PreviewGroup>
        ) : (
          <div
            style={{
              background: '#f8fafc',
              borderRadius: 12,
              padding: '32px 16px',
              border: '1px dashed #cbd5e1',
              textAlign: 'center',
            }}
          >
            <Empty description="Phòng này chưa có hình ảnh" />
          </div>
        )}
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 6 }}>
          <HomeOutlined style={{ color: '#2563eb', marginRight: 6 }} />
          Mô tả tổng quan
        </div>
        <p style={{ margin: 0, color: '#475569', lineHeight: 1.65, fontSize: 14 }}>
          {phong.moTa ||
            'Phòng sạch sẽ, thoáng mát, an ninh 24/7, giờ giấc tự do, phù hợp sinh viên và người đi làm.'}
        </p>
      </div>

      <div>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 10 }}>
          <CheckCircleOutlined style={{ color: '#16a34a', marginRight: 6 }} />
          Nội thất &amp; Tiện nghi trang bị sẵn ({interiorList.length})
        </div>
        {interiorList.length > 0 ? (
          <Row gutter={[10, 10]}>
            {interiorList.map((item, idx) => {
              const isBroken = item.tinhTrang === 'HONG' || item.tinhTrang === 'MAT';
              return (
                <Col xs={24} sm={12} key={idx}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: isBroken ? '#fff7ed' : '#f8fafc',
                      border: `1px solid ${isBroken ? '#fed7aa' : '#e2e8f0'}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isBroken ? (
                        <WarningOutlined style={{ color: '#ea580c' }} />
                      ) : (
                        <CheckCircleOutlined style={{ color: '#10b981' }} />
                      )}
                      <div>
                        <span style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>
                          {item.tenTaiSan}
                          {item.soLuong > 1 ? ` (×${item.soLuong})` : ''}
                        </span>
                        {item.ghiChu && item.ghiChu !== 'Trang bị sẵn trong phòng' && (
                          <div style={{ fontSize: 11, color: '#64748b' }}>{item.ghiChu}</div>
                        )}
                      </div>
                    </div>
                    <Tag color={isBroken ? 'orange' : 'success'} style={{ margin: 0, fontSize: 11 }}>
                      {isBroken ? 'Đang bảo trì' : 'Tốt'}
                    </Tag>
                  </div>
                </Col>
              );
            })}
          </Row>
        ) : (
          <div style={{ color: '#94a3b8', fontSize: 13 }}>Đang cập nhật danh sách nội thất.</div>
        )}
      </div>
    </>
  );
};
