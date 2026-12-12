import dayjs from 'dayjs';

const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

/**
 * Định dạng ngày chuẩn Việt Nam: DD/MM/YYYY
 * Hỗ trợ chuỗi ISO (YYYY-MM-DD, YYYY-MM-DDTHH:mm:ss) hoặc Date.
 */
export function formatDateVN(value?: string | Date | null, fallback = '-'): string {
  if (!value) return fallback;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    // Nếu đã là dạng DD/MM/YYYY thì giữ nguyên
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
      return trimmed;
    }
    // Chuỗi ngày thuần YYYY-MM-DD: tách trực tiếp để không bao giờ bị lệch múi giờ UTC
    const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
      return `${dateOnlyMatch[3]}/${dateOnlyMatch[2]}/${dateOnlyMatch[1]}`;
    }
  }

  const parsed = dayjs(value);
  if (!parsed.isValid()) return String(value);
  return parsed.format('DD/MM/YYYY');
}

/**
 * Định dạng ngày giờ chuẩn Việt Nam (UTC+7): HH:mm DD/MM/YYYY
 */
export function formatDateTimeVN(value?: string | Date | null, fallback = '-'): string {
  if (!value) return fallback;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{2}:\d{2}\s\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
      return trimmed;
    }
    // Chuỗi ngày giờ không có offset từ Backend LocalDateTime (đã là giờ VN Asia/Ho_Chi_Minh)
    const localDtMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
    if (localDtMatch && !trimmed.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(trimmed)) {
      return `${localDtMatch[4]}:${localDtMatch[5]} ${localDtMatch[3]}/${localDtMatch[2]}/${localDtMatch[1]}`;
    }
  }

  const dateObj = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return String(value);

  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dateObj);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  return `${get('hour')}:${get('minute')} ${get('day')}/${get('month')}/${get('year')}`;
}

/**
 * Lấy ngày hiện tại theo đúng múi giờ Việt Nam (Asia/Ho_Chi_Minh) dạng YYYY-MM-DD để gửi API Backend.
 */
export function getTodayVNISO(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '01';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * Lấy giờ hiện tại theo múi giờ Việt Nam (Asia/Ho_Chi_Minh) dạng HH:mm:ss để ghép LocalDateTime.
 */
export function getCurrentTimeVN(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: VN_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  return `${get('hour')}:${get('minute')}:${get('second')}`;
}
