# ARCHITECTURE.md - Kiến Trúc Hệ Thống & Luồng Dữ Liệu
# Dự Án: Hệ Thống Quản Lý Phòng Trọ (LVquanlyphongtro)

---

## 1. Công Nghệ Sử Dụng (Tech Stack)

### Frontend:
- **Framework:** ReactJS 18 + TypeScript (Vite bundler)
- **UI Kit:** Ant Design 5 (antd) + Ant Design Icons
- **Styling:** Tailwind CSS + Custom CSS Variables
- **State Management & Router:** React Context API (`AuthContext`) + React Router v6
- **Biểu đồ & Thống kê:** Recharts
- **HTTP Client:** Axios (kết nối RESTful API)
- **Date & Number Format:** Day.js, Intl.NumberFormat (`vi-VN`)

### Backend:
- **Ngôn ngữ:** Java 17 (LTS)
- **Framework:** Spring Boot 3.2.x
- **Bảo mật:** Spring Security + JSON Web Token (jjwt 0.12.5) + BCrypt Password Encoder
- **ORM / Data Access:** Spring Data JPA + Hibernate Core
- **Build Tool:** Maven Wrapper (`mvnw`, `mvnw.cmd` - không cần cài Maven cục bộ)

### Database:
- **Hệ quản trị CSDL:** MySQL 8.0 / MariaDB 10.4+ (Tương thích 100% với XAMPP)
- **Bảng mã / Collation:** `utf8mb4_unicode_ci` (hỗ trợ Tiếng Việt có dấu đầy đủ)
- **Port kết nối:** `3306`

---

## 2. Cấu Trúc Thư Mục (Directory Structure)

```
LVquanlyphongtro/
├── PRD.md                          # Tài liệu yêu cầu sản phẩm
├── ARCHITECTURE.md                 # Tài liệu kiến trúc kỹ thuật
├── DESIGN.md                       # Quy chuẩn thiết kế giao diện
├── RULES.md                        # Quy tắc code & điều cấm kỵ
├── TASKS.md                        # Danh sách task theo từng giai đoạn
├── PROGRESS.md                     # Nhật ký tiến độ & lỗi đã sửa
├── docker-compose.yml              # Cấu hình chạy MySQL qua Docker (tùy chọn)
├── README.md                       # Hướng dẫn cài đặt & tài khoản mẫu
│
├── database/
│   └── schema.sql                  # Toàn bộ 21 bảng CSDL, Foreign Keys, Indexes & Seed Data
│
├── backend/                        # Mã nguồn Spring Boot
│   ├── pom.xml                     # Cấu hình dependency Maven
│   └── src/main/
│       ├── java/com/phongtro/
│       │   ├── PhongTroApplication.java
│       │   ├── config/             # SecurityConfig, WebConfig (CORS), DataInitializer
│       │   ├── controller/         # AuthController, PhongController, ChiSoDienNuocController...
│       │   ├── dto/                # LoginRequest, LoginResponse, Request/Response DTOs
│       │   ├── entity/             # NguoiDung, KhuNha, Phong, NguoiThue, HopDong, ChiSoDienNuoc...
│       │   ├── enums/              # VaiTro, TrangThaiPhong, TrangThaiHopDong, TrangThaiHoaDon...
│       │   ├── exception/          # GlobalExceptionHandler
│       │   ├── repository/         # JPA Repositories
│       │   └── service/            # Service Interfaces & Implementations
│       └── resources/
│           ├── application.properties
│           └── application-dev.properties
│
└── frontend/                       # Mã nguồn ReactJS
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts              # Port 3000, Proxy /api -> http://localhost:8080
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx                 # Cấu hình Routes, Theme Antd, ProtectedRoute
        ├── index.css               # Reset CSS, Tailwind directives
        ├── api/
        │   ├── axiosClient.ts      # Cấu hình Axios Base URL, Token Interceptor
        │   └── mockData.ts         # Mock Data phong phú chạy độc lập mượt mà
        ├── contexts/
        │   └── AuthContext.tsx     # Context đăng nhập, phân quyền, Quick Role Switcher
        ├── components/
        │   └── Layout/
        │       └── MainLayout.tsx  # Fixed Header (trên) + Fixed Sidebar (trái) + Scroll Content
        ├── types/
        │   └── index.ts            # Khai báo TypeScript types/interfaces cho 18 phân hệ
        └── pages/
            ├── Login.tsx           # Trang đăng nhập hiện đại + 4 nút Quick Demo 1-Click
            ├── Dashboard.tsx       # Tổng quan, sơ đồ phòng trực quan, cảnh báo hợp đồng
            ├── phong/              # Quản lý phòng (Chế độ xem Thẻ Lưới + Bảng)
            ├── nguoiThue/          # Quản lý người thuê & SĐT khẩn cấp
            ├── hopDong/            # Quản lý hợp đồng & điều khoản
            ├── dienNuoc/           # Nhập điện nước & Business Rule kiểm tra chỉ số
            ├── dichVu/             # Quản lý bảng giá dịch vụ
            ├── hoaDon/             # Hóa đơn tháng, in phiếu thu & mã VietQR
            ├── congNo/             # Theo dõi nợ tồn đọng & tin nhắn nhắc nợ
            └── suaChua/            # Tiếp nhận báo hỏng & xử lý sự cố thiết bị
```

---

## 3. Luồng Dữ Liệu (Data Flow)

```
[Người dùng thao tác trên Browser: ReactJS]
                     │
                     ▼
         [State / React Context]
                     │
    ┌────────────────┴────────────────┐
    ▼                                 ▼
(Chế độ Mock Demo)        (Chế độ Backend Full-Stack)
Đọc/Ghi qua mockData.ts     Gửi HTTP Request qua Axios
(Trực quan, chạy ngay)      (Kèm Bearer JWT Token ở Header)
                                      │
                                      ▼
                      [Spring Boot REST Controllers: /api/**]
                                      │
                                      ▼
                             [Service Layer]
                       (Thực thi Business Logic)
                                      │
                                      ▼
                           [Repository Layer (JPA)]
                                      │
                                      ▼
                       [Cơ Sở Dữ Liệu: MySQL 8.0 (XAMPP)]
```

### Nguyên tắc Dual-Mode (Chạy 2 Chế Độ):
1. **Mock Demo Mode (Sẵn có trên Frontend)**: Cho phép trình chiếu, chấm đồ án, test luồng ngay trên trình duyệt mà không bị phụ thuộc máy chấm có bật MySQL hay chưa.
2. **Full-Stack Mode**: Khi backend Spring Boot khởi động tại cổng 8080, Frontend tự động gửi request qua Proxy `/api` tới MySQL XAMPP.
