import React from 'react';
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Radio,
  Row,
  Space,
  Tabs,
  Tag,
  Upload,
} from 'antd';
import type { FormInstance } from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import {
  CopyOutlined,
  CreditCardOutlined,
  QrcodeOutlined,
  UploadOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { HoaDonItem } from '../../api/mockData';
import { PaymentConfig } from '../../api/services';
import { formatDateTimeVN, formatDateVN } from '../../utils/formatDate';
import { formatMoneyInput } from '../../utils/formatCurrency';
import {
  MIN_FIRST_INSTALLMENT_PERCENT,
  buildVietQrImageUrl,
  fmtVnd,
  getInstallmentMeta,
  getOverdueDays,
} from './hoaDonHelpers';

interface HoaDonPayModalProps {
  open: boolean;
  invoice: HoaDonItem | null;
  isTenant: boolean;
  isManagerOrAdmin: boolean;
  paymentConfig: PaymentConfig;
  tenantPayTab: 'VNPAY' | 'VIETQR';
  vnpayAmount: number;
  vnpayLoading: boolean;
  vietQrAmount: number;
  vietQrMaGiaoDich: string;
  vietQrGhiChu: string;
  vietQrSubmitting: boolean;
  receiptFileList: UploadFile[];
  cancellingReceiptId: number | null;
  payForm: FormInstance;
  payMethod: 'TIEN_MAT' | 'CHUYEN_KHOAN';
  directTransferAmount: number;
  onClose: () => void;
  onChangeTenantPayTab: (tab: 'VNPAY' | 'VIETQR') => void;
  onChangeVnpayAmount: (val: number) => void;
  onPayWithVnpay: () => void;
  onChangeVietQrAmount: (val: number) => void;
  onChangeVietQrMaGiaoDich: (val: string) => void;
  onChangeVietQrGhiChu: (val: string) => void;
  onChangeReceiptFileList: (list: UploadFile[]) => void;
  onSubmitVietQrReceipt: () => void;
  onCancelPendingReceipt: (id: number) => void;
  onChangePayMethod: (method: 'TIEN_MAT' | 'CHUYEN_KHOAN') => void;
  onChangeDirectTransferAmount: (val: number) => void;
  onConfirmDirectPayment: (values: any) => void;
  onCopy: (text: string, label: string) => void;
}

export const HoaDonPayModal: React.FC<HoaDonPayModalProps> = ({
  open,
  invoice,
  isTenant,
  isManagerOrAdmin,
  paymentConfig,
  tenantPayTab,
  vnpayAmount,
  vnpayLoading,
  vietQrAmount,
  vietQrMaGiaoDich,
  vietQrGhiChu,
  vietQrSubmitting,
  receiptFileList,
  cancellingReceiptId,
  payForm,
  payMethod,
  directTransferAmount,
  onClose,
  onChangeTenantPayTab,
  onChangeVnpayAmount,
  onPayWithVnpay,
  onChangeVietQrAmount,
  onChangeVietQrMaGiaoDich,
  onChangeVietQrGhiChu,
  onChangeReceiptFileList,
  onSubmitVietQrReceipt,
  onCancelPendingReceipt,
  onChangePayMethod,
  onChangeDirectTransferAmount,
  onConfirmDirectPayment,
  onCopy,
}) => (
  <Modal
    title={
      isTenant
        ? `Thanh Toán Hóa Đơn: ${invoice?.maPhong} (${invoice?.maHoaDon})`
        : `Xác Nhận Thu Tiền Trực Tiếp: ${invoice?.maPhong} (${invoice?.maHoaDon})`
    }
    open={open}
    onCancel={onClose}
    footer={null}
    width={680}
    destroyOnClose
  >
    {invoice && (() => {
      const payMeta = getInstallmentMeta(invoice, isTenant);
      const minVnpayDot1 = payMeta.minFirstFor(10000);
      const minOtherDot1 = payMeta.minFirstFor(1000);
      const displayVnpayAmount = payMeta.isFinalInstallment ? payMeta.effectiveRemaining : vnpayAmount;
      const displayVietQrAmount = payMeta.isFinalInstallment ? payMeta.effectiveRemaining : vietQrAmount;

      return (
        <div>
          <div
            style={{
              background: '#f8fafc',
              padding: '12px 16px',
              borderRadius: 10,
              marginBottom: 14,
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span>Khách thuê / Phòng:</span>
              <strong>
                {invoice.tenNguoiThue} (Phòng {invoice.maPhong})
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span>Số tiền còn phải thanh toán:</span>
              <strong style={{ color: '#dc2626', fontSize: 17 }}>{fmtVnd(invoice.conLai)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, marginBottom: 4 }}>
              <span>Kỳ hóa đơn &amp; Hạn thanh toán:</span>
              <span>
                <strong>
                  Tháng {invoice.thang}/{invoice.nam}
                </strong>{' '}
                • {formatDateVN(invoice.hanThanhToan)}
                {getOverdueDays(invoice) > 0 && (
                  <Tag color="red" style={{ marginLeft: 6, marginRight: 0, fontWeight: 600 }}>
                    Quá hạn {getOverdueDays(invoice)} ngày
                  </Tag>
                )}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span>Quy định đợt đóng (tối đa {payMeta.maxDot} đợt):</span>
              {payMeta.isFinalInstallment ? (
                <Tag color="red" style={{ margin: 0, fontWeight: 600 }}>
                  Đợt {payMeta.maxDot}/{payMeta.maxDot} (Đợt cuối — Bắt buộc đóng đủ 100%)
                </Tag>
              ) : (
                <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
                  Đợt 1/{payMeta.maxDot} (Đóng đủ 100% hoặc tối thiểu {MIN_FIRST_INSTALLMENT_PERCENT}% = {fmtVnd(minOtherDot1)})
                </Tag>
              )}
            </div>
          </div>

          {isTenant && payMeta.pendingList.length > 0 && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 14, borderRadius: 8 }}
              message={
                payMeta.isBlockedByPending
                  ? 'Hóa đơn đang có biên lai VietQR chờ Chủ trọ duyệt (đã dùng đủ lượt đợt)'
                  : `Đang có ${payMeta.pendingList.length} biên lai VietQR chờ Chủ trọ duyệt`
              }
              description={
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                  <div>
                    {payMeta.isBlockedByPending
                      ? `Bạn đã sử dụng ${Math.min(payMeta.usedSlots, payMeta.maxDot)}/${payMeta.maxDot} đợt thanh toán (gồm biên lai chờ duyệt ${fmtVnd(payMeta.pendingAmount)}). Nếu tải nhầm ảnh hoặc muốn chuyển sang VNPay, hãy bấm Thu hồi biên lai bên dưới.`
                      : `Nếu bạn tải nhầm ảnh biên lai hoặc muốn đổi sang VNPay ngay, bạn có thể thu hồi biên lai đang chờ duyệt bên dưới.`}
                  </div>
                  {payMeta.pendingList.map((tt) => (
                    <div
                      key={tt.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        borderRadius: 6,
                        padding: '6px 10px',
                        fontSize: 12,
                      }}
                    >
                      <span>
                        Biên lai VietQR: <strong>{fmtVnd(tt.soTien)}</strong> ({formatDateTimeVN(tt.ngayThanhToan)})
                      </span>
                      <Popconfirm
                        title="Thu hồi biên lai chờ duyệt này?"
                        description="Thao tác này sẽ hủy biên lai khỏi hàng chờ và giải phóng ngay lượt đợt thanh toán."
                        okText="Thu hồi ngay"
                        cancelText="Đóng"
                        onConfirm={() => void onCancelPendingReceipt(tt.id)}
                      >
                        <Button size="small" danger loading={cancellingReceiptId === tt.id}>
                          Thu hồi biên lai
                        </Button>
                      </Popconfirm>
                    </div>
                  ))}
                </div>
              }
            />
          )}

          {!payMeta.isBlockedByPending && payMeta.isFinalInstallment && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 14, borderRadius: 8 }}
              message={`Đợt ${payMeta.maxDot}/${payMeta.maxDot} (Đợt cuối) — Bắt buộc tất toán toàn bộ phần còn nợ`}
              description={`Mỗi hóa đơn chỉ được chia tối đa ${payMeta.maxDot} đợt. Ô số tiền đã được khóa cứng đúng bằng ${fmtVnd(isTenant ? payMeta.effectiveRemaining : invoice.conLai)} để hoàn tất hóa đơn.`}
            />
          )}

          {isTenant ? (
            <Tabs
              activeKey={tenantPayTab}
              onChange={(key) => onChangeTenantPayTab(key as 'VNPAY' | 'VIETQR')}
              type="card"
              items={[
                {
                  key: 'VNPAY',
                  label: (
                    <span>
                      <CreditCardOutlined style={{ marginRight: 6 }} />
                      Cổng VNPay (Tự động gạch nợ)
                    </span>
                  ),
                  children: (
                    <div style={{ paddingTop: 4 }}>
                      {!paymentConfig.vnpayConfigured && (
                        <Alert
                          type="warning"
                          showIcon
                          style={{ marginBottom: 14, borderRadius: 8 }}
                          message="Cổng VNPay Sandbox chưa điền mã kết nối"
                          description="Cần điền vnpay.tmn-code và vnpay.hash-secret trong application.properties (đăng ký miễn phí tại sandbox.vnpayment.vn/devreg). Trong lúc chưa điền, bạn vẫn có thể thanh toán ngay bằng tab Chuyển khoản VietQR bên cạnh."
                        />
                      )}

                      {payMeta.effectiveRemaining < 10000 && !payMeta.isBlockedByPending ? (
                        <Alert
                          type="info"
                          showIcon
                          message="Khoản nợ còn lại dưới 10.000 đ — vui lòng dùng tab Chuyển khoản VietQR để thanh toán."
                        />
                      ) : (
                        <>
                          <div style={{ marginBottom: 14 }}>
                            <div style={{ fontWeight: 600, marginBottom: 6 }}>
                              Số tiền thanh toán qua VNPay (VNĐ)
                            </div>
                            <InputNumber
                              style={{ width: '100%' }}
                              size="large"
                              min={payMeta.isFinalInstallment ? payMeta.effectiveRemaining : minVnpayDot1}
                              max={payMeta.effectiveRemaining}
                              step={100000}
                              disabled={payMeta.isFinalInstallment || payMeta.isBlockedByPending}
                              value={displayVnpayAmount}
                              onChange={(v) => onChangeVnpayAmount(Number(v || 0))}
                              formatter={formatMoneyInput}
                            />
                            {!payMeta.isFinalInstallment && !payMeta.isBlockedByPending && (
                              <Space size={8} wrap style={{ marginTop: 8 }}>
                                {minVnpayDot1 < payMeta.effectiveRemaining && (
                                  <Button size="small" onClick={() => onChangeVnpayAmount(minVnpayDot1)}>
                                    Tối thiểu Đợt 1 ({fmtVnd(minVnpayDot1)})
                                  </Button>
                                )}
                                <Button
                                  size="small"
                                  type="primary"
                                  ghost
                                  onClick={() => onChangeVnpayAmount(payMeta.effectiveRemaining)}
                                >
                                  Đóng đủ 100% ({fmtVnd(payMeta.effectiveRemaining)})
                                </Button>
                              </Space>
                            )}
                            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                              {payMeta.isFinalInstallment
                                ? `Đợt ${payMeta.maxDot}/${payMeta.maxDot}: Khóa cứng ${fmtVnd(payMeta.effectiveRemaining)} để tất toán dứt điểm.`
                                : `Đợt 1/${payMeta.maxDot}: Đóng đủ 100% hoặc tối thiểu ${MIN_FIRST_INSTALLMENT_PERCENT}% tổng hóa đơn (${fmtVnd(minVnpayDot1)}). Phần còn lại sẽ đóng đủ trong Đợt 2/2.`}
                            </div>
                          </div>

                          <div
                            style={{
                              background: '#eff6ff',
                              border: '1px solid #bfdbfe',
                              borderRadius: 10,
                              padding: '12px 14px',
                              marginBottom: 16,
                              fontSize: 12,
                              color: '#1e3a8a',
                              lineHeight: 1.75,
                            }}
                          >
                            <div style={{ fontWeight: 700, marginBottom: 4 }}>
                              Thông tin thẻ test VNPay Sandbox (Ngân hàng NCB):
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                              <span>
                                Số thẻ: <strong>9704198526191432198</strong>
                              </span>
                              <Button
                                size="small"
                                type="link"
                                icon={<CopyOutlined />}
                                style={{ padding: 0 }}
                                onClick={() => onCopy('9704198526191432198', 'Số thẻ test NCB')}
                              >
                                Copy số thẻ
                              </Button>
                            </div>
                            <div>
                              Tên chủ thẻ: <strong>NGUYEN VAN A</strong> &nbsp;|&nbsp; Ngày phát hành: <strong>07/15</strong> &nbsp;|&nbsp; Mã OTP: <strong>123456</strong>
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <Space>
                              <Button onClick={onClose}>Đóng</Button>
                              <Button
                                type="primary"
                                size="large"
                                loading={vnpayLoading}
                                disabled={!paymentConfig.vnpayConfigured || payMeta.isBlockedByPending}
                                icon={<CreditCardOutlined />}
                                onClick={onPayWithVnpay}
                              >
                                Thanh toán qua VNPay ({fmtVnd(displayVnpayAmount)})
                              </Button>
                            </Space>
                          </div>
                        </>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'VIETQR',
                  label: (
                    <span>
                      <QrcodeOutlined style={{ marginRight: 6 }} />
                      Chuyển khoản VietQR (Gửi biên lai)
                    </span>
                  ),
                  children: (
                    <div style={{ paddingTop: 4 }}>
                      <Row gutter={[16, 16]}>
                        <Col xs={24} sm={11}>
                          <div
                            style={{
                              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                              padding: 14,
                              borderRadius: 12,
                              border: '1px solid #bfdbfe',
                              textAlign: 'center',
                            }}
                          >
                            <div style={{ fontWeight: 700, color: '#1e40af', fontSize: 13, marginBottom: 8 }}>
                              QUÉT MÃ VIETQR NGÂN HÀNG THẬT
                            </div>
                            <div
                              style={{
                                background: '#ffffff',
                                padding: 8,
                                borderRadius: 10,
                                display: 'inline-block',
                                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                              }}
                            >
                              <img
                                src={buildVietQrImageUrl(paymentConfig, displayVietQrAmount, invoice.maHoaDon)}
                                alt="Mã VietQR chuyển khoản"
                                style={{ width: 205, height: 'auto', display: 'block', borderRadius: 6 }}
                              />
                            </div>
                            <div style={{ marginTop: 10, fontSize: 12, color: '#1e3a8a', textAlign: 'left', lineHeight: 1.7 }}>
                              <div>Ngân hàng: <strong>{paymentConfig.bankName}</strong></div>
                              <div>Chủ TK: <strong>{paymentConfig.accountName}</strong></div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>STK: <strong>{paymentConfig.accountNo}</strong></span>
                                <Button
                                  type="link"
                                  size="small"
                                  icon={<CopyOutlined />}
                                  style={{ padding: 0 }}
                                  onClick={() => onCopy(paymentConfig.accountNo, 'Số tài khoản')}
                                />
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>Nội dung: <strong style={{ color: '#2563eb' }}>{invoice.maHoaDon}</strong></span>
                                <Button
                                  type="link"
                                  size="small"
                                  icon={<CopyOutlined />}
                                  style={{ padding: 0 }}
                                  onClick={() => onCopy(invoice.maHoaDon, 'Nội dung CK')}
                                />
                              </div>
                            </div>
                          </div>
                        </Col>

                        <Col xs={24} sm={13}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                Số tiền chuyển khoản (VNĐ)
                              </div>
                              <InputNumber
                                style={{ width: '100%' }}
                                min={payMeta.isFinalInstallment ? payMeta.effectiveRemaining : minOtherDot1}
                                max={payMeta.effectiveRemaining}
                                step={100000}
                                disabled={payMeta.isFinalInstallment || payMeta.isBlockedByPending}
                                value={displayVietQrAmount}
                                onChange={(v) => onChangeVietQrAmount(Number(v || 0))}
                                formatter={formatMoneyInput}
                              />
                              {!payMeta.isFinalInstallment && !payMeta.isBlockedByPending && (
                                <Space size={6} wrap style={{ marginTop: 6 }}>
                                  {minOtherDot1 < payMeta.effectiveRemaining && (
                                    <Button size="small" onClick={() => onChangeVietQrAmount(minOtherDot1)}>
                                      Tối thiểu 20% ({fmtVnd(minOtherDot1)})
                                    </Button>
                                  )}
                                  <Button
                                    size="small"
                                    type="primary"
                                    ghost
                                    onClick={() => onChangeVietQrAmount(payMeta.effectiveRemaining)}
                                  >
                                    Đóng đủ ({fmtVnd(payMeta.effectiveRemaining)})
                                  </Button>
                                </Space>
                              )}
                            </div>

                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                Ảnh chụp biên lai chuyển khoản <span style={{ color: '#dc2626' }}>*</span>
                              </div>
                              <Upload
                                accept="image/*"
                                listType="picture"
                                maxCount={1}
                                fileList={receiptFileList}
                                beforeUpload={() => false}
                                onChange={({ fileList }) => onChangeReceiptFileList(fileList)}
                              >
                                <Button icon={<UploadOutlined />} block disabled={payMeta.isBlockedByPending}>
                                  Chọn ảnh chụp giao dịch thành công
                                </Button>
                              </Upload>
                              <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                                Hệ thống chỉ gạch nợ sau khi Chủ trọ đối chiếu ảnh biên lai này.
                              </div>
                            </div>

                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                Mã giao dịch ngân hàng (nếu có)
                              </div>
                              <Input
                                placeholder="VD: FT26348123456"
                                value={vietQrMaGiaoDich}
                                onChange={(e) => onChangeVietQrMaGiaoDich(e.target.value)}
                              />
                            </div>

                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                                Ghi chú cho chủ trọ
                              </div>
                              <Input
                                placeholder="VD: Em vừa chuyển khoản qua app MB Bank..."
                                value={vietQrGhiChu}
                                onChange={(e) => onChangeVietQrGhiChu(e.target.value)}
                              />
                            </div>
                          </div>
                        </Col>
                      </Row>

                      <div style={{ textAlign: 'right', marginTop: 18 }}>
                        <Space>
                          <Button onClick={onClose}>Đóng</Button>
                          <Button
                            type="primary"
                            loading={vietQrSubmitting}
                            disabled={payMeta.isBlockedByPending}
                            icon={<UploadOutlined />}
                            onClick={onSubmitVietQrReceipt}
                          >
                            Gửi biên lai chờ chủ trọ duyệt
                          </Button>
                        </Space>
                      </div>
                    </div>
                  ),
                },
              ]}
            />
          ) : (
            <Form form={payForm} layout="vertical" onFinish={onConfirmDirectPayment}>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label="Người thu tiền / Xác nhận"
                    name="nguoiXacNhan"
                    rules={[{ required: true, message: 'Vui lòng nhập tên người thu tiền' }]}
                  >
                    <Input
                      prefix={<UserOutlined style={{ color: '#2563eb' }} />}
                      placeholder="Tên người thu tiền"
                      disabled={!isManagerOrAdmin}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label="Ngày thu tiền"
                    name="ngayThu"
                    rules={[{ required: true, message: 'Vui lòng chọn ngày thu tiền' }]}
                  >
                    <Input type="date" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                label={
                  payMeta.isFinalInstallment
                    ? `Số tiền thu Đợt ${payMeta.maxDot}/${payMeta.maxDot} — Đợt cuối (VNĐ)`
                    : `Số tiền thu Đợt 1/${payMeta.maxDot} (VNĐ)`
                }
                name="soTienTra"
                rules={[
                  { required: true, message: 'Vui lòng nhập số tiền thanh toán' },
                  {
                    validator: (_, val) => {
                      const num = Number(val || 0);
                      if (payMeta.isFinalInstallment) {
                        if (num !== invoice.conLai) {
                          return Promise.reject(
                            new Error(`Đợt cuối bắt buộc thu đủ ${fmtVnd(invoice.conLai)}!`)
                          );
                        }
                        return Promise.resolve();
                      }
                      if (num < invoice.conLai && num < minOtherDot1) {
                        return Promise.reject(
                          new Error(
                            `Đợt 1/${payMeta.maxDot} tối thiểu ${MIN_FIRST_INSTALLMENT_PERCENT}% tổng hóa đơn (${fmtVnd(minOtherDot1)}) hoặc thu đủ ${fmtVnd(invoice.conLai)}!`
                          )
                        );
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
                extra={
                  payMeta.isFinalInstallment ? (
                    <span style={{ color: '#dc2626', fontWeight: 500 }}>
                      Khóa cứng 100% số tiền còn nợ ({fmtVnd(invoice.conLai)}) cho đợt cuối.
                    </span>
                  ) : (
                    <Space size={8} wrap style={{ marginTop: 4 }}>
                      <span>
                        Đóng đủ 100% hoặc tối thiểu {MIN_FIRST_INSTALLMENT_PERCENT}% ({fmtVnd(minOtherDot1)}).
                      </span>
                      {minOtherDot1 < invoice.conLai && (
                        <Button
                          size="small"
                          onClick={() => {
                            payForm.setFieldValue('soTienTra', minOtherDot1);
                            onChangeDirectTransferAmount(minOtherDot1);
                          }}
                        >
                          20% ({fmtVnd(minOtherDot1)})
                        </Button>
                      )}
                      <Button
                        size="small"
                        type="link"
                        style={{ padding: 0 }}
                        onClick={() => {
                          payForm.setFieldValue('soTienTra', invoice.conLai);
                          onChangeDirectTransferAmount(invoice.conLai);
                        }}
                      >
                        Thu đủ 100%
                      </Button>
                    </Space>
                  )
                }
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={payMeta.isFinalInstallment ? invoice.conLai : minOtherDot1}
                  max={invoice.conLai}
                  step={100000}
                  disabled={payMeta.isFinalInstallment}
                  onChange={(val) => onChangeDirectTransferAmount(Number(val || 0))}
                  formatter={formatMoneyInput}
                />
              </Form.Item>

              <Form.Item label="Phương thức thu tiền" name="phuongThuc">
                <Radio.Group
                  value={payMethod}
                  onChange={(e) => onChangePayMethod(e.target.value)}
                  buttonStyle="solid"
                >
                  <Radio.Button value="CHUYEN_KHOAN">📱 Chuyển Khoản (VietQR)</Radio.Button>
                  <Radio.Button value="TIEN_MAT">💵 Tiền Mặt</Radio.Button>
                </Radio.Group>
              </Form.Item>

              {payMethod === 'CHUYEN_KHOAN' && (
                <>
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                      padding: 14,
                      borderRadius: 12,
                      marginBottom: 14,
                      border: '1px solid #bfdbfe',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 16,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div
                      style={{
                        background: '#fff',
                        padding: 6,
                        borderRadius: 10,
                        boxShadow: '0 4px 10px rgba(15, 23, 42, 0.08)',
                      }}
                    >
                      <img
                        src={buildVietQrImageUrl(paymentConfig, directTransferAmount || invoice.conLai, invoice.maHoaDon)}
                        alt="VietQR thu tiền"
                        style={{ width: 135, height: 'auto', display: 'block', borderRadius: 6 }}
                      />
                    </div>
                    <div style={{ fontSize: 13, color: '#1e3a8a', lineHeight: 1.8, flex: 1 }}>
                      <div style={{ fontWeight: 700, color: '#1e40af', marginBottom: 4 }}>
                        MÃ VIETQR ĐƯA KHÁCH QUÉT TRỰC TIẾP
                      </div>
                      <div>🏦 Ngân hàng: <strong>{paymentConfig.bankName}</strong></div>
                      <div>👤 Chủ tài khoản: <strong>{paymentConfig.accountName}</strong></div>
                      <div>🔢 Số tài khoản: <strong>{paymentConfig.accountNo}</strong></div>
                      <div>📝 Nội dung CK: <strong style={{ color: '#2563eb' }}>{invoice.maHoaDon}</strong></div>
                    </div>
                  </div>

                  <Row gutter={12}>
                    <Col span={12}>
                      <Form.Item label="Ngân hàng" name="nganHang">
                        <Input placeholder={paymentConfig.bankName} />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item label="Mã giao dịch ngân hàng (nếu có)" name="maGiaoDich">
                        <Input placeholder="VD: FT2634800123" />
                      </Form.Item>
                    </Col>
                  </Row>
                </>
              )}

              <Form.Item label="Ghi chú thu tiền (không bắt buộc)" name="ghiChu">
                <Input placeholder="VD: Khách đóng tiền mặt tại phòng, đã kiểm đếm đủ..." />
              </Form.Item>

              <div style={{ textAlign: 'right', marginTop: 18 }}>
                <Space>
                  <Button onClick={onClose}>Đóng</Button>
                  <Button
                    type="primary"
                    htmlType="submit"
                    style={{ background: '#059669', borderColor: '#059669' }}
                  >
                    Xác nhận đã thu tiền
                  </Button>
                </Space>
              </div>
            </Form>
          )}
        </div>
      );
    })()}
  </Modal>
);
