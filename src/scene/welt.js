// 3D-Welt: Renderer, Kamera, Steuerung (drehen/zoomen/schieben), Licht mit Sonnenstand, Beschriftungen, Auswahl per Klick.
// Koordinaten: x = Osten (m), z = Süden (m, Grundriss-y), y = Höhe (m). Norden zeigt nach −z.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const H = 3.5; // Etagenhöhe in Metern

export class Welt {
  /**
   * stufe: 'hoch' (Desktop), 'mittel' (Handy/Tablet: Kantenglättung, weniger Lampen, Schatten seltener neu)
   * oder 'niedrig' (schwache Geräte: ohne Schatten und Lampen).
   */
  constructor(container, { stufe = 'hoch' } = {}) {
    this.container = container;
    this.stufe = stufe;
    const niedrig = this.niedrig = stufe === 'niedrig', mittel = stufe === 'mittel';
    this._fps = mittel ? 30 : niedrig ? 24 : 60;   // Bildrate für Daueranimationen (Fluss, Rauch), wenn niemand bedient
    this._interaktivBis = 0; this._letztesBild = 0; this._cssT = 0; this._schattenT = 0;
    // Auflösung: an die Bildschirmdichte angelehnt, regelt sich nach Bildzeit nach (siehe _aufloesungRegeln)
    const dpr = window.devicePixelRatio || 1;
    this.prMax = Math.min(dpr, niedrig ? 1.25 : 2);
    this.pr = Math.min(this.prMax, mittel ? 1.75 : this.prMax);
    this._ema = 16; this._prT = 0;
    this.stat = { fps: 0, bilder: 0, t0: performance.now(), calls: 0, dreiecke: 0, renderMs: 0, cssMs: 0 };
    this.mitte = [0, 0];
    this.spreiz = 1;
    this.tick = new Set();      // Funktionen (dt, jetzt) → true, solange sie weiter animieren wollen
    this.waches = 0;            // bis wann (ms) auf jeden Fall gezeichnet wird
    this.pickbar = [];

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: !niedrig, alpha: false, powerPreference: 'high-performance' });
    r.setPixelRatio(this.pr);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = !niedrig;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;   // Schatten nur neu berechnen, wenn nötig (_loop)
    r.domElement.className = 'gl';
    container.appendChild(r.domElement);

    this.css = new CSS2DRenderer();
    this.css.domElement.className = 'schilder';
    container.appendChild(this.css.domElement);

    const s = this.szene = new THREE.Scene();
    s.background = new THREE.Color(0x1b2638);
    s.fog = new THREE.Fog(0x1b2638, 70, 160);

    this.kamera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
    this.kamera.position.set(-18, 34, 42);
    const c = this.steuerung = new OrbitControls(this.kamera, this.css.domElement);
    c.enableDamping = true; c.dampingFactor = 0.09;
    c.maxPolarAngle = Math.PI * 0.49; c.minDistance = 4; c.maxDistance = 140;
    c.screenSpacePanning = false;
    c.addEventListener('change', () => { this._interaktivBis = performance.now() + 400; this.wecken(400); });
    c.addEventListener('start', () => { this._interaktivBis = performance.now() + 1e9; this._flug = null; this.bewegt = false; this._startPos = this.kamera.position.clone(); });
    c.addEventListener('end', () => { this._interaktivBis = performance.now() + 400; if (this._startPos && this._startPos.distanceTo(this.kamera.position) > 0.05) this.bewegt = true; setTimeout(() => { this.bewegt = false; }, 60); });

    // Licht: Himmel/Boden, Sonne mit Schatten, ein Pool fester Punktlichter für Räume mit Licht an
    this.himmel = new THREE.HemisphereLight(0xcfe3ff, 0x4a4236, 1.1);
    s.add(this.himmel);
    // Umgebungslicht aus einer weichen Studio-Umgebung: gibt Flächen Tiefe statt flacher Farbe (einmal berechnet)
    const pm = new THREE.PMREMGenerator(r);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.35;
    pm.dispose();
    const sonne = this.sonne = new THREE.DirectionalLight(0xfff1dc, 2.2);
    sonne.castShadow = !niedrig;
    sonne.shadow.mapSize.set(mittel ? 1024 : 2048, mittel ? 1024 : 2048);
    Object.assign(sonne.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
    sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.03;
    s.add(sonne, sonne.target);
    this.lampen = [];
    for (let i = 0; i < (niedrig ? 0 : mittel ? 4 : 10); i++) {
      const l = new THREE.PointLight(0xffc27a, 0, 9, 1.6); l.visible = true; s.add(l); this.lampen.push(l);
    }
    this.sterne = this._sterne(); s.add(this.sterne);

    this._ray = new THREE.Raycaster();
    this._zuletzt = performance.now();
    this._loop = this._loop.bind(this);
    this.wecken(1000);
  }

  /** Grundriss-Punkt (Meter) auf Ebene lz (Etagen) und Höhe hm (Meter über dem Boden der Ebene) → Vektor in der Szene. */
  p(x, y, lz = 0, hm = 0) { return new THREE.Vector3(x - this.mitte[0], lz * H * this.spreiz + hm, y - this.mitte[1]); }

  /** Bildmitte nach links schieben (px), z. B. wenn rechts die Raumsteuerung offen ist. */
  verschieben(px) {
    if (this._versatz === px) return;
    this._versatz = px;
    const b = this.container.clientWidth || 800, h = this.container.clientHeight || 600;
    if (px) this.kamera.setViewOffset(b, h, px, 0, b, h); else this.kamera.clearViewOffset();
    this.kamera.updateProjectionMatrix(); this.wecken(300);
  }

  groesse() {
    const b = this.container.clientWidth || 800, h = this.container.clientHeight || 600;
    this.renderer.setSize(b, h, false);
    this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.css.setSize(b, h);
    this.kamera.aspect = b / h;
    if (this._versatz) this.kamera.setViewOffset(b, h, this._versatz, 0, b, h);
    this.kamera.updateProjectionMatrix();
    this.wecken(200);
  }

  /** Sonne nach sun.sun (Azimut/Elevation in Grad) setzen; nachts Mond- und Sternenlicht. */
  sonnenstand(azimut, elevation, wolkig = 0) {
    const az = THREE.MathUtils.degToRad(azimut), el = THREE.MathUtils.degToRad(Math.max(elevation, 3));
    const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(80);
    this.sonne.position.copy(d); this.sonne.target.position.set(0, 0, 0);
    const tag = THREE.MathUtils.clamp((elevation + 4) / 14, 0, 1);
    const daemmer = THREE.MathUtils.clamp(1 - Math.abs(elevation - 2) / 10, 0, 1);
    this.nacht = tag < 0.15;
    const nachtAnteil = 1 - tag;
    if (tag > 0.25) {
      this.sonne.intensity = 2.4 * tag * (1 - 0.55 * wolkig);
      this.sonne.color.setHSL(0.09, 0.6 * daemmer + 0.2, 0.92 - 0.12 * daemmer);
    } else {
      // Nachts: dieselbe Lichtquelle als Mond, kühl und von schräg oben, damit Dach und Wände Form behalten
      const maz = az + Math.PI, mel = THREE.MathUtils.degToRad(40);
      this.sonne.position.set(Math.sin(maz) * Math.cos(mel), Math.sin(mel), -Math.cos(maz) * Math.cos(mel)).multiplyScalar(80);
      this.sonne.intensity = 0.9 * (1 - 0.4 * wolkig);
      this.sonne.color.setHSL(0.6, 0.35, 0.82);
    }
    this.himmel.intensity = 0.75 + 0.1 * tag;                            // nachts kräftiges Himmelslicht: Haus bleibt gut lesbar
    this.szene.environmentIntensity = 0.3;
    this.himmel.color.setHSL(0.61, 0.4 - 0.1 * tag, 0.55 + 0.25 * tag);
    this.himmel.groundColor.setHSL(0.08, 0.15, 0.22 + 0.08 * tag);
    this.renderer.toneMappingExposure = 1.05 + 0.25 * nachtAnteil;      // dynamisch: nachts heller belichten
    const hg = new THREE.Color().setHSL(0.62, 0.45, 0.09 + 0.31 * tag).lerp(new THREE.Color(0xd88a5a), 0.35 * daemmer * tag);
    this.szene.background.copy(hg); this.szene.fog.color.copy(hg);
    this.sterne.visible = this.nacht;
    this.schattenNeu();
    this.wecken(300);
  }

  _sterne() {
    const g = new THREE.BufferGeometry(), n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.45, r = 300;
      pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) + 20, r * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, fog: false }));
  }

  /** Punktlichter-Pool an Positionen setzen ([{pos, farbe, staerke}]), Rest aus. */
  lichter(liste) {
    this.lampen.forEach((l, i) => {
      const z = liste[i];
      l.intensity = z ? z.staerke : 0;
      if (z) { l.position.copy(z.pos); l.color.set(z.farbe || 0xffc27a); }
    });
    this.wecken(200);
  }

  /** Kamera weich zu Ziel und Abstand fliegen. */
  fliegen(ziel, abstand, { winkel = null, dauer = 900 } = {}) {
    const c = this.steuerung, k = this.kamera;
    const von = { t: c.target.clone(), p: k.position.clone() };
    const richtung = winkel ? new THREE.Vector3().setFromSphericalCoords(1, winkel.polar, winkel.azimut) : k.position.clone().sub(c.target).normalize();
    const nach = { t: ziel.clone(), p: ziel.clone().add(richtung.multiplyScalar(abstand)) };
    this._flug = { von, nach, t0: performance.now(), dauer };
    this._interaktivBis = performance.now() + dauer + 200;
    this.wecken(dauer + 200);
  }

  /** Blickrichtung (Grad, 0 = nach Norden) für den Kompass. */
  blickrichtung() {
    const f = this.steuerung.target.clone().sub(this.kamera.position);
    return THREE.MathUtils.radToDeg(Math.atan2(f.x, -f.z));
  }

  /** Objekt unter dem Mauszeiger (nur Objekte mit userData.pick). */
  treffer(ev) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const m = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    this._ray.setFromCamera(m, this.kamera);
    this._ray.params.Points = { threshold: 0.3 };
    const hits = this._ray.intersectObjects(this.pickbar.filter((o) => o.visible && sichtbar(o)), false);
    return hits.length ? hits[0].object : null;
  }

  /** Schatten beim nächsten Bild neu berechnen (nach Umbau der Szene oder neuem Sonnenstand). */
  schattenNeu() { this._schattenJetzt = true; }

  wecken(ms = 300) { this._cssBis = Math.max(this._cssBis || 0, performance.now() + ms); this._schattenJetzt = true; this.waches = Math.max(this.waches, performance.now() + ms); if (!this._raf && this.aktiv) this._raf = requestAnimationFrame(this._loop); }
  start() { this.aktiv = true; this.wecken(500); }
  stopp() { this.aktiv = false; if (this._raf) cancelAnimationFrame(this._raf); this._raf = null; }

  _loop() {
    this._raf = null;
    if (!this.aktiv) return;
    const jetzt = performance.now();
    const interaktiv = jetzt < this._interaktivBis || !!this._flug || jetzt < this.waches;
    // Nur Daueranimation (Wasserfluss, Rauch, Pakete): mit gedrosselter Bildrate zeichnen, das spart Akku und Wärme
    if (!interaktiv && jetzt - this._letztesBild < 1000 / this._fps - 2) { this._raf = requestAnimationFrame(this._loop); return; }
    if (interaktiv && this._letztesBild) this._aufloesungRegeln(jetzt - this._letztesBild, jetzt);
    this._letztesBild = jetzt;
    const dt = Math.min(0.1, (jetzt - this._zuletzt) / 1000); this._zuletzt = jetzt;
    let weiter = jetzt < this.waches;
    if (this._flug) {
      const f = this._flug, t = Math.min(1, (jetzt - f.t0) / f.dauer), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.steuerung.target.lerpVectors(f.von.t, f.nach.t, e); this.kamera.position.lerpVectors(f.von.p, f.nach.p, e);
      if (t >= 1) this._flug = null; else weiter = true;
    }
    if (this.steuerung.update()) weiter = true;
    for (const fn of this.tick) if (fn(dt, jetzt)) weiter = true;
    // Schatten: am Desktop bei Bedarf sofort, auf dem Handy höchstens alle 0,5 s
    if (this.renderer.shadowMap.enabled && this._schattenJetzt && (this.stufe === 'hoch' || jetzt - this._schattenT > 500)) {
      this.renderer.shadowMap.needsUpdate = true; this._schattenJetzt = false; this._schattenT = jetzt;
    }
    const t0 = performance.now();
    this.renderer.render(this.szene, this.kamera);
    const st = this.stat, t1 = performance.now();
    st.renderMs = st.renderMs * 0.9 + (t1 - t0) * 0.1; st.calls = this.renderer.info.render.calls; st.dreiecke = this.renderer.info.render.triangles;
    st.bilder++; if (t1 - st.t0 > 1000) { st.fps = Math.round(st.bilder * 1000 / (t1 - st.t0)); st.bilder = 0; st.t0 = t1; }
    // Beschriftungen (HTML) sind teuer: nur bei Bewegung jedes Bild, sonst ein paarmal pro Sekunde
    const cssJetzt = interaktiv || jetzt < (this._cssBis || 0) || jetzt - this._cssT > 250;
    if (cssJetzt) { const c0 = performance.now(); this.css.render(this.szene, this.kamera); this._cssT = jetzt; st.cssMs = st.cssMs * 0.9 + (performance.now() - c0) * 0.1; }
    if (this.nachZeichnen) this.nachZeichnen(jetzt, interaktiv);
    if (weiter || document.hidden === false && jetzt < this.waches) this._raf = requestAnimationFrame(this._loop);
  }

  /** Auflösung nach Bildzeit nachregeln: ruckelt es, etwas gröber; läuft es locker, wieder schärfer. */
  _aufloesungRegeln(ms, jetzt) {
    if (ms > 200) return;                       // Pause/Tabwechsel nicht mitzählen
    this._ema = this._ema * 0.9 + ms * 0.1;
    if (jetzt - this._prT < 1500) return;
    let neu = this.pr;
    if (this._ema > 24 && this.pr > 1) neu = Math.max(1, this.pr - 0.25);
    else if (this._ema < 14 && this.pr < this.prMax) neu = Math.min(this.prMax, this.pr + 0.25);
    if (neu !== this.pr) { this.pr = neu; this._prT = jetzt; this.renderer.setPixelRatio(neu); this.groesse(); }
  }

  entsorgen() {
    this.stopp();
    this.steuerung.dispose();
    this.szene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
    this.renderer.dispose();
  }
}

function sichtbar(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }
