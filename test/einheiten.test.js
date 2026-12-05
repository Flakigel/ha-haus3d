import { test } from 'node:test';
import assert from 'node:assert/strict';
import { literProMinute } from '../src/lib/einheiten.js';

test('L/h wird in l/min umgerechnet (Renes Zähler meldet 90 L/h)', () => {
  assert.equal(literProMinute('90.0', 'L/h'), 1.5);
});
test('m³/h und m³/min', () => {
  assert.equal(literProMinute(0.09, 'm³/h'), 1.5);
  assert.equal(literProMinute(0.0015, 'm³/min'), 1.5);
});
test('ohne Einheit gilt der Standard m³/h, Unsinn ergibt null', () => {
  assert.equal(literProMinute(0.09, undefined), 1.5);
  assert.equal(literProMinute('unavailable', 'L/h'), null);
});
