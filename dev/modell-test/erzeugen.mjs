// Erzeugt ein grobes Testmodell im Format eines Sweet-Home-3D-OBJ-Exports (cm, y = oben, z = Süden),
// nur um den Modell-Lader ohne Renes echtes Modell zu prüfen. Aufruf: node dev/modell-test/erzeugen.mjs
import { writeFileSync } from 'node:fs';
import { RAEUME } from '../../src/data/haus.js';
const EB = { keller: 0, eg: 260, og: 540 }, WH = 250, D = 20;
let v = [], f = [], obj = 'mtllib haus.mtl\n', n = 0;
function quader(name, mat, x0, y0, z0, x1, y1, z1) {
  const p = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  obj += `g ${name}\nusemtl ${mat}\n` + p.map((q) => `v ${q.join(' ')}`).join('\n') + '\n';
  const b = n + 1; n += 8;
  for (const [a, c, d, e] of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[0,4,7,3]]) obj += `f ${b+a} ${b+c} ${b+d} ${b+e}\n`;
}
let i = 0;
for (const r of RAEUME.filter((r) => EB[r.etage] != null && !r.draussen)) {
  const y = EB[r.etage], x0 = r.x * 100, z0 = r.y * 100, x1 = (r.x + r.w) * 100, z1 = (r.y + r.h) * 100;
  quader(`boden_${i}`, 'parkett', x0, y - 10, z0, x1, y, z1);
  quader(`wand_${i}a`, 'putz', x0, y, z0, x1, y + WH, z0 + D);
  quader(`wand_${i}b`, 'putz', x0, y, z1 - D, x1, y + WH, z1);
  quader(`wand_${i}c`, 'putz', x0, y, z0, x0 + D, y + WH, z1);
  quader(`wand_${i}d`, 'putz', x1 - D, y, z0, x1, y + WH, z1);
  quader(`fenster_${i}`, 'glas', (x0 + x1) / 2 - 50, y + 90, z1 - 2, (x0 + x1) / 2 + 50, y + 210, z1 + 2);
  i++;
}
quader('dach', 'ziegel', 380, 800, 2530, 1360, 830, 3860);
writeFileSync(new URL('haus.obj', import.meta.url), obj);
writeFileSync(new URL('haus.mtl', import.meta.url), `newmtl parkett\nKd 0.62 0.45 0.30\nd 1\nnewmtl putz\nKd 0.93 0.91 0.87\nd 1\nnewmtl glas\nKd 0.6 0.75 0.85\nd 0.35\nnewmtl ziegel\nKd 0.55 0.18 0.12\nd 1\n`);
console.log('Testmodell geschrieben:', i, 'Räume');
