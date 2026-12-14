import React, { useEffect, useRef, useState } from 'react';
import { Button, Card, Descriptions, Result, Spin, Tag } from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  FileTextOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { thanhToanApi, VnpayVerifyResponse } from '../../api/services';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDateTimeVN } from '../../utils/formatDate';

export const VnpayReturnPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { refreshAllData } = useData();
  const verifiedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VnpayVerifyResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (verifiedRef.current) return;
    verifiedRef.current = true;

    const queryString = location.search || window.location.search;
    if (!queryString || !queryString.includes('vnp_')) {
      setLoading(false);
      setErrorMsg('Không tìm thấy thông tin giao dịch phản hồi từ cổng VNPay.');
      return;
    }

    (async () => {
      try {
        const res = await thanhToanApi.verifyVnpayReturn(queryString);
        setResult(res);
        if (isAuthenticated) {
          await refreshAllData();
        }
      } catch (err) {
        setErrorMsg(extractApiErrorMessage(err, 'Không thể xác thực giao dịch VNPay với máy chủ!'));
      } finally {
        setLoading(false);
      }
    })();
  }, [location.search, isAuthenticated, refreshAllData]);

  if (loading) {
    return (
      <Card style={{ maxWidth: 680, margin: '40px auto', borderRadius: 16, textAlign: 'center', padding: '48px 24px' }}>
        <Spin size="large" />
        <div style={{ marginTop: 18, fontSize: 16, fontWeight: 600, color: '#0f172a' }}>
          Đang xác thực chữ ký giao dịch VNPay với hệ thống...
        </div>
        <div style={{ marginTop: 6, color: '#64748b', fontSize: 13 }}>
          Vui lòng không đóng trình duyệt trong giây lát.
        </div>
      </Card>
    );
  }

  const isSuccess = Boolean(result?.success);

  return (
    <Card
      style={{
        maxWidth: 720,
        margin: '32px auto',
        borderRadius: 16,
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
      }}
    >
      <Result
        status={isSuccess ? 'success' : 'error'}
        icon={
          isSuccess ? (
            <CheckCircleOutlined style={{ color: '#059669' }} />
          ) : (
            <CloseCircleOutlined style={{ color: '#dc2626' }} />
          )
        }
        title={isSuccess ? 'Thanh toán VNPay thành công!' : 'Thanh toán chưa hoàn tất'}
        subTitle={result?.message || errorMsg || 'Giao dịch đã bị hủy hoặc không hợp lệ.'}
        extra={[
          <Button
            type="primary"
            key="invoices"
            icon={<FileTextOutlined />}
            onClick={() => navigate(isAuthenticated ? '/hoa-don' : '/login')}
          >
            {isAuthenticated ? 'Quay lại danh sách Hóa đơn' : 'Đăng nhập để xem hóa đơn'}
          </Button>,
          <Button
            key="home"
            icon={<HomeOutlined />}
            onClick={() => navigate(isAuthenticated ? '/' : '/login')}
          >
            Về Trang chủ
          </Button>,
        ]}
      />

      {result && (
        <Descriptions
          bordered
          column={1}
          size="small"
          style={{ marginTop: 8 }}
        >
          {result.maHoaDon && (
            <Descriptions.Item label="Hóa đơn">
              <Tag color="blue" style={{ fontWeight: 600 }}>{result.maHoaDon}</Tag>
              {result.maPhong && <Tag color="geekblue">Phòng {result.maPhong}</Tag>}
            </Descriptions.Item>
          )}
          {result.soTien != null && (
            <Descriptions.Item label="Số tiền thanh toán">
              <strong style={{ color: isSuccess ? '#059669' : '#0f172a', fontSize: 15 }}>
                {new Intl.NumberFormat('vi-VN').format(Number(result.soTien))} đ
              </strong>
            </Descriptions.Item>
          )}
          {result.maGiaoDich && (
            <Descriptions.Item label="Mã tham chiếu hệ thống">{result.maGiaoDich}</Descriptions.Item>
          )}
          {result.vnpTransactionNo && (
            <Descriptions.Item label="Mã giao dịch VNPay">{result.vnpTransactionNo}</Descriptions.Item>
          )}
          {result.nganHang && (
            <Descriptions.Item label="Ngân hàng / Cổng">{result.nganHang}</Descriptions.Item>
          )}
          {result.ngayThanhToan && (
            <Descriptions.Item label="Thời gian ghi nhận">
              {formatDateTimeVN(result.ngayThanhToan)}
            </Descriptions.Item>
          )}
          <Descriptions.Item label="Mã phản hồi (ResponseCode)">
            <Tag color={isSuccess ? 'success' : 'error'}>{result.code}</Tag>
          </Descriptions.Item>
        </Descriptions>
      )}
    </Card>
  );
};
