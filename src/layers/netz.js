// Netz-Ebene: Wer spricht mit wem? WLAN-Geräte über ihren Access Point, Zigbee über Router zum Koordinator (echt aus
// Zigbee2MQTT, sobald gescannt), DECT zur FRITZ!Box, Kabel vom Server-Rack zu den Access Points und ins Internet.
// Jede neue Meldung eines Geräts an Home Assistant fliegt als Paket bis zum Rack.
import * as THREE from 'three';
import { NETZ } from '../data/haus.js';
import { Ebene, sauber } from './basis.js';
import { Leitung, Pakete, funkLinie } from '../scene/leitung.js';
import { guete } from '../ha/netz.js';

export const NETZ_FARBE = { shelly: 0xffa63d, wlan: 0x5ab4ff, zigbee: 0xd8f04a, dect: 0xc58bff, ap: 0xffffff, koord: 0xffe14a, fritz: 0xff5b4f, fest: 0x9aa3b2, internet: 0x4cff9a };
export const MODI = ['aus', 'wlan', 'zigbee', 'alle'];
const qFarbe = (q) => (q == null ? 0x9fb4cc : q >= 0.66 ? 0x4cd97b : q >= 0.33 ? 0xffc84a : 0xff5a4a);

export class NetzEbene extends Ebene {
  constructor(welt, haus) {
    super(welt, haus);
    this.modus = 'aus';
    this.knoten = [];
    this.pakete = new Pakete(this.gruppe, 90);
  }

  zeigt(k) {
    if (this.modus === 'alle') return true;
    if (this.modus === 'wlan') return ['shelly', 'wlan', 'ap', 'fest', 'fritz', 'dect'].includes(k.art);
    if (this.modus === 'zigbee') return ['zigbee', 'koord'].includes(k.art);
    return false;
  }

  setKnoten(knoten) { this.knoten = knoten; this.aufbauen(); }

  /** Lage, Kabel, Funkverbindungen und Symbole neu berechnen (nach Ansichtswechsel oder neuer Zigbee-Karte). */
  aufbauen() {
    this.leeren();
    this.pakete = new Pakete(this.gruppe, 90);
    if (!this.knoten.length) return;
    const raumVon = (a) => this.raum(a);
    const rack = raumVon(NETZ.ziel); if (!rack) return;
    const rlz = this.ebene(rack), rack2 = [rack.x + rack.w / 2, rack.y + rack.h / 2], hKel = this.decke(rlz);
    this.rackP = this.p(rack2[0], rack2[1], rlz, 1.0);
    // Knotenpositionen
    for (const k of this.knoten) {
      const r = raumVon(k.area); if (!r) { k.p = null; continue; }
      const lz = this.ebene(r);
      const hm = k.art === 'ap' ? (r.draussen ? 2.8 : this.decke(lz)) : (k.hm != null ? Math.min(k.hm, this.decke(lz)) : 0.9);
      k.p = this.p(r.x + k.fx * r.w, r.y + k.fy * r.h, lz, hm); k.lz = lz; k.xy = [r.x + k.fx * r.w, r.y + k.fy * r.h];
    }
    // Internet: Straße → Hausanschluss → FRITZ!Box → Rack
    const an = NETZ.anschluss, fb = this.knoten.find((k) => k.art === 'fritz');
    const zuFb = fb ? this.weg3(rlz, [an.x, an.y], fb.xy, hKel, NETZ.ziel) : [];
    const abFb = fb ? this.weg3(rlz, fb.xy, rack2, hKel, NETZ.ziel) : this.weg3(rlz, [an.x, an.y], rack2, hKel, NETZ.ziel);
    this.inetWeg = sauber([this.p(NETZ.internet.x, NETZ.internet.y, -0.5, -0.4), this.p(an.x, an.y + 1.2, -0.5, -0.4), this.p(an.x, an.y, rlz, hKel * 0.6),
      ...zuFb, ...(fb ? [fb.p] : []), ...abFb, this.rackP]);
    this.leitungen.push(new Leitung(this.inetWeg, { farbe: NETZ_FARBE.internet, radius: 0.07, fluss: 0, glow: 0.6 }));
    if (fb) fb.kabel = [this.rackP, ...abFb.slice().reverse(), fb.p];
    // Kabel vom Rack zu Access Points und Zigbee-Koordinator
    const kopf = [this.rackP, ...this.weg3(rlz, rack2, NETZ.schacht, hKel, NETZ.ziel)];
    for (const k of this.knoten) {
      if ((k.art !== 'ap' && k.art !== 'koord') || !k.p) continue;
      const hm = k.p.y - k.lz * 3.5 * this.welt.spreiz;
      k.kabel = sauber([...kopf, this.p(NETZ.schacht[0], NETZ.schacht[1], k.lz, hm), ...this.weg3(k.lz, NETZ.schacht, k.xy, hm, NETZ.ziel), k.p]);
      if (this.zeigt(k)) this.leitungen.push(new Leitung(k.kabel, { farbe: 0x8fa4bf, radius: 0.05, glow: 0.4 }));
    }
    for (const l of this.leitungen) this.gruppe.add(l.mesh);
    // Wer spricht mit wem
    const aps = this.knoten.filter((k) => k.art === 'ap' && k.p);
    const koord = this.knoten.find((k) => k.art === 'koord' && k.p);
    const router = this.knoten.filter((k) => k.router && k.p);
    const dist = (a, b) => (a.area === b.area ? 0 : a.p.distanceTo(b.p) + Math.abs(a.p.y - b.p.y) * 0.5);
    for (const k of this.knoten) {
      k.hops = []; k.geschaetzt = false;
      if (!k.p) continue;
      if (['shelly', 'wlan', 'fest'].includes(k.art) && aps.length) { k.hops = [aps.reduce((b, a) => (dist(k, a) < dist(k, b) ? a : b))]; k.geschaetzt = true; }
      else if (k.art === 'dect' && fb && fb.p) k.hops = [fb];
      else if (k.art === 'zigbee' && koord) {
        if (k.zbEltern && k.zbEltern.p) {
          // echter Weg über die Eltern-Kette bis zum Koordinator (Schleifen abfangen)
          const kette = [], gesehen = new Set([k]);
          for (let x = k.zbEltern; x && !gesehen.has(x); x = x.zbEltern) { kette.push(x); gesehen.add(x); if (x === koord) break; }
          if (kette[kette.length - 1] !== koord) kette.push(koord);
          k.hops = kette;
        } else if (k.router) { k.hops = [koord]; k.geschaetzt = true; }
        else {
          let best = koord, bd = dist(k, koord);
          for (const r of router) { const d = dist(k, r) * 1.15; if (d < bd) { bd = d; best = r; } }
          k.hops = best === koord ? [koord] : [best, koord]; k.geschaetzt = true;
        }
      }
    }
    // Symbole und Funklinien
    const geo = { kugel: new THREE.SphereGeometry(0.22, 14, 10), router: new THREE.OctahedronGeometry(0.34), ap: new THREE.TorusGeometry(0.45, 0.1, 8, 28), koord: new THREE.CylinderGeometry(0.42, 0.42, 0.2, 6), box: new THREE.BoxGeometry(0.6, 0.18, 0.42) };
    for (const k of this.knoten) {
      k.mesh = null; k.linie = null;
      if (!k.p || !this.zeigt(k)) continue;
      const g = k.art === 'ap' ? geo.ap : k.art === 'koord' ? geo.koord : k.art === 'fritz' ? geo.box : k.router ? geo.router : geo.kugel;
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: NETZ_FARBE[k.art] || 0xffffff, transparent: true, depthTest: false }));
      if (k.art === 'ap') m.rotation.x = Math.PI / 2;
      m.position.copy(k.p); m.renderOrder = 11; k.mesh = m;
      this.gruppe.add(this.pick(m, { art: 'netz', k }));
      const ziel = k.hops[0];
      if (ziel && ziel.p && this.zeigt(ziel)) {
        const q = guete(this.welt.hass || { states: {} }, k, k.zbLqi);
        k.q = q;
        k.linie = funkLinie(k.p, ziel.p, qFarbe(q), k.geschaetzt ? 0.45 : 0.9);
        this.gruppe.add(k.linie);
      }
    }
    // Zigbee-Nachbarn (Mesh): dünne Linien zwischen Routern, wenn gescannt
    if (this.modus === 'zigbee' || this.modus === 'alle') {
      const gezeichnet = new Set();
      for (const k of this.knoten) for (const n of k.zbNachbarn || []) {
        if (!k.p || !n.k.p || !(k.router || k.art === 'koord') || !(n.k.router || n.k.art === 'koord')) continue;
        const key = [k.id, n.k.id].sort().join('|'); if (gezeichnet.has(key)) continue; gezeichnet.add(key);
        const l = funkLinie(k.p, n.k.p, qFarbe(n.lqi != null ? (n.lqi - 30) / 170 : null), 0.25); this.gruppe.add(l);
      }
    }
    this.welt.wecken(300);
  }

  /** Weg eines Pakets: durch die Luft über die Hops, dann im Kabel des letzten Hops zum Rack. */
  wegZumRack(k) {
    const hops = k.hops || [], l = hops[hops.length - 1];
    const luft = [k.p, ...hops.map((x) => x.p)];
    if (l && l.kabel) return sauber([...luft, ...l.kabel.slice().reverse()]);
    if (k.kabel) return sauber(k.kabel.slice().reverse());
    return sauber([...luft, this.rackP]);
  }

  /** Neue Zustände: Pakete für jede neue Meldung, offline = rot. Liefert eine Zusammenfassung. */
  zustand(h) {
    let neu = 0;
    for (const k of this.knoten) {
      let geaendert = false, alleWeg = k.eids.length > 0;
      for (const eid of k.eids) {
        const st = h.states[eid]; if (!st) continue;
        if (st.state !== 'unavailable') alleWeg = false;
        if (k.letzte[eid] && k.letzte[eid] !== st) geaendert = true;
        k.letzte[eid] = st;
      }
      k.aus = alleWeg;
      if (k.mesh) k.mesh.material.color.set(k.aus ? 0xff3b30 : NETZ_FARBE[k.art] || 0xffffff);
      if (geaendert && !alleWeg && this.sichtbar && k.mesh) {
        this.pakete.senden(this.wegZumRack(k), NETZ_FARBE[k.art], 10); neu++;
        k.blink = performance.now();
      }
    }
    if (neu) this.welt.wecken(4000);
    return neu;
  }

  /** Internet-Verkehr als Pakete von/zur Straße (Wahrscheinlichkeit nach NAS-Durchsatz). */
  internet(runter, hoch) {
    if (!this.sichtbar || !this.inetWeg || this.modus === 'zigbee') return;
    if (Math.random() < Math.min(0.85, (runter || 0) / 300)) this.pakete.senden(this.inetWeg, NETZ_FARBE.internet, 14);
    if (Math.random() < Math.min(0.85, (hoch || 0) / 300)) this.pakete.senden(this.inetWeg.slice().reverse(), 0xff9f4a, 14);
    this.welt.wecken(3000);
  }

  schritt(dt, jetzt) {
    if (!this.sichtbar) return false;
    let w = this.pakete.schritt(dt);
    const kam = this.welt.kamera.position;
    for (const k of this.knoten) if (k.mesh) {
      const b = k.blink && jetzt - k.blink < 600 && jetzt >= k.blink - 3000;
      const gross = Math.max(1, kam.distanceTo(k.mesh.position) / 26);
      k.mesh.scale.setScalar(gross * (b ? 1.6 : 1)); if (b) w = true;
    }
    return w;
  }
}
