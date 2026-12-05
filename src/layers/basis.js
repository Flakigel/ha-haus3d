// Gemeinsames für die Ebenen (Netz, Heizung, Wasser): Gruppe, Höhen je Ebene, Wege im Grundriss → 3D-Punkte.
import * as THREE from 'three';
import { ebene, wandWeg } from '../lib/wege.js';
import { H } from '../scene/welt.js';

export class Ebene {
  constructor(welt, haus) {
    this.welt = welt; this.haus = haus; this.raeume = haus.raeume;
    this.gruppe = new THREE.Group(); this.gruppe.visible = false; welt.szene.add(this.gruppe);
    this.leitungen = [];
    this._wegCache = new Map();
  }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { this.gruppe.visible = !!v; this.welt.wecken(300); }
  raum(a) { return this.raeume.find((r) => r.area === a); }
  ebene(r) { return ebene(r); }
  /** Haus-Ansicht (volle Wände)? */
  get haus3d() { const o = this.haus._o || {}; return o.modus === 'haus' && (o.filter || 'alle') === 'alle'; }
  /** Leitungshöhe unter der Decke einer Ebene (niedrigste Wand dort), in Metern. */
  decke(lz) {
    if (!this.haus3d) return 0.75;
    const fs = this.raeume.filter((r) => !r.draussen && r.f && Math.abs(ebene(r) - lz) < 0.01).map((r) => r.f);
    return (fs.length ? Math.min(...fs) : 1) * H * 0.88;
  }
  weg(lz, a, b, ohne) {
    const k = `${lz}|${a}|${b}|${ohne || ''}`;
    if (!this._wegCache.has(k)) this._wegCache.set(k, wandWeg(this.raeume, lz, a, b, ohne));
    return this._wegCache.get(k);
  }
  /** Weg auf einer Ebene als 3D-Punkte in Höhe hm. */
  weg3(lz, a, b, hm, ohne) { return this.weg(lz, a, b, ohne).map((q) => this.welt.p(q[0], q[1], lz, hm)); }
  p(x, y, lz, hm) { return this.welt.p(x, y, lz, hm); }
  leeren() {
    for (const o of [...this.gruppe.children]) { this.gruppe.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }
    this.leitungen = [];
    this.welt.pickbar = this.welt.pickbar.filter((o) => o.userData.ebeneVon !== this);
  }
  pick(o, daten) { o.userData.pick = daten; o.userData.ebeneVon = this; this.welt.pickbar.push(o); return o; }
  schrittLeitungen(dt) { let w = false; if (!this.sichtbar) return false; for (const l of this.leitungen) if (l.schritt(dt)) w = true; return w; }
}

/** Doppelte aufeinanderfolgende Punkte entfernen. */
export function sauber(pts) {
  const out = [];
  for (const p of pts) if (p && (!out.length || out[out.length - 1].distanceTo(p) > 1e-3)) out.push(p);
  return out;
}
