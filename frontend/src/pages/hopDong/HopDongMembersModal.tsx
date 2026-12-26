import React from 'react';
import { Alert, Button, Form, Modal, Select, Space } from 'antd';
import type { FormInstance } from 'antd';
import { CrownOutlined, TeamOutlined } from '@ant-design/icons';
import { HopDongItem, NguoiThueItem, PhongItem } from '../../api/mockData';

interface HopDongMembersModalProps {
  contract: HopDongItem | null;
  form: FormInstance;
  phongList: PhongItem[];
  nguoiThueList: NguoiThueItem[];
  onCancel: () => void;
  onFinish: (values: any) => void;
}

export const HopDongMembersModal: React.FC<HopDongMembersModalProps> = ({
  contract,
  form,
  phongList,
  nguoiThueList,
  onCancel,
  onFinish,
}) => {
  const watchedEditRepId = Form.useWatch('nguoiDaiDienId', form) as number | undefined;
  const watchedEditMembers = (Form.useWatch('thanhVienIds', form) as number[] | undefined) || [];

  return (
    <Modal
      title={
        <div>
          <span>
            Quản Lý Người Đại Diện &amp; Ở Chung — {contract?.maHopDong} (Phòng {contract?.maPhong})
          </span>
        </div>
      }
      open={!!contract}
      onCancel={onCancel}
      footer={null}
      width={600}
      destroyOnClose
    >
      {contract && (() => {
        const roomObj = phongList.find((p) => p.id === contract.phongId);
        const maxAllowed = contract.soNguoiToiDa ?? roomObj?.soNguoiToiDa ?? 2;
        const cleanCoResidents = watchedEditMembers.filter((id) => id !== watchedEditRepId);
        const totalPeople = (watchedEditRepId ? 1 : 0) + cleanCoResidents.length;
        const overLimit = totalPeople > maxAllowed;

        return (
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Alert
              type={overLimit ? 'error' : 'info'}
              showIcon
              style={{ marginBottom: 16 }}
              message={
                <span>
                  Quy định phòng {contract.maPhong}: Tối đa <strong>{maxAllowed} người</strong> (1 Người đại diện + tối đa{' '}
                  <strong>{Math.max(0, maxAllowed - 1)}</strong> người ở chung)
                </span>
              }
              description={
                <span>
                  Đang chọn: <strong>{totalPeople} / {maxAllowed} người</strong> (1 đại diện + {cleanCoResidents.length} ở chung).
                  {overLimit ? ' Số lượng đang vượt mức tối đa của phòng!' : ''}
                </span>
              }
            />

            <Form.Item
              label={
                <span>
                  <CrownOutlined style={{ color: '#d97706', marginRight: 6 }} />
                  Người đại diện hợp đồng (Chịu trách nhiệm chính)
                </span>
              }
              name="nguoiDaiDienId"
              rules={[{ required: true, message: 'Vui lòng chọn người đại diện' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Chọn người đại diện"
                onChange={(newRepId: number) => {
                  const cur: number[] = form.getFieldValue('thanhVienIds') || [];
                  if (cur.includes(newRepId)) {
                    form.setFieldValue('thanhVienIds', cur.filter((id) => id !== newRepId));
                  }
                }}
                options={nguoiThueList.map((t) => {
                  const inOtherRoom = Boolean(t.maPhong) && t.hopDongId !== contract.id;
                  const isCurMember =
                    t.hopDongId === contract.id ||
                    Boolean(contract.danhSachNguoiO?.some((m) => m.nguoiThueId === t.id));
                  return {
                    value: t.id,
                    disabled: inOtherRoom,
                    label: `${t.hoTen} (${t.soDienThoai})${isCurMember ? ' [Thành viên phòng này]' : t.maPhong ? ` [Đang ở Phòng ${t.maPhong}]` : ' [Chưa có phòng]'}`,
                  };
                })}
              />
            </Form.Item>

            <Form.Item
              label={
                <span>
                  <TeamOutlined style={{ color: '#0891b2', marginRight: 6 }} />
                  Danh sách người ở chung (Tối đa {Math.max(0, maxAllowed - 1)} người)
                </span>
              }
              name="thanhVienIds"
              rules={[
                {
                  validator: (_, value: number[] | undefined) => {
                    const coCount = (value || []).filter((id) => id !== watchedEditRepId).length;
                    if (1 + coCount > maxAllowed) {
                      return Promise.reject(
                        new Error(
                          `Tổng số người ở (${1 + coCount} người) không được vượt quá ${maxAllowed} người!`
                        )
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <Select
                mode="multiple"
                allowClear
                disabled={maxAllowed <= 1}
                optionFilterProp="label"
                placeholder={
                  maxAllowed <= 1
                    ? 'Phòng chỉ cho phép 1 người ở (không thể thêm người ở chung)'
                    : `Chọn tối đa ${Math.max(0, maxAllowed - 1)} người ở chung`
                }
                options={nguoiThueList
                  .filter((t) => t.id !== watchedEditRepId)
                  .map((t) => {
                    const inOtherRoom = Boolean(t.maPhong) && t.hopDongId !== contract.id;
                    const isCurMember =
                      t.hopDongId === contract.id ||
                      Boolean(contract.danhSachNguoiO?.some((m) => m.nguoiThueId === t.id));
                    return {
                      value: t.id,
                      disabled: inOtherRoom,
                      label: `${t.hoTen} (${t.soDienThoai})${isCurMember ? ' [Đang ở phòng này]' : t.maPhong ? ` [Đang ở Phòng ${t.maPhong}]` : ''}`,
                    };
                  })}
              />
            </Form.Item>

            <div style={{ textAlign: 'right', marginTop: 16 }}>
              <Space>
                <Button onClick={onCancel}>Hủy</Button>
                <Button type="primary" htmlType="submit" icon={<TeamOutlined />}>
                  Lưu người đại diện &amp; ở chung
                </Button>
              </Space>
            </div>
          </Form>
        );
      })()}
    </Modal>
  );
};
