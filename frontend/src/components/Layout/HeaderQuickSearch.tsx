import React, { useMemo, useState } from 'react';
import { Button, Empty, Input, Popover, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { matchesSearch } from '../../utils/vietnameseSearch';
import { formatCurrencyVND } from '../../utils/formatCurrency';
import { VaiTro } from '../../types';

interface HeaderQuickSearchProps {
  isMobile: boolean;
}

export const HeaderQuickSearch: React.FC<HeaderQuickSearchProps> = ({ isMobile }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const { user, role } = useAuth();
  const { phongList, nguoiThueList, hopDongList, hoaDonList } = useData();
  const navigate = useNavigate();

  const quickSearchResults = useMemo(() => {
    if (!searchQuery.trim()) {
      return { rooms: [], tenants: [], contracts: [], invoices: [], total: 0 };
    }
    const isTenant = role === VaiTro.NGUOI_THUE;
    const matchTenantRoom = (phongId?: number, maPhong?: string) =>
      (user?.phongId != null && phongId === user.phongId) ||
      (user?.maPhong != null && maPhong === user.maPhong);

    const roomsPool = isTenant
      ? phongList.filter((p) => matchTenantRoom(p.id, p.maPhong))
      : phongList;
    const tenantsPool = isTenant ? [] : nguoiThueList;
    const contractsPool = isTenant
      ? hopDongList.filter((hd) => matchTenantRoom(hd.phongId, hd.maPhong))
      : hopDongList;
    const invoicesPool = isTenant
      ? hoaDonList.filter((inv) => matchTenantRoom(inv.phongId, inv.maPhong))
      : hoaDonList;

    const rooms = roomsPool
      .filter((p) =>
        matchesSearch(searchQuery, p.maPhong, p.tenPhong, p.tenKhu, p.nguoiDaiDienTen)
      )
      .slice(0, 4);

    const tenants = tenantsPool
      .filter((nt) =>
        matchesSearch(searchQuery, nt.hoTen, nt.soDienThoai, nt.cccd, nt.email, nt.maPhong)
      )
      .slice(0, 4);

    const contracts = contractsPool
      .filter((hd) =>
        matchesSearch(searchQuery, hd.maHopDong, hd.maPhong, hd.tenNguoiDaiDien)
      )
      .slice(0, 4);

    const invoices = invoicesPool
      .filter((inv) =>
        matchesSearch(searchQuery, inv.maHoaDon, inv.maPhong, inv.tenNguoiThue)
      )
      .slice(0, 4);

    return {
      rooms,
      tenants,
      contracts,
      invoices,
      total: rooms.length + tenants.length + contracts.length + invoices.length,
    };
  }, [searchQuery, role, user?.phongId, user?.maPhong, phongList, nguoiThueList, hopDongList, hoaDonList]);

  const renderSearchInput = (fullWidth = false) => (
    <Input
      prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
      placeholder="Tìm nhanh mã phòng, tên khách, số hóa đơn..."
      value={searchQuery}
      onChange={(e) => {
        setSearchQuery(e.target.value);
        setSearchOpen(true);
      }}
      onFocus={() => {
        if (searchQuery.trim()) setSearchOpen(true);
      }}
      style={{
        width: fullWidth ? '100%' : 320,
        borderRadius: 20,
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
      }}
      allowClear
    />
  );

  const renderSearchPopoverContent = () => (
    <div style={{ width: 'min(420px, 90vw)', maxHeight: 400, overflowY: 'auto' }}>
      {quickSearchResults.total === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={`Không tìm thấy kết quả cho "${searchQuery.trim()}"`}
          style={{ margin: '14px 0' }}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {quickSearchResults.rooms.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                PHÒNG TRỌ
              </div>
              {quickSearchResults.rooms.map((p) => (
                <div
                  key={`room-${p.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate('/phong');
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <Tag color="blue" style={{ marginRight: 6 }}>{p.maPhong}</Tag>
                    <strong style={{ fontSize: 13 }}>{p.tenPhong || p.maPhong}</strong>
                    <span style={{ fontSize: 12, color: '#64748b', marginLeft: 6 }}>({p.tenKhu})</span>
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Xem →</span>
                </div>
              ))}
            </div>
          )}

          {quickSearchResults.tenants.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                NGƯỜI THUÊ
              </div>
              {quickSearchResults.tenants.map((nt) => (
                <div
                  key={`tenant-${nt.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate('/nguoi-thue');
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <strong style={{ fontSize: 13 }}>{nt.hoTen}</strong>
                    {nt.soDienThoai && (
                      <span style={{ fontSize: 12, color: '#64748b', marginLeft: 6 }}>
                        • {nt.soDienThoai}
                      </span>
                    )}
                    {nt.maPhong && (
                      <Tag color="geekblue" style={{ marginLeft: 6 }}>{nt.maPhong}</Tag>
                    )}
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Xem →</span>
                </div>
              ))}
            </div>
          )}

          {quickSearchResults.contracts.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                HỢP ĐỒNG THUÊ
              </div>
              {quickSearchResults.contracts.map((hd) => (
                <div
                  key={`hd-${hd.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate('/hop-dong');
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <Tag color="purple" style={{ marginRight: 6 }}>{hd.maHopDong}</Tag>
                    <strong style={{ fontSize: 13 }}>Phòng {hd.maPhong}</strong>
                    <span style={{ fontSize: 12, color: '#64748b', marginLeft: 6 }}>
                      • {hd.tenNguoiDaiDien}
                    </span>
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Xem →</span>
                </div>
              ))}
            </div>
          )}

          {quickSearchResults.invoices.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                HÓA ĐƠN &amp; CÔNG NỢ
              </div>
              {quickSearchResults.invoices.map((inv) => (
                <div
                  key={`inv-${inv.id}`}
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/hoa-don?phongId=${inv.phongId}&maPhong=${encodeURIComponent(inv.maPhong)}`);
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#f8fafc',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    <strong style={{ fontSize: 13, color: '#1d4ed8' }}>{inv.maHoaDon}</strong>
                    <Tag color="blue" style={{ marginLeft: 6 }}>{inv.maPhong}</Tag>
                    {inv.conLai > 0 && (
                      <Tag color="error" style={{ marginLeft: 4 }}>
                        Nợ {formatCurrencyVND(inv.conLai)}
                      </Tag>
                    )}
                  </span>
                  <span style={{ fontSize: 12, color: '#2563eb' }}>Mở →</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Popover
        content={
          <div style={{ width: 'min(340px, 86vw)' }}>
            {renderSearchInput(true)}
            {searchQuery.trim().length > 0 && (
              <div style={{ marginTop: 10 }}>{renderSearchPopoverContent()}</div>
            )}
          </div>
        }
        trigger="click"
        placement="bottomLeft"
        open={searchOpen}
        onOpenChange={(visible) => setSearchOpen(visible)}
      >
        <Button
          type="text"
          shape="circle"
          icon={<SearchOutlined style={{ fontSize: 17, color: '#475569' }} />}
          aria-label="Tìm kiếm nhanh"
        />
      </Popover>
    );
  }

  return (
    <Popover
      content={renderSearchPopoverContent()}
      trigger="click"
      placement="bottomLeft"
      open={searchOpen && searchQuery.trim().length > 0}
      onOpenChange={(visible) => setSearchOpen(visible)}
    >
      {renderSearchInput(false)}
    </Popover>
  );
};
