export const STEEL_SPECS_KEY = 'steelcalc.steelSpecs.v1';

export const DEFAULT_STEEL_SPECS = [
  { "id": "SPEC-1", "kind": "角パイプ（正方形）", "size": "50×50", "ssSpec": "2.3 / 3.2 / 4.5", "susSpec": "1.5 / 2.0 / 3.0 / 4.0", "usage": "製缶フレームの最も定番のサイズ", "label": "角パイプ（正方形） 50×50" },
  { "id": "SPEC-2", "kind": "アングル（等辺山形鋼）", "size": "50×50", "ssSpec": "4 / 6", "susSpec": "熱間: 4, 5, 6 / 冷間: 2.0, 3.0, 4.0", "usage": "製缶で最もよく使う定番サイズ", "label": "アングル（等辺山形鋼） 50×50" },
  { "id": "SPEC-3", "kind": "鋼板（PL）", "size": "切り板・定尺板", "ssSpec": "t1.6 / 2.3 / 3.2 / 4.5 / 6 / 9 / 12", "susSpec": "t1.0 / 1.2 / 1.5 / 2.0 / 3.0 / 4.0 / 6.0", "usage": "ベースプレート・ガセット・カバー", "label": "鋼板（PL） 切り板・定尺板" }
];

export function loadSteelSpecs(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STEEL_SPECS_KEY);
    if (!raw) return DEFAULT_STEEL_SPECS.slice();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_STEEL_SPECS.slice();
  } catch {
    return DEFAULT_STEEL_SPECS.slice();
  }
}

export function saveSteelSpecs(list, storage = globalThis.localStorage) {
  const next = Array.isArray(list) ? list : DEFAULT_STEEL_SPECS.slice();
  storage?.setItem(STEEL_SPECS_KEY, JSON.stringify(next));
  return next;
}

export const STEEL_SHAPE_OPTIONS = [
  'H鋼',
  '角パイプ',
  '丸パイプ',
  'アングル',
  '楕円管',
  'チャンネル',
  'フラットバー',
  'その他'
];

export function normalizeSteelShape(input) {
  const s = String(input ?? '').trim();
  if (!s) return 'その他';
  if (/^H鋼|H形|Hビーム/i.test(s)) return 'H鋼';
  if (/角パイプ|角管|STKR|BCP|正方形|長方形/i.test(s)) return '角パイプ';
  if (/丸パイプ|丸管|SGP|STPG|配管/i.test(s)) return '丸パイプ';
  if (/アングル|山形鋼/i.test(s)) return 'アングル';
  if (/楕円管|楕円菅|オーバル/i.test(s)) return '楕円管';
  if (/チャンネル|溝形鋼|C形|リップ/i.test(s)) return 'チャンネル';
  if (/フラットバー|FB|平鋼|帯鋼|鋼板|PL/i.test(s)) return 'フラットバー';
  return STEEL_SHAPE_OPTIONS.includes(s) ? s : 'その他';
}

export function getSpecsForShape(specs, shape) {
  const target = normalizeSteelShape(shape);
  const list = Array.isArray(specs) ? specs : [];
  if (target === 'その他') return list;
  const matched = list.filter((item) => {
    const hay = `${item?.kind ?? ''} ${item?.label ?? ''} ${item?.usage ?? ''}`;
    return normalizeSteelShape(hay) === target;
  });
  return matched.length ? matched : list;
}

export function extractThicknessOptions(spec, category = 'SS') {
  const raw = category === 'SUS'
    ? `${spec?.susSpec ?? ''} ${spec?.ssSpec ?? ''}`
    : `${spec?.ssSpec ?? ''} ${spec?.susSpec ?? ''}`;
  const nums = raw.match(/\d+(?:\.\d+)?/g) || [];
  const unique = Array.from(new Set(nums.map((n) => String(Number(n)))));
  return unique.length ? unique : ['1.6', '2.3', '3.2', '4.5', '6', '9', '12'];
}

export function parseSlashThicknesses(raw) {
  const tokens = String(raw ?? '')
    .split(/[\/,、・\s]+/)
    .map((s) => s.replace(/^(?:熱間|冷間|t)/i, '').replace(/mm$/i, '').replace(/^[^:：]*[:：]/, '').trim())
    .filter((s) => /^\d+(?:\.\d+)?$/.test(s))
    .map((s) => String(Number(s)));
  return Array.from(new Set(tokens));
}

export function formatSlashThicknesses(raw) {
  return parseSlashThicknesses(raw).join(' / ');
}