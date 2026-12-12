import React, { useState, useRef } from 'react';
import {
  Modal,
  Button,
  Input,
  Upload,
  Space,
  Row,
  Col,
  Tag,
  Popconfirm,
  Image,
  Empty,
  Tabs,
  Checkbox,
  message,
} from 'antd';
import {
  UploadOutlined,
  LinkOutlined,
  DeleteOutlined,
  StarFilled,
  StarOutlined,
  PictureOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { PhongItem } from '../api/mockData';
import { phongApi } from '../api/services';
import { extractApiErrorMessage } from '../api/axiosClient';

interface QuanLyAnhPhongModalProps {
  phong: PhongItem | null;
  open: boolean;
  onClose: () => void;
  onUpdated: (updatedRoom: PhongItem) => void;
}

export const QuanLyAnhPhongModal: React.FC<QuanLyAnhPhongModalProps> = ({
  phong,
  open,
  onClose,
  onUpdated,
}) => {
  const [uploading, setUploading] = useState(false);
  const [captionUpload, setCaptionUpload] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Form thêm bằng link URL
  const [urlInput, setUrlInput] = useState('');
  const [captionUrl, setCaptionUrl] = useState('');
  const [setAsCover, setSetAsCover] = useState(false);

  if (!phong) return null;

  const images = phong.hinhAnhList || [];

  const handleUploadFiles = async () => {
    if (selectedFiles.length === 0) {
      message.warning('Vui lòng chọn ít nhất 1 hình ảnh từ máy tính!');
      return;
    }
    setUploading(true);
    try {
      const updated = await phongApi.uploadImages(phong.id, selectedFiles, captionUpload.trim() || undefined);
      message.success(`Đã tải lên ${selectedFiles.length} hình ảnh cho phòng ${phong.maPhong}!`);
      setSelectedFiles([]);
      setCaptionUpload('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      onUpdated(updated);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể tải hình ảnh lên máy chủ!'));
    } finally {
      setUploading(false);
    }
  };

  const handleAddByUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      message.warning('Vui lòng nhập đường dẫn hình ảnh (URL)!');
      return;
    }
    setUploading(true);
    try {
      const updated = await phongApi.addImageUrl(phong.id, {
        url: trimmed,
        moTa: captionUrl.trim() || undefined,
        laAnhBia: setAsCover,
      });
      message.success(`Đã thêm hình ảnh mới cho phòng ${phong.maPhong}!`);
      setUrlInput('');
      setCaptionUrl('');
      setSetAsCover(false);
      onUpdated(updated);
    } catch (err) {
      message.error(extractApiErrorMessage(err, 'Không thể thêm hình ảnh!'));
    } finally {
      setUploading(false);
    }
  };

  const handleSetCover = async (imageId: number) => {
    setUploading(true);
    try {
      const updated = await phongApi.setCoverImage(phong.id, imageId);
      message.success('Đã đặt làm ảnh bìa đại diện cho phòng!');
      onUpdated(updated);
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    setUploading(true);
    try {
      const updated = await phongApi.deleteImage(phong.id, imageId);
      message.success('Đã xóa hình ảnh khỏi phòng!');
      onUpdated(updated);
    } catch (err) {
      message.error(extractApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={760}
      title={
        <Space>
          <PictureOutlined style={{ color: '#2563eb' }} />
          <span>Quản Lý Thư Viện Ảnh — Phòng {phong.maPhong}</span>
          <Tag color="blue">{images.length} ảnh</Tag>
        </Space>
      }
      footer={[
        <Button key="close" type="primary" onClick={onClose}>
          Hoàn tất
        </Button>,
      ]}
      destroyOnClose
    >
      {/* Khu vực thêm ảnh mới */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: '12px 16px',
          marginBottom: 20,
        }}
      >
        <Tabs
          size="small"
          items={[
            {
              key: 'upload',
              label: (
                <span>
                  <UploadOutlined /> Tải ảnh từ máy tính
                </span>
              ),
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <Upload.Dragger
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    beforeUpload={(file) => {
                      setSelectedFiles((prev) => [...prev, file]);
                      return false;
                    }}
                    onRemove={(file) => {
                      setSelectedFiles((prev) => prev.filter((f) => f.name !== file.name || f.size !== file.size));
                    }}
                    fileList={selectedFiles.map((f, idx) => ({
                      uid: `${idx}-${f.name}`,
                      name: f.name,
                      status: 'done',
                    }))}
                    style={{ background: '#fff' }}
                  >
                    <p style={{ margin: '4px 0', color: '#2563eb', fontWeight: 600 }}>
                      Kéo thả ảnh vào đây hoặc bấm để chọn nhiều ảnh (JPG, PNG, WEBP)
                    </p>
                    <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                      Hỗ trợ tải nhiều góc chụp cùng lúc (tối đa 10MB/ảnh)
                    </p>
                  </Upload.Dragger>

                  <Row gutter={10} align="middle">
                    <Col flex="auto">
                      <Input
                        placeholder="Chú thích ảnh (không bắt buộc, VD: Góc ban công, Bếp nấu, Nhà vệ sinh...)"
                        value={captionUpload}
                        onChange={(e) => setCaptionUpload(e.target.value)}
                      />
                    </Col>
                    <Col>
                      <Button
                        type="primary"
                        icon={<UploadOutlined />}
                        loading={uploading}
                        disabled={selectedFiles.length === 0}
                        onClick={handleUploadFiles}
                      >
                        Tải lên ({selectedFiles.length})
                      </Button>
                    </Col>
                  </Row>
                </div>
              ),
            },
            {
              key: 'url',
              label: (
                <span>
                  <LinkOutlined /> Thêm bằng đường dẫn URL
                </span>
              ),
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <Input
                    prefix={<LinkOutlined style={{ color: '#64748b' }} />}
                    placeholder="Dán link ảnh (VD: https://... hoặc /images/rooms/room-1.jpg)"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                  />
                  <Row gutter={10} align="middle">
                    <Col flex="auto">
                      <Input
                        placeholder="Chú thích góc chụp (VD: Không gian giường ngủ & cửa sổ)"
                        value={captionUrl}
                        onChange={(e) => setCaptionUrl(e.target.value)}
                      />
                    </Col>
                    <Col>
                      <Checkbox checked={setAsCover} onChange={(e) => setSetAsCover(e.target.checked)}>
                        Ảnh bìa
                      </Checkbox>
                    </Col>
                    <Col>
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        loading={uploading}
                        onClick={handleAddByUrl}
                      >
                        Thêm ảnh
                      </Button>
                    </Col>
                  </Row>
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Thư viện ảnh hiện tại của phòng */}
      <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 12 }}>
        Danh sách hình ảnh hiện có ({images.length})
      </div>

      {images.length === 0 ? (
        <Empty description="Phòng chưa có hình ảnh nào. Hãy tải ảnh lên hoặc thêm đường dẫn ảnh ở trên." />
      ) : (
        <Image.PreviewGroup>
          <Row gutter={[14, 14]}>
            {images.map((img) => (
              <Col xs={24} sm={12} md={8} key={img.id}>
                <div
                  style={{
                    borderRadius: 10,
                    overflow: 'hidden',
                    border: img.laAnhBia ? '2px solid #2563eb' : '1px solid #e2e8f0',
                    background: '#fff',
                  }}
                >
                  <div style={{ position: 'relative', aspectRatio: '16 / 10', background: '#f1f5f9' }}>
                    <Image
                      src={img.url}
                      alt={img.moTa || phong.maPhong}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      wrapperStyle={{ width: '100%', height: '100%' }}
                    />
                    {img.laAnhBia && (
                      <Tag
                        color="blue"
                        icon={<StarFilled />}
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 8,
                          margin: 0,
                          fontWeight: 600,
                          borderRadius: 12,
                        }}
                      >
                        Ảnh bìa
                      </Tag>
                    )}
                  </div>

                  <div style={{ padding: '8px 10px' }}>
                    <div
                      style={{
                        fontSize: 12,
                        color: '#475569',
                        minHeight: 18,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginBottom: 8,
                      }}
                      title={img.moTa}
                    >
                      {img.moTa || 'Hình ảnh phòng ' + phong.maPhong}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                      {!img.laAnhBia ? (
                        <Button
                          size="small"
                          icon={<StarOutlined />}
                          loading={uploading}
                          onClick={() => handleSetCover(img.id)}
                          style={{ fontSize: 12 }}
                        >
                          Đặt ảnh bìa
                        </Button>
                      ) : (
                        <span style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>Đang làm bìa</span>
                      )}
                      <Popconfirm
                        title="Xóa hình ảnh này?"
                        onConfirm={() => handleDeleteImage(img.id)}
                        okText="Xóa"
                        cancelText="Hủy"
                      >
                        <Button size="small" danger icon={<DeleteOutlined />} loading={uploading} />
                      </Popconfirm>
                    </div>
                  </div>
                </div>
              </Col>
            ))}
          </Row>
        </Image.PreviewGroup>
      )}
    </Modal>
  );
};
