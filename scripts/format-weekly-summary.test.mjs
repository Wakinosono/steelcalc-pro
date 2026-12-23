import test from 'node:test';
import assert from 'node:assert/strict';

test('weekly summary placeholder check', () => {
  const lines = ['SteelCalc Pro 週次サマリー', 'Blocker: 0'];
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('0'));
});