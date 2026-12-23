import test from 'node:test';
import assert from 'node:assert/strict';

const STORAGE_KEY = 'steelcalc.quoteState.v1';
const BROKEN_KEY = `${STORAGE_KEY}.broken`;

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    has(key) {
      return map.has(key);
    },
    dump() {
      return Object.fromEntries(map.entries());
    }
  };
}

function loadQuoteState(storage, { removeBrokenSource = true } = {}) {
  const raw = storage.getItem(STORAGE_KEY);
  const fallback = {
    source: 'initial',
    brokenDetected: false,
    state: { quoteNo: 'Q-2026-052', lines: [] }
  };

  if (raw === null) {
    return fallback;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    if (!storage.has(BROKEN_KEY)) {
      storage.setItem(BROKEN_KEY, raw);
    }
    if (removeBrokenSource) {
      storage.removeItem(STORAGE_KEY);
    }
    return { ...fallback, brokenDetected: true };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.lines)) {
    if (!storage.has(BROKEN_KEY)) {
      storage.setItem(BROKEN_KEY, raw);
    }
    if (removeBrokenSource) {
      storage.removeItem(STORAGE_KEY);
    }
    return { ...fallback, brokenDetected: true };
  }

  return {
    source: 'storage',
    brokenDetected: false,
    state: parsed
  };
}

test('正常な下書きJSONを復元できる', () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({ quoteNo: 'Q-2026-052', lines: [{ id: 1 }] })
  });

  const result = loadQuoteState(storage);
  assert.equal(result.source, 'storage');
  assert.equal(result.brokenDetected, false);
  assert.equal(result.state.lines.length, 1);
  assert.equal(storage.has(BROKEN_KEY), false);
});

test('JSON構文エラー時に .broken へ退避し、2回目起動で上書きしない', () => {
  const brokenRaw = '{not-valid-json';
  const storage = createMemoryStorage({
    [STORAGE_KEY]: brokenRaw,
    [BROKEN_KEY]: 'already-saved-broken'
  });

  const first = loadQuoteState(storage, { removeBrokenSource: true });
  assert.equal(first.brokenDetected, true);
  assert.equal(first.source, 'initial');
  assert.equal(storage.getItem(BROKEN_KEY), 'already-saved-broken');
  assert.equal(storage.has(STORAGE_KEY), false);

  const second = loadQuoteState(storage, { removeBrokenSource: true });
  assert.equal(second.brokenDetected, false);
  assert.equal(storage.getItem(BROKEN_KEY), 'already-saved-broken');
});

test('スキーマ不正（lines欠損）でも .broken 退避と元キー削除が働く', () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({ quoteNo: 'Q-2026-053' })
  });

  const result = loadQuoteState(storage, { removeBrokenSource: true });
  assert.equal(result.brokenDetected, true);
  assert.equal(storage.getItem(BROKEN_KEY), '{"quoteNo":"Q-2026-053"}');
  assert.equal(storage.has(STORAGE_KEY), false);
});

test('removeBrokenSource: false のときは元キーを残す', () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: '{not-valid-json'
  });

  const result = loadQuoteState(storage, { removeBrokenSource: false });
  assert.equal(result.brokenDetected, true);
  assert.equal(storage.has(BROKEN_KEY), true);
  assert.equal(storage.has(STORAGE_KEY), true);
});