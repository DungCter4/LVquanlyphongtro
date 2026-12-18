import { ChiTietKhoanThu, HoaDonItem, HopDongItem, PhongItem } from '../api/mockData';
import { PaymentConfig } from '../api/services';
import { TrangThaiHopDong } from '../types';
import { formatDateVN, getTodayVNISO } from './formatDate';

const fmtVnd = (n?: number | null) =>
  `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(n || 0)))} đ`;

function escapeHtml(raw?: string | number | null): string {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printHtmlInIsolatedFrame(bodyHtml: string, docTitle: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const fullHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm 16mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: "Times New Roman", "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      font-size: 13px;
      line-height: 1.5;
      background: #ffffff;
    }
    .sans {
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
    }
    .header-box {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #1e3a8a;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .brand-title {
      font-size: 17px;
      font-weight: 800;
      color: #1e3a8a;
      margin: 0;
    }
    .brand-sub {
      font-size: 11.5px;
      color: #475569;
      margin-top: 2px;
    }
    .stamp {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: 0.4px;
      text-transform: uppercase;
    }
    .stamp-paid {
      border: 2px solid #059669;
      color: #059669;
      background: #ecfdf5;
    }
    .stamp-debt {
      border: 2px solid #dc2626;
      color: #dc2626;
      background: #fef2f2;
    }
    .doc-title {
      text-align: center;
      margin: 10px 0 14px;
    }
    .doc-title h1 {
      margin: 0;
      font-size: 19px;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
    }
    .doc-title .sub {
      font-size: 12.5px;
      color: #475569;
      margin-top: 3px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 24px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 14px;
      font-size: 12.5px;
    }
    table.a4-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 12.5px;
    }
    table.a4-table th,
    table.a4-table td {
      border: 1px solid #cbd5e1;
      padding: 7px 9px;
    }
    table.a4-table th {
      background: #eff6ff;
      color: #1e3a8a;
      font-weight: 700;
    }
    .summary-box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 14px;
      background: #f8fafc;
      margin-bottom: 14px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
      font-size: 13px;
    }
    .summary-total {
      display: flex;
      justify-content: space-between;
      border-top: 1px dashed #94a3b8;
      padding-top: 8px;
      margin-top: 6px;
      font-size: 15px;
      font-weight: 800;
    }
    .qr-box {
      display: flex;
      gap: 14px;
      align-items: center;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 16px;
      page-break-inside: avoid;
    }
    .sign-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-top: 22px;
      text-align: center;
      page-break-inside: avoid;
    }
    .sign-title {
      font-weight: 700;
      text-transform: uppercase;
      font-size: 12.5px;
    }
    .sign-note {
      font-style: italic;
      font-size: 11.5px;
      color: #64748b;
    }
    .sign-space {
      height: 62px;
    }
    .clause {
      margin-bottom: 10px;
      text-align: justify;
    }
    .clause-title {
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 3px;
    }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(fullHtml);
  doc.close();

  let printed = false;
  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 500);
  };

  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  const images = Array.from(doc.querySelectorAll('img'));
  if (images.length === 0) {
    setTimeout(triggerPrint, 120);
    return;
  }

  let loadedCount = 0;
  const fallbackTimer = setTimeout(triggerPrint, 2500);
  const onImageSettled = () => {
    loadedCount += 1;
    if (loadedCount >= images.length) {
      clearTimeout(fallbackTimer);
      setTimeout(triggerPrint, 100);
    }
  };

  images.forEach((img) => {
    if (img.complete) {
      onImageSettled();
    } else {
      img.addEventListener('load', onImageSettled, { once: true });
      img.addEventListener('error', onImageSettled, { once: true });
    }
  });
}

export function printInvoiceA4(
  invoice: HoaDonItem,
  chiTiet: ChiTietKhoanThu[],
  paymentConfig?: PaymentConfig | null
): void {
  const isPaid = invoice.conLai <= 0;
  let overdueDays = 0;
  if (!isPaid && invoice.trangThai !== 'DA_HUY') {
    const backendDays = invoice.soNgayQuaHan || 0;
    let clientDays = 0;
    if (invoice.hanThanhToan) {
      const todayIso = getTodayVNISO();
      const dueTime = new Date(invoice.hanThanhToan.slice(0, 10) + 'T00:00:00').getTime();
      const todayTime = new Date(todayIso + 'T00:00:00').getTime();
      if (!Number.isNaN(dueTime) && !Number.isNaN(todayTime) && todayTime > dueTime) {
        clientDays = Math.round((todayTime - dueTime) / 86400000);
      }
    }
    overdueDays = Math.max(backendDays, clientDays);
  }

  const confirmedPayments = (invoice.lichSuThanhToan || [])
    .filter((tt) => !tt.trangThai || tt.trangThai === 'THANH_CONG')
    .slice()
    .sort((a, b) => {
      const timeCmp = (a.ngayThanhToan || '').localeCompare(b.ngayThanhToan || '');
      return timeCmp !== 0 ? timeCmp : (a.id || 0) - (b.id || 0);
    });

  const paymentMethodShort = (tt: { kenhThanhToan?: string; phuongThuc?: string }) => {
    if (tt.kenhThanhToan === 'VNPAY') return 'VNPay';
    if (tt.kenhThanhToan === 'VIETQR') return 'VietQR';
    return tt.phuongThuc === 'CHUYEN_KHOAN' ? 'Chuyển khoản' : 'Tiền mặt';
  };

  const maxDot = invoice.soDotToiDa || 2;
  const installmentSummaryText =
    confirmedPayments.length >= maxDot
      ? `Chia làm ${confirmedPayments.length}/${maxDot} đợt`
      : invoice.conLai <= 0
        ? `Đóng đủ trong 1 đợt`
        : `Đã đóng Đợt ${confirmedPayments.length}/${maxDot} — Đợt cuối phải đóng đủ 100% còn lại`;

  const paymentHistorySection =
    confirmedPayments.length > 0
      ? `
      <div class="sans" style="margin-bottom:14px;">
        <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:6px;">
          LỊCH SỬ THANH TOÁN — TIỀN PHÒNG THÁNG ${escapeHtml(String(invoice.thang).padStart(2, '0'))}/${escapeHtml(invoice.nam)}
          <span style="font-weight:500;color:#475569;">(${escapeHtml(installmentSummaryText)})</span>
        </div>
        <table class="a4-table" style="margin-bottom:0;">
          <thead>
            <tr>
              <th style="text-align:center;width:72px;">Đợt</th>
              <th style="text-align:left;">Kỳ thanh toán</th>
              <th style="text-align:center;width:110px;">Phương thức</th>
              <th style="text-align:left;width:130px;">Thời gian</th>
              <th style="text-align:right;width:125px;">Số tiền</th>
            </tr>
          </thead>
          <tbody>
            ${confirmedPayments
              .map(
                (tt, idx) => `
              <tr>
                <td style="text-align:center;">Đợt ${idx + 1}/${maxDot}</td>
                <td>Tiền phòng Tháng ${escapeHtml(String(invoice.thang).padStart(2, '0'))}/${escapeHtml(invoice.nam)}</td>
                <td style="text-align:center;">${escapeHtml(paymentMethodShort(tt))}</td>
                <td>${escapeHtml(tt.ngayThanhToan ? tt.ngayThanhToan.replace('T', ' ').slice(0, 16) : '-')}</td>
                <td style="text-align:right;font-weight:700;color:#059669;">+${escapeHtml(fmtVnd(tt.soTien))}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`
      : '';

  const rowsHtml = chiTiet
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align:center;width:42px;">${idx + 1}</td>
        <td>
          ${escapeHtml(item.moTa)}
          ${item.loai === 'SUA_CHUA' ? ' <span style="font-size:11px;color:#c2410c;">(Sửa chữa)</span>' : ''}
        </td>
        <td style="text-align:center;width:65px;">${escapeHtml(item.soLuong)}</td>
        <td style="text-align:right;white-space:nowrap;width:115px;">${escapeHtml(fmtVnd(item.donGia))}</td>
        <td style="text-align:right;font-weight:700;white-space:nowrap;width:125px;">${escapeHtml(fmtVnd(item.thanhTien))}</td>
      </tr>`
    )
    .join('');

  let qrSection = '';
  if (!isPaid && paymentConfig?.bankId && paymentConfig?.accountNo) {
    const template = paymentConfig.vietQrTemplate || 'compact2';
    const params = new URLSearchParams({
      amount: String(Math.max(0, Math.round(invoice.conLai))),
      addInfo: invoice.maHoaDon || '',
      accountName: paymentConfig.accountName || '',
    });
    const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(paymentConfig.bankId)}-${encodeURIComponent(
      paymentConfig.accountNo
    )}-${encodeURIComponent(template)}.png?${params.toString()}`;

    qrSection = `
      <div class="qr-box sans">
        <img src="${qrUrl}" alt="VietQR" style="width:118px;height:auto;border-radius:6px;background:#fff;padding:4px;" />
        <div style="font-size:12.5px;line-height:1.6;">
          <div style="font-weight:800;color:#1d4ed8;margin-bottom:3px;">THÔNG TIN CHUYỂN KHOẢN VIETQR</div>
          <div>Ngân hàng: <strong>${escapeHtml(paymentConfig.bankName)}</strong></div>
          <div>Số tài khoản: <strong>${escapeHtml(paymentConfig.accountNo)}</strong></div>
          <div>Chủ tài khoản: <strong>${escapeHtml(paymentConfig.accountName)}</strong></div>
          <div>Nội dung chuyển khoản: <strong style="color:#1d4ed8;">${escapeHtml(invoice.maHoaDon)}</strong></div>
          <div style="color:#b91c1c;font-size:11.5px;margin-top:2px;">Quét mã QR bằng ứng dụng ngân hàng để tự điền đúng số tiền ${escapeHtml(
            fmtVnd(invoice.conLai)
          )}.</div>
        </div>
      </div>`;
  }

  const todayFormatted = formatDateVN(getTodayVNISO());
  const html = `
    <div class="sans">
      <div class="header-box">
        <div>
          <div class="brand-title">HỆ THỐNG PHÒNG TRỌ XANH</div>
          <div class="brand-sub">Địa chỉ: 123 Nguyễn Văn Cừ, P.4, Q.5, TP. Hồ Chí Minh</div>
          <div class="brand-sub">Hotline: 0901.234.567</div>
        </div>
        <div style="text-align:right;">
          <span class="stamp ${isPaid ? 'stamp-paid' : 'stamp-debt'}">
            ${isPaid ? 'ĐÃ THANH TOÁN ĐỦ' : overdueDays > 0 ? `QUÁ HẠN ${overdueDays} NGÀY` : 'CHỜ THANH TOÁN'}
          </span>
          <div style="font-size:11.5px;color:#475569;margin-top:4px;">Mã phiếu: <strong>${escapeHtml(
            invoice.maHoaDon
          )}</strong></div>
        </div>
      </div>

      <div class="doc-title">
        <h1>PHIẾU BÁO TIỀN PHÒNG &amp; DỊCH VỤ</h1>
        <div class="sub">Kỳ thanh toán: <strong>Tháng ${escapeHtml(
          String(invoice.thang).padStart(2, '0')
        )}/${escapeHtml(invoice.nam)}</strong></div>
      </div>

      <div class="info-grid">
        <div>
          <div><strong>Phòng thuê:</strong> ${escapeHtml(invoice.maPhong)} (${escapeHtml(invoice.tenKhu)})</div>
          <div><strong>Khách thuê đại diện:</strong> ${escapeHtml(invoice.tenNguoiThue)}</div>
          <div><strong>Số điện thoại:</strong> ${escapeHtml(invoice.sdtNguoiThue || '-')}</div>
        </div>
        <div style="text-align:right;">
          <div><strong>Ngày lập phiếu:</strong> ${escapeHtml(formatDateVN(invoice.ngayTao))}</div>
          <div style="color:#b91c1c;"><strong>Hạn thanh toán:</strong> ${escapeHtml(
            formatDateVN(invoice.hanThanhToan)
          )}${overdueDays > 0 ? ` (Quá hạn ${overdueDays} ngày)` : ''}</div>
          <div><strong>Ngày in phiếu:</strong> ${escapeHtml(todayFormatted)}</div>
        </div>
      </div>

      <table class="a4-table">
        <thead>
          <tr>
            <th style="text-align:center;">STT</th>
            <th style="text-align:left;">Khoản mục thu</th>
            <th style="text-align:center;">SL</th>
            <th style="text-align:right;">Đơn giá</th>
            <th style="text-align:right;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="summary-box">
        <div class="summary-row">
          <span>Tổng tiền phát sinh trong kỳ:</span>
          <strong>${escapeHtml(fmtVnd(invoice.tongTien))}</strong>
        </div>
        <div class="summary-row">
          <span>Đã thanh toán (đã xác nhận):</span>
          <strong style="color:#059669;">- ${escapeHtml(fmtVnd(invoice.daThanhToan))}</strong>
        </div>
        <div class="summary-total" style="color:${isPaid ? '#059669' : '#dc2626'};">
          <span>SỐ TIỀN CÒN PHẢI THANH TOÁN:</span>
          <span>${escapeHtml(fmtVnd(invoice.conLai))}</span>
        </div>
        <div style="margin-top:6px;font-size:12px;color:#475569;font-style:italic;">
          Ghi chú: ${escapeHtml(
            invoice.ghiChu || 'Vui lòng thanh toán đúng hạn quy định trong hợp đồng.'
          )}
        </div>
      </div>

      ${paymentHistorySection}

      ${qrSection}

      <div class="sign-grid">
        <div>
          <div class="sign-title">ĐẠI DIỆN BAN QUẢN LÝ</div>
          <div class="sign-note">(Ký, ghi rõ họ tên)</div>
          <div class="sign-space"></div>
          <div style="font-weight:700;">Ban Quản Lý Phòng Trọ Xanh</div>
        </div>
        <div>
          <div class="sign-title">KHÁCH THUÊ PHÒNG</div>
          <div class="sign-note">(Ký, ghi rõ họ tên)</div>
          <div class="sign-space"></div>
          <div style="font-weight:700;">${escapeHtml(invoice.tenNguoiThue)}</div>
        </div>
      </div>
    </div>`;

  printHtmlInIsolatedFrame(html, `Hoa_Don_${invoice.maHoaDon}_${invoice.maPhong}`);
}

function getContractStatusLabel(status: TrangThaiHopDong): string {
  switch (status) {
    case TrangThaiHopDong.DANG_HIEU_LUC:
      return 'Đang hiệu lực';
    case TrangThaiHopDong.SAP_HET_HAN:
      return 'Sắp hết hạn';
    case TrangThaiHopDong.CHO_HIEU_LUC:
      return 'Chờ hiệu lực';
    case TrangThaiHopDong.DA_HET_HAN:
      return 'Đã hết hạn';
    case TrangThaiHopDong.DA_THANH_LY:
      return 'Đã thanh lý';
    case TrangThaiHopDong.DA_HUY:
      return 'Đã hủy';
    default:
      return String(status);
  }
}

export function printContractA4(
  contract: HopDongItem,
  room?: PhongItem | null,
  landlord?: { hoTen?: string; soDienThoai?: string; email?: string } | null
): void {
  const residents =
    contract.danhSachNguoiO && contract.danhSachNguoiO.length > 0
      ? contract.danhSachNguoiO
      : [
          {
            nguoiThueId: contract.nguoiDaiDienId,
            hoTen: contract.tenNguoiDaiDien,
            soDienThoai: contract.sdtNguoiDaiDien,
            laNguoiDaiDien: true,
          },
        ];

  const residentRows = residents
    .map(
      (r, idx) => `
      <tr>
        <td style="text-align:center;width:44px;">${idx + 1}</td>
        <td><strong>${escapeHtml(r.hoTen)}</strong></td>
        <td>${escapeHtml(r.cccd || '-')}</td>
        <td>${escapeHtml(r.soDienThoai || '-')}</td>
        <td style="text-align:center;">${
          r.laNguoiDaiDien ? '<strong>Người đại diện (Bên B)</strong>' : 'Người ở chung'
        }</td>
      </tr>`
    )
    .join('');

  const repInfo = residents.find((r) => r.laNguoiDaiDien) || residents[0];
  const landlordName = landlord?.hoTen || 'Nguyễn Văn Quản (Chủ trọ Phòng Trọ Xanh)';
  const landlordPhone = landlord?.soDienThoai || '0901.234.567';
  const roomLocation = room?.diaChiKhu || '123 Nguyễn Văn Cừ, Phường 4, Quận 5, TP.HCM';
  const todayFormatted = formatDateVN(getTodayVNISO());

  const html = `
    <div style="text-align:center;margin-bottom:10px;">
      <div style="font-weight:700;font-size:13px;text-transform:uppercase;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
      <div style="font-weight:700;font-size:12.5px;text-decoration:underline;margin-top:2px;">Độc lập - Tự do - Hạnh phúc</div>
      <div style="margin-top:10px;font-size:18px;font-weight:800;color:#0f172a;text-transform:uppercase;">
        HỢP ĐỒNG THUÊ PHÒNG TRỌ
      </div>
      <div style="font-size:12.5px;color:#334155;">
        Số hợp đồng: <strong>${escapeHtml(contract.maHopDong)}</strong> &nbsp;|&nbsp; Trạng thái: <strong>${escapeHtml(
    getContractStatusLabel(contract.trangThai)
  )}</strong>
      </div>
    </div>

    <p style="margin:6px 0 10px;font-style:italic;text-align:right;font-size:12px;">
      Ngày lập/in bản hợp đồng: ${escapeHtml(todayFormatted)}
    </p>

    <div class="info-grid" style="grid-template-columns:1fr 1fr;margin-bottom:12px;">
      <div>
        <div style="font-weight:700;color:#1e3a8a;margin-bottom:4px;">BÊN A (BÊN CHO THUÊ PHÒNG)</div>
        <div><strong>Đại diện:</strong> ${escapeHtml(landlordName)}</div>
        <div><strong>Cơ sở:</strong> Hệ thống Phòng Trọ Xanh</div>
        <div><strong>Điện thoại:</strong> ${escapeHtml(landlordPhone)}</div>
        <div><strong>Địa chỉ:</strong> ${escapeHtml(roomLocation)}</div>
      </div>
      <div>
        <div style="font-weight:700;color:#1e3a8a;margin-bottom:4px;">BÊN B (BÊN THUÊ - NGƯỜI ĐẠI DIỆN)</div>
        <div><strong>Họ và tên:</strong> ${escapeHtml(contract.tenNguoiDaiDien)}</div>
        <div><strong>CCCD/CMND:</strong> ${escapeHtml(repInfo?.cccd || 'Theo hồ sơ lưu trữ')}</div>
        <div><strong>Điện thoại:</strong> ${escapeHtml(contract.sdtNguoiDaiDien || '-')}</div>
        <div><strong>Tổng số người ở:</strong> ${residents.length}${
    room?.soNguoiToiDa ? ` / tối đa ${room.soNguoiToiDa}` : ''
  } người</div>
      </div>
    </div>

    <div class="clause">
      <div class="clause-title">Điều 1. Đối tượng hợp đồng &amp; Danh sách cư dân cư trú</div>
      <div>
        Bên A đồng ý cho Bên B thuê <strong>Phòng ${escapeHtml(contract.maPhong)}</strong>
        ${room?.tenPhong ? ` (${escapeHtml(room.tenPhong)})` : ''}
        ${room?.tenKhu ? ` thuộc <strong>${escapeHtml(room.tenKhu)}</strong>` : ''},
        diện tích ${room?.dienTich ? `${room.dienTich} m²` : '-'}, tối đa ${
    room?.soNguoiToiDa || contract.soNguoiToiDa || 2
  } người ở.
        ${room?.noiThat ? `<br/>Nội thất bàn giao: <em>${escapeHtml(room.noiThat)}</em>.` : ''}
      </div>
    </div>

    <table class="a4-table">
      <thead>
        <tr>
          <th style="text-align:center;">STT</th>
          <th style="text-align:left;">Họ và tên cư dân</th>
          <th style="text-align:left;">CCCD/CMND</th>
          <th style="text-align:left;">Số điện thoại</th>
          <th style="text-align:center;">Vai trò</th>
        </tr>
      </thead>
      <tbody>
        ${residentRows}
      </tbody>
    </table>

    <div class="clause">
      <div class="clause-title">Điều 2. Thời hạn thuê phòng</div>
      <div>
        Thời hạn hợp đồng từ ngày <strong>${escapeHtml(formatDateVN(contract.ngayBatDau))}</strong>
        đến hết ngày <strong>${escapeHtml(formatDateVN(contract.ngayKetThuc))}</strong>.
        Khi gần hết hạn, hai bên có thể thỏa thuận gia hạn bằng phụ lục trên hệ thống hoặc thực hiện quyết toán thanh lý trả phòng.
      </div>
    </div>

    <div class="clause">
      <div class="clause-title">Điều 3. Giá thuê, tiền đặt cọc &amp; Phương thức thanh toán</div>
      <div>
        • Giá thuê phòng cố định: <strong>${escapeHtml(fmtVnd(contract.tienThue))} / tháng</strong> (chưa bao gồm tiền điện, nước theo chỉ số đồng hồ và các dịch vụ đăng ký sử dụng).<br/>
        • Tiền đặt cọc đảm bảo thực hiện hợp đồng: <strong>${escapeHtml(fmtVnd(contract.tienCoc))}</strong>.<br/>
        • Chu kỳ thanh toán: <strong>${escapeHtml(contract.chuKyThanhToan)} tháng/lần</strong>, đóng tiền vào <strong>Ngày ${escapeHtml(
    contract.ngayThanhToanHangThang
  )} hàng tháng</strong> thông qua VNPay, chuyển khoản VietQR hoặc tiền mặt có xác nhận biên lai.
      </div>
    </div>

    <div class="clause">
      <div class="clause-title">Điều 4. Quy định chung, hoàn cọc &amp; Bồi thường hư hại</div>
      <div>
        • Quy định riêng áp dụng: ${escapeHtml(
          contract.quyDinh || 'Thanh toán định kỳ đúng hạn, giữ gìn an ninh trật tự và tài sản chung của khu trọ.'
        )}<br/>
        • Khi hết hạn hợp đồng và hoàn tất thanh toán hóa đơn + bàn giao phòng nguyên vẹn, Bên A hoàn trả 100% tiền cọc sau khi khấu trừ công nợ hoặc chi phí khắc phục hư hại (nếu có).<br/>
        • Trường hợp Bên B đơn phương chấm dứt hợp đồng trước thời hạn mà không có thỏa thuận trước, tiền cọc có thể bị xử lý mất cọc theo quyết toán thanh lý.
      </div>
    </div>

    <div class="sign-grid">
      <div>
        <div class="sign-title">ĐẠI DIỆN BÊN A (CHO THUÊ)</div>
        <div class="sign-note">(Ký, ghi rõ họ tên)</div>
        <div class="sign-space"></div>
        <div style="font-weight:700;">${escapeHtml(landlordName)}</div>
      </div>
      <div>
        <div class="sign-title">ĐẠI DIỆN BÊN B (NGƯỜI THUÊ)</div>
        <div class="sign-note">(Ký, ghi rõ họ tên)</div>
        <div class="sign-space"></div>
        <div style="font-weight:700;">${escapeHtml(contract.tenNguoiDaiDien)}</div>
      </div>
    </div>`;

  printHtmlInIsolatedFrame(html, `Hop_Dong_${contract.maHopDong}_${contract.maPhong}`);
}
