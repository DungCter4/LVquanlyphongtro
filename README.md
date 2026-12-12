# Hệ Thống Quản Lý Phòng Trọ và Quản Lý Người Thuê

Hệ thống quản lý phòng trọ toàn diện giải quyết quy trình từ: **Phòng trống → Khách đăng ký thuê → Lập hợp đồng → Nhận phòng → Tính tiền hàng tháng (điện, nước, dịch vụ) → Thanh toán & Công nợ → Xử lý sự cố → Trả phòng & Hoàn cọc**.

---

## 🛠 Công Nghệ Sử Dụng

- **Frontend:** ReactJS 18 + TypeScript + Vite + Tailwind CSS + Ant Design + Recharts + React Query
- **Backend:** Java 17 + Spring Boot 3.2 + Spring Security (JWT) + Spring Data JPA + Hibernate
- **Cơ sở dữ liệu:** MySQL 8.0 (UTF-8 utf8mb4)
- **Giao thức kết nối:** RESTful API (JSON)

---

## 🏗 Kiến Trúc & Các Đối Tượng Quản Lý

1. **Phân quyền 4 vai trò:**
   - `ADMIN`: Quản trị toàn hệ thống, cấu hình, phân quyền.
   - `QUAN_LY`: Quản lý toàn bộ khu nhà, phòng, người thuê, hợp đồng, dịch vụ, hóa đơn, sự cố.
   - `NHAN_VIEN`: Nhân viên thu tiền / kỹ thuật hỗ trợ với quyền hạn giới hạn.
   - `NGUOI_THUE`: Khách thuê tra cứu phòng, hợp đồng, chỉ số điện nước, hóa đơn, gửi yêu cầu sửa chữa.

2. **Các module nghiệp vụ cốt lõi:**
   - **Khu nhà & Phòng trọ:** Quản lý 6 trạng thái (`TRỐNG`, `ĐÃ ĐẶT`, `ĐANG THUÊ`, `ĐANG SỬA CHỮA`, `CHỜ THANH LÝ`, `NGƯNG SỬ DỤNG`).
   - **Người thuê & Khách trọ:** Quản lý nhiều người thuê chung một phòng.
   - **Hợp đồng & Đặt cọc:** Theo dõi chu kỳ thanh toán, ngày thanh toán, cảnh báo hợp đồng sắp hết hạn.
   - **Điện nước & Dịch vụ:** Nghiệp vụ kiểm tra chỉ số mới $\ge$ chỉ số cũ, tự động tính số tiêu thụ và thành tiền.
   - **Hóa đơn & Công nợ:** Hỗ trợ thanh toán từng phần, theo dõi nợ đọng theo phòng và người thuê.
   - **Trả phòng & Chuyển phòng:** Quy trình đối soát công nợ, kiểm kê tài sản và tính tiền hoàn cọc minh bạch.

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy

### 1. Cơ sở dữ liệu (MySQL)
Chạy script tạo bảng và dữ liệu mẫu:
```bash
mysql -u root -p < database/schema.sql
```
*(Hoặc dùng Docker: `docker-compose up -d`)*

### 2. Khởi chạy Backend (Spring Boot)
Đảm bảo đã bấm **Start MySQL** trong XAMPP Control Panel.
- **Cách 1 (Khuyên dùng trên Windows / VS Code Terminal)**:
  ```powershell
  cd backend
  .\mvnw spring-boot:run
  # hoặc: .\run-backend.ps1
  ```
- **Cách 2 (1-Click từ file bat)**:
  Chạy file `start-backend.bat` ở thư mục gốc của dự án.
- **Cách 3 (Trực tiếp từ VS Code)**:
  Mở file `backend/src/main/java/com/phongtro/PhongTroApplication.java` và bấm nút **"Run"** ngay phía trên hàm `main`.

Backend API sẽ hoạt động tại: `http://localhost:8080/api`

### 3. Khởi chạy Frontend (ReactJS)
```bash
cd frontend
npm install
npm run dev
```
Giao diện người dùng sẽ chạy tại: `http://localhost:5173`

---

## 🔑 Tài Khoản Thử Nghiệm

| Vai trò | Email | Mật khẩu mặc định |
|---|---|---|
| **Quản trị viên (Admin)** | `admin@phongtro.com` | `123456` |
| **Quản lý (Chủ trọ)** | `quanly@phongtro.com` | `123456` |
| **Nhân viên thu tiền** | `nhanvien@phongtro.com` | `123456` |
| **Khách thuê (Người thuê)** | `nguoithue1@gmail.com` | `123456` |
