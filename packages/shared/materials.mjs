export const MATERIALS_KEY = 'steelcalc.materials.v1';

export const DEFAULT_MATERIALS = [
  { code: 'SS400', thickness: '3.2', note: '一般構造用・定番', label: '一般構造用・定番', category: 'SS', rank: 1 },
  { code: 'SM490A', thickness: '6.0', note: '溶接構造用', label: '溶接構造用', category: 'SS', rank: 2 },
  { code: 'SUS304', thickness: '2.0', note: 'オーステナイト系', label: 'オーステナイト系', category: 'SUS', rank: 3 },
  { code: 'SUS316', thickness: '3.0', note: '耐食・海水系', label: '耐食・海水系', category: 'SUS', rank: 4 },
  { code: '不明', thickness: '', note: '現物確認要', label: '現物確認要', category: '不明', rank: 9 }
];

export function normalizeMaterialItem(item, index = 0) {
  const code = String(item?.code ?? item ?? '').trim();
  if (!code) return null;
  const rawCat = String(item?.category ?? '').trim();
  const category = rawCat === 'SUS' || /^SUS/i.test(code)
    ? 'SUS'
    : (rawCat === '不明' || code === '不明' ? '不明' : 'SS');
  const rank = Number.isFinite(Number(item?.rank))
    ? Number(item.rank)
    : (category === 'SS' ? 1 : category === 'SUS' ? 2 : 9) + index * 0.01;
  const thickness = String(item?.thickness ?? '').trim();
  const note = String(item?.note ?? item?.label ?? '').trim();
  const label = note || [code, thickness ? `t${thickness}` : ''].filter(Boolean).join(' ');
  return { code, thickness, note, label, category, rank };
}

export function loadMaterials(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(MATERIALS_KEY);
    if (!raw) return DEFAULT_MATERIALS.map((m, i) => normalizeMaterialItem(m, i));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_MATERIALS.map((m, i) => normalizeMaterialItem(m, i));
    }
    const seen = new Set();
    const list = [];
    parsed.forEach((item, i) => {
      const norm = normalizeMaterialItem(item, i);
      if (!norm || seen.has(norm.code)) return;
      seen.add(norm.code);
      list.push(norm);
    });
    return list.length ? list : DEFAULT_MATERIALS.map((m, i) => normalizeMaterialItem(m, i));
  } catch {
    return DEFAULT_MATERIALS.map((m, i) => normalizeMaterialItem(m, i));
  }
}

export function saveMaterials(list, storage = globalThis.localStorage) {
  const seen = new Set();
  const normalized = (Array.isArray(list) ? list : [])
    .map((item, i) => normalizeMaterialItem(item, i))
    .filter((item) => {
      if (!item || seen.has(item.code)) return false;
      seen.add(item.code);
      return true;
    });
  storage?.setItem(MATERIALS_KEY, JSON.stringify(normalized));
  return normalized;
}
