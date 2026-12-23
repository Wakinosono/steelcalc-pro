export const STEEL_SPECS_KEY = 'steelcalc.steelSpecs.v1';

export const DEFAULT_STEEL_SPECS = ;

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