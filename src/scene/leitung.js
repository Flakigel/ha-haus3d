// Leitungen (Rohre, Kabel) als Röhren mit fließender Textur und Pakete, die an einer Leitung entlangfliegen.
import * as THREE from 'three';

let _streifen = null;
/** Streifen-Textur für die Fließrichtung (heller Puls auf dunklem Grund). */
function streifen() {
  if (_streifen) return _streifen;
  const c = document.createElement('canvas'); c.width = 64; c.height = 4;
  const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 64, 0);
  v.addColorStop(0, 'rgba(255,255,255,0.25)'); v.addColorStop(0.55, 'rgba(255,255,255,0.35)');
  v.addColorStop(0.8, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(255,255,255,0.25)');
  g.fillStyle = v; g.fillRect(0, 0, 64, 4);
  _streifen = new THREE.CanvasTexture(c);
  _streifen.wrapS = _streifen.wrapT = THREE.RepeatWrapping;
  _streifen.colorSpace = THREE.SRGBColorSpace;
  return _streifen;
}

/**
 * Röhre entlang einer Punktliste (THREE.Vector3). Ecken werden leicht abgerundet.
 * opts: farbe, radius, fluss (Meter/Sekunde, 0 = steht), deckend.
 */
export class Leitung {
  constructor(punkte, { farbe = 0x4aa3ff, radius = 0.05, fluss = 0, deckend = 0.95, glow = 0.6, vorne = true } = {}) {
    this.punkte = punkte;
    const pfad = new THREE.CurvePath();
    for (let i = 1; i < punkte.length; i++) if (punkte[i].distanceTo(punkte[i - 1]) > 1e-4) pfad.add(new THREE.LineCurve3(punkte[i - 1], punkte[i]));
    this.laenge = pfad.getLength() || 0.001;
    const geo = new THREE.TubeGeometry(pfad, Math.max(4, pfad.curves.length * 2), radius, 8, false);
    const tex = streifen().clone(); tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, this.laenge / 0.7), 1);
    this.material = new THREE.MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: glow, emissiveMap: tex, map: tex,
      roughness: 0.45, metalness: 0.2, transparent: deckend < 1 || vorne, opacity: deckend, depthTest: !vorne });
    // vorne: Leitungen bleiben durch Böden und Wände sichtbar (Röntgenblick)
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.renderOrder = 2;
    this.fluss = fluss;
  }
  setFarbe(farbe, glow) { this.material.color.set(farbe); this.material.emissive.set(farbe); if (glow != null) this.material.emissiveIntensity = glow; }
  /** Fluss in m/s; negativ = gegen die Zeichenrichtung. Gibt true zurück, solange etwas fließt. */
  schritt(dt) {
    if (!this.fluss) return false;
    const t = this.material.map;
    t.offset.x -= (this.fluss * dt / this.laenge) * t.repeat.x;
    this.material.emissiveMap.offset.x = t.offset.x;
    return true;
  }
}

/** Punkt auf einer Punktliste nach Anteil t (0..1) der Gesamtlänge. */
export function punktAuf(punkte, t, laengen) {
  if (!laengen) { laengen = [0]; for (let i = 1; i < punkte.length; i++) laengen.push(laengen[i - 1] + punkte[i].distanceTo(punkte[i - 1])); }
  const ziel = t * laengen[laengen.length - 1];
  let i = 1; while (i < laengen.length - 1 && laengen[i] < ziel) i++;
  const a = laengen[i - 1], b = laengen[i], f = b > a ? (ziel - a) / (b - a) : 0;
  return new THREE.Vector3().lerpVectors(punkte[i - 1], punkte[i], f);
}

/** Leuchtende Pakete, die an Wegen entlangfliegen (Netzwerk-Meldungen, Internet, Wasser-Tropfen …). */
export class Pakete {
  constructor(szene, max = 80) {
    this.gruppe = new THREE.Group(); szene.add(this.gruppe);
    this.max = max; this.liste = [];
    this.geo = new THREE.SphereGeometry(0.11, 12, 8);
    this.mats = {};
  }
  _mat(farbe) {
    if (!this.mats[farbe]) this.mats[farbe] = new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.95, depthTest: false });
    return this.mats[farbe];
  }
  /** Paket auf einem Weg (Vector3-Liste) losschicken; Geschwindigkeit in m/s. */
  senden(weg, farbe = 0xffd27a, tempo = 9) {
    if (!weg || weg.length < 2 || weg.some((p) => !p) || this.liste.length >= this.max) return;
    const laengen = [0]; for (let i = 1; i < weg.length; i++) laengen.push(laengen[i - 1] + weg[i].distanceTo(weg[i - 1]));
    const m = new THREE.Mesh(this.geo, this._mat(farbe)); m.renderOrder = 10;
    m.position.copy(weg[0]); this.gruppe.add(m);
    this.liste.push({ weg, laengen, m, t: 0, dauer: Math.max(0.5, laengen[laengen.length - 1] / tempo) });
  }
  schritt(dt) {
    for (const p of [...this.liste]) {
      p.t += dt / p.dauer;
      if (p.t >= 1) { this.gruppe.remove(p.m); this.liste.splice(this.liste.indexOf(p), 1); continue; }
      p.m.position.copy(punktAuf(p.weg, p.t, p.laengen));
      const s = 0.7 + 0.6 * Math.sin(p.t * Math.PI); p.m.scale.setScalar(s);
    }
    return this.liste.length > 0;
  }
  leeren() { for (const p of this.liste) this.gruppe.remove(p.m); this.liste = []; }
}

/** Gestrichelte Funkverbindung zwischen zwei Punkten (leicht durchhängender Bogen). */
export function funkLinie(a, b, farbe = 0x9fd8ff, deckend = 0.8) {
  const mitte = a.clone().add(b).multiplyScalar(0.5); mitte.y += Math.min(1.5, a.distanceTo(b) * 0.12);
  const kurve = new THREE.QuadraticBezierCurve3(a, mitte, b);
  const geo = new THREE.BufferGeometry().setFromPoints(kurve.getPoints(24));
  const l = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: farbe, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: deckend, depthTest: false }));
  l.computeLineDistances(); l.renderOrder = 9;
  l.userData.kurve = kurve;
  return l;
}
