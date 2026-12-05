// Leitungswege im Grundriss: kürzester Weg entlang der Raumwände (Dijkstra).
// Reine Funktionen ohne three.js und ohne Home Assistant, damit sie sich testen lassen.
import { ETAGEN } from '../data/haus.js';

/** Ebene eines Raums in Etagen (Etage + Höhenversatz dz). */
export function ebene(r) {
  const et = ETAGEN.find((e) => e.id === r.etage) || { z: 0 };
  return et.z + (r.dz || 0);
}

/** Räume, an deren Wänden Leitungen laufen können (keine Außenflächen, kein Rack, keine Räume ohne Wände). */
export function wandRaeume(raeume, lz, ohne) {
  return raeume.filter((r) => !r.draussen && r.f !== 0 && r.area !== ohne && Math.abs(ebene(r) - lz) < 0.01);
}

/**
 * Kürzester Weg von a nach b ([x, y] in Metern) auf Ebene lz über die Wandlinien der Räume.
 * Anfang und Ende werden rechtwinklig an das Wandnetz angeschlossen. Ergebnis: Liste von [x, y].
 */
export function wandWeg(raeume, lz, a, b, ohne) {
  const r2 = (v) => Math.round(v * 100) / 100;
  a = [r2(a[0]), r2(a[1])]; b = [r2(b[0]), r2(b[1])];
  const rs = wandRaeume(raeume, lz, ohne);
  if (!rs.length) return [a, [b[0], a[1]], b];
  const xs = new Set([a[0], b[0]]), ys = new Set([a[1], b[1]]);
  for (const r of rs) { xs.add(r2(r.x)); xs.add(r2(r.x + r.w)); ys.add(r2(r.y)); ys.add(r2(r.y + r.h)); }
  const X = [...xs].sort((p, q) => p - q), Y = [...ys].sort((p, q) => p - q);
  const nb = new Map(), key = (p) => `${p[0]},${p[1]}`;
  const kante = (p, q) => {
    const l = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); if (!l) return;
    for (const v of [p, q]) if (!nb.has(key(v))) nb.set(key(v), { p: v, n: [] });
    nb.get(key(p)).n.push([key(q), l]); nb.get(key(q)).n.push([key(p), l]);
  };
  for (const r of rs) {
    const x0 = r2(r.x), x1 = r2(r.x + r.w), y0 = r2(r.y), y1 = r2(r.y + r.h);
    for (const y of [y0, y1]) { const pts = X.filter((x) => x >= x0 && x <= x1); for (let i = 1; i < pts.length; i++) kante([pts[i - 1], y], [pts[i], y]); }
    for (const x of [x0, x1]) { const pts = Y.filter((y) => y >= y0 && y <= y1); for (let i = 1; i < pts.length; i++) kante([x, pts[i - 1]], [x, pts[i]]); }
  }
  const naechster = (p, nur) => {
    let best = null, bd = Infinity;
    for (const [k, v] of nb) { if (nur && !nur.has(k)) continue; const d = Math.abs(v.p[0] - p[0]) + Math.abs(v.p[1] - p[1]); if (d < bd) { bd = d; best = k; } }
    return best;
  };
  const ak = nb.has(key(a)) ? key(a) : naechster(a);
  if (!ak) return [a, [b[0], a[1]], b];
  const dist = new Map([[ak, 0]]), vor = new Map(), offen = new Set([ak]), fertig = new Set();
  while (offen.size) {
    let u = null, du = Infinity; for (const k of offen) { const d = dist.get(k); if (d < du) { du = d; u = k; } }
    offen.delete(u); fertig.add(u);
    for (const [v, l] of nb.get(u).n) {
      if (fertig.has(v)) continue;
      const nd = du + l;
      if (nd < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, nd); vor.set(v, u); offen.add(v); }
    }
  }
  const bk = nb.has(key(b)) && dist.has(key(b)) ? key(b) : naechster(b, fertig);
  const kette = []; for (let k = bk; k; k = vor.get(k)) kette.unshift(nb.get(k).p);
  const A0 = nb.get(ak).p, B0 = nb.get(bk).p;
  return vereinfachen([a, [A0[0], a[1]], ...kette, [b[0], B0[1]], b]);
}

/** Doppelte Punkte und Zwischenpunkte auf einer Geraden entfernen. */
export function vereinfachen(pts) {
  const out = [];
  for (const p of pts) {
    const l = out[out.length - 1];
    if (l && l[0] === p[0] && l[1] === p[1]) continue;
    if (out.length >= 2) {
      const o = out[out.length - 2];
      if ((o[0] === l[0] && l[0] === p[0]) || (o[1] === l[1] && l[1] === p[1])) out.pop();
    }
    out.push(p);
  }
  return out;
}

/** Heizkörper/Zapfstelle: längste Außenwand des Raums (dort sitzt meist das Fenster), sonst Südwand. */
export function aussenWand(raeume, r, ohne) {
  const lz = ebene(r);
  const andere = raeume.filter((o) => o !== r && !o.draussen && o.f !== 0 && o.area !== ohne && Math.abs(ebene(o) - lz) < 0.01);
  const drin = (x, y) => andere.some((o) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);
  const w = [{ x: r.x + r.w / 2, y: r.y + r.h, l: r.w, nx: 0, ny: 1 }, { x: r.x + r.w / 2, y: r.y, l: r.w, nx: 0, ny: -1 },
    { x: r.x, y: r.y + r.h / 2, l: r.h, nx: -1, ny: 0 }, { x: r.x + r.w, y: r.y + r.h / 2, l: r.h, nx: 1, ny: 0 }];
  const aussen = w.filter((v) => ![0.4, 1, 1.6, 2.2, 2.8, 3.4].some((t) => drin(v.x + v.nx * t, v.y + v.ny * t))).sort((p, q) => q.l - p.l);
  return aussen[0] || w[0];
}

/** Länge einer Punktliste (beliebige Dimension). */
export function laenge(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]));
  return l;
}
