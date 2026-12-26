import React from 'react';
import { Alert, Button, Col, Divider, Image, Modal, Popconfirm, Row, Space, Tag, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { ChiTietKhoanThu, HoaDonItem } from '../../api/mockData';
import { PaymentConfig } from '../../api/services';
import { formatDateTimeVN, formatDateVN } from '../../utils/formatDate';
import { printInvoiceA4 } from '../../utils/printDocument';
import { fmtVnd, getConfirmedPaymentsChrono, getOverdueDays, getShortPaymentMethod } from './hoaDonHelpers';

const { Title, Text } = Typography;

interface HoaDonDetailModalProps {
  open: boolean;
  invoice: HoaDonItem | null;
  paymentConfig: PaymentConfig;
  isTenant: boolean;
  cancellingReceiptId: number | null;
  getDisplayChiTiet: (inv: HoaDonItem) => ChiTietKhoanThu[];
  onClose: () => void;
  onCancelPendingReceipt: (id: number) => void;
}

export const HoaDonDetailModal: React.FC<HoaDonDetailModalProps> = ({
  open,
  invoice,
  paymentConfig,
  isTenant,
  cancellingReceiptId,
  getDisplayChiTiet,
  onClose,
  onCancelPendingReceipt,
}) => (
  <Modal
    title="Chi Tiết Hóa Đơn & Phiếu Thu"
    open={open}
    onCancel={onClose}
    width={800}
    footer={[
      <Button
        key="print"
        icon={<PrinterOutlined />}
        onClick={() => invoice && printInvoiceA4(invoice, getDisplayChiTiet(invoice), paymentConfig)}
      >
        In / Xuất PDF (A4)
      </Button>,
      <Button key="close" type="primary" onClick={onClose}>
        Đóng
      </Button>,
    ]}
  >
    {invoice && (
      <div
        style={{
          background: '#fff',
          padding: '16px',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center', borderBottom: '2px dashed #cbd5e1', paddingBottom: 16, marginBottom: 16 }}>
          <Title level={4} style={{ margin: 0, color: '#1e3a8a' }}>
            HỆ THỐNG PHÒNG TRỌ XANH
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Địa chỉ: 123 Nguyễn Văn Cừ, P.4, Q.5, TP. Hồ Chí Minh - Hotline: 0901.234.567
          </Text>
          <div style={{ marginTop: 8, fontWeight: 700, fontSize: 18, color: '#0f172a' }}>
            PHIẾU BÁO TIỀN PHÒNG & DỊCH VỤ THÁNG {invoice.thang}/{invoice.nam}
          </div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Mã phiếu: {invoice.maHoaDon}</div>
        </div>

        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={12}>
            <div>
              <strong>Phòng:</strong> <Tag color="blue">{invoice.maPhong}</Tag> ({invoice.tenKhu})
            </div>
            <div style={{ marginTop: 4 }}>
              <strong>Khách thuê:</strong> {invoice.tenNguoiThue}
            </div>
          </Col>
          <Col span={12} style={{ textAlign: 'right' }}>
            <div>
              <strong>Ngày xuất phiếu:</strong> {formatDateVN(invoice.ngayTao)}
            </div>
            <div style={{ marginTop: 4, color: '#dc2626' }}>
              <strong>Hạn đóng tiền:</strong> {formatDateVN(invoice.hanThanhToan)}
              {getOverdueDays(invoice) > 0 && (
                <Tag color="red" style={{ marginLeft: 6, marginRight: 0, fontWeight: 600 }}>
                  Quá hạn {getOverdueDays(invoice)} ngày
                </Tag>
              )}
            </div>
          </Col>
        </Row>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
              <th style={{ padding: '8px', textAlign: 'left', fontSize: 13 }}>STT</th>
              <th style={{ padding: '8px', textAlign: 'left', fontSize: 13 }}>Khoản mục thu</th>
              <th style={{ padding: '8px', textAlign: 'center', fontSize: 13 }}>Số lượng</th>
              <th style={{ padding: '8px', textAlign: 'right', fontSize: 13 }}>Đơn giá</th>
              <th style={{ padding: '8px', textAlign: 'right', fontSize: 13 }}>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {getDisplayChiTiet(invoice).map((item, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '8px', textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                <td style={{ padding: '8px' }}>
                  {item.moTa}
                  {item.loai === 'SUA_CHUA' && (
                    <Tag color="orange" style={{ marginLeft: 8, fontSize: 11 }}>
                      Sửa chữa
                    </Tag>
                  )}
                </td>
                <td style={{ padding: '8px', textAlign: 'center' }}>{item.soLuong}</td>
                <td style={{ padding: '8px', textAlign: 'right', whiteSpace: 'nowrap' }}>{fmtVnd(item.donGia)}</td>
                <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {fmtVnd(item.thanhTien)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontWeight: 600 }}>Tổng tiền phát sinh trong kỳ:</span>
            <span style={{ fontWeight: 700, fontSize: 16, color: '#1e3a8a' }}>
              {new Intl.NumberFormat('vi-VN').format(invoice.tongTien)} VNĐ
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span>Tổng tiền đã thu (đã xác nhận):</span>
            <span style={{ color: '#059669', fontWeight: 600 }}>
              - {new Intl.NumberFormat('vi-VN').format(invoice.daThanhToan)} VNĐ
            </span>
          </div>
          <Divider style={{ margin: '8px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15, color: invoice.conLai > 0 ? '#dc2626' : '#16a34a' }}>
              SỐ TIỀN CÒN PHẢI THANH TOÁN:
            </strong>
            <strong style={{ fontSize: 18, color: invoice.conLai > 0 ? '#dc2626' : '#16a34a' }}>
              {new Intl.NumberFormat('vi-VN').format(invoice.conLai)} VNĐ
            </strong>
          </div>
          <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
            <em>Ghi chú: {invoice.ghiChu || 'Vui lòng thanh toán trước hạn để tránh phát sinh phí trễ hạn.'}</em>
          </div>
        </div>

        {(() => {
          const confirmedPayments = getConfirmedPaymentsChrono(invoice);
          const pendingReceipts = (invoice.lichSuThanhToan || []).filter((tt) => tt.trangThai === 'CHO_XAC_NHAN');
          const rejectedReceipts = (invoice.lichSuThanhToan || []).filter((tt) => tt.trangThai === 'TU_CHOI');
          return (
            <div style={{ marginTop: 18 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 8 }}>
                🧾 LỊCH SỬ THANH TOÁN — TIỀN PHÒNG THÁNG {invoice.thang}/{invoice.nam}
              </div>

              {confirmedPayments.length > 0 ? (
                <>
                  <div
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: 8,
                      padding: '10px 14px',
                      marginBottom: 10,
                      fontSize: 13,
                    }}
                  >
                    <div style={{ color: '#0f172a', marginBottom: 4 }}>
                      <strong>Trả cho:</strong> Tiền phòng &amp; dịch vụ{' '}
                      <strong style={{ color: '#1e3a8a' }}>
                        Tháng {invoice.thang}/{invoice.nam}
                      </strong>{' '}
                      — Phòng <strong>{invoice.maPhong}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <strong>
                        Tiến độ thanh toán:{' '}
                        <span style={{ color: '#15803d' }}>
                          {confirmedPayments.length >= (invoice.soDotToiDa || 2)
                            ? `Chia làm ${confirmedPayments.length}/${invoice.soDotToiDa || 2} đợt`
                            : invoice.conLai <= 0
                              ? 'Đóng đủ trong 1 đợt'
                              : `Đã đóng Đợt ${confirmedPayments.length}/${invoice.soDotToiDa || 2} (Đợt cuối đóng 100% còn lại)`}
                        </span>
                      </strong>
                      {confirmedPayments.map((tt, idx) => {
                        const methodMeta = getShortPaymentMethod(tt);
                        return (
                          <Tag key={tt.id || idx} color={methodMeta.color} style={{ margin: 0, fontSize: 12 }}>
                            Đợt {idx + 1}/{invoice.soDotToiDa || 2}: {fmtVnd(tt.soTien)} ({methodMeta.label})
                          </Tag>
                        );
                      })}
                    </div>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                        <th style={{ padding: '7px 8px', textAlign: 'center' }}>Đợt</th>
                        <th style={{ padding: '7px 8px', textAlign: 'left' }}>Kỳ thanh toán</th>
                        <th style={{ padding: '7px 8px', textAlign: 'center' }}>Phương thức</th>
                        <th style={{ padding: '7px 8px', textAlign: 'left' }}>Thời gian</th>
                        <th style={{ padding: '7px 8px', textAlign: 'left' }}>Xác nhận</th>
                        <th style={{ padding: '7px 8px', textAlign: 'right' }}>Số tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {confirmedPayments.map((tt, idx) => {
                        const methodMeta = getShortPaymentMethod(tt);
                        const verifier =
                          tt.kenhThanhToan === 'VNPAY' ? 'VNPay' : tt.nguoiXacNhan || 'Quản lý / Nhân viên';
                        return (
                          <tr key={tt.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 600, color: '#475569' }}>
                              Đợt {idx + 1}/{invoice.soDotToiDa || 2}
                            </td>
                            <td style={{ padding: '7px 8px', color: '#0f172a' }}>
                              Tiền phòng <strong>T{invoice.thang}/{invoice.nam}</strong>
                            </td>
                            <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                              <Tag color={methodMeta.color} style={{ margin: 0 }}>
                                {methodMeta.label}
                              </Tag>
                            </td>
                            <td style={{ padding: '7px 8px', whiteSpace: 'nowrap', color: '#475569' }}>
                              {formatDateTimeVN(tt.ngayThanhToan)}
                            </td>
                            <td style={{ padding: '7px 8px' }}>
                              <Space size={6}>
                                <span style={{ fontWeight: 600, color: '#0f172a' }}>{verifier}</span>
                                {tt.anhBienLai && (
                                  <Image
                                    src={tt.anhBienLai}
                                    width={28}
                                    height={28}
                                    style={{ objectFit: 'cover', borderRadius: 4, border: '1px solid #e2e8f0' }}
                                  />
                                )}
                              </Space>
                            </td>
                            <td
                              style={{
                                padding: '7px 8px',
                                textAlign: 'right',
                                fontWeight: 700,
                                color: '#059669',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              +{fmtVnd(tt.soTien)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              ) : (
                <div
                  style={{
                    padding: '10px 14px',
                    background: '#f8fafc',
                    borderRadius: 6,
                    color: '#64748b',
                    fontSize: 13,
                    fontStyle: 'italic',
                  }}
                >
                  Chưa có lần thanh toán thành công nào cho hóa đơn này.
                </div>
              )}

              {(pendingReceipts.length > 0 || rejectedReceipts.length > 0) && (
                <Alert
                  type={pendingReceipts.length > 0 ? 'warning' : 'error'}
                  showIcon
                  style={{ marginTop: 10, borderRadius: 8 }}
                  message={
                    pendingReceipts.length > 0
                      ? `Có ${pendingReceipts.length} biên lai VietQR đang chờ chủ trọ duyệt`
                      : `Có ${rejectedReceipts.length} biên lai VietQR bị từ chối`
                  }
                  description={
                    <div style={{ fontSize: 12 }}>
                      {pendingReceipts.map((tt, i) => (
                        <div
                          key={tt.id || i}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 4,
                          }}
                        >
                          <span>
                            • Chờ duyệt: <strong>{fmtVnd(tt.soTien)}</strong> (VietQR •{' '}
                            {formatDateTimeVN(tt.ngayThanhToan)})
                          </span>
                          {isTenant && tt.id && (
                            <Popconfirm
                              title="Thu hồi biên lai chờ duyệt này?"
                              description="Biên lai sẽ bị hủy khỏi hàng chờ để bạn gửi lại ảnh đúng hoặc đổi sang thanh toán VNPay."
                              okText="Thu hồi"
                              cancelText="Giữ lại"
                              onConfirm={() => void onCancelPendingReceipt(tt.id)}
                            >
                              <Button size="small" danger loading={cancellingReceiptId === tt.id}>
                                Thu hồi
                              </Button>
                            </Popconfirm>
                          )}
                        </div>
                      ))}
                      {rejectedReceipts.map((tt, i) => (
                        <div key={tt.id || i} style={{ color: '#dc2626' }}>
                          • Bị từ chối: <strong>{fmtVnd(tt.soTien)}</strong> (VietQR
                          {tt.lyDoTuChoi ? ` — Lý do: ${tt.lyDoTuChoi}` : ''})
                        </div>
                      ))}
                    </div>
                  }
                />
              )}
            </div>
          );
        })()}
      </div>
    )}
  </Modal>
);
