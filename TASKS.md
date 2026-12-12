# TASKS.md - Danh Sách Công Việc & Lộ Trình Triển Khai
# Dự Án: Hệ Thống Quản Lý Phòng Trọ (LVquanlyphongtro)

---

## 🟢 Giai Đoạn 1: CSDL & Các Trang Cơ Bản (ĐÃ HOÀN THÀNH - 30%)
- [x] **Task 1.1:** Khởi tạo thư mục dự án `LVquanlyphongtro` (frontend, backend, database).
- [x] **Task 1.2:** Thiết kế CSDL MySQL hoàn chỉnh trong `database/schema.sql` (21 bảng, Foreign Keys, Indexes, Seed Data tiếng Việt).
- [x] **Task 1.3:** Xây dựng hệ thống kiểu dữ liệu TypeScript `src/types/index.ts` bao quát 18 phân hệ.
- [x] **Task 1.4:** Xây dựng `src/api/mockData.ts` với đầy đủ khu nhà, phòng, người thuê, hợp đồng mẫu.
- [x] **Task 1.5:** Xây dựng trang Đăng nhập (`Login.tsx`) với form chuẩn và 4 nút **Quick Demo 1-Click** theo 4 vai trò.
- [x] **Task 1.6:** Xây dựng Layout cơ bản và Context xác thực phân quyền (`AuthContext.tsx`).
- [x] **Task 1.7:** Xây dựng trang Tổng quan (`Dashboard.tsx`) với thẻ thống kê phòng, doanh thu, công nợ và sơ đồ phòng.
- [x] **Task 1.8:** Xây dựng trang Quản lý danh sách phòng (`phong/DanhSachPhong.tsx`) với bộ lọc, modal thêm/sửa phòng.
- [x] **Task 1.9:** Xây dựng trang Quản lý người thuê (`nguoiThue/DanhSachNguoiThue.tsx`) với CCCD, SĐT, liên hệ khẩn cấp.
- [x] **Task 1.10:** Xây dựng trang Quản lý hợp đồng (`hopDong/DanhSachHopDong.tsx`) với chu kỳ, ngày nộp tiền, cảnh báo hết hạn.
- [x] **Task 1.11:** Xây dựng trang Ghi chỉ số điện nước (`dienNuoc/NhapChiSo.tsx`) tích hợp **Business Rule kiểm tra chỉ số mới $\ge$ chỉ số cũ**.

---

## 🟢 Giai Đoạn 2: Cố Định Layout & 4 Phân Hệ Nghiệp Vụ Cốt Lõi (ĐÃ HOÀN THÀNH - 60%)
- [x] **Task 2.1:** **Tái thiết kế Layout Cố Định (`MainLayout.tsx`)**:
  - Cố định Header ở trên cùng (`position: fixed, top: 0, height: 64px, z-index: 1000`).
  - Cố định Sidebar ở bên trái (`position: fixed, left: 0, height: 100vh, z-index: 1001`).
  - Nội dung trang cuộn mượt mà phía dưới Header và bên phải Sidebar mà không bị che khuất.
  - Tích hợp Search Bar nhanh, nút Chuyển vai trò thử nghiệm, chuông thông báo có badge, avatar người dùng.
- [x] **Task 2.2:** Nâng cấp trang Quản lý phòng (`phong/DanhSachPhong.tsx`) với 2 chế độ hiển thị: **Thẻ Lưới Trực Quan (Card Grid)** $\leftrightarrow$ **Bảng Danh Sách (Table)**.
- [x] **Task 2.3:** Bổ sung Mock Data dịch vụ, hóa đơn, thanh toán, yêu cầu sửa chữa trong `mockData.ts`.
- [x] **Task 2.4:** Xây dựng module **Quản lý Dịch vụ (`dichVu/DanhSachDichVu.tsx`)**: Bảng giá Wifi, rác, xe máy, máy giặt, an ninh.
- [x] **Task 2.5:** Xây dựng module **Hóa đơn & Thu tiền phòng (`hoaDon/DanhSachHoaDon.tsx`)**:
  - Tự động tính tiền: Phòng + Điện + Nước + Dịch vụ.
  - Modal lập hóa đơn tự động tháng.
  - Modal xem trước và in **Phiếu thu tiền phòng chuẩn đẹp**.
  - Modal xác nhận thu tiền hỗ trợ tiền mặt và chuyển khoản.
  - **Tạo mã VietQR chuyển khoản tự động** với MB Bank và nội dung tự điền.
  - Hỗ trợ thanh toán một phần (trả trước một phần, ghi nhận phần nợ còn lại).
- [x] **Task 2.6:** Xây dựng module **Theo dõi Công nợ (`congNo/DanhSachCongNo.tsx`)**: Thống kê nợ tồn đọng, danh sách phòng nợ tiền, nút gửi tin nhắn nhắc nợ nhanh.
- [x] **Task 2.7:** Xây dựng module **Báo hỏng & Sửa chữa thiết bị (`suaChua/DanhSachYeuCau.tsx`)**: Tiếp nhận sự cố, phân loại ưu tiên, điều phối kỹ thuật, ghi nhận chi phí.
- [x] **Task 2.8:** Cập nhật Routes trong `App.tsx` và kiểm tra Type Check (`npx tsc --noEmit`), build thành công (`npm run build`).
- [x] **Task 2.9:** Khởi tạo bộ 6 file định hướng dự án (`PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `RULES.md`, `TASKS.md`, `PROGRESS.md`).
- [x] **Task 2.10:** **Chuẩn hóa & Thực thi Phân Quyền (RBAC) 4 vai trò trên toàn hệ thống**:
  - **Khách thuê (Tenant)**: Tự động lọc chỉ xem phòng của mình (A101), hợp đồng của mình, hóa đơn của mình; ẩn các nút Thêm/Sửa/Xóa phòng, Lập hóa đơn; thay nút Thu tiền thành quét mã VietQR; Dashboard hiển thị Cổng cư dân cá nhân hóa (không lộ doanh thu cả khu trọ).
  - **Nhân viên (Staff)**: Được ghi số điện nước, thu tiền phòng, cập nhật kỹ thuật sửa chữa; bị khóa quyền xóa phòng, xóa hợp đồng, xóa người thuê, thay đổi bảng giá gốc.
  - **Chủ trọ / Quản lý**: Toàn quyền vận hành khu trọ, quản lý tài chính, lập hóa đơn, theo dõi công nợ, quản lý nhân viên.
  - **Quản trị viên (Admin)**: Toàn quyền hệ thống, quản trị tài khoản và sao lưu dữ liệu.
  - Kiểm tra `npm run build` thành công 100% với 0 lỗi TypeScript.

---

## 🟡 Giai Đoạn 3: Nghiệp Vụ Chuyên Sâu & Báo Cáo Thống Kê (TIẾP THEO - 60% → 80%)
- [ ] **Task 3.1:** Xây dựng module **Quản lý Tài sản phòng & Kiểm kê bàn giao (`taiSan/`)**:
  - Danh mục tài sản theo từng phòng (máy lạnh, giường, tủ...).
  - Biên bản kiểm kê tình trạng tài sản lúc nhận phòng và lúc trả phòng.
- [ ] **Task 3.2:** Xây dựng module **Quy trình Trả phòng 6 bước & Quyết toán hoàn cọc (`traPhong/`)**:
  - Bước 1: Tiếp nhận yêu cầu trả phòng.
  - Bước 2: Kiểm tra thời hạn hợp đồng.
  - Bước 3: Kiểm tra công nợ tồn đọng.
  - Bước 4: Kiểm kê tài sản & tính tiền bồi thường hư hỏng.
  - Bước 5: Chốt chỉ số điện nước cuối cùng.
  - Bước 6: Quyết toán tiền cọc: $\text{Hoàn trả} = \text{Tiền cọc} - \text{Nợ cũ} - \text{Bồi thường}$.
  - Thanh lý hợp đồng và chuyển phòng về trạng thái `TRỐNG`.
- [ ] **Task 3.3:** Xây dựng module **Quy trình Chuyển phòng (`chuyenPhong/`)**: Khách chuyển từ phòng cũ sang phòng mới, chốt tiền phòng cũ, bàn giao tài sản phòng mới, cập nhật hợp đồng.
- [ ] **Task 3.4:** Xây dựng module **Báo cáo Thống kê chuyên sâu (`baoCao/`)**:
  - Biểu đồ cột doanh thu theo tháng / năm (Recharts).
  - Biểu đồ tròn cơ cấu nguồn thu (tiền phòng, điện, nước, dịch vụ).
  - Biểu đồ tỷ lệ lấp đầy phòng và biến động công nợ.

---

## ⚪ Giai Đoạn 4: Tích Hợp Toàn Diện & Đóng Gói (80% → 100%)
- [ ] **Task 4.1:** Hoàn thiện toàn bộ các Spring Boot REST Controllers kết nối MySQL trực tiếp.
- [ ] **Task 4.2:** Kết nối Axios API giữa Frontend và Backend (chuyển đổi mượt mà giữa Mock Mode và Backend Mode).
- [ ] **Task 4.3:** Xuất file Excel / PDF hóa đơn và hợp đồng thuê phòng.
- [ ] **Task 4.4:** Kiểm thử toàn diện tất cả các trường hợp biên và hoàn thiện tài liệu hướng dẫn báo cáo đồ án.
