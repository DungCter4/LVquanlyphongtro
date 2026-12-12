# HỆ THỐNG QUẢN LÝ PHÒNG TRỌ & NGƯỜI THUÊ
## TÀI LIỆU TỔNG HỢP TOÀN BỘ CHỨC NĂNG CỦA TỪNG VAI TRÒ & HƯỚNG DẪN KIỂM THỬ (TEST GUIDE)
*Phục vụ: Đề tài Khóa luận / Đồ án tốt nghiệp ngành CNTT & Kỹ thuật Phần mềm*  
*File Word (.docx) chính thức đã được tạo tại: `LVquanlyphongtro/TONG_HOP_CHUC_NANG_HE_THONG.docx`*

---

> ### 🎯 MỤC ĐÍCH TÀI LIỆU
> Tài liệu này tổng hợp chi tiết toàn bộ các chức năng hiện có trên hệ thống web theo từng nhóm tài khoản (Admin, Chủ trọ, Nhân viên, Khách thuê). Mỗi chức năng đều nêu rõ mục đích, quyền hạn, các thao tác có thể thực hiện và kịch bản kiểm tra thực tế trên giao diện để phục vụ công tác nghiệm thu, chấm điểm.

---

## PHẦN 1: DANH SÁCH TÀI KHOẢN ĐĂNG NHẬP THỬ NGHIỆM

Hệ thống hỗ trợ 4 tài khoản ứng với 4 vai trò độc lập. Người dùng có thể đăng nhập bằng Email hoặc bấm trực tiếp nút **Quick Demo 1-Click** tại màn hình Đăng nhập hoặc Menu chuyển đổi nhanh trên Header:

| STT | Vai trò (Role) | Email đăng nhập | Mật khẩu | Họ tên hiển thị | Phòng gắn liền | Quyền hạn chính |
|:---:|---|---|:---:|---|:---:|---|
| **1** | **Quản trị viên (ADMIN)** | `admin@phongtro.com` | `123456` | Quản Trị Viên (Admin) | Toàn hệ thống | Toàn quyền cấu hình, quản trị tài khoản, giám sát |
| **2** | **Chủ trọ / Quản lý (QUAN_LY)** | `quanly@phongtro.com` | `123456` | Nguyễn Văn Quản | Toàn khu A & B | Quản lý kinh doanh, tài chính, hợp đồng, dịch vụ, hóa đơn |
| **3** | **Nhân viên (NHAN_VIEN)** | `nhanvien@phongtro.com` | `123456` | Trần Văn Thu | Khu vận hành | Ghi điện nước, thu tiền phòng, sửa chữa thiết bị |
| **4** | **Khách thuê (NGUOI_THUE)** | `nguoithue1@gmail.com` | `123456` | Lê Hoàng Nam | **Phòng A101** | Cổng cư dân, xem hóa đơn VietQR, đối soát điện nước, báo hỏng |

---

## PHẦN 2: BẢNG MA TRẬN PHÂN QUYỀN TỔNG QUÁT (RBAC MATRIX)

| Phân hệ / Chức năng | Admin | Chủ trọ | Nhân viên | Khách thuê | Ghi chú nghiệp vụ |
|---|:---:|:---:|:---:|:---:|---|
| **Dashboard Tổng quan** | Toàn cảnh | Toàn cảnh | Nhiệm vụ vận hành | Cổng cư dân (A101) | Khách thuê không thấy doanh thu cả khu |
| **Quản lý Phòng trọ** | Thêm/Sửa/Xóa | Thêm/Sửa/Xóa | Xem & Sửa ghi chú | Chỉ xem phòng A101 | Nhân viên bị khóa nút xóa phòng |
| **Quản lý Người thuê** | Toàn quyền | Toàn quyền | Xem SĐT liên lạc | ❌ Khóa truy cập | Bảo vệ thông tin CCCD cư dân |
| **Quản lý Hợp đồng** | Toàn quyền | Lập/Gia hạn/Hủy | Xem chi tiết HĐ | Chỉ xem HĐ phòng mình | Chỉ Chủ trọ/Admin được ký HĐ |
| **Ghi Chỉ số Điện Nước** | Toàn quyền | Toàn quyền | Ghi số công tơ | Xem đối soát lịch sử | Chặn lưu nếu Chỉ số Mới < Cũ |
| **Bảng giá Dịch vụ** | Toàn quyền | Thêm/Sửa/Xóa | Chỉ xem bảng giá | Chỉ xem bảng giá | Khóa quyền sửa giá đối với NV & Khách |
| **Hóa đơn & Thu tiền** | Toàn quyền | Lập HĐ & Thu tiền | Thu tiền & In phiếu | Quét VietQR nộp tiền | Hỗ trợ thanh toán từng phần |
| **Theo dõi Công nợ** | Toàn quyền | Xem nợ & Nhắc nợ | Xem nợ đôn đốc | ❌ Khóa truy cập | Khách tra cứu nợ tại trang Hóa đơn |
| **Báo hỏng & Sửa chữa** | Toàn quyền | Điều phối & Chi phí | Cập nhật tiến độ sửa | Gửi yêu cầu báo hỏng | Khách không tự sửa trạng thái/chi phí |

---

## PHẦN 3: CHI TIẾT CHỨC NĂNG - TÀI KHOẢN ADMIN

- **Tài khoản:** `admin@phongtro.com` | **Mật khẩu:** `123456`
- **Chức năng:**
  1. **Quản trị phân quyền & Cấu hình:** Có toàn quyền truy cập tất cả các tính năng của hệ thống. Kiểm tra tính toàn vẹn dữ liệu.
  2. **Giám sát hệ thống:** Theo dõi hoạt động của Chủ trọ, Nhân viên, và Khách thuê trên hệ thống.
  3. **Thao tác kiểm tra:** Đăng nhập bằng nút 'Quản trị viên (Admin)' trên màn hình Login -> Kiểm tra Menu bên trái hiển thị đầy đủ 10 phân hệ -> Có thể thực hiện mọi thao tác thêm, sửa, xóa, duyệt hóa đơn, xuất dữ liệu.

---

## PHẦN 4: CHI TIẾT CHỨC NĂNG - TÀI KHOẢN CHỦ TRỌ / QUẢN LÝ

- **Tài khoản:** `quanly@phongtro.com` | **Mật khẩu:** `123456` | **Người dùng:** Nguyễn Văn Quản
- **Bao gồm 9 module nghiệp vụ cốt lõi:**

### 4.1. Module Dashboard Tổng Quan (`/`)
- **Xem 4 thẻ thống kê phòng:** Tổng số phòng (6 phòng), Tỷ lệ lấp đầy (80%), Số phòng đang thuê (5), Số phòng trống (1), Phòng sửa chữa (0), Phòng đã cọc giữ chỗ (1).
- **Xem 2 thẻ tài chính kinh doanh:** Doanh thu tiền phòng dự kiến tháng (14.200.000 đ) và Tổng công nợ chưa thu (3.500.000 đ). Bấm vào thẻ để chuyển nhanh sang trang Hóa đơn hoặc Công nợ.
- **Sơ đồ trạng thái phòng trực quan 6 màu:** Hiển thị lưới thẻ phòng với 6 màu chuẩn: Xanh lá (Trống), Xanh dương (Đang thuê), Tím (Đã đặt), Cam (Sửa chữa), Vàng (Chờ thanh lý), Đỏ (Ngưng dùng). Bấm vào thẻ phòng để mở trang chi tiết.
- **Cảnh báo hợp đồng sắp hết hạn:** Alert cảnh báo hợp đồng sắp đến ngày kết thúc cần gia hạn hoặc làm thủ tục trả phòng hoàn cọc.

### 4.2. Module Quản Lý Phòng Trọ (`/phong`)
- **Chuyển đổi 2 chế độ hiển thị:** Chuyển đổi mượt mà giữa Dạng Thẻ Lưới (Card Grid) trực quan và Dạng Bảng (Table) chi tiết.
- **Bộ lọc đa năng:** Tìm kiếm nhanh theo mã phòng/tên phòng, lọc theo Khu nhà (Khu A, Khu B), lọc theo 6 trạng thái phòng.
- **Thêm phòng mới (Nút màu xanh lớn):** Modal nhập mã phòng, tầng, diện tích m², đơn giá thuê, số người tối đa, khu nhà.
- **Sửa thông tin phòng:** Chỉnh sửa giá thuê, trạng thái, tiện nghi, mô tả phòng.
- **Xóa phòng:** Xác nhận Popconfirm an toàn để xóa phòng khi không còn sử dụng.
- **Xem chi tiết tiện nghi phòng:** Modal xem hình ảnh, thông số kỹ thuật, danh sách khách đang ở.

### 4.3. Module Quản Lý Người Thuê (`/nguoi-thue`)
- **Hồ sơ cư dân hoàn chỉnh:** Quản lý họ tên, CCCD/CMND, ngày sinh, giới tính, số điện thoại, quê quán thường trú.
- **Thông tin liên hệ khẩn cấp:** Lưu tên và SĐT người thân trong trường hợp khẩn cấp (ba/mẹ/người giám hộ).
- **Liên kết phòng ở:** Hỗ trợ 1 phòng có thể có nhiều người thuê cùng sinh sống (quan hệ 1-N).
- **Thêm, Sửa, Xóa người thuê:** Cập nhật trạng thái 'Đang thuê' hoặc 'Đã trả phòng'.

### 4.4. Module Quản Lý Hợp Đồng Thuê (`/hop-dong`)
- **Lập hợp đồng thuê mới:** Chọn phòng trống, chọn người đại diện thuê, chọn khoảng thời gian (DatePicker), tiền thuê, tiền cọc, chu kỳ thanh toán, ngày nộp tiền hàng tháng.
- **Quản lý trạng thái hợp đồng:** Đang hiệu lực, Sắp hết hạn, Chờ hiệu lực, Đã thanh lý, Đã hủy.
- **Xem chi tiết & Điều khoản:** Xem mẫu hợp đồng thuê chuẩn pháp lý, các điều khoản quy định trật tự phòng trọ.

### 4.5. Module Ghi Chỉ Số Điện Nước (`/dien-nuoc`)
- **Ghi chỉ số công tơ định kỳ:** Modal ghi số điện (kWh) và số nước (m³) theo từng tháng cho từng phòng.
- **KIỂM TRA BUSINESS RULE BẮT BUỘC:** Hệ thống tự động so sánh: Chỉ số mới BẮT BUỘC phải $\ge$ Chỉ số cũ. Nếu người dùng nhập chỉ số mới nhỏ hơn (do ghi nhầm), hệ thống lập tức hiển thị cảnh báo đỏ và CHẶN LƯU để chống sai lệch tiền hóa đơn.
- **Tự động tính tiền:** Hiển thị tức thì: Số tiêu thụ = Mới - Cũ, Thành tiền = Số tiêu thụ x Đơn giá.

### 4.6. Module Bảng Giá Dịch Vụ Tiện Ích (`/dich-vu`)
- **Danh mục dịch vụ dùng chung:** Wifi Internet cáp quang, Thu gom rác sinh hoạt, Giữ xe máy, Máy giặt chung, Phí an ninh vệ sinh.
- **Đa dạng đơn vị tính:** Tính theo Tháng, theo Người, theo Số lượng (xe máy), hoặc theo Lần sử dụng.
- **Thêm / Sửa / Bật tắt dịch vụ:** Chủ trọ có toàn quyền điều chỉnh đơn giá niêm yết.

### 4.7. Module Hóa Đơn & Thu Tiền Phòng (`/hoa-don`)
- **Lập hóa đơn tự động tháng:** Tự động gom: Tiền phòng + Tiền điện + Tiền nước + Các dịch vụ phòng sử dụng để ra tổng tiền.
- **Xem và In Phiếu Thu Tiền Phòng chuẩn đẹp:** Modal xem hóa đơn định dạng phiếu thu song ngữ có đầy đủ chữ ký người nộp, người thu, chiết tính từng đồng, có nút In trực tiếp ra máy in/PDF.
- **Xác nhận thu tiền đa phương thức:** Thu Tiền mặt hoặc Chuyển khoản ngân hàng.
- **TẠO MÃ VIETQR CHUYỂN KHOẢN TỰ ĐỘNG:** Hiển thị mã QR thanh toán chuẩn VietQR (MB Bank - STK: 0901234567 - Chủ TK: CHU TRO NGUYEN VAN QUAN) tự động điền đúng mã hóa đơn trong nội dung chuyển khoản.
- **Hỗ trợ thanh toán một phần (Ghi nợ):** Cho phép khách đóng trước một phần (ví dụ nợ 3.845.000 đ đóng trước 2.000.000 đ), hệ thống tự động ghi nhận phần nợ còn lại và cập nhật trạng thái 'Thanh toán 1 phần'.

### 4.8. Module Theo Dõi Công Nợ (`/cong-no`)
- **Bảng tổng hợp công nợ cả khu:** Thống kê tổng số tiền nợ đọng, số phòng đang nợ tiền.
- **Gửi tin nhắn nhắc nợ 1-Click:** Modal soạn tin nhắn nhắc nợ gửi qua SMS/Zalo kèm số tiền nợ, hạn nộp và thông tin số tài khoản ngân hàng.

### 4.9. Module Báo Hỏng & Sửa Chữa Thiết Bị (`/sua-chua`)
- **Tiếp nhận phản ánh sự cố:** Xem danh sách các sự cố do khách gửi lên (hỏng máy lạnh, nghẹt lavabo, bóng đèn cháy...).
- **Quy trình xử lý 6 bước:** Mới gửi -> Đã tiếp nhận -> Đang xử lý -> Chờ linh kiện -> Đã sửa xong -> Đã đóng nghiệm thu.
- **Điều phối kỹ thuật & Chi phí:** Gán thợ phụ trách sửa chữa, ghi nhận chi phí phụ tùng thay thế và ghi chú kỹ thuật.

---

## PHẦN 5: CHI TIẾT CHỨC NĂNG - TÀI KHOẢN NHÂN VIÊN VẬN HÀNH

- **Tài khoản:** `nhanvien@phongtro.com` | **Mật khẩu:** `123456` | **Người dùng:** Trần Văn Thu (Nhân viên vận hành & Kỹ thuật)

### 5.1. Dashboard Vận Hành Nhân Viên
- **Bảng KPI nhiệm vụ hôm nay:** Số phòng cần chốt chỉ số điện nước, số hóa đơn đang chờ thu tiền, số sự cố kỹ thuật cần đến kiểm tra sửa chữa.
- **Lối tắt thao tác nhanh:** Các nút bấm chuyển thẳng tới trang Ghi số điện nước, Thu tiền & In phiếu thu, Sửa chữa.
- **Sơ đồ phòng trực quan:** Theo dõi phòng nào có khách ở, phòng nào đang sửa chữa.

### 5.2. Các Quyền Hạn Nhân Viên ĐƯỢC Phép Làm
- **Ghi chỉ số điện nước (`/dien-nuoc`):** Được quyền nhập chỉ số điện nước mới, tuân thủ quy tắc mới $\ge$ cũ.
- **Thu tiền phòng & In phiếu (`/hoa-don`):** Được bấm nút 'Thu tiền', ghi nhận số tiền khách nộp (tiền mặt/CK), in phiếu thu bàn giao cho người thuê.
- **Cập nhật tiến độ sửa chữa (`/sua-chua`):** Bấm 'Cập nhật xử lý' để đổi trạng thái thợ đang sửa, ghi chú linh kiện thay thế, ghi nhận chi phí bảo trì.
- **Xem thông tin người thuê (`/nguoi-thue`):** Tra cứu số điện thoại cư dân để gọi điện nhắc nhở hoặc hẹn giờ sửa chữa.
- **Xem bảng giá dịch vụ (`/dich-vu`):** Xem biểu phí để giải thích cho khách thuê.

### 5.3. Các Hạn Chế Bảo Mật ĐÃ BỊ KHÓA Đối Với Nhân Viên
- ❌ **KHÔNG ĐƯỢC XÓA PHÒNG TRỌ:** Nút Xóa phòng bị ẩn hoàn toàn để tránh thất thoát dữ liệu danh mục phòng.
- ❌ **KHÔNG ĐƯỢC HỦY / XÓA HỢP ĐỒNG:** Không có quyền can thiệp vào pháp lý hợp đồng và tiền cọc của chủ trọ.
- ❌ **KHÔNG ĐƯỢC SỬA BẢNG GIÁ GỐC:** Chỉ được xem bảng giá dịch vụ, không có nút Thêm/Sửa/Xóa giá dịch vụ.
- ❌ **KHÔNG ĐƯỢC XÓA NGƯỜI THUÊ:** Chỉ xem thông tin liên lạc, không có quyền xóa dữ liệu người thuê.

---

## PHẦN 6: CHI TIẾT CHỨC NĂNG - TÀI KHOẢN KHÁCH THUÊ (TENANT)

- **Tài khoản:** `nguoithue1@gmail.com` | **Mật khẩu:** `123456` | **Cư dân:** Lê Hoàng Nam (**Thuê Phòng A101**)
- **Giao diện khách thuê được cá nhân hóa 100% thành "CỔNG CƯ DÂN TRỰC TUYẾN":**

### 6.1. Cổng Cư Dân Cá Nhân Hóa (Dashboard)
- **Banner chào mừng cư dân:** Hiển thị: *"Xin chào, Lê Hoàng Nam! Bạn đang thuê Phòng A101 (Khu A • Tầng 1 • 25 m²)"*.
- **Thẻ Hóa đơn tháng này:** Hiển thị số tiền còn nợ: 1.845.000 đ (Đã thanh toán trước 2.000.000 đ) kèm nút lớn *"Thanh Toán Hóa Đơn QR"*.
- **Thẻ Tiền phòng & Hợp đồng:** Giá thuê: 3.500.000 đ/tháng, ngày đóng tiền hàng tháng là ngày 5, thời hạn HĐ đến 30/11/2024.
- **Thẻ Điện Nước:** Số kWh điện đã tiêu thụ (75 kWh), số m³ nước đã tiêu thụ (10 m³).
- **Lối tắt thao tác cư dân:** Hóa đơn của tôi, Báo hỏng thiết bị, Chỉ số điện nước, Hợp đồng thuê.
- **Theo dõi sự cố phòng mình:** Danh sách các yêu cầu sửa chữa mà khách đã gửi kèm trạng thái tiến độ thời gian thực.
- **BẢO MẬT TUYỆT ĐỐI:** Tuyệt đối không hiển thị tổng doanh thu của chủ trọ hay thông tin của phòng khác.

### 6.2. Trang "Phòng Của Tôi" (`/phong`)
- **Chỉ hiển thị phòng A101:** Hệ thống tự động lọc dữ liệu, cư dân CHỈ xem được phòng của chính mình.
- **Khóa toàn bộ quyền quản trị:** Ẩn hoàn toàn nút 'Thêm phòng mới', ẩn nút 'Sửa giá', ẩn nút 'Xóa phòng'.
- **Xem tiện nghi bàn giao:** Nút 'Xem chi tiết tiện nghi' để kiểm tra danh mục thiết bị được trang bị trong phòng.

### 6.3. Trang "Hợp Đồng Của Tôi" (`/hop-dong`)
- **Chỉ xem HĐ phòng A101:** Mã hợp đồng HD-2024-001, tiền cọc 7.000.000 đ, ngày bắt đầu và kết thúc.
- **Ẩn nút lập hợp đồng:** Không có quyền tạo mới hoặc hủy hợp đồng.

### 6.4. Trang "Chỉ Số Điện Nước Phòng" (`/dien-nuoc`)
- **Đối soát chỉ số tiêu thụ:** Chỉ xem bảng lịch sử chỉ số cũ, chỉ số mới, số tiêu thụ và thành tiền của phòng A101.
- **Ẩn nút ghi nhận mới:** Khách thuê không được tự ý sửa đổi số công tơ.

### 6.5. Trang "Hóa Đơn & Thanh Toán QR" (`/hoa-don`)
- **Chỉ thấy hóa đơn phòng A101:** Tổng tiền: 3.845.000 đ, Đã thanh toán: 2.000.000 đ, Còn nợ: 1.845.000 đ.
- **Nút "Thanh toán VietQR" màu xanh dương:** Bấm nút sẽ mở ngay bảng mã VietQR tự động của MB Bank kèm nội dung chuyển khoản đúng mã hóa đơn.
- **Nút xác nhận chuyển khoản:** Bấm 'Tôi đã chuyển khoản xong' để gửi thông báo cho chủ trọ kiểm tra tài khoản.
- **Xem chi tiết phiếu thu:** Xem bảng chiết tính tiền phòng, tiền điện, tiền nước, tiền rác, tiền wifi rõ ràng từng khoản.

### 6.6. Trang "Báo Hỏng & Sửa Chữa" (`/sua-chua`)
- **Nút "Báo hỏng / Gửi yêu cầu mới":** Mở modal gửi sự cố hư hỏng trong phòng.
- **Tự động điền thông tin:** Hệ thống tự động điền sẵn Mã phòng A101, Họ tên Lê Hoàng Nam, SĐT 0934567890 (không cần nhập lại).
- **Nhập nội dung sự cố:** Chọn mức độ ưu tiên (Khẩn cấp, Cao, Trung bình, Thấp), nhập tiêu đề và mô tả hư hỏng.
- **Khóa quyền thợ:** Khách chỉ được xem tiến độ (Đang xử lý, Chờ thợ...), không được tự ý sửa chi phí hay tự đóng nghiệm thu.

### 6.7. Quyền Riêng Tư Cư Dân (`/nguoi-thue`, `/cong-no`)
- **Chặn truy cập dữ liệu người khác:** Nếu khách thuê cố tình vào các trang thông tin cá nhân của người khác, hệ thống sẽ hiện cảnh báo bảo mật và nút quay về phòng của mình.

---

## PHẦN 7: KỊCH BẢN KIỂM THỬ THỰC HÀNH TỪNG BƯỚC (TEST SCRIPT)

| Kịch bản | Các bước thực hiện | Kết quả mong đợi (Expected Result) | Đánh giá |
|---|---|---|:---:|
| **Test 1: Đổi vai trò 1-Click** | Tại trang Login hoặc Header, bấm lần lượt các nút: Admin -> Chủ trọ -> Nhân viên -> Khách thuê | Menu bên trái, tiêu đề trang và các nút bấm tự động thay đổi đúng vai trò | **ĐẠT (PASS)** |
| **Test 2: Kiểm tra Cổng cư dân** | Đăng nhập Khách thuê (Lê Hoàng Nam) -> Xem trang chủ | Hiển thị chào mừng phòng A101, nợ 1.845.000 đ, KHÔNG lộ doanh thu cả khu trọ | **ĐẠT (PASS)** |
| **Test 3: Thanh toán VietQR** | Đăng nhập Khách thuê -> Vào Hóa đơn -> Bấm 'Thanh toán VietQR' | Hiện popup mã VietQR MB Bank, đúng số tiền và nội dung chuyển khoản | **ĐẠT (PASS)** |
| **Test 4: Business Rule Điện Nước** | Đăng nhập Chủ trọ -> Vào Ghi điện nước -> Nhập số mới nhỏ hơn số cũ (VD: Cũ 1335, nhập mới 1200) | Hiện cảnh báo màu đỏ vi phạm nghiệp vụ và CHẶN không cho lưu | **ĐẠT (PASS)** |
| **Test 5: Khóa quyền Nhân viên** | Đăng nhập Nhân viên (Trần Văn Thu) -> Vào Quản lý phòng | Xem được danh sách phòng nhưng KHÔNG có nút Xóa phòng | **ĐẠT (PASS)** |
| **Test 6: Cố định Layout khi cuộn** | Vào bất kỳ trang nào và dùng con lăn chuột cuộn xuống cuối trang | Thanh Header và Menu Sidebar bên trái vẫn cố định 100%, không bị trôi | **ĐẠT (PASS)** |
