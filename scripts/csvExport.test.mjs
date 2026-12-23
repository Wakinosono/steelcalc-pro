import test from 'node:test';
import assert from 'node:assert/strict';
import { formatZeroPadNo, escapeCsvCell, toBomCsv } from '../packages/shared/csvExport.mjs';

test('formatZeroPadNo pads 3 digits from 001', () => {
  assert.equal(formatZeroPadNo(0), '001');
  assert.equal(formatZeroPadNo(8), '009');
  assert.equal(formatZeroPadNo(51), '052');
  assert.equal(formatZeroPadNo(999), '1000');
});

test('escapeCsvCell guards formula prefixes without excluding numeric cells', () => {
  for (const prefix of ['=', '+', '-', '@', '\t', '\r']) {
    assert.equal(escapeCsvCell(`${prefix}SUM(A1)`), `"'${prefix}SUM(A1)"`);
  }
  assert.equal(escapeCsvCell(1200, { isNumeric: true }), '"1200"');
  assert.equal(escapeCsvCell(-50, { isNumeric: true }), '"-50"');
});

test('toBomCsv outputs BOM and CRLF', () => {
  const csv = toBomCsv([[{ value: '001' }, { value: 3, isNumeric: true }]]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.equal(csv, '\uFEFF"001","3"');
});
