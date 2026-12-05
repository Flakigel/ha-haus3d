import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etageFuerHoehe } from '../src/lib/etagen.js';

const EB = { keller: 0, eg: 2.6, og: 5.4, dg: 8.2 };
test('Teile landen in der Etage, auf deren Boden sie stehen', () => {
  assert.equal(etageFuerHoehe(0, EB), 'keller');
  assert.equal(etageFuerHoehe(2.55, EB), 'eg');   // Fußbodenaufbau knapp darunter zählt noch zur Etage
  assert.equal(etageFuerHoehe(6.0, EB), 'og');
  assert.equal(etageFuerHoehe(9.5, EB), 'dg');
  assert.equal(etageFuerHoehe(-1, EB), 'keller');
});
test('ohne Ebenen-Tabelle keine Zuordnung', () => { assert.equal(etageFuerHoehe(3, {}), null); });
