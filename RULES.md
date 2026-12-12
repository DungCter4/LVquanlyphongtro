# RULES.md - Quy Tắc Lập Trình & Các Điều Cấm Kỵ Tuyệt Đối
# Dự Án: Hệ Thống Quản Lý Phòng Trọ (LVquanlyphongtro)

---

## 🚫 1. Những Điều AI TUYỆT ĐỐI KHÔNG ĐƯỢC LÀM (Never Do)

1. **TUYỆT ĐỐI KHÔNG tự ý thay đổi Tech Stack cốt lõi**:
   - Backend bắt buộc là: **Java 17 + Spring Boot 3 + MySQL**.
   - Frontend bắt buộc là: **ReactJS (Vite + TypeScript + Ant Design + Tailwind CSS)**.
   - Không được tự ý chuyển sang framework khác (như Next.js, Vue, NestJS, Python, PHP...).
2. **TUYỆT ĐỐI KHÔNG làm mất tính CỐ ĐỊNH của Header và Sidebar**:
   - Header và Sidebar luôn phải được giữ cố định (`position: fixed`).
   - Khi sửa code giao diện hoặc thêm trang mới, không được phá vỡ cấu trúc layout này.
3. **TUYỆT ĐỐI KHÔNG vi phạm các Business Rules cốt lõi của đề tài**:
   - Chỉ số điện nước mới **bắt buộc $\ge$ chỉ số cũ**. Không bao giờ được cho phép lưu khi số mới < số cũ.
   - Tiền hoàn cọc khi trả phòng phải tính theo công thức: $\text{Hoàn cọc} = \text{Tiền cọc} - \text{Công nợ} - \text{Bồi thường hư hại}$.
   - Trạng thái phòng phải luôn phản ánh đúng thực tế (phòng có hợp đồng hiệu lực thì trạng thái phải là `ĐANG THUÊ`).
4. **TUYỆT ĐỐI KHÔNG dùng Tiếng Anh cho nhãn hiển thị người dùng**:
   - Toàn bộ menu, tiêu đề, nút bấm, thông báo, nhãn trường nhập liệu, tag trạng thái đều phải dùng **Tiếng Việt chuẩn, có dấu, ngữ nghĩa trong sáng**.
5. **TUYỆT ĐỐI KHÔNG tạo mã giả (Stub) rỗng không hoạt động**:
   - Không được tạo các component chỉ có dòng chữ `"TODO"` hoặc không có giao diện.
   - Mọi trang phải có đầy đủ dữ liệu mẫu tương tác được (xem, lọc, thêm, sửa, xem chi tiết).
6. **TUYỆT ĐỐI KHÔNG xóa hoặc làm hỏng tính năng 1-Click Quick Demo**:
   - Luôn duy trì nút *"Chuyển vai trò thử nghiệm"* trên Header và 4 nút Quick Login ở trang Đăng nhập để thầy cô và người dùng có thể chuyển đổi kiểm tra tức thì giữa 4 vai trò.

---

## 📋 2. Quy Tắc Khi Viết Code (Coding Guidelines)

### Quy tắc Frontend (React + TypeScript):
- **Kiểm tra Type nghiêm ngặt:** Chạy `npx tsc --noEmit` phải vượt qua 100% không có lỗi.
- **Import đường dẫn:**
  - Trang nằm tại `src/pages/abc/Def.tsx` (sâu 2 cấp) import từ `src/api/` phải dùng `../../api/mockData`.
  - Trang nằm tại `src/pages/Def.tsx` (sâu 1 cấp) import từ `src/api/` phải dùng `../api/mockData`.
- **Xử lý tiền tệ:** Luôn sử dụng hàm chuẩn `new Intl.NumberFormat('vi-VN').format(soTien) + ' đ'`.
- **Xử lý trạng thái (State):** Thao tác thêm/sửa/xóa trên UI phải cập nhật State tức thì để người dùng thấy ngay kết quả mà không cần tải lại trang.

### Quy tắc Backend (Spring Boot + MySQL):
- **Ràng buộc khóa ngoại CSDL:** Tên ràng buộc `CONSTRAINT` trong MySQL/MariaDB bắt buộc phải duy nhất trên toàn bộ cơ sở dữ liệu (ví dụ: `fk_hoadon_phong`, `fk_hopdong_phong`).
- **An toàn Import CSDL:** File SQL luôn phải có `SET FOREIGN_KEY_CHECKS = 0;` ở đầu và `SET FOREIGN_KEY_CHECKS = 1;` ở cuối để không bao giờ bị lỗi phụ thuộc bảng.
- **RESTful API:** Luôn trả về HTTP Status Code chuẩn (`200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`).

---

## 🎯 3. Nguyên Tắc Giữ Định Hướng (Alignment Checklist)
Trước khi kết thúc mỗi phiên làm việc, AI bắt buộc phải đối chiếu:
- [x] Dự án có chạy đúng trong thư mục `LVquanlyphongtro` không?
- [x] Header và Sidebar có cố định khi cuộn trang không?
- [x] Các tính năng mới có bám sát 18 mục yêu cầu của người dùng không?
- [x] Frontend có build thành công (`npm run build`) không có lỗi không?
- [x] File `PROGRESS.md` đã được cập nhật tiến độ chưa?
