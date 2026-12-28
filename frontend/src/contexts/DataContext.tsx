import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { notification } from 'antd';
import {
  createRealtimeClient,
  RealtimeConnectionStatus,
  RealtimeEventPayload,
} from '../api/realtimeClient';
import {
  PhongItem,
  HopDongItem,
  HoaDonItem,
  NguoiThueItem,
  ChiSoDienNuocItem,
  DichVuItem,
  YeuCauSuaChuaItem,
  KhuNhaItem,
} from '../api/mockData';
import { TrangThaiPhong, VaiTro } from '../types';
import {
  khuNhaApi,
  phongApi,
  nguoiThueApi,
  hopDongApi,
  chiSoApi,
  dichVuApi,
  hoaDonApi,
  suaChuaApi,
  dashboardApi,
  thongBaoApi,
  ThongBaoItem,
  CreateHoaDonPayload,
  CapNhatDienNuocHoaDonPayload,
  DashboardThongKe,
  ThanhLyResponse,
} from '../api/services';
import {
  extractApiErrorMessage,
  getStoredRefreshToken,
  refreshAccessTokenSingleFlight,
} from '../api/axiosClient';
import { getTodayVNISO } from '../utils/formatDate';
import { useAuth } from './AuthContext';
import axios from 'axios';

export interface ActionResult<T = undefined> {
  success: boolean;
  message?: string;
  data?: T;
}

interface DataContextType {
  // Dữ liệu thời gian thực đồng bộ từ Backend Spring Boot + MySQL
  phongList: PhongItem[];
  hopDongList: HopDongItem[];
  hoaDonList: HoaDonItem[];
  nguoiThueList: NguoiThueItem[];
  chiSoList: ChiSoDienNuocItem[];
  dichVuList: DichVuItem[];
  yeuCauList: YeuCauSuaChuaItem[];
  khuNhaList: KhuNhaItem[];
  thongBaoList: ThongBaoItem[];
  unreadThongBaoCount: number;
  dashboardStats: DashboardThongKe | null;
  loading: boolean;
  backendError: string | null;
  realtimeStatus: RealtimeConnectionStatus;
  realtimeVersion: number;
  lastRealtimeEvent: RealtimeEventPayload | null;
  refreshAllData: (options?: { silent?: boolean }) => Promise<void>;
  markThongBaoRead: (id: number) => Promise<void>;
  markAllThongBaoRead: () => Promise<void>;

  // Nghiệp vụ Hợp đồng & Đồng bộ trạng thái phòng
  createHopDong: (
    data: Omit<HopDongItem, 'id' | 'maHopDong'> & { maHopDong?: string; thanhVienIds?: number[] }
  ) => Promise<ActionResult<HopDongItem>>;
  updateHopDong: (
    contractId: number,
    payload: {
      tienThue: number;
      tienCoc: number;
      chuKyThanhToan: number;
      ngayThanhToanHangThang: number;
      quyDinh?: string;
    }
  ) => Promise<ActionResult<HopDongItem>>;
  liquidateHopDong: (
    contractId: number,
    ghiChu?: string,
    tienBoiThuong?: number,
    matCoc?: boolean,
    ngayTraPhong?: string,
    xacNhanBoQuaThieuDuLieu?: boolean
  ) => Promise<ActionResult<ThanhLyResponse>>;
  cancelHopDong: (contractId: number, lyDo?: string) => Promise<ActionResult>;
  renewHopDong: (
    contractId: number,
    ngayKetThucMoi: string,
    tienThueMoi?: number,
    ghiChu?: string
  ) => Promise<ActionResult<HopDongItem>>;
  updateThanhVienHopDong: (
    contractId: number,
    nguoiDaiDienId: number,
    thanhVienIds: number[]
  ) => Promise<ActionResult<HopDongItem>>;
  deleteHopDong: (contractId: number) => Promise<ActionResult>;
  getAvailableRoomsForContract: () => PhongItem[];

  // Nghiệp vụ Phòng
  addPhong: (phong: Omit<PhongItem, 'id'>) => Promise<ActionResult>;
  updatePhong: (phong: PhongItem) => Promise<ActionResult>;
  updatePhongStatus: (phongId: number, trangThai: TrangThaiPhong) => Promise<ActionResult>;
  deletePhong: (phongId: number) => Promise<ActionResult>;

  // Nghiệp vụ Hóa đơn & Công nợ
  createHoaDon: (payload: CreateHoaDonPayload) => Promise<ActionResult<HoaDonItem>>;
  capNhatDienNuocHoaDon: (
    invoiceId: number,
    payload: CapNhatDienNuocHoaDonPayload
  ) => Promise<ActionResult<HoaDonItem>>;
  payHoaDon: (
    invoiceId: number,
    soTienTra: number,
    phuongThuc: 'TIEN_MAT' | 'CHUYEN_KHOAN',
    ghiChu?: string,
    nganHang?: string,
    maGiaoDich?: string,
    nguoiXacNhan?: string,
    ngayThanhToan?: string
  ) => Promise<ActionResult<HoaDonItem>>;
  cancelHoaDon: (invoiceId: number) => Promise<ActionResult>;

  // Nghiệp vụ Điện nước
  addChiSo: (chiSo: Omit<ChiSoDienNuocItem, 'id'>) => Promise<ActionResult>;

  // Nghiệp vụ Khách thuê
  addNguoiThue: (
    tenant: Omit<NguoiThueItem, 'id'> & {
      capTaiKhoan?: boolean;
      matKhau?: string;
      phongId?: number | null;
      laNguoiDaiDien?: boolean;
    }
  ) => Promise<ActionResult>;
  updateNguoiThue: (
    tenant: NguoiThueItem & {
      capTaiKhoan?: boolean;
      matKhau?: string;
      phongId?: number | null;
      laNguoiDaiDien?: boolean;
    }
  ) => Promise<ActionResult>;
  deleteNguoiThue: (tenantId: number) => Promise<ActionResult>;

  // Nghiệp vụ Sửa chữa / Dịch vụ
  addYeuCau: (yeuCau: Omit<YeuCauSuaChuaItem, 'id' | 'maYeuCau'>) => Promise<ActionResult>;
  updateYeuCau: (yeuCau: YeuCauSuaChuaItem) => Promise<ActionResult>;
  addDichVu: (dichVu: Omit<DichVuItem, 'id'>) => Promise<ActionResult>;
  updateDichVu: (dichVu: DichVuItem) => Promise<ActionResult>;
  deleteDichVu: (serviceId: number) => Promise<ActionResult>;
  registerRoomService: (phongId: number, dichVuId: number, soLuong: number) => Promise<ActionResult>;
  updateRoomServiceQuantity: (dichVuPhongId: number, soLuong: number) => Promise<ActionResult>;
  cancelRoomService: (dichVuPhongId: number) => Promise<ActionResult>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role, isAuthenticated, token, logout } = useAuth();

  const [phongList, setPhongList] = useState<PhongItem[]>([]);
  const [hopDongList, setHopDongList] = useState<HopDongItem[]>([]);
  const [hoaDonList, setHoaDonList] = useState<HoaDonItem[]>([]);
  const [nguoiThueList, setNguoiThueList] = useState<NguoiThueItem[]>([]);
  const [chiSoList, setChiSoList] = useState<ChiSoDienNuocItem[]>([]);
  const [dichVuList, setDichVuList] = useState<DichVuItem[]>([]);
  const [yeuCauList, setYeuCauList] = useState<YeuCauSuaChuaItem[]>([]);
  const [khuNhaList, setKhuNhaList] = useState<KhuNhaItem[]>([]);
  const [thongBaoList, setThongBaoList] = useState<ThongBaoItem[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardThongKe | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeConnectionStatus>('disconnected');
  const [realtimeVersion, setRealtimeVersion] = useState<number>(0);
  const [lastRealtimeEvent, setLastRealtimeEvent] = useState<RealtimeEventPayload | null>(null);

  const refreshInFlightRef = useRef<boolean>(false);
  const pendingSilentRefreshRef = useRef<boolean>(false);
  const lastManualRefreshAtRef = useRef<number>(0);
  const debounceTimerRef = useRef<number | null>(null);
  const seenEventIdsRef = useRef<string[]>([]);

  const refreshAllData = useCallback(async (options?: { silent?: boolean }) => {
    if (!isAuthenticated || !token) {
      return;
    }

    const silent = Boolean(options?.silent);
    if (!silent) {
      lastManualRefreshAtRef.current = Date.now();
    }

    if (refreshInFlightRef.current) {
      pendingSilentRefreshRef.current = true;
      return;
    }

    refreshInFlightRef.current = true;
    if (!silent) {
      setLoading(true);
      setBackendError(null);
    }

    try {
      const isTenant = role === VaiTro.NGUOI_THUE;

      const [
        khuRes,
        phongRes,
        hopDongRes,
        hoaDonRes,
        chiSoRes,
        dichVuRes,
        suaChuaRes,
        statsRes,
        nguoiThueRes,
        thongBaoRes,
      ] = await Promise.allSettled([
        khuNhaApi.getAll(),
        phongApi.getAll(),
        hopDongApi.getAll(),
        hoaDonApi.getAll(),
        chiSoApi.getAll(),
        dichVuApi.getAll(),
        suaChuaApi.getAll(),
        dashboardApi.getThongKe(),
        isTenant ? Promise.resolve<NguoiThueItem[]>([]) : nguoiThueApi.getAll(),
        thongBaoApi.getMyNotifications(),
      ]);

      // Kiểm tra nếu bị lỗi kết nối, 401 hết hạn JWT hoặc 403 Access Denied toàn bộ (token không hợp lệ)
      const apiResults = isTenant
        ? [
            khuRes,
            phongRes,
            hopDongRes,
            hoaDonRes,
            chiSoRes,
            dichVuRes,
            suaChuaRes,
            statsRes,
            thongBaoRes,
          ]
        : [
            khuRes,
            phongRes,
            hopDongRes,
            hoaDonRes,
            chiSoRes,
            dichVuRes,
            suaChuaRes,
            statsRes,
            nguoiThueRes,
            thongBaoRes,
          ];
      const rejected = apiResults.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;

      if (rejected) {
        if (axios.isAxiosError(rejected.reason) && rejected.reason.response?.status === 401) {
          logout();
          return;
        }
        const allFailed = apiResults.every((r) => r.status === 'rejected');
        if (allFailed) {
          const allForbidden = apiResults.every(
            (r) =>
              r.status === 'rejected' &&
              axios.isAxiosError(r.reason) &&
              r.reason.response?.status === 403
          );
          if (allForbidden) {
            logout();
            return;
          }
          setBackendError(extractApiErrorMessage(rejected.reason));
          return;
        }
      }

      if (khuRes.status === 'fulfilled') setKhuNhaList(khuRes.value);
      if (phongRes.status === 'fulfilled') setPhongList(phongRes.value);
      if (hopDongRes.status === 'fulfilled') setHopDongList(hopDongRes.value);
      if (hoaDonRes.status === 'fulfilled') setHoaDonList(hoaDonRes.value);
      if (chiSoRes.status === 'fulfilled') setChiSoList(chiSoRes.value);
      if (dichVuRes.status === 'fulfilled') setDichVuList(dichVuRes.value);
      if (suaChuaRes.status === 'fulfilled') setYeuCauList(suaChuaRes.value);
      if (statsRes.status === 'fulfilled') setDashboardStats(statsRes.value);
      if (nguoiThueRes.status === 'fulfilled') setNguoiThueList(nguoiThueRes.value);
      if (thongBaoRes.status === 'fulfilled') setThongBaoList(thongBaoRes.value);
    } catch (err) {
      if (!silent) {
        setBackendError(extractApiErrorMessage(err));
      }
    } finally {
      refreshInFlightRef.current = false;
      if (!silent) {
        setLoading(false);
      }
      if (pendingSilentRefreshRef.current) {
        pendingSilentRefreshRef.current = false;
        void refreshAllData({ silent: true });
      }
    }
  }, [isAuthenticated, token, role, logout]);

  const scheduleSilentRefresh = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void refreshAllData({ silent: true });
    }, 350);
  }, [refreshAllData]);

  // Tự động tải dữ liệu thật từ Backend mỗi khi đăng nhập hoặc đổi vai trò
  useEffect(() => {
    if (isAuthenticated && token) {
      void refreshAllData();
    } else {
      setPhongList([]);
      setHopDongList([]);
      setHoaDonList([]);
      setNguoiThueList([]);
      setChiSoList([]);
      setDichVuList([]);
      setYeuCauList([]);
      setKhuNhaList([]);
      setThongBaoList([]);
      setDashboardStats(null);
      setBackendError(null);
      setLastRealtimeEvent(null);
      setRealtimeStatus('disconnected');
    }
  }, [isAuthenticated, token, role, refreshAllData]);

  // Kết nối luồng Realtime SSE theo JWT phiên đăng nhập
  useEffect(() => {
    if (!isAuthenticated || !token) {
      setRealtimeStatus('disconnected');
      return;
    }

    seenEventIdsRef.current = [];
    const client = createRealtimeClient({
      token,
      onStatusChange: (status) => {
        setRealtimeStatus(status);
      },
      onAuthError: () => {
        if (getStoredRefreshToken()) {
          void refreshAccessTokenSingleFlight().then((res) => {
            if (!res) {
              logout();
            }
          });
        } else {
          logout();
        }
      },
      onReconnectSuccess: () => {
        scheduleSilentRefresh();
      },
      onEvent: (event) => {
        if (event.eventId) {
          if (seenEventIdsRef.current.includes(event.eventId)) {
            return;
          }
          seenEventIdsRef.current.push(event.eventId);
          if (seenEventIdsRef.current.length > 100) {
            seenEventIdsRef.current.shift();
          }
        }

        if (event.type === 'FORCE_LOGOUT') {
          notification.error({
            message: 'Phiên đăng nhập đã kết thúc',
            description:
              event.message || 'Tài khoản của bạn đã bị khóa hoặc thu hồi quyền truy cập!',
            placement: 'topRight',
            duration: 6,
          });
          logout();
          return;
        }

        if (event.type === 'NOTIFICATION') {
          const notifType = event.notificationType || '';
          const level: 'success' | 'warning' | 'info' =
            notifType === 'HOA_DON_QUA_HAN' || notifType === 'CANH_BAO_THU_TIEN'
              ? 'warning'
              : notifType === 'THANH_TOAN_THANH_CONG' || notifType === 'HOP_DONG_TAO_MOI'
                ? 'success'
                : 'info';

          notification[level]({
            message: event.title || 'Thông báo mới',
            description: event.message || 'Bạn có thông báo mới từ hệ thống Phòng Trọ Xanh.',
            placement: 'topRight',
            duration: 5,
          });

          setLastRealtimeEvent(event);
          setRealtimeVersion((v) => v + 1);
          scheduleSilentRefresh();
          return;
        }

        if (event.type === 'DATA_CHANGED') {
          setLastRealtimeEvent(event);
          setRealtimeVersion((v) => v + 1);

          const isSameActor =
            Boolean(event.actorEmail) &&
            Boolean(user?.email) &&
            event.actorEmail!.toLowerCase() === user!.email.toLowerCase();
          const justRefreshedManually = Date.now() - lastManualRefreshAtRef.current < 1500;

          if (isSameActor && justRefreshedManually) {
            return;
          }
          scheduleSilentRefresh();
        }
      },
    });

    return () => {
      client.close();
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [isAuthenticated, token, role, user?.email, logout, scheduleSilentRefresh]);

  const unreadThongBaoCount = thongBaoList.filter((tb) => !tb.daDoc).length;

  const markThongBaoRead = async (id: number) => {
    setThongBaoList((prev) =>
      prev.map((tb) => (tb.id === id ? { ...tb, daDoc: true } : tb))
    );
    try {
      await thongBaoApi.markAsRead(id);
    } catch {
      // Bỏ qua lỗi mạng khi đồng bộ trạng thái đã đọc
    }
  };

  const markAllThongBaoRead = async () => {
    setThongBaoList((prev) => prev.map((tb) => ({ ...tb, daDoc: true })));
    try {
      await thongBaoApi.markAllAsRead();
    } catch {
      // Bỏ qua lỗi mạng khi đồng bộ trạng thái đã đọc
    }
  };

  const getAvailableRoomsForContract = () => {
    return phongList.filter(
      (p) => p.trangThai === TrangThaiPhong.TRONG || p.trangThai === TrangThaiPhong.DA_DAT
    );
  };

  // ==================== NGHIỆP VỤ HỢP ĐỒNG & ĐỒNG BỘ PHÒNG ====================
  const createHopDong = async (
    data: Omit<HopDongItem, 'id' | 'maHopDong'> & { maHopDong?: string; thanhVienIds?: number[] }
  ): Promise<ActionResult<HopDongItem>> => {
    try {
      const created = await hopDongApi.create({
        maHopDong: data.maHopDong,
        phongId: data.phongId,
        nguoiDaiDienId: data.nguoiDaiDienId,
        thanhVienIds: data.thanhVienIds,
        ngayBatDau: data.ngayBatDau,
        ngayKetThuc: data.ngayKetThuc,
        tienThue: data.tienThue,
        tienCoc: data.tienCoc,
        chuKyThanhToan: data.chuKyThanhToan,
        ngayThanhToanHangThang: data.ngayThanhToanHangThang,
        quyDinh: data.quyDinh,
        trangThai: data.trangThai,
      });
      await refreshAllData();
      return { success: true, data: created };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const liquidateHopDong = async (
    contractId: number,
    ghiChu?: string,
    tienBoiThuong = 0,
    matCoc = false,
    ngayTraPhong?: string,
    xacNhanBoQuaThieuDuLieu = false
  ): Promise<ActionResult<ThanhLyResponse>> => {
    try {
      const res = await hopDongApi.thanhLy(contractId, {
        ghiChu,
        tienBoiThuong,
        matCoc: Boolean(matCoc),
        ngayTraPhong: ngayTraPhong || getTodayVNISO(),
        xacNhanBoQuaThieuDuLieu: Boolean(xacNhanBoQuaThieuDuLieu),
      });
      await refreshAllData();
      return { success: true, message: res.thongBao, data: res };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const cancelHopDong = async (contractId: number, lyDo?: string): Promise<ActionResult> => {
    try {
      await hopDongApi.huy(contractId, lyDo);
      await refreshAllData();
      return { success: true, message: 'Đã hủy hợp đồng và giải phóng phòng về trạng thái Trống!' };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const renewHopDong = async (
    contractId: number,
    ngayKetThucMoi: string,
    tienThueMoi?: number,
    ghiChu?: string
  ): Promise<ActionResult<HopDongItem>> => {
    try {
      const updated = await hopDongApi.giaHan(contractId, {
        ngayKetThucMoi,
        tienThueMoi,
        ghiChu,
      });
      await refreshAllData();
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updateThanhVienHopDong = async (
    contractId: number,
    nguoiDaiDienId: number,
    thanhVienIds: number[]
  ): Promise<ActionResult<HopDongItem>> => {
    try {
      const updated = await hopDongApi.updateThanhVien(contractId, {
        nguoiDaiDienId,
        thanhVienIds,
      });
      await refreshAllData();
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updateHopDong = async (
    contractId: number,
    payload: {
      tienThue: number;
      tienCoc: number;
      chuKyThanhToan: number;
      ngayThanhToanHangThang: number;
      quyDinh?: string;
    }
  ): Promise<ActionResult<HopDongItem>> => {
    try {
      const updated = await hopDongApi.update(contractId, payload);
      await refreshAllData();
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const deleteHopDong = async (contractId: number): Promise<ActionResult> => {
    try {
      await hopDongApi.delete(contractId);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  // ==================== NGHIỆP VỤ PHÒNG ====================
  const addPhong = async (phong: Omit<PhongItem, 'id'>): Promise<ActionResult> => {
    try {
      await phongApi.create({
        khuNhaId: phong.khuNhaId,
        maPhong: phong.maPhong,
        tenPhong: phong.tenPhong,
        tang: phong.tang,
        dienTich: phong.dienTich,
        giaThue: phong.giaThue,
        soNguoiToiDa: phong.soNguoiToiDa,
        trangThai: phong.trangThai,
        moTa: phong.moTa,
        noiThat: phong.noiThat,
        hinhAnh: phong.hinhAnh,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updatePhong = async (phong: PhongItem): Promise<ActionResult> => {
    try {
      await phongApi.update(phong.id, {
        khuNhaId: phong.khuNhaId,
        maPhong: phong.maPhong,
        tenPhong: phong.tenPhong,
        tang: phong.tang,
        dienTich: phong.dienTich,
        giaThue: phong.giaThue,
        soNguoiToiDa: phong.soNguoiToiDa,
        trangThai: phong.trangThai,
        moTa: phong.moTa,
        noiThat: phong.noiThat,
        hinhAnh: phong.hinhAnh,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updatePhongStatus = async (phongId: number, trangThai: TrangThaiPhong): Promise<ActionResult> => {
    try {
      await phongApi.updateStatus(phongId, trangThai);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const deletePhong = async (phongId: number): Promise<ActionResult> => {
    try {
      await phongApi.delete(phongId);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  // ==================== NGHIỆP VỤ HÓA ĐƠN & CÔNG NỢ ====================
  const createHoaDon = async (payload: CreateHoaDonPayload): Promise<ActionResult<HoaDonItem>> => {
    try {
      const created = await hoaDonApi.create(payload);
      await refreshAllData();
      return { success: true, data: created };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const capNhatDienNuocHoaDon = async (
    invoiceId: number,
    payload: CapNhatDienNuocHoaDonPayload
  ): Promise<ActionResult<HoaDonItem>> => {
    try {
      const updated = await hoaDonApi.capNhatDienNuoc(invoiceId, payload);
      await refreshAllData();
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const payHoaDon = async (
    invoiceId: number,
    soTienTra: number,
    phuongThuc: 'TIEN_MAT' | 'CHUYEN_KHOAN',
    ghiChu?: string,
    nganHang?: string,
    maGiaoDich?: string,
    nguoiXacNhan?: string,
    ngayThanhToan?: string
  ): Promise<ActionResult<HoaDonItem>> => {
    try {
      const updated = await hoaDonApi.thanhToan(invoiceId, {
        soTien: soTienTra,
        phuongThuc,
        ngayThanhToan,
        nganHang,
        maGiaoDich,
        nguoiXacNhan: nguoiXacNhan || user?.hoTen || 'Quản lý / Nhân viên',
        ghiChu,
      });
      await refreshAllData();
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const cancelHoaDon = async (invoiceId: number): Promise<ActionResult> => {
    try {
      await hoaDonApi.huy(invoiceId);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  // ==================== NGHIỆP VỤ ĐIỆN NƯỚC ====================
  const addChiSo = async (chiSo: Omit<ChiSoDienNuocItem, 'id'>): Promise<ActionResult> => {
    try {
      await chiSoApi.create({
        phongId: chiSo.phongId,
        thang: chiSo.thang,
        nam: chiSo.nam,
        loai: chiSo.loai,
        chiSoCu: chiSo.chiSoCu,
        chiSoMoi: chiSo.chiSoMoi,
        donGia: chiSo.donGia,
        nguoiGhi: user?.hoTen || chiSo.nguoiGhi,
        ngayGhi: chiSo.ngayGhi,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  // ==================== NGHIỆP VỤ KHÁCH THUÊ ====================
  const addNguoiThue = async (
    tenant: Omit<NguoiThueItem, 'id'> & {
      capTaiKhoan?: boolean;
      matKhau?: string;
      phongId?: number | null;
      laNguoiDaiDien?: boolean;
    }
  ): Promise<ActionResult> => {
    try {
      await nguoiThueApi.create({
        hoTen: tenant.hoTen,
        cccd: tenant.cccd,
        ngaySinh: tenant.ngaySinh || undefined,
        gioiTinh: tenant.gioiTinh,
        soDienThoai: tenant.soDienThoai,
        email: tenant.email,
        diaChiThuongTru: tenant.diaChiThuongTru,
        nguoiLienHeKhanCap: tenant.nguoiLienHeKhanCap,
        sdtKhanCap: tenant.sdtKhanCap,
        trangThai: tenant.trangThai,
        phongId: tenant.phongId ?? undefined,
        laNguoiDaiDien: tenant.laNguoiDaiDien,
        capTaiKhoan: tenant.capTaiKhoan,
        matKhau: tenant.matKhau,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updateNguoiThue = async (
    tenant: NguoiThueItem & {
      capTaiKhoan?: boolean;
      matKhau?: string;
      phongId?: number | null;
      laNguoiDaiDien?: boolean;
    }
  ): Promise<ActionResult> => {
    try {
      await nguoiThueApi.update(tenant.id, {
        hoTen: tenant.hoTen,
        cccd: tenant.cccd,
        ngaySinh: tenant.ngaySinh || undefined,
        gioiTinh: tenant.gioiTinh,
        soDienThoai: tenant.soDienThoai,
        email: tenant.email,
        diaChiThuongTru: tenant.diaChiThuongTru,
        nguoiLienHeKhanCap: tenant.nguoiLienHeKhanCap,
        sdtKhanCap: tenant.sdtKhanCap,
        trangThai: tenant.trangThai,
        phongId: tenant.phongId ?? null,
        laNguoiDaiDien: tenant.laNguoiDaiDien,
        capNhatPhong: true,
        capTaiKhoan: tenant.capTaiKhoan,
        matKhau: tenant.matKhau,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const deleteNguoiThue = async (tenantId: number): Promise<ActionResult> => {
    try {
      await nguoiThueApi.delete(tenantId);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  // ==================== NGHIỆP VỤ SỬA CHỮA / DỊCH VỤ ====================
  const addYeuCau = async (yeuCau: Omit<YeuCauSuaChuaItem, 'id' | 'maYeuCau'>): Promise<ActionResult> => {
    try {
      const combinedContent = yeuCau.tieuDe
        ? `[${yeuCau.tieuDe.trim()}] ${yeuCau.noiDung.trim()}`
        : yeuCau.noiDung.trim();
      await suaChuaApi.create({
        phongId: yeuCau.phongId,
        nguoiGuiId: user?.nguoiThueId,
        taiSanPhongId: yeuCau.taiSanPhongId,
        tenThietBi: yeuCau.tenThietBi,
        noiDung: combinedContent,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updateYeuCau = async (yeuCau: YeuCauSuaChuaItem): Promise<ActionResult> => {
    try {
      await suaChuaApi.capNhat(yeuCau.id, {
        trangThai: yeuCau.trangThai,
        nhanVienXuLyId: user?.id,
        chiPhi: yeuCau.chiPhi || 0,
        benChiTra: yeuCau.benChiTra,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const addDichVu = async (dichVu: Omit<DichVuItem, 'id'>): Promise<ActionResult> => {
    try {
      await dichVuApi.create({
        tenDichVu: dichVu.tenDichVu,
        donGia: dichVu.donGia,
        donViTinh: dichVu.donViTinh,
        moTa: dichVu.moTa,
        trangThai: dichVu.trangThai,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updateDichVu = async (dichVu: DichVuItem): Promise<ActionResult> => {
    try {
      await dichVuApi.update(dichVu.id, {
        tenDichVu: dichVu.tenDichVu,
        donGia: dichVu.donGia,
        donViTinh: dichVu.donViTinh,
        moTa: dichVu.moTa,
        trangThai: dichVu.trangThai,
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const deleteDichVu = async (serviceId: number): Promise<ActionResult> => {
    try {
      await dichVuApi.delete(serviceId);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const registerRoomService = async (
    phongId: number,
    dichVuId: number,
    soLuong: number
  ): Promise<ActionResult> => {
    try {
      await dichVuApi.dangKyChoPhong({
        phongId,
        dichVuId,
        soLuong,
        ngayBatDau: getTodayVNISO(),
      });
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const updateRoomServiceQuantity = async (
    dichVuPhongId: number,
    soLuong: number
  ): Promise<ActionResult> => {
    try {
      await dichVuApi.capNhatSoLuongDichVuPhong(dichVuPhongId, soLuong);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  const cancelRoomService = async (dichVuPhongId: number): Promise<ActionResult> => {
    try {
      await dichVuApi.huyDichVuPhong(dichVuPhongId);
      await refreshAllData();
      return { success: true };
    } catch (err) {
      return { success: false, message: extractApiErrorMessage(err) };
    }
  };

  return (
    <DataContext.Provider
      value={{
        phongList,
        hopDongList,
        hoaDonList,
        nguoiThueList,
        chiSoList,
        dichVuList,
        yeuCauList,
        khuNhaList,
        thongBaoList,
        unreadThongBaoCount,
        dashboardStats,
        loading,
        backendError,
        realtimeStatus,
        realtimeVersion,
        lastRealtimeEvent,
        refreshAllData,
        markThongBaoRead,
        markAllThongBaoRead,
        createHopDong,
        updateHopDong,
        liquidateHopDong,
        cancelHopDong,
        renewHopDong,
        updateThanhVienHopDong,
        deleteHopDong,
        getAvailableRoomsForContract,
        addPhong,
        updatePhong,
        updatePhongStatus,
        deletePhong,
        createHoaDon,
        capNhatDienNuocHoaDon,
        payHoaDon,
        cancelHoaDon,
        addChiSo,
        addNguoiThue,
        updateNguoiThue,
        deleteNguoiThue,
        addYeuCau,
        updateYeuCau,
        addDichVu,
        updateDichVu,
        deleteDichVu,
        registerRoomService,
        updateRoomServiceQuantity,
        cancelRoomService,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
