export const PROCESS_CATEGORIES = [
  { key: 'material_cut', label: '鋼材・切断' },
  { key: 'welding', label: '溶接' },
  { key: 'drilling', label: '孔開け' },
  { key: 'tapping', label: 'タップ' },
  { key: 'tech', label: 'その他技術' }
];

const VALID_PROCESS_KEYS = new Set(PROCESS_CATEGORIES.map((c) => c.key));
const PROCESS_LABEL_MAP = new Map(PROCESS_CATEGORIES.map((c) => [c.key, c.label]));

export function getProcessKey(rawKey) {
  if (typeof rawKey !== 'string') return 'tech';
  const trimmed = rawKey.trim();
  if (!VALID_PROCESS_KEYS.has(trimmed)) return 'tech';
  return trimmed;
}

export function getProcessLabel(rawKey) {
  const key = getProcessKey(rawKey);
  return PROCESS_LABEL_MAP.get(key) || 'その他技術';
}

export function toNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function hoursToMinutes(hours) {
  return Math.round(toNumber(hours, 0) * 60);
}

export function minutesToHours(minutes) {
  return Number((toNumber(minutes, 0) / 60).toFixed(2));
}

export function normalizeLineItem(item = {}) {
  const qty = toNumber(item.qty, 0);
  const unitPrice = toNumber(item.unitPrice, 0);
  const processKey = getProcessKey(item.processKey ?? item.processCategory);
  const hasMinutes = item.hoursMinutes !== undefined && item.hoursMinutes !== null && item.hoursMinutes !== '';
  const hoursMinutes = hasMinutes
    ? Math.max(0, Math.round(toNumber(item.hoursMinutes, 0)))
    : hoursToMinutes(item.hours ?? 0);
  const hours = minutesToHours(hoursMinutes);
  const subtotal = Math.round(qty * unitPrice);

  return {
    id: String(item.id ?? ''),
    name: String(item.name ?? ''),
    spec: String(item.spec ?? ''),
    processKey,
    processLabel: getProcessLabel(processKey),
    qty,
    unit: String(item.unit ?? '式'),
    unitPrice,
    hours,
    hoursMinutes,
    subtotal
  };
}

export function summarizeByProcess(items = []) {
  const buckets = new Map();
  for (const cat of PROCESS_CATEGORIES) {
    buckets.set(cat.key, {
      processKey: cat.key,
      processLabel: cat.label,
      count: 0,
      hoursMinutes: 0,
      hours: 0,
      subtotal: 0
    });
  }

  for (const raw of items) {
    const line = normalizeLineItem(raw);
    const bucket = buckets.get(line.processKey);
    bucket.count += 1;
    bucket.hoursMinutes += line.hoursMinutes;
    bucket.subtotal += line.subtotal;
  }

  const rows = [];
  let totalCount = 0;
  let totalMinutes = 0;
  let totalSubtotal = 0;

  for (const bucket of buckets.values()) {
    bucket.hours = minutesToHours(bucket.hoursMinutes);
    totalCount += bucket.count;
    totalMinutes += bucket.hoursMinutes;
    totalSubtotal += bucket.subtotal;
    rows.push(bucket);
  }

  return {
    rows,
    totalCount,
    totalMinutes,
    totalHours: minutesToHours(totalMinutes),
    totalSubtotal
  };
}

export function sanitizeCsvCell(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  const str = String(value ?? '');
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safeStr = needsPrefix ? `'${str}` : str;
  const escaped = safeStr.replace(/"/g, '""');
  return /[",\r\n]/.test(escaped) ? `"${escaped}"` : escaped;
}

export function buildQuoteInvoiceCsv({ mode = 'quote', docNo = '', items = [] } = {}) {
  const docLabel = mode === 'invoice' ? '請求書' : '見積書';
  const normalized = items.map(normalizeLineItem);
  const summary = summarizeByProcess(normalized);
  const lines = [];

  lines.push(['種別', '番号', '区分', '品名', '規格', '数量', '単位', '単価', '工数(h)', '工数(min)', '小計'].map(sanitizeCsvCell).join(','));

  for (const item of normalized) {
    lines.push([
      docLabel,
      docNo,
      item.processLabel,
      item.name,
      item.spec,
      item.qty,
      item.unit,
      item.unitPrice,
      item.hours,
      item.hoursMinutes,
      item.subtotal
    ].map(sanitizeCsvCell).join(','));
  }

  lines.push('');
  lines.push(['加工区分別集計', '行数', '合計工数(h)', '合計工数(min)', '小計'].map(sanitizeCsvCell).join(','));
  for (const row of summary.rows) {
    lines.push([
      row.processLabel,
      row.count,
      row.hours,
      row.hoursMinutes,
      row.subtotal
    ].map(sanitizeCsvCell).join(','));
  }
  lines.push(['合計', summary.totalCount, summary.totalHours, summary.totalMinutes, summary.totalSubtotal].map(sanitizeCsvCell).join(','));

  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}