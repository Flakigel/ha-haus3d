// Tests für die reinen Funktionen (ohne Browser): Leitungswege und Hausdaten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wandWeg, vereinfachen, ebene, aussenWand, laenge } from '../src/lib/wege.js';
import { RAEUME, ELEMENTE, WASSER, ETAGEN } from '../src/data/haus.js';

test('jeder Raum hat eine bekannte Etage und positive Maße', () => {
  const ids = new Set(ETAGEN.map((e) => e.id));
  for (const r of RAEUME) { assert.ok(ids.has(r.etage), r.area); assert.ok(r.w > 0 && r.h > 0, r.area); }
});

test('Fenster und Türen gehören zu vorhandenen Räumen', () => {
  const areas = new Set(RAEUME.map((r) => r.area));
  for (const e of ELEMENTE) if (!e.dach && !e.dachgiebel) assert.ok(areas.has(e.raum), `${e.name} → ${e.raum}`);
});

test('Wasser-Zapfstellen liegen in vorhandenen Räumen', () => {
  const areas = new Set(RAEUME.map((r) => r.area));
  for (const z of WASSER.zapfstellen) assert.ok(areas.has(z.raum), z.raum);
});

test('vereinfachen entfernt Doppelte und Zwischenpunkte auf Geraden', () => {
  assert.deepEqual(vereinfachen([[0, 0], [0, 0], [1, 0], [2, 0], [2, 3]]), [[0, 0], [2, 0], [2, 3]]);
});

test('wandWeg verbindet Start und Ziel rechtwinklig über Wände', () => {
  const r = [{ area: 'a', etage: 'eg', x: 0, y: 0, w: 4, h: 4 }, { area: 'b', etage: 'eg', x: 4, y: 0, w: 4, h: 4 }];
  const weg = wandWeg(r, ebene(r[0]), [1, 1], [7, 3]);
  assert.deepEqual(weg[0], [1, 1]); assert.deepEqual(weg[weg.length - 1], [7, 3]);
  for (let i = 1; i < weg.length; i++) assert.ok(weg[i][0] === weg[i - 1][0] || weg[i][1] === weg[i - 1][1], 'nur waagerecht/senkrecht');
  assert.ok(laenge(weg) >= 8 - 1e-9);
});

test('wandWeg im echten Haus: Keller-Zähler bis zur Steigleitung', () => {
  const kel = RAEUME.find((r) => r.area === 'keller');
  const weg = wandWeg(RAEUME, ebene(kel), [WASSER.zaehler.x, WASSER.zaehler.y], WASSER.schacht, 'server_rack');
  assert.ok(weg.length >= 2);
  assert.ok(laenge(weg) < 40, 'Weg bleibt im Haus');
});

test('aussenWand findet eine Wand ohne Nachbarraum', () => {
  const sarah = RAEUME.find((r) => r.area === 'zimmer_sarah');
  const w = aussenWand(RAEUME, sarah);
  assert.ok(w.ny === 1 || w.nx !== 0, 'Straßenseite oder Giebel');
});
