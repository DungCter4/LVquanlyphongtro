# DESIGN.md - Hướng Dẫn Thiết Kế Giao Diện & Trải Nghiệm (UI/UX)
# Dự Án: Hệ Thống Quản Lý Phòng Trọ (LVquanlyphongtro)

---

## 1. Phong Cách Thiết Kế Tổng Thể (Design Concept)
- **Phong cách:** Hiện đại, tối giản (Clean & Minimalist), trực quan (Visual-first), thân thiện với người dùng Việt Nam.
- **Mục tiêu UX:** Giảm thiểu số thao tác nhấp chuột cho chủ trọ, nhìn lướt qua là nắm được ngay tình trạng phòng, tình trạng thu tiền và sự cố cần xử lý.

---

## 2. Bảng Màu Tiêu Chuẩn (Color Palette)

| Loại Màu | Mã Hex | Ý Nghĩa & Nơi Sử Dụng |
|---|---|---|
| **Primary Blue** | `#1d4ed8` / `#2563eb` | Màu chủ đạo: Nút chính, Logo, tiêu đề, liên kết nổi bật |
| **Success Green** | `#10b981` / `#16a34a` | Trạng thái **Phòng Trống**, **Đã thanh toán**, **Đã sửa xong** |
| **Info / Processing Blue**| `#3b82f6` | Trạng thái **Đang thuê**, **Đang xử lý sự cố** |
| **Warning Orange** | `#f97316` / `#d97706` | Trạng thái **Đang sửa chữa**, **Thanh toán một phần**, **Hợp đồng sắp hết hạn** |
| **Purple** | `#8b5cf6` | Trạng thái **Đã đặt cọc**, **Đã cọc chờ nhận phòng** |
| **Gold / Yellow** | `#eab308` | Trạng thái **Chờ thanh lý**, **Chờ linh kiện** |
| **Danger Red** | `#ef4444` / `#dc2626` | Trạng thái **Ngưng sử dụng**, **Quá hạn nộp tiền**, **Công nợ**, **Sự cố khẩn cấp** |
| **Background Light** | `#f8fafc` / `#f1f5f9` | Màu nền chung dịu mắt, chống mỏi mắt khi làm việc lâu |
| **Text Primary** | `#0f172a` | Màu chữ chính, độ tương phản cao, rõ ràng |
| **Text Muted** | `#64748b` | Màu chữ phụ, mô tả nhỏ, ngày tháng |
| **Border Neutral** | `#e2e8f0` | Màu đường viền nhẹ nhàng, tinh tế |

---

## 3. Quy Chuẩn Bố Cục Cố Định (Fixed Layout Specification)

> [!IMPORTANT]
> **Yêu cầu bất di bất dịch của giao diện**: Thanh trên (Header) và thanh bên trái (Sidebar) bắt buộc phải **CỐ ĐỊNH (fixed)**, không bao giờ được trôi khi cuộn trang!

### 1. Sidebar Bên Trái (`Fixed Sider`):
- `position: fixed; left: 0; top: 0; bottom: 0; width: 250px; z-index: 1001;`
- Chiều rộng: `250px` khi mở rộng, `80px` khi thu gọn (collapsed).
- Có thanh cuộn độc lập khi menu dài: `overflow-y: auto`.
- Header của Sider chứa biểu tượng logo `🏠 PHÒNG TRỌ XANH` với gradient xanh dương cao cấp.
- Footer của Sider có chỉ báo trạng thái hệ thống: `✓ Hệ thống sẵn sàng`.

### 2. Header Phía Trên (`Fixed Header`):
- `position: fixed; top: 0; right: 0; left: 250px; height: 64px; z-index: 1000;`
- Tự động co giãn theo trạng thái đóng/mở của Sidebar (`left: 80px` khi thu gọn).
- Nền trắng tinh khôi (`#ffffff`), viền mỏng phía dưới (`#e2e8f0`).
- **Trung tâm:** Hộp tìm kiếm nhanh bo góc tròn (`borderRadius: 20px`) với icon kính lúp.
- **Góc phải:**
  - Nút *"Chuyển vai trò thử nghiệm"* (Quick Role Switcher) màu xanh dương nhẹ.
  - Icon chuông thông báo (kèm số đỏ báo sự cố mới).
  - Khối Profile người dùng bo tròn, gồm Avatar, Họ tên và Badge vai trò.

### 3. Khu Vực Nội Dung (`Content Area`):
- `margin-top: 64px; margin-left: 250px; padding: 24px; min-height: calc(100vh - 64px);`
- Cuộn trang tự nhiên và mượt mà, nội dung đi dưới Header mà không che mất thanh điều hướng.

---

## 4. Typography (Font Chữ & Định Dạng)

- **Font Family:** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
- **Tiêu đề lớn (Page Title):** `fontSize: 22px`, `fontWeight: 800`, `color: #0f172a`
- **Tiêu đề phụ / Card Title:** `fontSize: 16px`, `fontWeight: 700`
- **Nội dung thường:** `fontSize: 14px`, `lineHeight: 1.5`
- **Định dạng tiền tệ chuẩn Việt Nam:** Bắt buộc dùng dấu chấm phân tách hàng nghìn và hậu tố `đ` hoặc `VNĐ`:
  *Ví dụ: `3.500.000 đ`, `4.367.500 VNĐ` (Sử dụng `Intl.NumberFormat('vi-VN')`)*.
- **Định dạng ngày tháng:** Bắt buộc dùng chuẩn Việt Nam `DD/MM/YYYY` (hoặc `YYYY-MM-DD` cho input date).

---

## 5. Quy Chuẩn Thành Phần (Component Standards)

### Thẻ Phòng Trực Quan (Room Visual Card):
- Hiển thị theo dạng lưới đáp ứng (`grid responsive`).
- Đường viền trên cùng dày `4px` phản ánh đúng mã màu của trạng thái phòng.
- Thể hiện rõ: Mã phòng in đậm, giá thuê nổi bật, diện tích, sức chứa, tên người đang ở kèm icon `👤`.
- Nút bấm xem chi tiết, sửa nhanh và đổi trạng thái nằm ngay chân thẻ.

### Bảng Dữ Liệu (Data Tables):
- Dùng Ant Design `Table` có phân trang `pageSize: 8` hoặc `10`.
- Luôn có ô tìm kiếm nhanh và dropdown bộ lọc theo trạng thái/khu nhà phía trên bảng.
- Nút xóa luôn bọc trong `Popconfirm` tiếng Việt ("Xác nhận xóa?").

### Trực Quan Hóa Hóa Đơn & Mã VietQR:
- Phiếu thu thiết kế dạng hóa đơn in thực tế (Header cơ sở, bảng kê chi tiết từng dòng, tổng tiền bằng số & chữ).
- Mã QR VietQR mô phỏng hiển thị sắc nét, đi kèm đầy đủ tên ngân hàng, số tài khoản, chủ tài khoản và nội dung chuyển khoản tự sinh.
