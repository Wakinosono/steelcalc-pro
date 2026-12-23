import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROCESS_CATEGORIES,
  getProcessKey,
  getProcessLabel,
  hoursToMinutes,
  minutesToHours,
  summarizeByProcess,
  sanitizeCsvCell,
  buildQuoteInvoiceCsv
} from '../packages/shared/quoteInvoiceEngine.mjs';

test('PROCESS_CATEGORIES defines 5 categories', () => {
  assert.equal(PROCESS_CATEGORIES.length, 5);
  assert.deepEqual(
    PROCESS_CATEGORIES.map((c) => c.key),
    ['material_cut', 'welding', 'drilling', 'tapping', 'tech']
  );
});

test('getProcessKey and getProcessLabel fall back unknown and prototype keys to tech', () => {
  assert.equal(getProcessKey('welding'), 'welding');
  assert.equal(getProcessLabel('welding'), '溶接');
  assert.equal(getProcessKey('__proto__'), 'tech');
  assert.equal(getProcessKey('constructor'), 'tech');
  assert.equal(getProcessKey('unknown_key'), 'tech');
  assert.equal(getProcessLabel('unknown_key'), 'その他技術');
});

test('hours and minutes conversion', () => {
  assert.equal(hoursToMinutes(1.5), 90);
  assert.equal(minutesToHours(45), 0.75);
});

test('summarizeByProcess aggregates counts, hours, minutes, and subtotals', () => {
  const summary = summarizeByProcess([
    { name: 'プレート', processKey: 'material_cut', qty: 2, unitPrice: 5000, hoursMinutes: 30 },
    { name: '謎工程', processKey: 'invalid', qty: 1, unitPrice: 3000, hours: 1.5 }
  ]);
  assert.equal(summary.totalCount, 2);
  assert.equal(summary.totalMinutes, 120);
  assert.equal(summary.totalHours, 2);
  assert.equal(summary.totalSubtotal, 13000);
});

test('sanitizeCsvCell escapes formula injection on strings only', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizeCsvCell('+cmd'), "'+cmd");
  assert.equal(sanitizeCsvCell('-10'), "'-10");
  assert.equal(sanitizeCsvCell('@mention'), "'@mention");
  assert.equal(sanitizeCsvCell('\rval'), "\"'\rval\"");
  assert.equal(sanitizeCsvCell('\rval'), "\"'\rval\"");
  assert.equal(sanitizeCsvCell(-10), '-10');
  assert.equal(sanitizeCsvCell(1200), '1200');
});

test('buildQuoteInvoiceCsv outputs BOM, CRLF, and summary block', () => {
  const csv = buildQuoteInvoiceCsv({
    mode: 'invoice',
    docNo: 'INV-2026-001',
    items: [{ name: '=PIPE', processKey: 'welding', qty: 1, unitPrice: 8000, hoursMinutes: 60 }]
  });
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('\r\n'));
  assert.ok(csv.includes("'=PIPE"));
  assert.ok(csv.includes('加工区分別集計'));
});