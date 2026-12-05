// Das Haus als 3D-Modell: Böden, Wände, Dächer, Fenster/Türen/Rollläden, Gelände, Außenlichter, Heizungsanlage, Schilder.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { ETAGEN, DEKO, HEIZUNG, RAUCHMELDER, MASSE, VERTEILER } from '../data/haus.js';
import { ebene } from '../lib/wege.js';
import { H } from './welt.js';

const WAND_D = 0.12;

export const FARBEN = {
  putz: 0xe9e2d3, klinker: 0x9a4a37, holz: 0x7d5534, glas: 0xa9d4f5, beton: 0x9a9a9e,
  boden: 0xcfc6b6, bodenKeller: 0x8d8d92, rasen: 0x3f6f3c, pflaster: 0x7b6d61, dach: 0x8a3f33, solar: 0x1d2d55,
  licht: 0xffc070, bewegung: 0x6cd4ff, offen: 0xff5a4a, alarm: 0xff2a1f, wasser: 0x3aa0ff,
};

function mat(farbe, o = {}) { return new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85, metalness: 0, ...o }); }

/** Schild (HTML) an einem Punkt der Szene. */
export function schild(klasse, html = '') {
  const el = document.createElement('div'); el.className = `schild ${klasse}`; el.innerHTML = html;
  const o = new CSS2DObject(el); o.center.set(0.5, 1); return o;
}

export class Haus {
  constructor(welt, { raeume, elemente, daecher }) {
    this.welt = welt; this.raeume = raeume; this.elemente = elemente; this.daecher = daecher;
    this.gruppe = new THREE.Group(); welt.szene.add(this.gruppe);
    this.raum = {};     // area → { r, gruppe, boden, waende, rahmen, schild, melder }
    this.els = [];      // Fenster, Türen …
    this.dachGruppen = {};
    this.wandMats = {};
    this.ebenen = {};   // etage → Group
    this._bauen();
  }

  _wandMat(m) {
    if (!this.wandMats[m]) {
      const glas = m === 'glas';
      this.wandMats[m] = mat(FARBEN[m] || FARBEN.putz, { transparent: true, opacity: glas ? 0.35 : 1, roughness: glas ? 0.1 : 0.85, metalness: glas ? 0.1 : 0, side: THREE.DoubleSide });
      this.wandMats[m].userData.grund = glas ? 0.35 : 1;
    }
    return this.wandMats[m];
  }

  _bauen() {
    const w = this.welt, innen = this.raeume.filter((r) => !r.draussen);
    const x0 = Math.min(...innen.map((r) => r.x)), x1 = Math.max(...innen.map((r) => r.x + r.w));
    const y0 = Math.min(...innen.map((r) => r.y)), y1 = Math.max(...innen.map((r) => r.y + r.h));
    w.mitte = [(x0 + x1) / 2, (y0 + y1) / 2];
    this.huelle = { x0, x1, y0, y1 };
    for (const et of ETAGEN) { const g = new THREE.Group(); g.name = et.id; this.ebenen[et.id] = g; this.gruppe.add(g); }
    for (const r of this.raeume) this._raum(r);
    for (const d of this.daecher) this._dach(d);
    this._flachdaecher();
    for (const c of this.elemente) this._element(c);
    this._gelaende();
    this._anlage();
    this.lagen();
  }

  _raum(r) {
    const w = this.welt, g = new THREE.Group(); g.userData.ebene = ebene(r);
    const cx = r.x + r.w / 2 - w.mitte[0], cz = r.y + r.h / 2 - w.mitte[1];
    const keller = r.etage === 'keller';
    const bodenFarbe = r.draussen ? (r.mat === 'pflaster' ? FARBEN.pflaster : FARBEN.rasen) : keller ? FARBEN.bodenKeller : FARBEN.boden;
    const boden = new THREE.Mesh(new THREE.BoxGeometry(r.w, r.draussen ? 0.04 : 0.14, r.h), mat(bodenFarbe, { emissive: FARBEN.licht, emissiveIntensity: 0 }));
    boden.position.set(cx, r.draussen ? -0.03 : -0.07, cz);
    boden.receiveShadow = true;
    boden.userData.pick = { art: 'raum', area: r.area };
    w.pickbar.push(boden);
    g.add(boden);
    // Zustandsrahmen am Boden (Bewegung/offen/Alarm)
    const rahmen = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: FARBEN.bewegung, transparent: true, opacity: 0.9 });
    for (const [bx, bz, bw, bd] of [[cx, cz - r.h / 2 + 0.06, r.w, 0.12], [cx, cz + r.h / 2 - 0.06, r.w, 0.12], [cx - r.w / 2 + 0.06, cz, 0.12, r.h], [cx + r.w / 2 - 0.06, cz, 0.12, r.h]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.02, bd), rm); m.position.set(bx, 0.02, bz); rahmen.add(m);
    }
    rahmen.visible = false; g.add(rahmen);
    const waende = [];
    const f = r.f != null ? r.f : 1;
    if (!r.draussen && f > 0) {
      const m = this._wandMat(r.mat || (keller ? 'beton' : 'putz'));
      for (const [wx, wz, ww, wd, seite] of [[cx, cz - r.h / 2, r.w, WAND_D, 'n'], [cx, cz + r.h / 2, r.w, WAND_D, 's'], [cx - r.w / 2, cz, WAND_D, r.h, 'w'], [cx + r.w / 2, cz, WAND_D, r.h, 'o']]) {
        const wm = new THREE.Mesh(new THREE.BoxGeometry(ww, 1, wd), m);
        wm.position.set(wx, 0, wz); wm.castShadow = true; wm.receiveShadow = true;
        wm.userData = { hoch: f * H, seite };
        g.add(wm); waende.push(wm);
      }
    }
    // Rauchmelder an der Decke (vorbereitet = blass)
    let melder = null;
    if (!r.draussen && f > 0) {
      melder = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: RAUCHMELDER.includes(r.area) ? 0.25 : 0 }));
      melder.position.set(cx, Math.max(0.6, f) * H - 0.05, cz); g.add(melder);
    }
    if (r.kamin) {
      const k = r.kamin, km = mat(FARBEN.klinker);
      const ofen = new THREE.Mesh(new THREE.BoxGeometry(k.w, 1.2, k.d), km);
      ofen.position.set(k.x + k.w / 2 - w.mitte[0], 0.6, k.y + k.d / 2 - w.mitte[1]); ofen.castShadow = true; g.add(ofen);
    }
    for (const v of VERTEILER.filter((x) => x.raum === r.area)) {
      const quer = v.wand === 'n' || v.wand === 's';
      const kasten = new THREE.Mesh(new THREE.BoxGeometry(quer ? 0.6 : 0.16, 0.75, quer ? 0.16 : 0.6), mat(0xd8d8d0, { emissive: 0xffd24a, emissiveIntensity: 0 }));
      kasten.position.set(v.x - w.mitte[0], v.z + 0.375, v.y - w.mitte[1]); kasten.userData.verteiler = v; g.add(kasten);
      (this.verteiler = this.verteiler || []).push(kasten);
    }
    const sch = schild('raum', '<div class="inhalt"></div>');
    sch.position.set(cx, r.draussen ? 0.3 : Math.min(2.2, Math.max(0.9, f * H * 0.6)), cz);
    sch.element.dataset.area = r.area;
    g.add(sch);
    this.ebenen[r.etage].add(g);
    this.raum[r.area] = { r, gruppe: g, boden, rahmen, waende, schild: sch, melder, f };
  }

  // Satteldach: First entlang y (Nord–Süd) oder, mit drehen, entlang x. z = Etage des Bodens darunter.
  _dach(d) {
    const w = this.welt, g = new THREE.Group(); g.userData.ebene = d.z; g.userData.dach = d.id;
    const ue = 0.35, basis = (d.knie) * H, rise = d.first * H;
    const quer = !!d.drehen;
    const bx = quer ? d.h : d.w, by = quer ? d.w : d.h; // b = Breite quer zum First, l = Länge entlang First
    const halb = bx / 2 + ue, lang = by / 2 + ue;
    const v = (s, t, hh) => (quer ? [t, hh, s] : [s, hh, t]); // s = quer zum First, t = entlang First
    const pos = [], idx = [];
    const quad = (a, b, c, e) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...e); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const tief = basis - ue * rise / (bx / 2);
    quad(v(-halb, -lang, tief), v(0, -lang, basis + rise), v(0, lang, basis + rise), v(-halb, lang, tief));
    quad(v(halb, lang, tief), v(0, lang, basis + rise), v(0, -lang, basis + rise), v(halb, -lang, tief));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const dachMat = mat(FARBEN.dach, { side: THREE.DoubleSide, transparent: true, opacity: 1, roughness: 0.7 });
    dachMat.userData.grund = 1;
    const flaeche = new THREE.Mesh(geo, dachMat); flaeche.castShadow = true; flaeche.receiveShadow = true;
    g.add(flaeche);
    // Giebeldreiecke
    const gpos = [];
    for (const t of [-by / 2, by / 2]) gpos.push(...v(-bx / 2, t, basis), ...v(bx / 2, t, basis), ...v(0, t, basis + rise));
    const ggeo = new THREE.BufferGeometry(); ggeo.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3)); ggeo.computeVertexNormals();
    const giebel = new THREE.Mesh(ggeo, this._wandMat('putz')); giebel.castShadow = true; g.add(giebel);
    g.position.set(d.x + d.w / 2 - w.mitte[0], 0, d.y + d.h / 2 - w.mitte[1]);
    g.userData.form = { basis, rise, bx, by, quer };
    // Schornstein mit Rauch, wenn der Brenner läuft
    if (d.id === 'altbau' && DEKO.kamin) {
      const k = DEKO.kamin, lx = k.x + k.w / 2 - (d.x + d.w / 2), lz = k.y + k.d / 2 - (d.y + d.h / 2);
      const s = quer ? lz : lx, aufDach = basis + rise * (1 - Math.min(1, Math.abs(s) / (bx / 2)));
      const kamin = new THREE.Mesh(new THREE.BoxGeometry(k.w, rise + 1.2 - (aufDach - basis), k.d), mat(FARBEN.klinker));
      kamin.position.set(lx, (aufDach + basis + rise + 1.2) / 2, lz); kamin.castShadow = true; g.add(kamin);
      this.rauch = this._rauch(); this.rauch.position.set(lx, basis + rise + 1.3, lz); g.add(this.rauch);
    }
    this.gruppe.add(g);
    this.dachGruppen[d.id] = { g, d, dachMat };
  }

  _flachdaecher() {
    const w = this.welt;
    for (const r of this.raeume.filter((x) => x.dach === 'flach')) {
      const f = r.f != null ? r.f : 1;
      const m = mat(r.solar ? FARBEN.solar : 0x55585e, { transparent: true, opacity: 1, roughness: r.solar ? 0.3 : 0.9, metalness: r.solar ? 0.4 : 0 });
      m.userData.grund = 1;
      const d = new THREE.Mesh(new THREE.BoxGeometry(r.w + 0.3, 0.18, r.h + 0.3), m);
      d.position.set(r.x + r.w / 2 - w.mitte[0], f * H + 0.09, r.y + r.h / 2 - w.mitte[1]); d.castShadow = true; d.receiveShadow = true;
      d.userData.flachdach = true;
      this.raum[r.area].gruppe.add(d); this.raum[r.area].decke = d;
    }
  }

  _rauch() {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xcfd3da, transparent: true, opacity: 0.5, depthWrite: false });
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), m.clone()); s.userData.phase = i / 6; g.add(s); }
    g.visible = false;
    return g;
  }

  // Fenster, Türen, Tor, Klima, Glasbausteine an der Wand; Dachfenster in der Dachfläche; Giebelfenster
  _element(c) {
    const w = this.welt, m = MASSE[c.typ] || MASSE.fenster;
    const g = new THREE.Group(); let eltern = null, breite = c.breite || m[0], unten = 0, hoehe = 1;
    if (c.typ === 'dachfenster') {
      const dg = this.dachGruppen[c.dach]; if (!dg) return;
      const { basis, rise, bx } = dg.g.userData.form, d = dg.d;
      const seite = c.seite === 'w' ? -1 : 1, s = c.s || 0.5;               // s = Anteil von der Traufe zum First
      const quer = bx / 2 * (1 - s), hh = basis + rise * s;
      const lt = (c.y != null ? c.y : d.y + d.h / 2) - (d.y + d.h / 2);
      const neig = Math.atan2(rise, bx / 2);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(c.hoch || 1.1, 0.06, c.breite || 0.8), mat(0x2b4f78, { roughness: 0.15, metalness: 0.3, emissive: FARBEN.licht, emissiveIntensity: 0 }));
      const halter = new THREE.Group(); halter.position.set(seite * quer, hh + 0.05, lt); halter.rotation.z = -seite * neig;
      fl.position.x = -seite * (c.hoch || 1.1) / 2; // Drehpunkt an der oberen Kante
      const dreh = new THREE.Group(); dreh.position.x = seite * (c.hoch || 1.1) / 2; dreh.add(fl); halter.add(dreh);
      dg.g.add(halter);
      fl.userData.pick = { art: 'element', c }; w.pickbar.push(fl);
      this.els.push({ c, g: halter, dreh, glas: fl, seite });
      return;
    }
    if (c.giebel) {
      const dg = this.dachGruppen[c.dachgiebel]; if (!dg) return;
      const d = dg.d, z = c.giebel === 'n' ? d.y : d.y + d.h;
      unten = c.z || 0.9; hoehe = c.hoch || 1.3; breite = c.breite || m[0];
      g.position.set(c.x - (d.x + d.w / 2), 0, z - (d.y + d.h / 2) + (c.giebel === 'n' ? -0.07 : 0.07));
      dg.g.add(g); eltern = dg.g;
    } else {
      const rd = this.raum[c.raum]; if (!rd) return;
      const r = rd.r, f = rd.f;
      const wh = f * H;
      const lang = c.wand === 'n' || c.wand === 's' ? r.w : r.h;
      breite = Math.min(breite, lang - 0.1);
      const pos = Math.max(breite / 2 + 0.05, Math.min(lang - breite / 2 - 0.05, (c.pos != null ? c.pos : 0.5) * lang));
      unten = (c.sill != null ? c.sill : m[1]) * wh; hoehe = (c.hochf != null ? c.hochf : m[2]) * wh;
      const aus = WAND_D / 2 + 0.02;
      if (c.wand === 'n') g.position.set(r.x + pos, 0, r.y - aus);
      else if (c.wand === 's') g.position.set(r.x + pos, 0, r.y + r.h + aus);
      else if (c.wand === 'w') { g.position.set(r.x - aus, 0, r.y + pos); g.rotation.y = Math.PI / 2; }
      else { g.position.set(r.x + r.w + aus, 0, r.y + pos); g.rotation.y = Math.PI / 2; }
      g.position.x -= w.mitte[0]; g.position.z -= w.mitte[1];
      rd.gruppe.add(g); eltern = rd.gruppe;
    }
    const istGlas = ['fenster', 'schiebetuer', 'glas'].includes(c.typ);
    const farbe = c.typ === 'tuer' ? (c.rot ? 0xb0302a : 0x6b4a32) : c.typ === 'tor' ? 0x9aa0a8 : c.typ === 'klima' ? 0xf2f4f6 : c.typ === 'glas' ? 0xdbe9f4 : 0x2b4f78;
    const blatt = new THREE.Mesh(new THREE.BoxGeometry(breite, hoehe, c.typ === 'klima' ? 0.25 : 0.05),
      mat(farbe, { roughness: istGlas ? 0.12 : 0.6, metalness: istGlas ? 0.3 : 0.1, emissive: c.typ === 'klima' ? 0x000000 : FARBEN.licht, emissiveIntensity: 0, transparent: c.typ === 'glas', opacity: c.typ === 'glas' ? 0.8 : 1 }));
    const scharnier = new THREE.Group(); scharnier.position.set(-breite / 2, unten + hoehe / 2, 0);
    blatt.position.x = breite / 2; scharnier.add(blatt); g.add(scharnier);
    // Rahmen
    if (c.typ !== 'klima') {
      const rahmen = new THREE.Mesh(new THREE.BoxGeometry(breite + 0.1, hoehe + 0.1, 0.03), mat(0xf3f1ea));
      rahmen.position.set(0, unten + hoehe / 2, -0.03); g.add(rahmen);
    }
    let rolla = null;
    if (c.rollladen || c.typ === 'tor') {
      rolla = new THREE.Mesh(new THREE.BoxGeometry(breite + 0.04, 1, 0.07), mat(c.typ === 'tor' ? 0xb7bcc3 : 0x6d7178));
      rolla.userData = { oben: unten + hoehe, hoehe }; rolla.position.z = 0.04; g.add(rolla);
    }
    blatt.userData.farbe = farbe;
    blatt.userData.pick = { art: 'element', c }; this.welt.pickbar.push(blatt);
    this.els.push({ c, g, scharnier, blatt, rolla, eltern });
  }

  _gelaende() {
    const w = this.welt, gz = -0.5 * H, g = new THREE.Group(); g.userData.ebene = -0.5; this.deko = g;
    const flach = (x, y, b, t, farbe, hh = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b, 0.05, t), mat(farbe)); m.position.set(x + b / 2 - w.mitte[0], hh - 0.06, y + t / 2 - w.mitte[1]);
      m.receiveShadow = true; g.add(m); return m;
    };
    flach(-6, -6, 30, 49, FARBEN.rasen, -0.02);
    flach(DEKO.einfahrt.x, DEKO.einfahrt.y, DEKO.einfahrt.w, DEKO.einfahrt.h, FARBEN.pflaster);
    flach(-6, 42, 30, 1.6, 0xa8a49c);
    flach(-6, 43.6, 30, 6, 0x3b3d42);
    // Mittellinie
    for (let x = -5; x < 23; x += 3) flach(x, 46.5, 1.5, 0.12, 0xe8e4d8, 0.01);
    const strasse = schild('ort', 'STRASSE · SÜDEN'); strasse.position.copy(w.p(9, 46.6, -0.5, 0.2)); g.add(strasse);
    const garten = schild('ort', 'GARTEN · NORDEN'); garten.position.copy(w.p(9, -2.5, -0.5, 0.2)); g.add(garten);
    // Bäume
    for (const b of DEKO.baeume) {
      const nadel = b.e === '🌲', hh = (b.g || 100) / 100 * (nadel ? 6 : 5);
      const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, hh * 0.35, 8), mat(0x5a3d26)); stamm.position.copy(w.p(b.x, b.y, -0.5, hh * 0.175));
      const krone = nadel ? new THREE.Mesh(new THREE.ConeGeometry(hh * 0.28, hh * 0.75, 10), mat(0x2e5a32)) : new THREE.Mesh(new THREE.IcosahedronGeometry(hh * 0.3, 1), mat(0x4b7a3a, { flatShading: true }));
      krone.position.copy(w.p(b.x, b.y, -0.5, nadel ? hh * 0.62 : hh * 0.62));
      stamm.castShadow = krone.castShadow = true; g.add(stamm, krone);
    }
    // Vordach und Tonnen
    const vd = DEKO.vordach;
    const vdm = new THREE.Mesh(new THREE.BoxGeometry(vd.w, 0.25, vd.tiefe), mat(0x3a3e45)); vdm.position.copy(w.p(vd.x + vd.w / 2, vd.y + vd.tiefe / 2, -0.5, vd.z * H)); vdm.castShadow = true; g.add(vdm);
    for (const [n, farbe, x] of DEKO.tonnen) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 0.65), mat(0x2a2d33)); t.position.copy(w.p(x, vd.y + 0.5, -0.5, 0.52)); t.castShadow = true;
      const deckel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.7), mat(farbe)); deckel.position.y = 0.55; t.add(deckel); t.userData.name = n; g.add(t);
    }
    // Außenleuchten: kleine Leuchte + Lichtkreis am Boden
    this.aussen = [];
    const kreisGeo = new THREE.CircleGeometry(1, 32);
    for (const l of DEKO.leuchten) {
      const kugel = new THREE.Mesh(new THREE.SphereGeometry(l.kegel ? 0.12 : 0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0x555555 }));
      kugel.position.copy(w.p(l.x, l.y, -0.5, l.z)); kugel.userData.pick = { art: 'licht', eid: l.licht, name: l.name }; w.pickbar.push(kugel); g.add(kugel);
      let kreis = null;
      if (l.kegel) {
        kreis = new THREE.Mesh(kreisGeo, new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        kreis.rotation.x = -Math.PI / 2; kreis.scale.setScalar(l.kegel); kreis.position.copy(w.p(l.x, l.y, -0.5, 0.02)); g.add(kreis);
      }
      this.aussen.push({ eid: l.licht, kugel, kreis });
    }
    for (const b of DEKO.baender) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, b.h, 0.04), new THREE.MeshBasicMaterial({ color: 0x444444 }));
      band.position.copy(w.p((b.x0 + b.x1) / 2, b.y, -0.5, b.z - b.h / 2)); band.userData.pick = { art: 'licht', eid: b.licht, name: b.name }; w.pickbar.push(band); g.add(band);
      this.aussen.push({ eid: b.licht, kugel: band });
    }
    this.gruppe.add(g);
  }

  // Heizungsanlage schematisch im Heizungsraum: Kessel mit Flamme, Warmwasserspeicher (Farbe nach Temperatur)
  _anlage() {
    const rd = this.raum[HEIZUNG.raum]; if (!rd) return;
    const r = rd.r, w = this.welt;
    const kessel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.3, 0.7), mat(0xc9ccd1, { metalness: 0.4, roughness: 0.4 }));
    kessel.position.set(r.x + 0.8 - w.mitte[0], 0.65, r.y + 0.95 - w.mitte[1]); kessel.castShadow = true;
    const flamme = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 12), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9 }));
    flamme.position.set(0, -0.2, 0.36); flamme.rotation.x = Math.PI / 2; flamme.visible = false; kessel.add(flamme);
    kessel.userData.pick = { art: 'anlage' }; w.pickbar.push(kessel);
    const speicher = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 1.6, 20), mat(0x4a8cff, { metalness: 0.3, roughness: 0.4 }));
    speicher.position.set(r.x + r.w - 0.8 - w.mitte[0], 0.8, r.y + 0.9 - w.mitte[1]); speicher.castShadow = true;
    speicher.userData.pick = { art: 'anlage' }; w.pickbar.push(speicher);
    rd.gruppe.add(kessel, speicher);
    this.anlage = { kessel, flamme, speicher, kesselPos: [r.x + 0.8, r.y + 0.95], speicherPos: [r.x + r.w - 0.8, r.y + 0.9] };
  }

  /**
   * Ansicht anwenden: modus 'haus' (volle Wände, Dächer) oder 'plan' (niedrige Wände), filter = Etage oder 'alle',
   * spreiz = Abstand der Etagen, roentgen = Wände/Dächer durchsichtig, fokus = Raum (darüber ausblenden), draussen, dach.
   */
  lagen(o = this._o || {}) {
    this._o = o = { modus: 'haus', filter: 'alle', spreiz: 1, roentgen: false, fokus: null, draussen: true, dach: true, ...o };
    const w = this.welt; w.spreiz = o.spreiz;
    const fokusR = o.fokus && this.raum[o.fokus] ? this.raum[o.fokus].r : null;
    const alle = o.filter === 'alle', haus = o.modus === 'haus' && alle && !fokusR; // im Fokus: niedrige Wände, damit man hineinsieht
    const fokusEbene = fokusR ? ebene(fokusR) : null;
    for (const [id, eg] of Object.entries(this.ebenen)) {
      eg.visible = alle || o.filter === id;
      for (const rg of eg.children) {
        const lz = rg.userData.ebene;
        rg.position.y = alle ? lz * H * o.spreiz : 0;
        rg.visible = !(fokusEbene != null && lz > fokusEbene + 0.01);
      }
    }
    // Echtes Modell geladen: es übernimmt Wände, Decken, Dächer und Fenster; die erzeugten Böden bleiben unsichtbar
    // anklickbar (Raumauswahl) und tragen weiter Rahmen und Schilder.
    const mod = this.modell && this.modell.geladen;
    if (mod) this.modell.lagen(o, fokusEbene);
    for (const rd of Object.values(this.raum)) {
      if (rd.r.draussen) rd.gruppe.visible = rd.gruppe.visible && o.draussen;
      const hoch = mod ? 0.001 : haus ? rd.f * H : Math.min(0.9, rd.f * H);
      for (const wm of rd.waende) { wm.scale.y = Math.max(0.01, hoch); wm.position.y = hoch / 2; }
      if (rd.decke) rd.decke.visible = haus && !fokusR && !mod;
      for (const wm of rd.waende) wm.visible = !mod;
      if (!rd.r.draussen) rd.boden.material.colorWrite = !mod;
      if (rd.f === 0) rd.boden.visible = !(haus && o.dach && !o.roentgen); // Spitzboden würde sonst durch die Dachflächen stechen
      if (rd.melder) rd.melder.position.y = Math.max(0.3, hoch - 0.05);
      rd.schild.position.y = rd.r.draussen ? 0.3 : haus ? Math.min(2.2, Math.max(0.9, rd.f * H * 0.6)) : 0.6;
    }
    for (const e of this.els) e.g.visible = haus && !mod;
    for (const { g } of Object.values(this.dachGruppen)) {
      g.visible = haus && o.dach && !fokusR && !mod;
      g.position.y = g.userData.ebene * H * o.spreiz + 0.12; // knapp über den Kniestockwänden, sonst stechen deren Kanten durch
    }
    if (this.deko) this.deko.visible = o.draussen && haus && !fokusR;
    const ro = o.roentgen;
    for (const m of Object.values(this.wandMats)) { m.opacity = ro ? Math.min(0.14, m.userData.grund) : m.userData.grund; m.transparent = true; m.depthWrite = !ro && m.userData.grund === 1; }
    for (const { dachMat } of Object.values(this.dachGruppen)) { dachMat.opacity = ro ? 0.1 : 1; dachMat.depthWrite = !ro; }
    for (const rd of Object.values(this.raum)) {
      const bm = rd.boden.material; bm.transparent = true; bm.opacity = ro && !rd.r.draussen ? 0.45 : 1; bm.depthWrite = !ro;
    }
    for (const rd of Object.values(this.raum)) if (rd.decke) { rd.decke.material.opacity = ro ? 0.12 : 1; rd.decke.material.transparent = true; rd.decke.material.depthWrite = !ro; }
    w.wecken(400);
  }

  /** Raum einfärben: Licht an = warmer Boden, Bewegung = blauer Rahmen, offen = roter Rahmen, Alarm/Leck = blinkt. */
  raumZustand(area, d, { gewaehlt = false, belegt = false, nacht = false } = {}) {
    const rd = this.raum[area]; if (!rd) return;
    const bm = rd.boden.material;
    bm.emissiveIntensity = d.an > 0 ? (nacht ? 0.55 : 0.25) : 0;
    bm.emissive.set(d.leck ? FARBEN.wasser : FARBEN.licht);
    const farbe = d.alarm ? FARBEN.alarm : d.leck ? FARBEN.wasser : d.offen.length ? FARBEN.offen : (d.bewegung || belegt) ? FARBEN.bewegung : gewaehlt ? 0xffd27a : null;
    rd.rahmen.visible = farbe != null;
    if (farbe != null) rd.rahmen.children[0].material.color.set(farbe);
    rd.blinkt = d.alarm || d.leck;
    if (rd.melder) {
      const m = rd.melder.material;
      m.color.set(d.alarm ? FARBEN.alarm : 0xffffff);
      m.opacity = d.rauch.length ? 0.95 : RAUCHMELDER.includes(area) ? 0.25 : 0;
    }
  }

  /** Fenster/Tür/Rollladen/Dachfenster/Klima nach Zustand stellen. */
  elementZustand(e, z, { leuchtet = false, nacht = false } = {}) {
    const c = e.c;
    if (c.typ === 'dachfenster') {
      e.dreh.rotation.z = e.seite * THREE.MathUtils.degToRad((z.pos || 0) * 0.35);
      e.glas.material.emissiveIntensity = leuchtet && nacht ? 0.8 : 0;
      e.glas.material.color.set(z.offen ? 0x7a3a34 : 0x2b4f78);
      return;
    }
    if (e.scharnier && c.typ !== 'tor' && c.typ !== 'klima' && c.typ !== 'glas') {
      e.scharnier.rotation.y = z.offen ? (c.typ === 'schiebetuer' ? 0 : -0.95) : 0;
      e.blatt.position.x = (e.blatt.geometry.parameters.width / 2) + (z.offen && c.typ === 'schiebetuer' ? e.blatt.geometry.parameters.width * 0.45 : 0);
    }
    if (['fenster', 'schiebetuer', 'glas'].includes(c.typ)) e.blatt.material.emissiveIntensity = leuchtet && nacht ? 0.9 : leuchtet ? 0.15 : 0;
    if (c.typ === 'klima') {
      const f = { kuehlt: 0x6cc8ff, heizt: 0xff7a3a, laeuft: 0xb8f0c8 }[z.klima];
      e.blatt.material.emissive.set(f || 0x000000); e.blatt.material.emissiveIntensity = f ? 0.6 : 0;
    }
    if (e.rolla) {
      const { oben, hoehe } = e.rolla.userData;
      const zu = c.typ === 'tor' ? (z.offen ? 0.08 : 1) : (100 - (z.pos != null ? z.pos : 100)) / 100;
      const hh = Math.max(0.02, hoehe * zu);
      e.rolla.scale.y = hh; e.rolla.position.y = oben - hh / 2;
    }
    if (e.blatt && c.typ !== 'klima' && c.typ !== 'glas') {
      const glas = c.typ === 'fenster' || c.typ === 'schiebetuer';
      e.blatt.material.color.set(z.offen ? (glas ? 0x8a3a34 : FARBEN.offen) : z.unklar ? 0xffb020 : e.blatt.userData.farbe);
    }
  }

  /** Außenleuchten und LED-Bänder: an/aus, Farbe. */
  aussenZustand(h, nacht) {
    for (const a of this.aussen || []) {
      const s = h.states[a.eid], an = !!s && s.state === 'on';
      const rgb = s && Array.isArray(s.attributes.rgb_color) ? new THREE.Color(`rgb(${s.attributes.rgb_color.join(',')})`) : new THREE.Color(0xffc27a);
      a.kugel.material.color.copy(an ? rgb : new THREE.Color(!s || s.state === 'unavailable' ? 0x442222 : 0x555555));
      if (a.kreis) { a.kreis.material.opacity = an ? (nacht ? 0.55 : 0.18) : 0; a.kreis.material.color.copy(rgb); }
    }
  }

  /** Kessel (Flamme), Speicher (Farbe nach Warmwassertemperatur), Rauch aus dem Schornstein. */
  anlageZustand(brennt, speicherTemp) {
    if (this.anlage) {
      this.anlage.flamme.visible = brennt;
      if (speicherTemp != null) {
        const t = Math.max(0, Math.min(1, (speicherTemp - 25) / 35));
        this.anlage.speicher.material.color.setRGB((70 + 185 * t) / 255, (140 - 60 * t) / 255, (255 - 205 * t) / 255, THREE.SRGBColorSpace);
      }
    }
    if (this.rauch) this.rauch.visible = brennt;
  }

  /** Animation: Rauch, Blinken bei Alarm. */
  schritt(dt, jetzt) {
    let weiter = false;
    if (this.rauch && this.rauch.visible) {
      for (const k of this.rauch.children) {
        const t = (jetzt / 4000 + k.userData.phase) % 1;
        k.position.set(t * 1.2, t * 3, t * 0.4); k.scale.setScalar(0.6 + t * 2.2); k.material.opacity = 0.45 * (1 - t);
      }
      weiter = true;
    }
    for (const rd of Object.values(this.raum)) if (rd.blinkt) { rd.rahmen.visible = Math.floor(jetzt / 400) % 2 === 0; weiter = true; }
    if (this.anlage && this.anlage.flamme.visible) { this.anlage.flamme.scale.setScalar(0.85 + 0.3 * Math.abs(Math.sin(jetzt / 90))); weiter = true; }
    return weiter;
  }

  /** Mittelpunkt eines Raums in der Szene (für Kameraflüge). */
  raumMitte(area) {
    const rd = this.raum[area]; if (!rd) return null;
    const r = rd.r, o = this._o || {};
    const alle = (o.filter || 'alle') === 'alle';
    return this.welt.p(r.x + r.w / 2, r.y + r.h / 2, alle ? ebene(r) : 0, 0.8);
  }
}
