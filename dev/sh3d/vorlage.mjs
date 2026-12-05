// Erzeugt eine Sweet-Home-3D-Vorlage (Home.xml) aus src/data/haus.js: eine Ebene je Höhenlage, Räume mit
// Namen wie in Home Assistant und Wände entlang der Raumgrenzen (gemeinsame Wände nur einmal).
// Fenster, Türen, Treppen, Dach und Möbel ergänzt man in Sweet Home 3D aus dem Katalog.
// Aufruf: node dev/sh3d/vorlage.mjs <ausgabe.xml>   (danach als Eintrag „Home.xml“ in eine .sh3d-ZIP packen)
import { writeFileSync } from 'node:fs';
import { RAEUME } from '../../src/data/haus.js';
import { ebene } from '../../src/lib/wege.js';

const ETAGE_CM = 350;   // Abstand der Ebenen = Etagenhöhe der Karte (3,5 m), damit Modell und Schilder übereinanderliegen
const DECKE_CM = 20, WAND_CM = 24, INNEN_CM = 12;
const cm = (m) => Math.round(m * 100);
const NAMEN = { kuche: 'Küche', waschkuche: 'Waschküche', kuche_obergeschoss: 'Küche Obergeschoss' };
const name = (r) => r.name || NAMEN[r.area] || r.area.split('_').map((w) => w.replace('kuche', 'küche').replace(/^./, (c) => c.toUpperCase())).join(' ');
const EBENEN_NAMEN = { '-0.5': 'Hof/Garage', 0: 'Keller', 0.5: 'Erdgeschoss hinten', 1: 'Erdgeschoss', 1.5: 'Anbau oben', 2: 'Obergeschoss', 3: 'Dachboden' };

const innen = RAEUME.filter((r) => !r.draussen);
const lagen = [...new Set(innen.map(ebene))].sort((a, b) => a - b);
let xml = `<?xml version='1.0'?>\n<home version='7200' name='Haus 3D Vorlage' wallHeight='${ETAGE_CM - DECKE_CM}'>\n`;
lagen.forEach((lz, i) => {
  xml += `  <level id='ebene${i}' name='${EBENEN_NAMEN[lz] || `Ebene ${lz}`}' elevation='${Math.round(lz * ETAGE_CM)}' floorThickness='${DECKE_CM}' height='${ETAGE_CM - DECKE_CM}' elevationIndex='${i}'/>\n`;
});
let nr = 0;
lagen.forEach((lz, i) => {
  const rs = innen.filter((r) => ebene(r) === lz);
  // Wände: alle Raumkanten je Linie sammeln und überlappende Stücke zusammenfassen
  const linien = new Map();
  const kante = (art, lage, a, b, hoehe, aussen) => {
    const k = `${art}|${lage}`; if (!linien.has(k)) linien.set(k, []);
    linien.get(k).push({ a: Math.min(a, b), b: Math.max(a, b), hoehe, aussen });
  };
  for (const r of rs) {
    const f = r.f != null ? r.f : 1; if (f === 0) continue;   // Spitzboden: Wände macht das Dach
    const h = Math.round(Math.min(1, f) * (ETAGE_CM - DECKE_CM));
    const [x0, y0, x1, y1] = [cm(r.x), cm(r.y), cm(r.x + r.w), cm(r.y + r.h)];
    kante('h', y0, x0, x1, h); kante('h', y1, x0, x1, h); kante('v', x0, y0, y1, h); kante('v', x1, y0, y1, h);
  }
  // Innenwand, wenn auf beiden Seiten der Wandmitte ein Raum liegt
  const drin = (x, y) => rs.some((r) => x > cm(r.x) && x < cm(r.x + r.w) && y > cm(r.y) && y < cm(r.y + r.h));
  const innenwand = (art, lage, a, b) => { const m = (a + b) / 2; return art === 'h' ? drin(m, lage - 30) && drin(m, lage + 30) : drin(lage - 30, m) && drin(lage + 30, m); };
  for (const [k, stuecke] of linien) {
    const [art, lage] = k.split('|'); stuecke.sort((p, q) => p.a - q.a);
    const zus = [];
    for (const s of stuecke) { const l = zus[zus.length - 1]; if (l && s.a <= l.b) { l.b = Math.max(l.b, s.b); l.hoehe = Math.max(l.hoehe, s.hoehe); } else zus.push({ ...s }); }
    for (const s of zus) {
      const [xs, ys, xe, ye] = art === 'h' ? [s.a, +lage, s.b, +lage] : [+lage, s.a, +lage, s.b];
      xml += `  <wall id='wand${nr++}' level='ebene${i}' xStart='${xs}' yStart='${ys}' xEnd='${xe}' yEnd='${ye}' height='${s.hoehe}' thickness='${innenwand(art, +lage, s.a, s.b) ? INNEN_CM : WAND_CM}' pattern='hatchUp'/>\n`;
    }
  }
  for (const r of rs) {
    const [x0, y0, x1, y1] = [cm(r.x), cm(r.y), cm(r.x + r.w), cm(r.y + r.h)];
    xml += `  <room id='raum_${r.area}' level='ebene${i}' name='${name(r)}' areaVisible='true' floorVisible='true' ceilingVisible='${r.etage !== 'dg'}'>\n`
      + `    <point x='${x0}' y='${y0}'/>\n    <point x='${x1}' y='${y0}'/>\n    <point x='${x1}' y='${y1}'/>\n    <point x='${x0}' y='${y1}'/>\n  </room>\n`;
  }
});
xml += '</home>\n';
writeFileSync(process.argv[2] || 'Home.xml', xml);
console.log(`Vorlage: ${lagen.length} Ebenen, ${innen.length} Räume, ${nr} Wände`);
