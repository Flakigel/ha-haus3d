// Wasser-Ebene: Hausanschluss von der Straße, Wasserzähler, Steigleitung, Kaltwasser (blau) und Warmwasser (rot) zu den
// Zapfstellen, Zirkulation, Gartenleitung vom Hauswasserwerk. Fließt, wenn der Zähler Durchfluss misst; Dauerdurchfluss
// oder ein nasser Wassermelder = Leck-Verdacht.
import * as THREE from 'three';
import { WASSER, NETZ } from '../data/haus.js';
import { aussenWand } from '../lib/wege.js';
import { literProMinute } from '../lib/einheiten.js';
import { Ebene, sauber } from './basis.js';
import { Leitung } from '../scene/leitung.js';
import { schild } from '../scene/haus.js';

const KALT = 0x3aa0ff, WARM = 0xff6a3a, LECK = 0xff2a1f;

export class WasserEbene extends Ebene {
  constructor(welt, haus) { super(welt, haus); this.flussSeit = null; this.leck = false; }

  aufbauen() {
    this.leeren();
    const W = WASSER, kel = this.raum(W.zaehler.raum); if (!kel) return;
    const lzK = this.ebene(kel), hK = this.decke(lzK) - 0.25, sch = W.schacht;
    const an = W.anschluss, z = W.zaehler;
    this.kalt = []; this.warm = []; this.zapf = [];
    // Hauptleitung: Straße → Hauseinführung → Zähler → an der Kellerdecke zur Steigleitung
    const haupt = sauber([this.p(W.strasse.x, W.strasse.y, -0.5, -0.9), this.p(an.x, an.y + 1, -0.5, -0.9), this.p(an.x, an.y, lzK, 0.5), this.p(z.x, z.y, lzK, z.z),
      this.p(z.x, z.y, lzK, hK), ...this.weg3(lzK, [z.x, z.y], sch, hK, NETZ.ziel)]);
    this.haupt = this._rohr(haupt, KALT, 0.1);
    const zm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.2), new THREE.MeshStandardMaterial({ color: 0x1d6fd1, emissive: 0x1d6fd1, emissiveIntensity: 0.4 }));
    zm.position.copy(this.p(z.x, z.y, lzK, z.z)); this.gruppe.add(this.pick(zm, { art: 'wasser', eid: W.sensoren.heute || W.sensoren.durchfluss, name: 'Wasserzähler' }));
    this.zaehlerSchild = schild('wasserzaehler', ''); this.zaehlerSchild.position.copy(this.p(z.x, z.y, lzK, z.z + 0.45)); this.gruppe.add(this.zaehlerSchild);
    // Warmwasser ab Speicher
    const sp = this.raum(W.speicher.raum), lzS = sp ? this.ebene(sp) : lzK, hS = this.decke(lzS) - 0.4;
    const warmKopf = sp ? sauber([this.p(W.speicher.x, W.speicher.y, lzS, 1.6), this.p(W.speicher.x, W.speicher.y, lzS, hS),
      ...this.weg3(lzS, [W.speicher.x, W.speicher.y], [sch[0] + 0.15, sch[1] + 0.15], hS, NETZ.ziel)]) : null;
    for (const zs of W.zapfstellen) {
      const r = this.raum(zs.raum); if (!r) continue;
      const lz = this.ebene(r);
      let ziel;
      if (zs.x != null) ziel = [zs.x, zs.y];
      else { const wd = aussenWand(this.raeume, r, NETZ.ziel); ziel = [wd.x - wd.nx * 0.2 + (wd.ny ? 0.5 : 0), wd.y - wd.ny * 0.2 + (wd.nx ? 0.5 : 0)]; }
      const hoehe = 0.35;
      const kWeg = sauber([this.p(sch[0], sch[1], lzK, hK), this.p(sch[0], sch[1], lz, hoehe), ...this.weg3(lz, sch, ziel, hoehe, NETZ.ziel), this.p(ziel[0], ziel[1], lz, 0.9)]);
      this.kalt.push(this._rohr(kWeg, KALT, 0.07));
      if (zs.warm && warmKopf) {
        const s2 = [sch[0] + 0.15, sch[1] + 0.15], z2 = [ziel[0] + 0.12, ziel[1] + 0.12];
        const wWeg = sauber([...warmKopf, this.p(s2[0], s2[1], lz, hoehe + 0.12), ...this.weg3(lz, s2, z2, hoehe + 0.12, NETZ.ziel), this.p(z2[0], z2[1], lz, 0.9)]);
        this.warm.push(this._rohr(wWeg, WARM, 0.07));
      }
      const hahn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 0.7, roughness: 0.25 }));
      hahn.position.copy(this.p(ziel[0], ziel[1], lz, 0.95)); this.gruppe.add(this.pick(hahn, { art: 'wasser', name: zs.name }));
      this.zapf.push({ zs, hahn });
    }
    // Garten: Hauswasserwerk im Schuppen → Garten (im Boden)
    const g = W.garten, sr = this.raum(g.pumpe.raum);
    if (sr) {
      const lzS2 = this.ebene(sr);
      const weg = sauber([this.p(g.pumpe.x, g.pumpe.y, lzS2, 0.5), this.p(g.pumpe.x, g.pumpe.y, -0.5, -0.4), this.p(g.pumpe.x, g.ziel.y, -0.5, -0.4), this.p(g.ziel.x, g.ziel.y, -0.5, -0.4), this.p(g.ziel.x, g.ziel.y, -0.5, 0.6)]);
      this.garten = this._rohr(weg, 0x45d0c0, 0.08);
      const pm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.35), new THREE.MeshStandardMaterial({ color: 0x2f8f6f }));
      pm.position.copy(this.p(g.pumpe.x, g.pumpe.y, lzS2, 0.25)); this.gruppe.add(this.pick(pm, { art: 'wasser', eid: g.leistung, name: 'Hauswasserwerk' }));
    }
  }

  _rohr(punkte, farbe, radius) {
    const l = new Leitung(punkte, { farbe, radius, glow: 0.5 });
    this.leitungen.push(l); this.gruppe.add(l.mesh); return l;
  }

  /** Durchfluss (Einheit laut Sensor, z. B. L/h oder m³/h) → Fließtempo, Leck-Erkennung, Schild am Zähler. moisture = Räume mit nassem Wassermelder. */
  zustand(h, nasseRaeume = []) {
    const S = WASSER.sensoren, zahl = (id) => { const s = h.states[id]; const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; };
    const sd = h.states[S.durchfluss];
    const lmin = (sd && literProMinute(sd.state, sd.attributes && sd.attributes.unit_of_measurement)) || 0;
    const zapfen = !!h.states[S.zapfen] && h.states[S.zapfen].state === 'on';
    const zirk = !!h.states[S.zirkulation] && h.states[S.zirkulation].state === 'on';
    const flieszt = lmin > 0.05;
    const jetzt = Date.now();
    if (flieszt) { if (!this.flussSeit) this.flussSeit = jetzt; } else this.flussSeit = null;
    const dauer = this.flussSeit ? (jetzt - this.flussSeit) / 60000 : 0;
    this.leck = dauer >= WASSER.leckMinuten || nasseRaeume.length > 0;
    const tempo = flieszt ? Math.min(4, 0.6 + lmin * 0.25) : 0;
    const farbeK = this.leck ? LECK : KALT;
    if (this.haupt) { this.haupt.fluss = tempo; this.haupt.setFarbe(farbeK, flieszt ? 0.8 : 0.3); }
    for (const l of this.kalt) { l.fluss = tempo; l.setFarbe(farbeK, flieszt ? 0.7 : 0.25); }
    for (const l of this.warm) { l.fluss = zapfen || zirk ? Math.max(tempo, zirk ? 0.5 : 0) : 0; l.setFarbe(WARM, zapfen || zirk ? 0.8 : 0.25); }
    const gp = zahl(WASSER.garten.leistung) || 0;
    if (this.garten) { this.garten.fluss = gp > WASSER.garten.ab ? 2.5 : 0; this.garten.setFarbe(0x45d0c0, gp > WASSER.garten.ab ? 0.8 : 0.2); }
    const heute = h.states[S.heute];
    const text = `💧 ${flieszt ? `${lmin.toFixed(1).replace('.', ',')} l/min` : 'kein Durchfluss'}${heute ? ` · heute ${heute.state}` : ''}`;
    if (this.zaehlerSchild && this.zaehlerSchild.element.textContent !== text) this.zaehlerSchild.element.textContent = text;
    this.info = { lmin, flieszt, dauer, zapfen, zirk, pumpe: gp > WASSER.garten.ab, text };
    return text + (zirk ? ' · Zirkulation an' : '') + (gp > WASSER.garten.ab ? ' · Gartenpumpe läuft' : '');
  }

  leckText(nasseRaeume) {
    if (nasseRaeume.length) return `💧 WASSERMELDER NASS: ${nasseRaeume.join(', ')}`;
    if (this.leck) return `💧 LECK-VERDACHT: seit ${Math.round(this.info.dauer)} Minuten fließt ununterbrochen Wasser`;
    return '';
  }

  schritt(dt, jetzt) {
    const w = this.schrittLeitungen(dt);
    if (this.leck && this.sichtbar) { const a = 0.4 + 0.5 * Math.abs(Math.sin(jetzt / 300)); for (const l of this.kalt) l.material.emissiveIntensity = a; return true; }
    return w;
  }
}
