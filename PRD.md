# PRD.md - Product Requirements Document
# Dự Án: Hệ Thống Quản Lý Phòng Trọ & Quản Lý Người Thuê

---

## 1. Mục Tiêu Dự Án (Project Goal)
Xây dựng hệ thống phần mềm hoàn chỉnh phục vụ công tác quản lý khu nhà trọ, tự động hóa quy trình nghiệp vụ từ:
**Phòng trống → Khách đăng ký thuê → Lập hợp đồng → Nhận phòng → Nhập chỉ số điện nước → Tính tiền phòng & Dịch vụ hàng tháng → Thanh toán & Theo dõi công nợ → Xử lý sự cố / Báo hỏng → Trả phòng / Chuyển phòng → Thanh lý hợp đồng & Hoàn cọc**.

Phục vụ đề tài **Luận văn / Đồ án tốt nghiệp** ngành Công nghệ Thông tin / Kỹ thuật Phần mềm.

---

## 2. Đối Tượng Sử Dụng (Target Users & Roles)

Hệ thống phân quyền rõ ràng 4 nhóm đối tượng:

1. **👑 Quản trị viên (Admin)**:
   - Toàn quyền hệ thống, quản lý tài khoản người dùng, phân quyền truy cập, sao lưu dữ liệu.
2. **🏢 Chủ trọ / Quản lý (Manager)**:
   - Quản lý khu nhà, phòng trọ, danh sách người thuê.
   - Lập và gia hạn hợp đồng thuê phòng.
   - Nhập chỉ số điện, nước, quản lý dịch vụ tiện ích.
   - Xuất hóa đơn tháng, xác nhận thu tiền, theo dõi công nợ đọng.
   - Tiếp nhận và xử lý yêu cầu sửa chữa, quản lý tài sản, quyết toán khi trả phòng.
   - Xem báo cáo doanh thu, tỷ lệ lấp đầy phòng.
3. **👷 Nhân viên (Staff)**:
   - Quyền hạn theo vị trí: Ghi chỉ số điện nước, thu tiền, in phiếu thu, hỗ trợ kỹ thuật sửa chữa.
   - **Bị giới hạn**: Không được xóa phòng, xóa hợp đồng, không can thiệp tài khoản quản trị.
4. **👤 Khách thuê (Tenant)**:
   - Đăng nhập xem thông tin phòng của mình, hợp đồng cá nhân.
   - Tra cứu chỉ số điện nước, hóa đơn hàng tháng, lịch sử thanh toán.
   - Quét mã VietQR thanh toán tiền phòng.
   - Gửi yêu cầu báo hỏng / sửa chữa thiết bị.
   - Gửi yêu cầu chuyển phòng hoặc trả phòng.

---

## 3. 18 Phân Hệ Nghiệp Vụ Cốt Lõi

1. **Quản lý Khu nhà & Phòng**:
   - Quản lý nhiều khu nhà/dãy trọ.
   - Quản lý chi tiết từng phòng: Mã phòng, Tầng, Diện tích, Đơn giá thuê, Số người tối đa.
   - Quản lý đúng **6 trạng thái phòng**: `TRỐNG`, `ĐÃ ĐẶT`, `ĐANG THUÊ`, `ĐANG SỬA CHỮA`, `CHỜ THANH LÝ`, `NGƯNG SỬ DỤNG`.
2. **Quản lý Người thuê**:
   - Lưu trữ Họ tên, CCCD/CMND, Ngày sinh, Giới tính, SĐT, Email, Thường trú, Người liên hệ khẩn cấp.
   - Thiết kế quan hệ chuẩn: Một phòng có thể có nhiều người thuê cùng ở (`Phòng ↔ Hợp đồng ↔ Người thuê`).
3. **Đăng ký thuê phòng & Đặt cọc**:
   - Quy trình: Khách chọn phòng trống → Kiểm tra điều kiện → Đặt cọc giữ chỗ → Chuyển trạng thái sang `ĐÃ ĐẶT` → Lập hợp đồng nhận phòng.
4. **Quản lý Hợp đồng**:
   - Mã HĐ, Phòng, Người đại diện, Thời hạn, Tiền thuê, Tiền cọc, Chu kỳ thanh toán, Ngày nộp tiền hàng tháng.
   - Trạng thái HĐ: `CHO_HIEU_LUC`, `DANG_HIEU_LUC`, `SAP_HET_HAN`, `DA_HET_HAN`, `DA_THANH_LY`, `DA_HUY`.
5. **Quản lý Điện & Nước (Nghiệp vụ thực tế)**:
   - Ghi chỉ số cũ, chỉ số mới hàng tháng.
   - **Business Rule cốt lõi**: Bắt buộc $\text{Chỉ số mới} \ge \text{Chỉ số cũ}$. Nếu nhập sai phải lập tức chặn lưu.
   - Tự động tính số tiêu thụ và thành tiền.
6. **Quản lý Dịch vụ**:
   - Bảng giá tiện ích: Wifi, Rác, Giữ xe máy, Máy giặt, Phí an ninh.
   - Tính theo: Tháng, Người, Số lượng xe, hoặc Số lần.
7. **Tính tiền phòng hàng tháng**:
   - Công thức lõi: $\text{Tổng} = \text{Tiền phòng} + \text{Tiền điện} + \text{Tiền nước} + \text{Tiền dịch vụ}$.
8. **Quản lý Hóa đơn**:
   - Trạng thái: `CHUA_THANH_TOAN`, `THANH_TOAN_MOT_PHAN`, `DA_THANH_TOAN`, `QUA_HAN`, `DA_HUY`.
   - Xem và in mẫu phiếu thu thanh toán tiền phòng chuẩn đẹp.
9. **Thanh toán & Thu tiền**:
   - Tiền mặt hoặc Chuyển khoản ngân hàng.
   - Tự động sinh mã VietQR chuyển khoản (MB Bank, Techcombank...).
   - Hỗ trợ thanh toán từng phần (trả trước một phần, ghi nợ phần còn lại).
10. **Theo dõi Công nợ**:
    - Danh sách phòng nợ tiền, số ngày quá hạn, tính năng gửi thông báo nhắc nợ.
11. **Yêu cầu Báo hỏng & Sửa chữa thiết bị**:
    - Tiếp nhận báo sự cố máy lạnh, vòi nước, đèn...
    - Trạng thái 6 bước: `MOI_GUI`, `DA_TIEP_NHAN`, `DANG_XU_LY`, `CHO_LINH_KIEN`, `DA_SUA`, `DA_DONG`.
12. **Quản lý Tài sản phòng**:
    - Danh mục tài sản gắn với phòng (Máy lạnh, Giường, Tủ, Quạt...). Biên bản kiểm kê bàn giao khi nhận và trả phòng.
13. **Quy trình Trả phòng & Quyết toán hoàn cọc**:
    - Kiểm tra hợp đồng → Chốt chỉ số điện nước cuối kỳ → Kiểm kê tài sản (tính bồi thường nếu hỏng) → Đối soát nợ cũ → Quyết toán tiền cọc:
      $$\text{Tiền hoàn trả} = \text{Tiền cọc} - \text{Công nợ cũ} - \text{Tiền bồi thường hư hỏng}$$
    - Thanh lý hợp đồng, cập nhật phòng về trạng thái `TRỐNG`.
14. **Gia hạn hợp đồng**:
    - Kéo dài thời hạn hợp đồng cũ hoặc điều chỉnh giá thuê, tiền cọc.
15. **Quản lý Chuyển phòng**:
    - Chốt công nợ & tài sản phòng cũ → Bàn giao phòng mới → Cập nhật hợp đồng.
16. **Hệ thống Thông báo**:
    - Thông báo tiền phòng, cúp điện, bảo trì nước, thông báo chung qua hệ thống.
17. **Báo cáo & Thống kê (Dashboard)**:
    - Tỷ lệ lấp đầy phòng, doanh thu theo tháng/năm, biểu đồ công nợ.
18. **Bảo mật & Phân quyền**:
    - Xác thực JWT, phân quyền theo 4 vai trò rõ ràng.
