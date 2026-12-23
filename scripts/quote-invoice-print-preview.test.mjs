import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('quote-invoice-print-preview.html contains required UI and print elements', () => {
  const htmlPath = path.resolve(process.cwd(), 'quote-invoice-print-preview.html');
  assert.ok(fs.existsSync(htmlPath), 'quote-invoice-print-preview.html must exist');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /id="modeToggle"/);
  assert.match(html, /id="summaryBody"/);
  assert.match(html, /id="exportCsvBtn"/);
  assert.match(html, /@media print/);
});