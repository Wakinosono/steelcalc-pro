const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

export function formatZeroPadNo(index, width = 3) {
  const safeWidth = Number.isInteger(width) && width > 0 ? width : 3;
  const n = Number(index);
  const safeIndex = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  return String(safeIndex + 1).padStart(safeWidth, '0');
}

export function escapeCsvCell(value, { isNumeric = false } = {}) {
  const raw = value == null ? '' : String(value);
  const guarded = !isNumeric && FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}

// 既存テスト・エンジンとの互換用（文字列セルのみ先頭エスケープ、数値は除外なし）
export function sanitizeCsvCell(value, options = {}) {
  if (typeof value === 'number' || options?.isNumeric) {
    return escapeCsvCell(value, { isNumeric: true });
  }
  return escapeCsvCell(value, { isNumeric: false });
}

export function toBomCsv(rows) {
  if (!Array.isArray(rows)) return '\uFEFF';
  const lines = rows.map((row) => {
    const cells = Array.isArray(row) ? row : [row];
    return cells
      .map((cell) => {
        if (cell && typeof cell === 'object' && 'value' in cell) {
          return escapeCsvCell(cell.value, { isNumeric: Boolean(cell.isNumeric) });
        }
        return escapeCsvCell(cell);
      })
      .join(',');
  });
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadBomCsv(filename, rows) {
  const csv = toBomCsv(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return csv;
}
