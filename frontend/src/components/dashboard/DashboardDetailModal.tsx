import React from 'react';
import { Button, Modal, Table, Tabs } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DownloadOutlined } from '@ant-design/icons';
import { MonthlyRow, RoomComparisonRow, formatVND } from './dashboardTypes';

interface DashboardDetailModalProps {
  open: boolean;
  monthlyTableDesc: MonthlyRow[];
  monthlyColumns: ColumnsType<MonthlyRow>;
  roomComparisonRows: RoomComparisonRow[];
  roomColumns: ColumnsType<RoomComparisonRow>;
  onClose: () => void;
  onExportCSV: () => void;
}

export const DashboardDetailModal: React.FC<DashboardDetailModalProps> = ({
  open,
  monthlyTableDesc,
  monthlyColumns,
  roomComparisonRows,
  roomColumns,
  onClose,
  onExportCSV,
}) => (
  <Modal
    open={open}
    onCancel={onClose}
    footer={null}
    width="min(1160px, 94vw)"
    centered
    styles={{ body: { maxHeight: '78vh', overflowY: 'auto' } }}
    title={
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          paddingRight: 28,
        }}
      >
        <span>Bảng Đối Chiếu Thu – Chi – Công Nợ Chi Tiết</span>
        <Button
          size="small"
          icon={<DownloadOutlined />}
          onClick={onExportCSV}
          disabled={monthlyTableDesc.length === 0}
        >
          Xuất báo cáo CSV
        </Button>
      </div>
    }
  >
    <Tabs
      defaultActiveKey="MONTH"
      items={[
        {
          key: 'MONTH',
          label: `Tổng hợp theo Tháng (${monthlyTableDesc.length} kỳ)`,
          children: (
            <Table
              columns={monthlyColumns}
              dataSource={monthlyTableDesc}
              rowKey="key"
              pagination={{
                defaultPageSize: 5,
                showSizeChanger: true,
                pageSizeOptions: ['5', '8', '10', '20'],
                size: 'small',
                showTotal: (total, range) => `${range[0]}–${range[1]} / ${total} kỳ`,
              }}
              scroll={{ x: 'max-content' }}
              size="small"
              summary={(pageData) => {
                if (pageData.length === 0) return null;
                const sum = monthlyTableDesc.reduce(
                  (acc, r) => ({
                    tienPhong: acc.tienPhong + r.tienPhong,
                    tienDien: acc.tienDien + r.tienDien,
                    tienNuoc: acc.tienNuoc + r.tienNuoc,
                    tienDichVu: acc.tienDichVu + r.tienDichVu,
                    suaChuaKhach: acc.suaChuaKhach + r.tienSuaChuaKhach,
                    tongPhaiThu: acc.tongPhaiThu + r.tongPhaiThu,
                    daThu: acc.daThu + r.daThu,
                    conNo: acc.conNo + r.conNo,
                    baoTri: acc.baoTri + r.chiBaoTriChuTro,
                    rong: acc.rong + r.dongTienRong,
                  }),
                  {
                    tienPhong: 0,
                    tienDien: 0,
                    tienNuoc: 0,
                    tienDichVu: 0,
                    suaChuaKhach: 0,
                    tongPhaiThu: 0,
                    daThu: 0,
                    conNo: 0,
                    baoTri: 0,
                    rong: 0,
                  }
                );
                const rate =
                  sum.tongPhaiThu > 0 ? Math.round((sum.daThu / sum.tongPhaiThu) * 1000) / 10 : 0;
                return (
                  <Table.Summary.Row style={{ background: '#f8fafc', fontWeight: 700 }}>
                    <Table.Summary.Cell index={0}>Tổng cộng</Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">{formatVND(sum.tienPhong)}</Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">{formatVND(sum.tienDien)}</Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">{formatVND(sum.tienNuoc)}</Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">{formatVND(sum.tienDichVu)}</Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">{formatVND(sum.suaChuaKhach)}</Table.Summary.Cell>
                    <Table.Summary.Cell index={6} align="right">
                      <span style={{ color: '#1d4ed8' }}>{formatVND(sum.tongPhaiThu)}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={7} align="right">
                      <span style={{ color: '#059669' }}>{formatVND(sum.daThu)}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={8} align="right">
                      <span style={{ color: '#dc2626' }}>{formatVND(sum.conNo)}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={9} align="right">
                      <span style={{ color: '#ea580c' }}>{formatVND(sum.baoTri)}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={10} align="right">
                      <span style={{ color: '#7c3aed' }}>{formatVND(sum.rong)}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={11} align="center">{rate}%</Table.Summary.Cell>
                  </Table.Summary.Row>
                );
              }}
            />
          ),
        },
        {
          key: 'ROOM',
          label: `Đối chiếu theo Phòng (${roomComparisonRows.length} phòng)`,
          children: (
            <Table
              columns={roomColumns}
              dataSource={roomComparisonRows}
              rowKey="key"
              pagination={{
                defaultPageSize: 5,
                showSizeChanger: true,
                pageSizeOptions: ['5', '8', '10', '20'],
                size: 'small',
                showTotal: (total, range) => `${range[0]}–${range[1]} / ${total} phòng`,
              }}
              scroll={{ x: 'max-content' }}
              size="small"
            />
          ),
        },
      ]}
    />
  </Modal>
);
