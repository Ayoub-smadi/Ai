import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeContactPhone } from './phone-validation';

test('normalizes local, international, and Arabic-digit Jordan mobile numbers', () => {
  assert.equal(normalizeContactPhone('JO', '079 123 4567'), '+962791234567');
  assert.equal(normalizeContactPhone('JO', '+962 79 123 4567'), '+962791234567');
  assert.equal(normalizeContactPhone('JO', '٠٧٩١٢٣٤٥٦٧'), '+962791234567');
});

test('normalizes valid Qatar and Saudi numbers', () => {
  assert.equal(normalizeContactPhone('QA', '5512 3456'), '+97455123456');
  assert.equal(normalizeContactPhone('QA', '+974 5512 3456'), '+97455123456');
  assert.equal(normalizeContactPhone('SA', '050 123 4567'), '+966501234567');
  assert.equal(normalizeContactPhone('SA', '+966 50 123 4567'), '+966501234567');
});

test('rejects invalid numbers and numbers belonging to another selected country', () => {
  assert.equal(normalizeContactPhone('JO', '12345'), null);
  assert.equal(normalizeContactPhone('QA', '+966501234567'), null);
  assert.equal(normalizeContactPhone('SA', '+97455123456'), null);
});
