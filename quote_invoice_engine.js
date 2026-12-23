export const PROCESS_ORDER = ["material", "weld", "drill", "tap", "tech"];

export const PROCESS_PRESETS = {
  material: { label: "鋼材・切断", unit: "本", price: 14500, hourlyRate: 6000, hours: 1.0, name: "SS400 H形鋼 200x100 切断・開先加工" },
  weld:     { label: "溶接",     unit: "式", price: 0,     hourlyRate: 7500, hours: 2.0, name: "溶接（CO2/TIG・開先加工）" },
  drill:    { label: "孔開け",   unit: "箇所", price: 0,   hourlyRate: 6500, hours: 1.0, name: "孔開け（穴あけ・リーマ）" },
  tap:      { label: "タップ",   unit: "箇所", price: 0,   hourlyRate: 6800, hours: 0.5, name: "タップ（ねじ立て）" },
  tech:     { label: "その他技術", unit: "式", price: 0,   hourlyRate: 7000, hours: 1.5, name: "その他技術（歪み取り・現合・検査）" },
};

export function getProcessKey(item) {
  return PROCESS_ORDER.includes(item?.processType) ? item.processType : "tech";
}

export function getProcessLabel(item) {
  return PROCESS_PRESETS[getProcessKey(item)]?.label ?? PROCESS_PRESETS.tech.label;
}

export function getItemHours(item) {
  if (item?.timeUnit === "min") return (Number(item.minutes) || 0) / 60;
  return Number(item?.hours) || 0;
}

export function computeLineAmount(item) {
  if (item?.billingMode === "hourly") {
    return Math.round(getItemHours(item) * (Number(item.hourlyRate) || 0));
  }
  return Math.round((Number(item?.qty) || 0) * (Number(item?.price) || 0));
}

export function computeProcessBreakdown(items) {
  const map = new Map();
  for (const key of PROCESS_ORDER) {
    map.set(key, {
      key,
      label: PROCESS_PRESETS[key]?.label ?? key,
      rowCount: 0,
      hourlyRowCount: 0,
      hours: 0,
      subtotal: 0,
    });
  }

  for (const item of items || []) {
    const key = getProcessKey(item);
    const entry = map.get(key);
    entry.rowCount += 1;
    entry.subtotal += computeLineAmount(item);
    if (item?.billingMode === "hourly") {
      entry.hourlyRowCount += 1;
      entry.hours += getItemHours(item);
    }
  }

  const rows = PROCESS_ORDER.map((key) => map.get(key));
  const totals = rows.reduce(
    (acc, r) => ({
      rowCount: acc.rowCount + r.rowCount,
      hours: acc.hours + r.hours,
      subtotal: acc.subtotal + r.subtotal,
    }),
    { rowCount: 0, hours: 0, subtotal: 0 }
  );
  return { rows, totals };
}

export function computeTotals(items) {
  let sub10 = 0;
  let sub8 = 0;
  for (const item of items || []) {
    const line = computeLineAmount(item);
    if (Number(item?.taxRate) === 8) sub8 += line;
    else sub10 += line;
  }
  const tax10 = Math.floor(sub10 * 0.1);
  const tax8 = Math.floor(sub8 * 0.08);
  const total = sub10 + sub8 + tax10 + tax8;
  return { sub10, sub8, tax10, tax8, total };
}

export function buildCsvRows(state, docNumber) {
  const rows = [
    ["区分", "番号", "案件ID", "取引先", "行", "加工区分", "算定区分", "品目", "数量/時間", "単位", "単価/時給", "換算工数(h)", "税率", "小計"],
    ...(state.items || []).map((it, i) => {
      const isHourly = it.billingMode === "hourly";
      const isMin = isHourly && it.timeUnit === "min";
      const qtyOrTime = isHourly ? (isMin ? (Number(it.minutes) || 0) : (Number(it.hours) || 0)) : (Number(it.qty) || 0);
      const unitLabel = isHourly ? (isMin ? "min" : "h") : (it.unit ?? "式");
      const rateLabel = isHourly ? (Number(it.hourlyRate) || 0) : (Number(it.price) || 0);
      const hoursConverted = isHourly ? getItemHours(it).toFixed(2) : "";
      const procLabel = getProcessLabel(it);

      return [
        state.mode === "invoice" ? "請求書" : "見積書",
        docNumber,
        state.quoteId,
        state.clientName,
        i + 1,
        procLabel,
        isHourly ? "時間計算" : "数量単価",
        it.name,
        qtyOrTime,
        unitLabel,
        rateLabel,
        hoursConverted,
        it.taxRate,
        computeLineAmount(it),
      ];
    }),
  ];

  const { rows: breakdownRows, totals } = computeProcessBreakdown(state.items);
  const breakdownSection = [
    [],
    ["【加工区分別 集計】", "行数", "合計工数(h)", "分換算(min)", "小計（税抜）"],
    ...breakdownRows.map((r) => {
      const hasHourly = r.hourlyRowCount > 0;
      return [
        r.label,
        r.rowCount,
        hasHourly ? r.hours.toFixed(2) : "—",
        hasHourly ? Math.round(r.hours * 60) : "—",
        r.subtotal,
      ];
    }),
    ["合計", totals.rowCount, totals.hours.toFixed(2), Math.round(totals.hours * 60), totals.subtotal],
  ];
  return [...rows, ...breakdownSection];
}

export function formatCsv(allRows) {
  const toCell = (v) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + allRows.map((r) => r.map(toCell).join(",")).join("\r\n");
}