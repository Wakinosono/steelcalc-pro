export function formatZeroPadNo(index, width = 3) {
  const n = Number(index);
  const safeIndex = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  return String(safeIndex + 1).padStart(width, '0');
}

export function escapeCsvCell(value, { isNumeric = false } = {}) {
  const raw = value == null ? '' : String(value);
  const guarded = (!isNumeric && /^[=+\-@\t\r]/.test(raw)) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function toBomCsv(rows) {
  const lines = rows.map(row =>
    row.map(cell => {
      if (cell && typeof cell === 'object' && 'value' in cell) {
        return escapeCsvCell(cell.value, { isNumeric: Boolean(cell.isNumeric) });
      }
      return escapeCsvCell(cell);
    }).join(',')
  );
  return '\uFEFF' + lines.join('\r\n');
}
