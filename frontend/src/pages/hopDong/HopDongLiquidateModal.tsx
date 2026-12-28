import React from 'react';
import { Alert, Button, Checkbox, Col, DatePicker, Divider, Form, Input, InputNumber, Modal, Radio, Row, Space, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { CheckCircleOutlined, DollarOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { HopDongItem } from '../../api/mockData';
import { ThanhLyPreviewResponse } from '../../api/services';
import { formatDateVN, getTodayVNISO } from '../../utils/formatDate';
import { formatCurrencyVND, formatMoneyInput } from '../../utils/formatCurrency';

interface HopDongLiquidateModalProps {
  contract: HopDongItem | null;
  form: FormInstance;
  liquidatePreview: ThanhLyPreviewResponse | null;
  liquidatePreviewLoading: boolean;
  getContractDebt: (c: HopDongItem) => number;
  onChangeNgayTraPhong: (ngayTraIso: string) => void;
  onNavigate: (path: string) => void;
  onCancel: () => void;
  onFinish: (values: any) => void;
}

export const HopDongLiquidateModal: React.FC<HopDongLiquidateModalProps> = ({
  contract,
  form,
  liquidatePreview,
  liquidatePreviewLoading,
  getContractDebt,
  onChangeNgayTraPhong,
  onNavigate,
  onCancel,
  onFinish,
}) => {
  const watchedMatCoc = Boolean(Form.useWatch('matCoc', form));
  const watchedBoiThuong = Number(Form.useWatch('tienBoiThuong', form) || 0);
  const watchedSkipMissing = Boolean(Form.useWatch('xacNhanBoQuaThieuDuLieu', form));

  return (
    <Modal
      title={
        <div>
          <span>
            Quyết Toán Thanh Lý — {contract?.maHopDong} (Phòng {contract?.maPhong})
          </span>
          <div style={{ fontSize: 12, fontWeight: 400, color: '#64748b', marginTop: 2 }}>
            Đối soát công nợ, chi phí bồi thường hư hại, hoàn cọc và trả phòng về trạng thái Trống
          </div>
        </div>
      }
      open={!!contract}
      onCancel={onCancel}
      footer={null}
      width={620}
      destroyOnClose
    >
      {contract && (() => {
        const today = dayjs(getTodayVNISO()).startOf('day');
        const daysLeft = dayjs(contract.ngayKetThuc).diff(today, 'day');
        const fmt = (v: number) => formatCurrencyVND(Math.max(0, v));
        const tienCoc = Number(contract.tienCoc || 0);
        const congNoHoaDon = liquidatePreview ? liquidatePreview.congNoHoaDon : getContractDebt(contract);
        const khoanTreo = liquidatePreview ? liquidatePreview.tongKhoanTreo : 0;
        const congNo = congNoHoaDon + khoanTreo;
        const boiThuong = Math.max(0, watchedBoiThuong);

        let thucHoan = 0;
        let khachDongThem = 0;
        if (watchedMatCoc) {
          thucHoan = 0;
          khachDongThem = congNo + boiThuong;
        } else {
          const diff = tienCoc - congNo - boiThuong;
          if (diff >= 0) {
            thucHoan = diff;
            khachDongThem = 0;
          } else {
            thucHoan = 0;
            khachDongThem = Math.abs(diff);
          }
        }

        return (
          <Form form={form} layout="vertical" onFinish={onFinish}>
            {daysLeft > 0 ? (
              <Alert
                type="warning"
                showIcon
                style={{ marginBottom: 16 }}
                message={`Hợp đồng còn ${daysLeft} ngày (Hạn kết thúc: ${formatDateVN(contract.ngayKetThuc)})`}
                description="Khách đang trả phòng TRƯỚC HẠN. Vui lòng chọn chính sách xử lý tiền cọc: hoàn lại theo thỏa thuận hoặc giữ cọc (Mất cọc)."
              />
            ) : (
              <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                message={
                  daysLeft < 0
                    ? `Hợp đồng đã quá hạn ${Math.abs(daysLeft)} ngày (Hạn: ${formatDateVN(contract.ngayKetThuc)})`
                    : 'Hợp đồng kết thúc đúng ngày hôm nay'
                }
                description="Đủ điều kiện hoàn cọc theo quyết toán sau khi trừ công nợ hóa đơn và chi phí bồi thường (nếu có)."
              />
            )}

            <Form.Item
              label="Chính sách xử lý tiền cọc"
              name="matCoc"
              rules={[{ required: true }]}
            >
              <Radio.Group style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Radio value={false}>
                  <strong>Hoàn cọc theo quyết toán</strong>{' '}
                  <span style={{ color: '#64748b', fontSize: 12 }}>
                    (Đúng hạn / trả sớm có thỏa thuận báo trước: Hoàn cọc = Cọc − Công nợ − Bồi thường)
                  </span>
                </Radio>
                <Radio value={true}>
                  <strong style={{ color: '#dc2626' }}>Không hoàn cọc (Mất 100% cọc)</strong>{' '}
                  <span style={{ color: '#64748b', fontSize: 12 }}>
                    (Trả phòng trước hạn không báo trước / vi phạm hợp đồng; khách vẫn phải đóng công nợ &amp; bồi thường nếu có)
                  </span>
                </Radio>
              </Radio.Group>
            </Form.Item>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Ngày trả phòng thực tế"
                  name="ngayTraPhong"
                  rules={[
                    { required: true, message: 'Vui lòng chọn ngày trả phòng thực tế' },
                    {
                      validator: (_, value) => {
                        if (!value) return Promise.resolve();
                        const startDay = dayjs(contract.ngayBatDau).startOf('day');
                        if (startDay.isValid() && value.isBefore(startDay, 'day')) {
                          return Promise.reject(
                            new Error(`Không được nhỏ hơn ngày bắt đầu HĐ (${formatDateVN(contract.ngayBatDau)})`)
                          );
                        }
                        if (value.isAfter(today, 'day')) {
                          return Promise.reject(new Error('Không được chọn ngày trong tương lai'));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                  extra={`Trong khoảng ${formatDateVN(contract.ngayBatDau)} → ${formatDateVN(getTodayVNISO())} (chỉ thanh lý khi bàn giao thực tế)`}
                >
                  <DatePicker
                    style={{ width: '100%' }}
                    format="DD/MM/YYYY"
                    disabledDate={(current) => {
                      if (!current) return false;
                      const startDay = dayjs(contract.ngayBatDau).startOf('day');
                      return (startDay.isValid() && current.isBefore(startDay, 'day')) || current.isAfter(today, 'day');
                    }}
                    onChange={(val) => {
                      if (val) {
                        form.setFieldValue('xacNhanBoQuaThieuDuLieu', false);
                        onChangeNgayTraPhong(val.format('YYYY-MM-DD'));
                      }
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Tiền bồi thường hư hại (VNĐ)"
                  name="tienBoiThuong"
                  extra="Phí sửa chữa/đền bù thiết bị hư hỏng (nếu có)"
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={0}
                    step={50000}
                    formatter={formatMoneyInput}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Ghi chú biên bản thanh lý" name="ghiChu">
              <Input.TextArea rows={2} placeholder="VD: Bàn giao đầy đủ chìa khóa, phòng sạch sẽ..." />
            </Form.Item>

            {liquidatePreview?.coCanhBaoThieuDuLieu && (() => {
              const missingMeters: string[] = [];
              if (liquidatePreview.thieuChiSoDienKyCuoi) missingMeters.push('Điện');
              if (liquidatePreview.thieuChiSoNuocKyCuoi) missingMeters.push('Nước');
              const missingMonths = liquidatePreview.cacKyThieuHoaDon || [];
              return (
                <Alert
                  type="error"
                  showIcon
                  icon={<WarningOutlined />}
                  style={{ marginBottom: 16 }}
                  message="Cảnh báo thiếu dữ liệu cuối kỳ trước khi thanh lý"
                  description={
                    <div style={{ fontSize: 12.5, lineHeight: 1.7, marginTop: 4 }}>
                      {missingMeters.length > 0 && (
                        <div style={{ marginBottom: 4 }}>
                          • Chưa chốt chỉ số <strong>{missingMeters.join(' & ')}</strong> cho kỳ trả phòng{' '}
                          <strong>
                            T{String(liquidatePreview.kyCuoiThang || today.month() + 1).padStart(2, '0')}/
                            {liquidatePreview.kyCuoiNam || today.year()}
                          </strong>
                          .
                        </div>
                      )}
                      {missingMonths.length > 0 && (
                        <div style={{ marginBottom: 6 }}>
                          • Chưa lập hóa đơn tiền phòng &amp; dịch vụ cho các kỳ:{' '}
                          <Space size={4} wrap style={{ marginLeft: 4 }}>
                            {missingMonths.map((ky) => (
                              <Tag key={ky} color="red" style={{ margin: 0, fontWeight: 600 }}>
                                {ky}
                              </Tag>
                            ))}
                          </Space>
                        </div>
                      )}
                      <Space wrap size={8} style={{ marginTop: 4, marginBottom: 8 }}>
                        {missingMeters.length > 0 && (
                          <Button
                            size="small"
                            onClick={() => {
                              onCancel();
                              onNavigate('/dien-nuoc');
                            }}
                          >
                            Đi chốt Điện / Nước ngay
                          </Button>
                        )}
                        {missingMonths.length > 0 && (
                          <Button
                            size="small"
                            onClick={() => {
                              onCancel();
                              onNavigate('/hoa-don');
                            }}
                          >
                            Đi lập Hóa đơn ngay
                          </Button>
                        )}
                      </Space>
                      <Form.Item
                        name="xacNhanBoQuaThieuDuLieu"
                        valuePropName="checked"
                        style={{ marginBottom: 0, marginTop: 4 }}
                      >
                        <Checkbox>
                          <span style={{ color: '#991b1b', fontWeight: 600 }}>
                            Tôi xác nhận đã kiểm tra và vẫn muốn tiếp tục thanh lý dù thiếu dữ liệu trên
                          </span>
                        </Checkbox>
                      </Form.Item>
                    </div>
                  }
                />
              );
            })()}

            {liquidatePreview && liquidatePreview.tongKhoanTreo > 0 && (
              <Alert
                type="warning"
                showIcon
                style={{ marginBottom: 16 }}
                message={`Phát hiện ${fmt(liquidatePreview.tongKhoanTreo)} tiền điện/nước & sửa chữa còn treo chưa lập hóa đơn`}
                description={
                  <div style={{ fontSize: 12.5, lineHeight: 1.7, marginTop: 4 }}>
                    {liquidatePreview.danhSachKhoanTreo.map((line, i) => (
                      <div key={i}>• {line}</div>
                    ))}
                    <div style={{ marginTop: 4, color: '#9a3412', fontWeight: 600 }}>
                      Khi bấm Xác nhận thanh lý, hệ thống sẽ tự lập hóa đơn quyết toán (QT-{contract.maHopDong}), cộng trực tiếp vào công nợ khấu trừ cọc và khóa các bản ghi này để không bị tính sang khách thuê mới.
                    </div>
                  </div>
                }
              />
            )}

            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: '12px 16px',
                marginBottom: 16,
              }}
            >
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                <DollarOutlined style={{ marginRight: 6, color: '#059669' }} />
                Dự tính quyết toán tài chính {liquidatePreviewLoading ? '(đang rà soát khoản treo...)' : ''}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                <span>Tiền cọc ban đầu:</span>
                <strong>{fmt(tienCoc)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                <span>Công nợ hóa đơn chưa thanh toán:</span>
                <strong style={{ color: '#dc2626' }}>− {fmt(congNoHoaDon)}</strong>
              </div>
              {khoanTreo > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                  <span>Điện/nước &amp; sửa chữa còn treo chưa lên HĐ:</span>
                  <strong style={{ color: '#ea580c' }}>− {fmt(khoanTreo)}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                <span>Bồi thường hư hại tài sản:</span>
                <strong style={{ color: '#d97706' }}>− {fmt(boiThuong)}</strong>
              </div>
              {watchedMatCoc && (
                <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.9, fontSize: 13 }}>
                  <span>Chính sách mất cọc:</span>
                  <strong style={{ color: '#dc2626' }}>Không hoàn trả cọc</strong>
                </div>
              )}
              <Divider style={{ margin: '8px 0' }} />
              {khachDongThem > 0 ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}>
                  <span>Khách cần đóng thêm:</span>
                  <span style={{ color: '#dc2626' }}>{fmt(khachDongThem)}</span>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}>
                  <span>Số tiền hoàn trả cho khách:</span>
                  <span style={{ color: '#059669' }}>{fmt(thucHoan)}</span>
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right' }}>
              <Space>
                <Button onClick={onCancel}>Hủy</Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  disabled={Boolean(liquidatePreview?.coCanhBaoThieuDuLieu) && !watchedSkipMissing}
                  icon={<CheckCircleOutlined />}
                  style={{ background: '#10b981', borderColor: '#10b981' }}
                >
                  Xác nhận thanh lý &amp; trả phòng
                </Button>
              </Space>
            </div>
          </Form>
        );
      })()}
    </Modal>
  );
};
