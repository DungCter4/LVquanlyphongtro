# Sổ Tay Hệ Thống & Toàn Bộ Quy Tắc Nghiệp Vụ — Phòng Trọ Xanh

> **Tài liệu này dùng để làm gì?**
> Ghi lại đầy đủ **từ trên xuống dưới** theo đúng thứ tự các màn hình và menu của web **Phòng Trọ Xanh**, giải thích rõ từng nút bấm, công thức tính, điều kiện cho phép/bị chặn, quy tắc xóa dữ liệu và luồng chạy tự động (Chuông Web + Gmail) dựa trên mã nguồn hiện tại của hệ thống.

---

## Mục Lục (Theo Thứ Tự Từ Trên Xuống Dưới)

0. [Tổng Quan Vai Trò (RBAC) & Thanh Công Cụ Header](#0-tổng-quan-vai-trò-rbac--thanh-công-cụ-header)
   - [Cổng Công Khai & Đăng Nhập (`/xem-phong`, `/login`)](#cổng-công-khai--đăng-nhập-xem-phong-login)
1. [Tổng Quan (Dashboard) (`/`)](#1-tổng-quan-dashboard-)
2. [Quản Lý Phòng Trọ (`/phong`)](#2-quản-lý-phòng-trọ-phong)
3. [Đặt Lịch & Đăng Ký Thuê (`/dang-ky-thue`)](#3-đặt-lịch--đăng-ký-thuê-dang-ky-thue)
4. [Quản Lý Người Thuê (`/nguoi-thue`)](#4-quản-lý-người-thuê-nguoi-thue)
5. [Quản Lý Hợp Đồng (`/hop-dong`)](#5-quản-lý-hợp-đồng-hop-dong)
6. [Ghi Chỉ Số Điện Nước (`/dien-nuoc`)](#6-ghi-chỉ-số-điện-nước-dien-nuoc)
7. [Quản Lý Dịch Vụ (`/dich-vu`)](#7-quản-lý-dịch-vụ-dich-vu)
8. [Hóa Đơn & Thu Tiền (`/hoa-don`)](#8-hóa-đơn--thu-tiền-hoa-don)
9. [Theo Dõi Công Nợ (`/cong-no`)](#9-theo-dõi-công-nợ-cong-no)
10. [Yêu Cầu Bảo Trì / Sự Cố (`/sua-chua`)](#10-yêu-cầu-bảo-trì--sự-cố-sua-chua)
11. [Quản Lý Tài Khoản (`/tai-khoan`)](#11-quản-lý-tài-khoản-tai-khoan)
12. [Hệ Thống Tự Động Hóa & Lịch Chạy Ngầm (Scheduler + Gmail)](#12-hệ-thống-tự-động-hóa--lịch-chạy-ngầm-scheduler--gmail)

---

## 0. Tổng Quan Vai Trò (RBAC) & Thanh Công Cụ Header

### 0.1. Bảng phân quyền 4 vai trò

Hệ thống dùng xác thực **JWT** (không lưu session server) và kiểm tra quyền cả ở giao diện lẫn API Backend:

| Chức năng | Admin (`ADMIN`) | Chủ trọ / Quản lý (`QUAN_LY`) | Nhân viên (`NHAN_VIEN`) | Khách thuê (`NGUOI_THUE`) |
| :--- | :---: | :---: | :---: | :---: |
| Tổng quan (Dashboard) | Toàn hệ thống | Toàn hệ thống | Toàn hệ thống | Tổng quan phòng của mình |
| Phòng trọ | Xem / Thêm / Sửa / Xóa | Xem / Thêm / Sửa / Xóa | Xem phòng | Xem phòng của mình + Xem phòng trống công khai |
| Đặt lịch & Đăng ký thuê | Duyệt / Cọc / Hủy / Xóa | Duyệt / Cọc / Hủy / Xóa | Duyệt / Cọc / Hủy / Xóa | Gửi đặt lịch công khai ở `/xem-phong` |
| Người thuê | Thêm / Sửa / Xóa / Cấp & Khóa TK | Thêm / Sửa / Xóa / Cấp & Khóa TK | Chỉ xem & lọc | Không truy cập |
| Hợp đồng | Lập / Sửa / Gia hạn / Đổi TV / Thanh lý / Hủy / Xóa | Lập / Sửa / Gia hạn / Đổi TV / Thanh lý / Hủy / Xóa | Xem & In A4 | Chỉ xem & In A4 hợp đồng của phòng mình |
| Ghi chỉ số điện nước | Ghi / Sửa / Xóa | Ghi / Sửa / Xóa | Ghi chỉ số | Xem chỉ số phòng mình |
| Dịch vụ | Quản lý danh mục & gán phòng | Quản lý danh mục & gán phòng | Xem | Xem trong chi tiết phòng/hóa đơn |
| Hóa đơn & Thu tiền | Lập / Cập nhật ĐN / Thu tiền / Duyệt VietQR / Nhắc nợ | Lập / Cập nhật ĐN / Thu tiền / Duyệt VietQR / Nhắc nợ | Thu tiền / Duyệt VietQR / Nhắc nợ | Xem, thanh toán VNPay hoặc gửi ảnh VietQR |
| Theo dõi công nợ | Xem & Nhắc nợ | Xem & Nhắc nợ | Xem & Nhắc nợ | Không truy cập |
| Bảo trì / Sự cố | Tạo & Xử lý (cập nhật chi phí, bên trả) | Tạo & Xử lý (cập nhật chi phí, bên trả) | Tạo & Xử lý | Báo hỏng & theo dõi tiến độ phòng mình |
| Quản lý tài khoản | Quản lý cả 4 vai trò | Chỉ quản lý Nhân viên & Khách thuê | Không truy cập | Không truy cập |

> [!NOTE]
> Trong quá trình kiểm thử (test), thanh công cụ giữ lại các nút **Chuyển vai trò nhanh** & **Quick Demo** theo yêu cầu hiện tại.

### 0.2. Thanh công cụ trên Header
1. **Ô tìm kiếm nhanh:** Gõ mã phòng, tên khách, SĐT, CCCD, mã hợp đồng hoặc mã hóa đơn → trả tối đa **4 kết quả/nhóm** (*Phòng trọ*, *Người thuê*, *Hợp đồng*, *Hóa đơn*), bấm vào nhảy thẳng tới trang tương ứng (nếu là hóa đơn sẽ tự lọc riêng phòng đó). *Khách thuê chỉ tìm được dữ liệu phòng của mình.*
2. **Chuông thông báo:**
   - Số đỏ trên chuông (với Khách thuê) = số thông báo chưa đọc; (với Admin/Quản lý/NV) = số thông báo chưa đọc **+** số phiếu bảo trì đang mở (`MOI_GUI`, `DANG_XU_LY`).
   - Bấm vào thông báo sẽ tự đánh dấu đã đọc, mở hộp chi tiết và có nút đi thẳng tới màn hình liên quan (`/hop-dong`, `/hoa-don`, `/dang-ky-thue`).
3. **Hồ sơ cá nhân, Đổi mật khẩu & Quên mật khẩu OTP:**
   - **Cập nhật hồ sơ:** Sửa Họ tên / SĐT của tài khoản sẽ **tự động đồng bộ** sang bảng hồ sơ `nguoi_thue` (nếu có liên kết).
   - **Đổi mật khẩu:** Mật khẩu mới phải từ **6 ký tự trở lên** và **không được trùng mật khẩu cũ**.
   - **Quên mật khẩu (OTP qua Gmail):** Gửi mã OTP gồm **6 chữ số** tới Gmail đăng ký; mã có hiệu lực **10 phút**, nhập sai quá **5 lần** sẽ tự hủy mã và bắt buộc yêu cầu mã mới.

### Cổng Công Khai & Đăng Nhập (`/xem-phong`, `/login`)
- **Trang mở đầu mặc định:** Khi mở web mà chưa đăng nhập, hệ thống **chuyển thẳng về trang Đăng nhập (`/login`)**.
- **Xem phòng công khai (`/xem-phong`):** Người chưa đăng nhập hoặc Khách thuê có thể vào xem danh sách phòng, ảnh nhiều góc, nội thất, tiện ích và gửi form **Đặt lịch xem phòng**.
- **Quy tắc bảo mật công khai:** API công khai (`/api/public/phong`) **tự ẩn toàn bộ phòng `NGUNG_SU_DUNG`** và **không trả về** danh sách người đang ở, hợp đồng hay dịch vụ riêng của phòng.

---

## 1. Tổng Quan (Dashboard) (`/`)

### 1.1. Hai góc nhìn & Hai tab chính
- **Khách thuê (`NGUOI_THUE`):** Thấy giao diện *Tổng quan phòng của tôi* (trạng thái phòng, hợp đồng, hóa đơn còn nợ, sự cố phòng).
- **Admin / Quản lý / Nhân viên:** Thấy 2 Tab chính:
  1. **Tab Tài chính:** Chia làm 2 phần rõ ràng:
     - *Phần 1 — Tách riêng từng khoản tiền:* 5 thẻ khoản mục (**Tiền phòng**, **Tiền điện**, **Tiền nước**, **Dịch vụ**, **Sửa chữa**). Bấm vào thẻ nào thì biểu đồ bên dưới vẽ riêng xu hướng của khoản đó (xem *Theo tháng* hoặc *Theo từng phòng*), kèm tỷ trọng `%` trên tổng phải thu và biến động so với tháng trước.
     - *Phần 2 — Tổng hợp:* Biểu đồ xu hướng **Tổng phải thu vs Thực thu** hoặc **Dòng tiền ròng** (`Thực thu − Chi bảo trì do chủ trọ trả`), biểu đồ tròn Donut cơ cấu 5 khoản thu, và bảng xếp hạng Top phòng thu tốt / Phòng còn nợ / Theo khu nhà.
  2. **Tab Vận hành & Phòng trọ:** Thống kê tình trạng phòng, bảng hợp đồng sắp/đã hết hạn cần xử lý, phiếu bảo trì chưa xong.

### 1.2. Quy tắc lấy số liệu biểu đồ (5 tháng gần nhất)
- **Biểu đồ xu hướng theo tháng** ở cả Phần 1 (từng khoản tiền) và Phần 2 (tổng hợp) **chỉ hiển thị tối đa 5 tháng gần nhất** (`slice(-5)`) để so sánh khách quan, không bị rối trục ngang khi vận hành nhiều tháng.
- **Các thẻ KPI tổng**, **Modal Bảng chi tiết theo tháng** và file **Xuất CSV** vẫn giữ đầy đủ tất cả các tháng theo bộ lọc kỳ/khu nhà đang chọn.

### 1.3. Ý nghĩa các chỉ số `%` & nút `Quét tự động`
- **Tỷ lệ lấp đầy (%):** `ROUND((Số phòng ĐANG THUÊ / Tổng số phòng) × 100, 1)` (ví dụ: 4 phòng đang thuê / 10 phòng = `40%`).
- **Tỷ lệ thu hồi (%):** `(Tổng tiền đã thực thu / Tổng tiền phát sinh trên hóa đơn) × 100`.
- **Cơ cấu khoản thu (%):** Tỷ trọng từng loại tiền (*Phòng, Điện, Nước, Dịch vụ, Sửa chữa khách chịu*) chia cho tổng giá trị hóa đơn.
- **Nút `Quét tự động`:** Cho phép Chủ trọ/Admin kích hoạt tay ngay lập tức chu trình tự động hóa (tương đương tác vụ ngầm) và hiện hộp kết quả:
  1. Nhắc trước hạn thanh toán (≤ 5 ngày)
  2. Hóa đơn tự động lập mới
  3. Hóa đơn chuyển Quá hạn
  4. Hợp đồng chuyển Sắp hết hạn (≤ 30 ngày) & Đã hết hạn
  5. Phiếu đặt cọc sắp hết hạn (≤ 2 ngày), cọc quá hạn (1–3 ngày), cọc tự động hủy mất cọc (> 3 ngày) & tổng số thông báo đã phát hành.

---

## 2. Quản Lý Phòng Trọ (`/phong`)

### 2.1. 6 trạng thái phòng & Quy tắc khóa đồng bộ với Hợp đồng
Phòng gồm 6 trạng thái: `TRONG` (Trống), `DA_DAT` (Đã đặt cọc), `DANG_THUE` (Đang thuê), `CHO_THANH_LY` (Chờ thanh lý), `DANG_SUA_CHUA` (Đang sửa chữa), `NGUNG_SU_DUNG` (Ngưng sử dụng).

- **Khi tạo phòng mới:**
  - Mã phòng tự chuẩn hóa chữ IN HOA và **không được trùng**.
  - **Không được tạo phòng mới** ở trạng thái `DANG_THUE` hoặc `CHO_THANH_LY` vì chưa có hợp đồng.
- **Khi sửa thông tin phòng:**
  - Nếu phòng **đang có hợp đồng hiệu lực** (`DANG_HIEU_LUC` hoặc `SAP_HET_HAN`), **chỉ được phép** mang trạng thái `DANG_THUE` hoặc `CHO_THANH_LY`; **bị chặn** đổi trực tiếp sang `TRONG`, `DANG_SUA_CHUA`... (phải thanh lý hoặc hủy hợp đồng trước).
  - Nếu phòng **chưa có hợp đồng hiệu lực**, **bị chặn** tự đổi sang `DANG_THUE`.
  - Nếu phòng **đang có đơn đặt cọc giữ chỗ (`DA_COC`)**, **bị chặn** tự đổi trạng thái sang `TRONG`, `DANG_SUA_CHUA`... — buộc phải vào mục **Đặt lịch & Đăng ký thuê** xử lý hoàn cọc / hủy cọc trước.
  - **Sức chứa (`soNguoiToiDa`):** Khi đang có hợp đồng hiệu lực, không được hạ số người tối đa xuống nhỏ hơn số người đang ở thực tế trong phòng.

### 2.2. Quy tắc xóa phòng
- **Bị chặn xóa nếu:** Phòng đang `DANG_THUE` hoặc `DA_DAT`, hoặc đang có hợp đồng hiệu lực/chờ hiệu lực.
- **Bị chặn xóa cứng nếu đã từng có lịch sử:** Chỉ cần phòng từng có hóa đơn hoặc hợp đồng cũ lưu trữ → **không được xóa** để bảo toàn lịch sử; phải chuyển trạng thái sang **`NGUNG_SU_DUNG`**. Chỉ xóa được phòng mới tạo chưa từng phát sinh hợp đồng/hóa đơn.

### 2.3. Chi tiết phòng & Điều hướng nhanh
- **Thông tin hiển thị đầy đủ trong 1 modal:**
  - **Cư dân đang ở:** Tách rõ **Người đại diện** và danh sách **Người ở ghép chung** (kèm SĐT, CCCD, tình trạng tài khoản).
  - **Hợp đồng hiện tại:** Mã HĐ, ngày hiệu lực, giá thuê, tiền cọc, ngày đóng tiền hàng tháng.
  - **Dịch vụ đang sử dụng:** Xem giá tính thực tế và cho phép **Thêm dịch vụ / Đổi số lượng (như số xe) / Ngừng sử dụng** trực tiếp tại modal (lưu xuống `dich_vu_phong` để tháng sau hóa đơn tự nhân theo).
  - **Nội thất phòng:** Đồng bộ 2 trạng thái `Tốt` (`TOT`) ↔ `Đang bảo trì` (`HONG`) theo phiếu sửa chữa.
  - **Thư viện ảnh:** Hỗ trợ dán URL hoặc tải ảnh từ máy, đặt ảnh bìa (`laAnhBia`); nếu xóa ảnh đang làm bìa, hệ thống tự đẩy ảnh kế tiếp lên làm bìa mới.
- **Lọc riêng từng phòng:** Từ chi tiết phòng bấm vào **Hợp đồng**, **Điện nước** hoặc **Hóa đơn** → tự gắn `?phongId=...` trên URL để **chỉ hiển thị dữ liệu của đúng phòng đó**.

---

## 3. Đặt Lịch & Đăng Ký Thuê (`/dang-ky-thue`)

### 3.1. 5 trạng thái & Điều kiện đặt lịch
`CHO_XAC_NHAN` (Chờ xác nhận) → `DA_XAC_NHAN` (Đã xác nhận lịch xem) → `DA_COC` (Đã đặt cọc giữ chỗ) → `DA_LAP_HOP_DONG` (Đã lập hợp đồng) hoặc `DA_HUY` (Đã hủy).

- **Phòng được mở đăng ký:** Chỉ nhận đơn cho phòng đang `TRONG` hoặc `CHO_THANH_LY`.
- **Số người dự kiến ở:** Bắt buộc `>= 1` và `<= soNguoiToiDa` của phòng.
- **Hồ sơ khách tự động:** Khi gửi đơn công khai, hệ thống tìm khách có sẵn theo tài khoản đăng nhập / SĐT / Email / CCCD; nếu chưa có thì tự tạo hồ sơ `NguoiThue` trạng thái `MOI_TAO`.

### 3.2. Quy tắc đặt cọc giữ chỗ (`DA_COC`), Thời hạn giữ cọc & Xử lý khi khách không nhận phòng
- **Chống đặt cọc trùng phòng:** Mỗi phòng tại một thời điểm **chỉ được phép có tối đa 1 đơn ở trạng thái `DA_COC`**, và phòng không được đang `DANG_THUE`, `DANG_SUA_CHUA`, hoặc `NGUNG_SU_DUNG`.
- **Thời hạn giữ cọc (`ngayDatCoc`, `hanGiuCoc`):**
  - Mặc định **`7 ngày`** kể từ ngày nhận cọc (hoặc tự lấy theo `ngayDuKienNhan` nếu ngày dự kiến hợp lệ từ hôm nay đến tối đa 30 ngày).
  - Trong Modal **Nhận cọc**, Chủ trọ/Nhân viên có thể chỉnh linh hoạt nhưng **không nhỏ hơn hôm nay** và **tối đa `30 ngày`**.
  - **Gia hạn cọc (`PATCH /api/dang-ky-thue/{id}/gia-han-coc`):** Chỉ **`ADMIN`** hoặc **`QUAN_LY`** có quyền gia hạn `hanGiuCocMoi > hanGiuCoc cũ` (và `>= hôm nay`, tối đa **`60 ngày`** từ hôm nay), kèm gửi thông báo Chuông + Gmail cho khách.
- **Quy tắc xử lý khi quá hạn không nhận phòng (Phương án B — tự động hủy mất cọc sau 3 ngày ân hạn):**
  - **Trước hạn `1–2 ngày`:** Hệ thống tự động gửi thông báo nhắc sắp hết hạn giữ cọc (`COC_SAP_HET_HAN`) qua Chuông Web + Gmail cho khách và cảnh báo Quản lý.
  - **Quá hạn `1–3 ngày`:** Hệ thống gửi cảnh báo hằng ngày (`COC_QUA_HAN`) cho cả Quản lý & Khách thuê, đồng thời giữ phòng ở `DA_DAT` để Chủ trọ có thể chủ động **Gia hạn cọc** hoặc **Xử lý cọc / Hủy**.
  - **Quá hạn `> 3 ngày` không lập hợp đồng và không gia hạn:** Hệ thống **tự động hủy đơn** (`trangThai = DA_HUY`), đánh dấu **`xuLyCoc = MAT_COC`** (`soTienMatCoc = tienCoc`, `soTienHoanCoc = 0`), trả phòng từ **`DA_DAT` → `TRONG`**, và gửi thông báo **`COC_TU_DONG_HUY`** (Web + Gmail).
- **Xử lý thủ công khi hủy phiếu đã đặt cọc (`DA_COC` → `DA_HUY`):**
  - **Phân quyền:** Chỉ **`ADMIN`** hoặc **`QUAN_LY`** được quyền hủy/quyết toán phiếu đang `DA_COC` (**Nhân viên bị chặn `403`**; Nhân viên vẫn được xác nhận lịch, nhận cọc và hủy đơn chưa cọc).
  - **3 phương án xử lý tiền cọc (`xuLyCoc`):**
    1. `MAT_COC` (mặc định): Tịch thu 100% tiền cọc (`soTienMatCoc = tienCoc`, `soTienHoanCoc = 0`).
    2. `HOAN_COC`: Hoàn 100% tiền cọc (`soTienHoanCoc = tienCoc`, `soTienMatCoc = 0`).
    3. `HOAN_MOT_PHAN`: Nhập số tiền hoàn `0 < soTienHoanCoc < tienCoc`, phần còn lại ghi nhận `soTienMatCoc = tienCoc - soTienHoanCoc`.
  - **Thống kê tách bạch:** Tổng tiền **Mất cọc** và **Hoàn cọc** hiển thị ngay trên thẻ thống kê của trang `/dang-ky-thue`, **không cộng trộn** vào 5 khoản thu hóa đơn trên Dashboard Tài chính.
- **Đồng bộ trạng thái phòng:**
  - Khi duyệt đơn sang `DA_COC` trên phòng `TRONG` → phòng tự chuyển sang **`DA_DAT`**.
  - Khi hủy (`DA_HUY`), tự động hủy quá hạn, hoặc lùi lại `DA_XAC_NHAN` (và phòng không còn đơn `DA_COC` khác) → phòng `DA_DAT` tự trả về **`TRONG`**.
- **Đơn đã lập hợp đồng (`DA_LAP_HOP_DONG`):** Bị khóa cứng, không cho phép thay đổi trạng thái ngược lại.

### 3.3. Quy tắc gửi Gmail khi xác nhận lịch
- Khi tạo đơn công khai: Chuông Web báo ngay cho Quản lý/Admin/Nhân viên; nếu khách **có nhập Email** thì gửi mail xác nhận đã tiếp nhận lịch.
- Khi Admin/Quản lý/NV cập nhật trạng thái (`DA_XAC_NHAN`, `DA_COC`, `DA_HUY`):
  - **Nếu khách có Email:** Hệ thống tự động gửi **Gmail thông báo** (và Chuông Web nếu khách đã có tài khoản).
  - **Nếu khách KHÔNG nhập Email:** Hệ thống chỉ lưu cập nhật trên web, **không gửi mail** (Chủ trọ/Nhân viên tự gọi SĐT để liên hệ trực tiếp).

### 3.4. Tab mặc định & Quy tắc xóa đơn đặt lịch
- **Tab mặc định là `Đang xử lý`:** Chỉ hiện 3 trạng thái `CHO_XAC_NHAN`, `DA_XAC_NHAN`, `DA_COC`; tự ẩn đơn đã lập HĐ & đã hủy vào các tab riêng để bảng luôn gọn. Phân trang mặc định **5 dòng/trang**.
- **Quy tắc xóa đơn:**
  - **Được phép xóa:** Chỉ các đơn đã kết thúc (**`DA_LAP_HOP_DONG`** hoặc **`DA_HUY`**) mới có nút Xóa để dọn dữ liệu khi danh sách dài.
  - **Không được xóa trực tiếp:** Các đơn đang `CHO_XAC_NHAN`, `DA_XAC_NHAN`, `DA_COC` **bị chặn xóa** — phải bấm **Hủy** trước (để giải phóng phòng về `TRONG` nếu đang giữ cọc) rồi mới được xóa.

---

## 4. Quản Lý Người Thuê (`/nguoi-thue`)

### 4.1. Phân loại Mới / Cũ & 4 Tab lọc
Hệ thống tự tính phân loại `phanLoai` từ hợp đồng thực tế và chia 4 Tab (mặc định mở Tab **`Hiện tại`**):
1. **`HIEN_TAI` (Mặc định):** Gồm người đang thuê + khách mới tạo chưa thuê (**tự ẩn khách cũ** để bảng không bị phình to).
2. **`DANG_THUE`:** Đang đứng tên hoặc ở ghép trong hợp đồng có hiệu lực (`DANG_HIEU_LUC`, `SAP_HET_HAN`, `CHO_HIEU_LUC`).
3. **`KHACH_MOI`:** Mới tạo hồ sơ hoặc vừa đặt lịch, chưa từng có hợp đồng nào (`tongSoHopDong == 0`).
4. **`KHACH_CU`:** Từng ký/ở theo hợp đồng nhưng hiện không còn hợp đồng hiệu lực nào (hiển thị phòng cũ gần nhất & ngày trả phòng).
- Khách có ngày bắt đầu thuê / ngày tạo trong **14 ngày gần nhất** được gắn thêm nhãn **`Mới`**.

### 4.2. Quy tắc thêm, sửa, gán phòng & cấp tài khoản
- **CCCD duy nhất:** Không cho trùng số CCCD/CMND giữa hai hồ sơ.
- **Cấp tài khoản đăng nhập:** Có thể bật cấp tài khoản ngay lúc tạo hoặc sửa hồ sơ; bắt buộc phải có Email; nếu bỏ trống mật khẩu sẽ dùng mặc định **`123456`** (nếu tự nhập phải ≥ 6 ký tự).
- **Gán vào phòng / Đổi đại diện:**
  - Phòng được gán bắt buộc phải đang có hợp đồng hiệu lực; không được vượt quá `soNguoiToiDa` của phòng.
  - **Chặn chuyển/gỡ Người đại diện trực tiếp:** Nếu khách đang là **Người đại diện** của một phòng, **không thể** chuyển sang phòng khác, chuyển thành ở chung hoặc gỡ khỏi phòng khi chưa chỉ định người khác làm Người đại diện mới hoặc chưa thanh lý hợp đồng đó.

### 4.3. Quy tắc xóa người thuê & Khóa tài khoản khách cũ
- **Chỉ được xóa:** `KHACH_MOI` (chưa từng có bất kỳ hợp đồng, phiếu sửa chữa hay đơn đăng ký thuê nào liên kết).
- **Tuyệt đối không cho xóa `DANG_THUE` và `KHACH_CU`:** Khách cũ đã gắn với lịch sử hợp đồng/hóa đơn nên Backend chặn xóa vĩnh viễn để tránh lỗi khóa ngoại CSDL.
- **Cách xử lý khi khách cũ dọn đi hết:** Lọc ẩn ở Tab `Hiện tại`, đồng thời dùng nút **Khóa tài khoản đăng nhập** ngay trên dòng khách cũ để chặn khách cũ đăng nhập lại vào web.

---

## 5. Quản Lý Hợp Đồng (`/hop-dong`)

### 5.1. 6 trạng thái & Tự đồng bộ theo ngày
`CHO_HIEU_LUC` (ngày bắt đầu > hôm nay) → `DANG_HIEU_LUC` → `SAP_HET_HAN` (còn **≤ 30 ngày** tới ngày kết thúc) → `DA_HET_HAN` (quá ngày kết thúc) → `DA_THANH_LY` / `DA_HUY`.

### 5.2. Quy tắc lập hợp đồng mới
- **Thời hạn:** Ngày kết thúc bắt buộc sau ngày bắt đầu; cả ngày bắt đầu và ngày kết thúc **không được nằm trong quá khứ**.
- **Điều kiện phòng:**
  - Phòng phải ở trạng thái `TRONG`, **hoặc** nếu phòng đang `DA_DAT` thì **bắt buộc phải đúng là khách đã đặt cọc** đơn `DA_COC` trên phòng đó mới được lập hợp đồng.
  - Phòng không được tồn tại hợp đồng khác đang `DANG_HIEU_LUC`, `SAP_HET_HAN` hoặc `CHO_HIEU_LUC`.
- **Điều kiện cư dân:** Tổng số người (`1 đại diện + người ở chung`) `<= soNguoiToiDa`; **1 người thuê không thể đồng thời nằm trong 2 hợp đồng hiệu lực** của 2 phòng khác nhau.
- **Quy tắc Tiền cọc mặc định `× 2`:** Khi mở form lập hợp đồng, tiền cọc **tự động điền bằng `2 × Giá phòng`** (kể cả khi chuyển từ đơn đặt cọc giữ chỗ sang — form chỉ hiện gợi ý tiền cọc giữ chỗ trước đó để đối chiếu), nhưng **Admin / Quản lý vẫn sửa tự do được** con số này trước khi lưu.
- **Đồng bộ sau tạo:** Chuyển trạng thái đơn đặt cọc tương ứng sang `DA_LAP_HOP_DONG`, phòng sang `DANG_THUE` (hoặc `DA_DAT` nếu `CHO_HIEU_LUC`), và trạng thái cư dân sang `DANG_THUE`.

### 5.3. Quy tắc Chỉnh sửa, Gia hạn & Cập nhật thành viên
- **Chỉ sửa được** hợp đồng đang hoạt động (`DANG_HIEU_LUC`, `SAP_HET_HAN`, `CHO_HIEU_LUC`). Hợp đồng `DA_THANH_LY`, `DA_HUY`, `DA_HET_HAN` bị khóa chỉnh sửa điều khoản.
- **Giới hạn hợp lệ:** Chu kỳ thanh toán `1–12 tháng`; **Ngày đóng tiền hàng tháng từ ngày `1` đến ngày `28`** (mặc định ngày `5`).
- **Minh bạch tự động (Chuông Web + Gmail):** Mọi thay đổi về giá thuê, tiền cọc, ngày đóng tiền, quy định, gia hạn, hoặc thêm/bớt thành viên đều **tự động gửi thông báo kèm bảng đối chiếu `Trước (Cũ) → Sau (Mới)`** tới **cả Người đại diện, Người ở chung và người vừa bị gỡ khỏi phòng**.

### 5.4. Quy tắc Thanh lý & Quyết toán tiền cọc
- **Chỉ thanh lý** hợp đồng chưa từng thanh lý và chưa bị hủy. Bồi thường hư hại không được âm.
- **Tính tổng công nợ & Tự động gom khoản treo kỳ cuối:**
  - Cộng toàn bộ số tiền còn thiếu (`tongTien - daTra`) của các hóa đơn `CHUA_THANH_TOAN`, `THANH_TOAN_MOT_PHAN`, `QUA_HAN` thuộc hợp đồng đó.
  - **Tự quét khoản treo (`GET /api/hop-dong/{id}/xem-truoc-thanh-ly` & `thanhLy`):** Tự động rà soát mọi chỉ số điện/nước (`chi_so_dien_nuoc` còn `hoa_don_id == null` trong thời gian hợp đồng) và phiếu sửa chữa khách chịu (`KHACH_THUE + DA_SUA`, `hoa_don_id == null`), hiển thị trước trong Modal Thanh lý; khi xác nhận thanh lý hệ thống tự lập **Hóa đơn quyết toán (`QT-<Mã HĐ>`)**, cộng luôn vào công nợ khấu trừ cọc và khóa `hoa_don_id` để không bao giờ tính nhầm sang khách thuê mới.
- **2 chế độ quyết toán:**
  1. **Thanh lý bình thường (`matCoc = false`):**
     - `Tiền cọc hoàn trả = max(0, Tiền cọc − Công nợ − Tiền bồi thường)`
     - `Khách cần đóng thêm = max(0, (Công nợ + Tiền bồi thường) − Tiền cọc)`
     - **Khấu trừ tự động:** Nếu còn dư tiền cọc sau bồi thường, hệ thống tự tạo giao dịch thanh toán ghi chú `"Hệ thống (Quyết toán thanh lý)"` để gạch nợ tương ứng trên các hóa đơn còn nợ (tránh tính nợ 2 lần trên Dashboard).
  2. **Mất cọc / Trả trước hạn vi phạm (`matCoc = true`):**
     - `Tiền cọc hoàn trả = 0 đ` (không dùng cọc trừ nợ).
     - `Khách cần đóng thêm = Công nợ + Tiền bồi thường`.
- **Sau thanh lý:** Hợp đồng → `DA_THANH_LY`, Phòng → `TRONG`, Người thuê → `DA_TRA` (nếu không còn HĐ khác), lưu biên bản vào `tra_phong` và gửi biên bản qua Chuông + Gmail.

### 5.5. Quy tắc Hủy & Xóa hợp đồng
- **Hủy hợp đồng:** **Bị chặn** nếu bất kỳ hóa đơn nào của hợp đồng đã phát sinh lịch sử thanh toán (lúc đó bắt buộc dùng **Thanh lý**). Khi hủy hợp lệ, mọi hóa đơn chưa trả bị chuyển `DA_HUY`, phòng về `TRONG`.
- **Xóa hợp đồng:** Chỉ xóa được hợp đồng đã `DA_THANH_LY` hoặc `DA_HUY` **và chưa có hóa đơn nào**.
- Hỗ trợ **In Hợp Đồng khổ A4 (Xuất PDF)** đầy đủ Bên A, Bên B, danh sách cư dân và các điều khoản.

---

## 6. Ghi Chỉ Số Điện Nước (`/dien-nuoc`)

- **Kiểm tra hợp lệ:** `Đơn giá > 0`, `Chỉ số mới >= Chỉ số cũ >= 0`. Chống ghi trùng cùng phòng, cùng tháng/năm, cùng loại (`DIEN` hoặc `NUOC`).
- **Khóa liên tục theo kỳ trước:** Khi ghi kỳ mới (sau kỳ gần nhất đã có), `Chỉ số cũ` **bắt buộc phải khớp chính xác** với `Chỉ số mới` của kỳ gần nhất trước đó — không được tự ý sửa chỉ số cũ (nếu tháng đầu chưa có lịch sử thì chỉ số cũ mặc định `0`).
- **Công thức tính:** `Số tiêu thụ = Chỉ số mới − Chỉ số cũ`; `Thành tiền = Số tiêu thụ × Đơn giá`.
- **Quy tắc xóa:** Chỉ xóa được bản ghi **chưa gắn vào hóa đơn** (`hoa_don_id == null`). Nếu đã kết chuyển vào hóa đơn thì **bị chặn xóa**.
- **Quy tắc cộng dồn kỳ sau:** Nếu chốt chỉ số cho một tháng mà hóa đơn tháng đó **đã được khách trả tiền phòng trước rồi**, bản ghi chỉ số này giữ `hoa_don_id = null` và **tự động được cộng dồn vào hóa đơn tháng tiếp theo**.

---

## 7. Quản Lý Dịch Vụ (`/dich-vu`)

### 7.1. 3 đơn vị tính hỗ trợ & Quy tắc tính tiền
Hệ thống hỗ trợ 3 đơn vị tính (**đã loại bỏ** đơn vị `Theo Lần`):
1. **`THANG` (Theo tháng):** Cố định số lượng = **1** trên mỗi phòng (VD: Wifi `100.000 đ/tháng`, Rác `30.000 đ/tháng`). Không sửa số lượng.
2. **`NGUOI` (Theo người):** **Tự động nhân theo số cư dân thực tế** đang có trong hợp đồng của phòng (1 đại diện + số người ở chung, VD: 2 người × `50.000 đ` = `100.000 đ`). Không cho chỉnh số lượng thủ công.
3. **`SO_LUONG` (Theo số lượng đăng ký):** Nhân theo số lượng được gán cho phòng (VD: Giữ xe `100.000 đ/xe` × 2 xe = `200.000 đ`), cho phép chủ trọ/quản lý bấm tăng/giảm số lượng (`>= 1`) ngay trong Chi tiết phòng.

### 7.2. Quy tắc đăng ký cho phòng & Quy tắc xóa dịch vụ
- **Chống đăng ký trùng / tạm ngưng:** Một phòng không thể đăng ký trùng 2 lần cùng 1 dịch vụ đang hoạt động; không thể đăng ký dịch vụ đang tắt trạng thái (`Tạm ngưng`).
- **Ngừng dịch vụ cho phòng:** Không xóa cứng lịch sử `dich_vu_phong` mà gán `ngay_ket_thuc = hôm nay`.
- **Quy tắc xóa dịch vụ:**
  - **Có thể xóa** nếu **chưa từng có phòng nào** đăng ký sử dụng dịch vụ này.
  - **Nếu đã có phòng đăng ký sử dụng (kể cả lịch sử cũ) thì KHÔNG được xóa** — hệ thống báo lỗi và yêu cầu **tắt trạng thái cung cấp** (Tạm ngưng) thay vì xóa.

---

## 8. Hóa Đơn & Thu Tiền (`/hoa-don`)

### 8.1. Công thức tổng hợp hóa đơn & Quy tắc Điện Nước
- **Điều kiện lập:** Phòng phải đang có hợp đồng `DANG_HIEU_LUC` hoặc `SAP_HET_HAN`. Chống lập trùng hóa đơn cùng hợp đồng, tháng, năm.
- **5 khoản cấu thành hóa đơn:**
  1. `Tiền phòng`: Theo `tienThue` trong hợp đồng.
  2. `Tiền điện`: Ưu tiên lấy từ bảng `chi_so_dien_nuoc` kỳ đó chưa gắn hóa đơn + **tự động cộng dồn** các bản ghi điện kỳ trước còn `hoa_don_id == null` (nếu đã thanh toán tháng trước trước khi chốt Đ/N). Nếu chưa chốt kỳ này thì mặc định **`0 đ`**.
  3. `Tiền nước`: Tương tự Tiền điện (mặc định **`0 đ`** nếu chưa chốt).
  4. `Tiền dịch vụ`: Tự tính toàn bộ dịch vụ phòng đang dùng (`THANG` = 1, `NGUOI` = số cư dân HĐ, `SO_LUONG` = số lượng đăng ký).
  5. `Tiền sửa chữa`: Tự động gom tất cả phiếu sửa chữa thuộc phòng đó có `benChiTra = KHACH_THUE`, `trangThai = DA_SUA`, `chiPhi > 0` và chưa kết chuyển vào hóa đơn nào.
- **Hạn thanh toán mặc định:** Lấy đúng ngày đóng tiền hàng tháng (`ngayThanhToanHangThang`) trong chính tháng/năm của hóa đơn (ngoại lệ duy nhất: nếu hợp đồng mới ký sau ngày đóng tiền trong tháng đầu tiên thì lấy `ngayBatDau` để không bị quá hạn ngay ngày mới vào ở). Khi lập hóa đơn thủ công vẫn cho phép chọn ngày quá khứ để lập bù kỳ cũ.
- **Cập nhật / Đồng bộ Điện Nước vào hóa đơn đã tạo:**
  - Chỉ thực hiện được khi hóa đơn **chưa hủy**, **chưa thu đồng nào (`daTra == 0`)**, và **không có biên lai VietQR đang chờ duyệt** (`CHO_XAC_NHAN`).
  - Cho phép nhập chỉ số mới (khóa `chiSoCu` khớp kỳ trước) hoặc đồng bộ từ sổ Điện Nước đã chốt → cộng thêm tiền vào hóa đơn và gửi thông báo Chuông + Gmail cho khách.
  - Nếu khách **đã đóng tiền trước** (1 phần hoặc đủ) → **chặn sửa hóa đơn**, giữ chỉ số ở sổ Điện Nước để tự cộng dồn sang hóa đơn tháng sau.

### 8.2. Giao diện Ma trận Phòng × Tháng & Danh sách rút gọn
- **Banner cảnh báo đầu trang:**
  - Cho Quản lý: Báo ngay tổng số **kỳ bị sót chưa lập hóa đơn** (bấm vào thẻ tháng sót để mở form lập bù điền sẵn phòng/tháng) và danh sách **hóa đơn chưa đóng đủ / Quá hạn X ngày**.
  - Cho Khách thuê: Hiện các nút **`Đóng ngay`** kèm số tiền nợ & số ngày quá hạn.
- **Chế độ Ma trận Phòng × Tháng (Chống sót kỳ — mặc định cho Admin/QL/NV):**
  - Mặc định hiển thị **`3 tháng + kỳ nợ`** (3 tháng gần nhất + tự động chèn thêm bất kỳ tháng nào trong 12 tháng qua đang bị sót lập HĐ hoặc còn nợ), kèm nút chuyển sang **`6 tháng`** hoặc **`Cả năm`**.
  - Màu trạng thái từng ô: `✓ Đã đóng đủ` (xanh lá) | `◐ Đóng 1 phần` (vàng) | `○ Chưa đóng` (cam) | `! Quá hạn X ngày` (đỏ) | `🚨 Sót HĐ` (hồng) | `⏳ Chưa tới ngày đóng` (xám).
- **Chế độ Danh sách hóa đơn:** Phân trang mặc định **5 dòng/trang**, cột *Thao tác* chỉ giữ 1 nút chính (`Thu tiền` / `Thanh toán` / `Chi tiết`) + nút `⋯` gom các thao tác phụ (*Cập nhật/Đồng bộ Đ/N*, *Gửi nhắc nợ*, *Xem chi tiết / In A4*).

### 8.3. 3 kênh thanh toán & Quy tắc làm sạch Lịch sử thanh toán
1. **Cổng VNPay Sandbox (tự động gạch nợ):** Tối thiểu **`10.000 đ`**. Khi trả về qua Return URL / IPN, Backend kiểm tra chữ ký **HMAC-SHA512**, đối chiếu khớp số tiền và chống cộng trùng (idempotent). Thành công → chuyển `THANH_CONG`, tự gạch nợ và gửi biên lai Web + Gmail.
   - **Quy tắc dọn phiên `"Đang chờ VNPay"` bị bỏ dở:** Mỗi lần bấm mở cổng VNPay nếu người dùng tắt tab không hoàn tất, phiếu `CHO_THANH_TOAN` cũ sẽ tự bị đóng sang **`THAT_BAI`** khi: (a) mở lượt thanh toán VNPay mới cho cùng hóa đơn, (b) hóa đơn đã được thu đủ bằng VNPay/VietQR/Tiền mặt, hoặc (c) **quá 15 phút** (đúng thời hạn `vnp_ExpireDate`) khi khởi động Backend / quét tự động.
2. **Chuyển khoản VietQR (gửi ảnh biên lai để duyệt):** Tối thiểu **`1.000 đ`**, quét mã QR theo STK MB Bank cấu hình, **bắt buộc đính kèm ảnh biên lai** (`.jpg/.png/.webp/.gif`, tối đa `5MB`). Phiếu mới có trạng thái `CHO_XAC_NHAN` (**chưa trừ nợ**); Chủ trọ/NV kiểm tra biến động số dư rồi bấm **Duyệt** mới gạch nợ (có khóa lạc quan **`@Version`** trên bảng `thanh_toan`, trả `409 Conflict` nếu 2 nhân viên cùng bấm duyệt một biên lai cùng lúc) hoặc **Từ chối** kèm lý do bắt buộc → báo Web + Gmail cho khách. Nếu khách tải nhầm ảnh hoặc muốn chuyển sang thanh toán VNPay ngay, khách có nút **Thu hồi biên lai** (`DELETE /api/thanh-toan/{id}/huy-cho-duyet`) khi phiếu còn đang `CHO_XAC_NHAN` để giải phóng ngay lượt đợt thanh toán.
3. **Thu tiền trực tiếp (Chủ trọ / Nhân viên):** Tiền mặt hoặc Chuyển khoản, tối thiểu **`1.000 đ`**, **chặn thu lố** vượt quá số tiền còn nợ (`conLai`).

- **Quy tắc chia đợt khi đóng tiền trọ thiếu (Tối đa 2 đợt cố định — áp dụng đồng bộ cả 3 kênh VNPay, VietQR, Thu tiền trực tiếp):**
  - Khách vẫn có thể **đóng đủ 100% ngay Đợt 1**.
  - Nếu đóng thiếu, mỗi hóa đơn **chỉ được chia tối đa 2 đợt** (`Đợt 1/2` và `Đợt 2/2`):
    1. **Đợt 1/2:** Được nhập số tiền tùy khả năng nhưng **bắt buộc tối thiểu `20%` tổng hóa đơn** (làm tròn xuống bội số `1.000 đ`, không thấp hơn sàn kỹ thuật `10.000 đ` VNPay / `1.000 đ` VietQR & Tiền mặt) để tránh đóng tượng trưng lặt vặt.
    2. **Đợt 2/2 (Đợt cuối):** **Khóa cứng số tiền = `100%` số tiền còn nợ (`conLai`)**, bắt buộc tất toán dứt điểm, không được phép chia nhỏ thêm.
  - **Chống lách luật & Bảo vệ giao dịch lỗi:** Các lượt mở VNPay bỏ dở (`CHO_THANH_TOAN` / `THAT_BAI`) hoặc biên lai VietQR bị từ chối (`TU_CHOI`) **không bị mất lượt đợt**; biên lai VietQR đang chờ duyệt (`CHO_XAC_NHAN`) được tính vào tổng 2 đợt để chống gửi nhiều phiếu chờ cùng lúc.

- **Quy tắc hiển thị Lịch sử thanh toán (trong Modal Chi tiết & Popover & Bản in A4):**
  - **Ẩn hoàn toàn** các lượt mở VNPay bỏ dở / hết hạn (`CHO_THANH_TOAN`, `THAT_BAI`) khỏi bảng thanh toán và bộ đếm số đợt đóng. *(Biên lai VietQR chờ duyệt hoặc bị từ chối tách riêng ở hộp cảnh báo nhỏ bên dưới).*
  - Đánh số xuôi rõ ràng **`Đợt 1/2` → `Đợt 2/2`** theo thời gian thực cho các giao dịch **`THANH_CONG`**.
  - Hiển thị hộp tóm tắt rõ ràng: **Trả cho** `Tiền phòng & dịch vụ Tháng X/YYYY`, tiến độ **Đợt 1/2 / Đợt 2/2** và số tiền mỗi đợt; cột Phương thức chỉ ghi tóm tắt ngắn (**`VNPay`**, **`Tiền mặt`**, **`VietQR`**, **`Chuyển khoản`**), bỏ các chuỗi mã kỹ thuật dài dòng.

### 8.4. Quy tắc Quá hạn & Hủy hóa đơn
- **Hiển thị `Quá hạn X ngày`:** Mọi hóa đơn chưa hủy, còn nợ (`conLai > 0`) và hôm nay đã vượt sau `hanThanhToan` đều tự tính `soNgayQuaHan` và hiển thị nhãn **`Quá hạn X ngày`** đồng bộ tại: Cột Trạng thái, Cột Hóa đơn/Kỳ, Ma trận Phòng × Tháng, Banner cảnh báo, Modal Chi tiết, Modal Thu tiền và Bản in A4.
- **Quy tắc hủy hóa đơn:** **Bị chặn hủy** nếu hóa đơn đã phát sinh bất kỳ bản ghi thanh toán nào (`thanh_toan`). Khi hủy thành công → giải phóng `hoa_don_id = null` cho các chỉ số điện nước và phiếu sửa chữa gắn với hóa đơn đó để kỳ sau thu lại không bị sót.

---

## 9. Theo Dõi Công Nợ (`/cong-no`)

- **Phạm vi truy cập:** Chỉ Admin, Quản lý, Nhân viên (Khách thuê bị chặn theo RBAC).
- Mặc định lọc riêng các hóa đơn còn nợ (`conLai > 0`), hiển thị tổng công nợ tòa nhà, số phòng nợ, đã thu, còn nợ, hạn nộp.
- **Nút `Nhắc nợ`:** Cho phép chỉnh sửa lời nhắn trước khi gửi và gửi đồng thời **Chuông Web + Gmail** tới tất cả cư dân phòng (chặn gửi nếu hóa đơn đã đóng đủ hoặc đã hủy).

---

## 10. Yêu Cầu Bảo Trì / Sự Cố (`/sua-chua`)

### 10.1. 4 trạng thái tinh gọn & Đồng bộ Nội thất phòng
Quy trình chỉ giữ **4 trạng thái**:
`MOI_GUI` (Mới gửi) → `DANG_XU_LY` (Đang xử lý) → `DA_SUA` (Đã sửa xong) → `DA_DONG` (Đã đóng). *(Các dữ liệu cũ có `DA_TIEP_NHAN` / `CHO_LINH_KIEN` tự quy chuẩn về `DANG_XU_LY`).*

- **Đồng bộ 2 chiều với Nội thất trong phòng:**
  - Khi gửi yêu cầu bảo trì chọn thiết bị/nội thất có sẵn trong phòng → bản ghi tài sản phòng (`tai_san_phong`) **tự chuyển sang `HONG` (Đang bảo trì)** và ghi rõ lý do hỏng.
  - Khi chuyển phiếu sang **`DA_SUA`** hoặc **`DA_DONG`** (và không còn phiếu mở nào khác trên thiết bị đó) → thiết bị **tự khôi phục về `TOT` (Tốt)**.

### 10.2. Quy tắc Chi phí sửa chữa, Bên chi trả & Quy tắc xóa
- **Phân định bên chi trả:** Admin / Quản lý có quyền chọn **`CHU_TRO`** (chủ trọ tự chi, hạch toán vào chi phí vận hành trên Dashboard) hoặc **`KHACH_THUE`** (hư hỏng do khách làm).
- **Cộng vào hóa đơn & Khóa chỉnh sửa:**
  - Phiếu có `benChiTra = KHACH_THUE` + `trangThai = DA_SUA` + `chiPhi > 0` chưa gắn hóa đơn → **tự động cộng vào hóa đơn tháng tiếp theo** của phòng.
  - **Trước khi hóa đơn được lập:** Chủ trọ vẫn đổi được chi phí và bên chi trả (`CHU_TRO` ↔ `KHACH_THUE`).
  - **Sau khi đã kết chuyển vào hóa đơn:** **Bị khóa cứng**, không thể sửa chi phí hoặc bên chi trả nữa.
  - **Phiếu `DA_DONG`:** Khóa chỉnh sửa hoàn toàn.
- **Quy tắc xóa phiếu:** Chỉ xóa được khi ở trạng thái **`MOI_GUI`** hoặc **`DA_DONG`** (khi xóa sẽ tự khôi phục thiết bị về `TOT` nếu không còn phiếu mở khác).

---

## 11. Quản Lý Tài Khoản (`/tai-khoan`)

- **Phạm vi truy cập:** Chỉ **`ADMIN`** và **`QUAN_LY`** (Nhân viên & Khách thuê không được truy cập).
- **Quy tắc chống leo thang đặc quyền:**
  - `ADMIN` quản lý toàn bộ 4 vai trò.
  - `QUAN_LY` **chỉ được** xem, tạo, sửa, khóa/mở khóa, đặt lại MK và xóa tài khoản cấp dưới (`NHAN_VIEN`, `NGUOI_THUE`); **bị chặn (`403`)** mọi thao tác lên tài khoản `ADMIN` hoặc `QUAN_LY` khác.
- **Tự liên kết hồ sơ:** Khi tạo mới tài khoản `NGUOI_THUE`, nếu đã có hồ sơ `nguoi_thue` cùng email nhưng chưa gắn tài khoản thì hệ thống tự liên kết ngay.
- **Quy tắc bảo vệ & Xóa tài khoản:**
  - **Không thể** tự đổi vai trò, tự khóa, hoặc tự xóa chính tài khoản đang đăng nhập.
  - **Bị chặn xóa** nếu tài khoản đang gắn với khách thuê có hợp đồng hiệu lực (hệ thống hướng dẫn dùng nút **Khóa tài khoản** thay thế).

---

## 12. Hệ Thống Tự Động Hóa & Lịch Chạy Ngầm (Scheduler + Gmail)

### 12.1. Khi nào hệ thống tự động chạy?
Được cấu hình tại `SystemAutomationScheduler`:
1. **Ngay khi khởi động Backend (`ApplicationReadyEvent`):** Tự động chạy bù lập tức mọi tác vụ bị lỡ nếu máy tính tắt qua ngày (VD: tắt máy qua ngày 5, sang ngày 6 mới bật là tự lập hóa đơn, đánh dấu quá hạn và gửi thông báo ngay).
2. **Định kỳ hằng ngày lúc `08:00` sáng** (múi giờ `Asia/Ho_Chi_Minh`).
3. **Quét bù hằng giờ tại phút `:05`** (đảm bảo nếu máy chạy xuyên đêm qua `00:00` hoặc hết hạn link VNPay 15 phút thì hệ thống tự xử lý trong vòng tối đa 1 giờ).
4. **Cron `01:05` hằng ngày** (trong `HoaDonServiceImpl`): Đồng bộ trạng thái `QUA_HAN` cho các hóa đơn chưa thanh toán đủ quá hạn.
5. **Chạy thủ công:** Bấm nút **`Quét tự động`** trên trang Dashboard.

> [!IMPORTANT]
> Khi chạy **local trên laptop cá nhân**, lúc laptop tắt nguồn hoàn toàn sẽ không có chương trình chạy để gửi email tại thời điểm đó; nhưng **ngay khi bật Backend lên lại**, hệ thống lập tức chạy bù toàn bộ quy trình bên dưới (và không bao giờ gửi trùng trong ngày/kỳ).

### 12.2. Chu trình tự động theo đúng thứ tự thực thi (`runDailyChecks`)

| Bước | Điều kiện kích hoạt | Hành động tự động | Quy tắc chống gửi trùng (Idempotent) |
| :---: | :--- | :--- | :--- |
| **0** | Phiên `VNPAY` trạng thái `CHO_THANH_TOAN` tạo quá **15 phút** | Chuyển sang `THAT_BAI` (`Phiên VNPay đã hết hạn`) | Chỉ quét các phiếu còn đang mở |
| **1** | Hợp đồng `CHO_HIEU_LUC` tới `ngayBatDau`; hoặc còn **≤ 30 ngày** hết hạn; hoặc đã **qua `ngayKetThuc`** | Tự cập nhật trạng thái HĐ (`DANG_HIEU_LUC` / `SAP_HET_HAN` / `DA_HET_HAN`) + đồng bộ phòng; gửi `HOP_DONG_SAP_HET_HAN` / `HOP_DONG_HET_HAN` (Web + Gmail) | Sắp hết hạn: tối đa **1 lần / 7 ngày**.<br>Đã hết hạn: tối đa **1 lần / ngày**. |
| **2** | Hợp đồng hiệu lực còn cách ngày đóng tiền (`payDay`, VD ngày 5) từ **1 đến 5 ngày** & kỳ đó chưa `DA_THANH_TOAN` | Gửi **`NHAC_SAP_DEN_HAN`** qua **Chuông Web + Gmail** báo chuẩn bị tới ngày đóng tiền tháng | **1 lần duy nhất cho mỗi kỳ tháng** (cửa sổ kiểm tra `T0X/YYYY - Phòng ...` trong 7 ngày) |
| **3** | Hợp đồng hiệu lực đã tới hoặc qua `payDay` của tháng hiện tại (`today.day >= payDay`) & chưa có hóa đơn kỳ này | **Tự động lập hóa đơn** tháng với `hanThanhToan = đúng ngày đóng tiền tháng đó` *(ngoại lệ HĐ mới ký sau `payDay` trong tháng đầu thì lấy `ngayBatDau`)*; gửi **`HOA_DON_MOI`** (Web + Gmail). Chạy **TRƯỚC Bước 4** để bật máy trễ vẫn tạo & chuyển quá hạn ngay. | Chặn trùng bằng `existsByHopDongIdAndThangAndNam` |
| **4** | Hóa đơn chưa hủy còn nợ (`conLai > 0`) & tới/qua `hanThanhToan` | • **Đúng hạn (`hanThanhToan == hôm nay`):** Gửi **`HOA_DON_DEN_HAN`** (nếu hôm nay chưa gửi `HOA_DON_MOI`).<br>• **Quá hạn (`hanThanhToan < hôm nay`):** Chuyển `CHUA_THANH_TOAN` / `THANH_TOAN_MOT_PHAN` → **`QUA_HAN`**; gửi **`HOA_DON_QUA_HAN`** qua Web + Gmail ghi rõ **`Quá hạn X ngày`** và số tiền nợ/thiếu. | • Gửi **1 lần ngay khi vừa quá hạn**.<br>• Nếu **chưa đóng đồng nào (`daTra == 0`)**: nhắc lại **mỗi 5 ngày**.<br>• Nếu **đã đóng 1 phần (`daTra > 0`)**: nhắc phần còn thiếu **sau 15 ngày** kể từ lần đóng cuối / lần nhắc trước. |
| **5** | Có hợp đồng hiệu lực bị **sót lập hóa đơn** trong 6 tháng gần nhất hoặc còn **hóa đơn nợ / quá hạn** | Gửi cảnh báo **`CANH_BAO_THU_TIEN`** về Chuông Admin & Quản lý (ghi rõ từng phòng sót tháng nào, nợ bao nhiêu, `Quá hạn X ngày`) | Tối đa **1 lần / ngày** |
| **6** | Phiếu đặt cọc `DA_COC` có `hanGiuCoc` sắp hết hạn hoặc quá hạn (Phương án B) | • **Còn 1–2 ngày:** Gửi nhắc **`COC_SAP_HET_HAN`** (Khách Web+Gmail + Quản lý).<br>• **Quá hạn 1–3 ngày:** Cảnh báo hằng ngày **`COC_QUA_HAN`** (Khách + Quản lý), giữ phòng `DA_DAT` để gia hạn/xử lý.<br>• **Quá hạn > 3 ngày:** **Tự động hủy** (`DA_HUY`), gán **`MAT_COC`**, trả phòng `DA_DAT → TRONG` và gửi **`COC_TU_DONG_HUY`** (Khách + Quản lý). | Sắp hết hạn: 1 lần / 2 ngày.<br>Quá hạn 1–3 ngày: 1 lần / ngày.<br>Quá hạn > 3 ngày: chạy 1 lần rồi đổi sang `DA_HUY`. |
| **7** | Có phát sinh thay đổi trong lượt quét (`> 0`) | Gửi báo cáo tổng hợp **`HE_THONG_TU_DONG`** cho Admin & Quản lý | Theo lượt có biến động |

---

## 13. Đồng Bộ Thời Gian Thực (Realtime SSE)

- **Cơ chế kỹ thuật:** Server-Sent Events (**SSE**) một chiều từ Server → Browser qua endpoint `GET /api/realtime/stream` (dùng `SseEmitter` của Spring Boot, kết nối bằng Fetch Streaming kèm header `Authorization: Bearer <token>` để không lộ JWT lên URL).
- **Quản lý kết nối & An toàn tài nguyên:**
  - Timeout kết nối `30 phút`, gửi comment `:heartbeat` mỗi `25 giây` để giữ kết nối qua proxy.
  - Giới hạn tối đa **5 kết nối đồng thời / 1 tài khoản** (vượt ngưỡng tự đóng kết nối cũ nhất); Frontend tự nối lại theo exponential backoff (`2s → 4s → 8s → 16s → 20s`).
  - Đăng ký `DispatcherType.ASYNC` được `permitAll()` trong `SecurityConfig` để tránh lỗi phân quyền khi `SseEmitter` hoàn tất hoặc timeout.
- **Tự động phát sự kiện đa màn hình (không cần bấm F5):**
  - `RealtimeMutationInterceptor` tự phát `DATA_CHANGED` sau khi mọi API ghi dữ liệu (`POST/PUT/PATCH/DELETE` và callback VNPay `vnpay-verify` / `vnpay-ipn`) trả `2xx` thành công (chỉ mang metadata `domain`, `action`, `actorEmail`, `timestamp` — client nhận tín hiệu sẽ tự tải lại dữ liệu âm thầm theo RBAC của vai trò mình).
  - `ThongBaoServiceImpl` đẩy sự kiện `NOTIFICATION` **đích danh người nhận** sau khi giao dịch DB commit thành công (`publishAfterCommit`), làm Chuông thông báo & popup góc phải (`notification`) bật tức thì ngay khi có thông báo mới (hóa đơn mới, biên lai VietQR chờ duyệt, đặt lịch xem phòng mới, nhắc nợ, thay đổi hợp đồng...).
  - `SystemAutomationScheduler` cũng phát `DATA_CHANGED` (`domain = AUTOMATION`) mỗi khi quét ngầm `08:00` / hằng giờ phát sinh nhắc hạn, hóa đơn mới hoặc quá hạn.
- **Chỉ báo trạng thái trên Header:** Badge **Trực tiếp** (xanh lá) / **Đang nối lại...** (cam) hiển thị ngay cạnh Chuông thông báo giúp người dùng nhận biết luồng SSE đang hoạt động.
- **Thu hồi phiên tức thì khi khóa / xóa tài khoản:**
  - `JwtAuthenticationFilter` kiểm tra trạng thái tài khoản (`trangThai = true`) và vai trò mới nhất từ MySQL trên mọi request có JWT → khi Admin/Quản lý khóa hoặc xóa tài khoản, mọi JWT cũ bị chặn ngay lập tức (`401 Unauthorized`) mà không chờ hết 24 giờ.
  - Đồng thời `NguoiDungServiceImpl` gửi tín hiệu **`FORCE_LOGOUT`** qua SSE để đăng xuất ngay lập tức khỏi trình duyệt đang mở.
- **Giới hạn tần suất theo IP (Rate Limiting):** `RateLimitFilter` chống dò mật khẩu & spam trên các API công khai (`429 Too Many Requests`):
  - `POST /api/auth/login`: tối đa **15 lần / phút** theo IP.
  - `POST /api/auth/forgot-password`: tối đa **5 lần / 10 phút** theo IP.
  - `POST /api/auth/reset-password`: tối đa **10 lần / 10 phút** theo IP.
  - `POST /api/public/dang-ky-thue`: tối đa **5 lần / 10 phút** theo IP.
  - `POST /api/auth/refresh`: tối đa **30 lần / phút** theo IP.

---

## 14. Cơ Chế Xác Thực 3 Lớp (Access Token + Refresh Token + Login Session)

- **Kiến trúc 3 thành phần:**
  1. **Access Token (JWT, hạn `15 phút` — `jwt.expiration=900000`):** Dùng để xác thực mọi REST API & kết nối SSE; mang claim `sid` gắn với mã phiên đăng nhập (`ma_phien`). Thời hạn ngắn giúp giảm thiểu rủi ro nếu token bị lộ.
  2. **Refresh Token (Opaque 48-byte `SecureRandom`, hạn `7 ngày` — `jwt.refresh-expiration=604800000`):** Chỉ lưu bản băm **SHA-256** (`refresh_token_hash`) trong DB (không lưu bản rõ). Khi Access Token hết 15 phút, Frontend tự âm thầm gọi `POST /api/auth/refresh` (cơ chế *Single-Flight* chống race-condition) để nhận cặp Access Token + Refresh Token mới (**Refresh Token Rotation** — token cũ bị thay thế ngay lập tức, không dùng lại được).
  3. **Login Session (Bảng `phien_dang_nhap` trên MySQL):** Lưu từng phiên đăng nhập kèm tên thiết bị/trình duyệt thân thiện (`thiet_bi`), IP (`dia_chi_ip`), trạng thái `ghi_nho`, thời gian tạo/dùng cuối/hết hạn và cờ thu hồi (`da_thu_hoi`).
- **Quy tắc "Ghi nhớ đăng nhập" & Dọn phiên cũ:**
  - **Mặc định không tích (`ghiNho = false`):** Lưu token ở **`sessionStorage`** — khi người dùng làm việc quá 15 phút vẫn tự gia hạn mượt mà và F5 không mất phiên, nhưng **hễ tắt trình duyệt mở lại là tự quay về trang Đăng nhập `/login`** (không tự nhảy thẳng vào Admin).
  - **Khi chủ động tích "Ghi nhớ đăng nhập (7 ngày)" (`ghiNho = true`):** Lưu vào **`localStorage`**; khi mở lại web dù Access Token đã quá 15 phút, `AuthContext` vẫn tự dùng Refresh Token khôi phục phiên âm thầm (tối đa 7 ngày).
  - **Đăng nhập nhanh (Quick Demo):** Luôn dùng `sessionStorage` để đóng trình duyệt là về lại trang Đăng nhập.
- **Thu hồi phiên tức thì & Quản lý thiết bị (`GET/DELETE /api/auth/sessions`, `POST /api/auth/logout`, `POST /api/auth/logout-all`):**
  - `JwtAuthenticationFilter` kiểm tra cả trạng thái tài khoản (`trangThai = true`) lẫn hiệu lực của `sid` trong `phien_dang_nhap` trên mọi request nội bộ (`401` ngay lập tức nếu phiên đã `da_thu_hoi = true` hoặc hết hạn).
  - **Đăng xuất** gọi `POST /api/auth/logout` thu hồi phiên ngay trên DB.
  - **Đổi mật khẩu / Đặt lại OTP / Khóa tài khoản / Xóa tài khoản / Đăng xuất tất cả thiết bị:** Tự động thu hồi toàn bộ phiên đang mở (`da_thu_hoi = true`) và đẩy **`FORCE_LOGOUT`** qua SSE để đăng xuất ngay lập tức khỏi mọi tab trình duyệt.
  - Người dùng có thể mở **Avatar → Hồ sơ cá nhân → Tab `Phiên đăng nhập`** để xem các thiết bị đang đăng nhập, thu hồi từng thiết bị khác hoặc bấm **Đăng xuất tất cả thiết bị**.
