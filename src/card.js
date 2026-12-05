// Haus 3D (three.js): die Lovelace-Karte. Verbindet Home-Assistant-Zustände mit der 3D-Szene und der Bedienung.
import * as THREE from 'three';
import { ETAGEN, RAEUME, ELEMENTE, DAECHER, NETZ, HEIZUNG, ROBO_RAUM } from './data/haus.js';
import { bereichsIndex, raumDaten, elZustand, personenOrte, areaName, wert, istAn } from './ha/daten.js';
import { netzKnoten, zigbeeKarteHolen, zigbeeAnwenden, guete, gueteText } from './ha/netz.js';
import { Welt, H } from './scene/welt.js';
import { Modell } from './scene/modell.js';
import { Haus } from './scene/haus.js';
import { NetzEbene, MODI } from './layers/netz.js';
import { HeizungsEbene } from './layers/heizung.js';
import { WasserEbene } from './layers/wasser.js';
import { LcarsBasis, esc } from './ui/lcars.js';
import { UI_CSS } from './ui/stil-ui.js';
import { KARTE_CSS } from './ui/stil-karte.js';
import { ebene } from './lib/wege.js';

const VERSION = '2.2.0';
const NETZ_TEXT = { aus: 'Netz', wlan: 'WLAN', zigbee: 'Zigbee', alle: 'Netz: alle' };
const ZB_SPEICHER = 'haus3d_zigbee_karte';

export class Haus3dGlCard extends LcarsBasis {
  setConfig(c) {
    this._c = c || {};
    this._einzel = this._c.raum || null;
    const alleRaeume = Array.isArray(this._c.raeume) && this._c.raeume.length ? this._c.raeume : RAEUME;
    const alleEl = Array.isArray(this._c.elemente) ? this._c.elemente : ELEMENTE;
    this._raeume = this._einzel ? alleRaeume.filter((r) => r.area === this._einzel).map((r) => ({ ...r, dz: 0, draussen: false })) : alleRaeume;
    this._elemente = this._einzel ? alleEl.filter((e) => e.raum === this._einzel && !e.dach && !e.giebel) : alleEl;
    this._daecher = this._einzel ? [] : Array.isArray(this._c.daecher) ? this._c.daecher : DAECHER;
    this._personen = Array.isArray(this._c.personen) ? this._c.personen : [];
    this._roboter = this._c.roboter === undefined ? { vacuum: 'vacuum.qrevo_curv_2_pro', raum: 'sensor.qrevo_curv_2_pro_aktueller_raum' } : this._c.roboter;
    this._ansicht = { modus: 'haus', filter: 'alle', spreiz: 1, roentgen: false, fokus: null, draussen: true, dach: true };
    this._netzModus = 'aus'; this._heiz = false; this._wasser = false; this._roentgenWahl = false;
    this._auswahl = null; this._apWahl = null; this._fokus = null;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    if (this._welt) { this._welt.entsorgen(); this._welt = null; }
    this._built = false; this._keinGL = false;
  }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: 'full', rows: 'auto' }; }
  static getStubConfig() { return {}; }

  set hass(h) {
    this._h = h;
    if (this._keinGL) return;
    if (!this._built) this._build();
    if (this._keinGL) return;
    if (this._welt) this._welt.hass = h;
    const jetzt = Date.now();
    if (!this._ix || jetzt - (this._ixZeit || 0) > 60000) this._index();
    if (jetzt - (this._lastUpd || 0) > 900) { this._lastUpd = jetzt; this._update(); }
    else { clearTimeout(this._t); this._t = setTimeout(() => { this._lastUpd = Date.now(); this._update(); }, 950); }
  }

  connectedCallback() { if (this._welt) { this._welt.start(); this._resize(); } }
  disconnectedCallback() { if (this._welt) this._welt.stopp(); }

  // ── Kompatibilität mit der LCARS-Raumsteuerung ──
  get _idx() { return this._ix && this._ix.idx; }
  get _knoten() { return this._netz ? this._netz.knoten : []; }
  get _els() { return this._haus ? this._haus.els : []; }
  _areaName(id) { return areaName(this._h, this._raeume, id); }
  _raumDaten(a) { return raumDaten(this._h, this._ix || {}, this._raeume, a); }
  _mehr(eid) { if (eid) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: eid }, bubbles: true, composed: true })); }

  _index() {
    const h = this._h; if (!h) return;
    this._ix = bereichsIndex(h, this._raeume); this._ixZeit = Date.now();
    if (!this._einzel && this._netz && !this._netz.knoten.length) {
      this._netz.knoten = netzKnoten(h, this._raeume);
      try { const z = JSON.parse(localStorage.getItem(ZB_SPEICHER) || 'null'); if (z) { this._zbKarte = z; zigbeeAnwenden(this._netz.knoten, z); } } catch (e) { /* kein Speicher */ }
      if (this._netz.sichtbar) this._netz.aufbauen();
    }
    if (!this._einzel && this._heizEb && !this._heizEb.koerper.length) { this._heizEb.finden(h); if (this._heizEb.sichtbar) this._heizEb.aufbauen(); }
  }

  _build() {
    const R = this.shadowRoot;
    const hoehe = this._c.hoehe || (this._einzel ? '340px' : '78vh');
    R.innerHTML = `<style>${UI_CSS}${KARTE_CSS}
      ha-card { height: ${hoehe}; min-height: ${this._einzel ? 240 : 520}px; }</style>
      <ha-card>
        <div class="buehne" id="buehne"></div>
        <div class="leiste" id="leiste"></div>
        <div class="kompass" id="kompass" title="Norden"><div class="nadel" id="nadel"><b>N</b></div></div>
        <div class="legende" id="legende"></div>
        <div class="unterwegs" id="unterwegs"></div>
        <div class="netzinfo" id="netzinfo"></div>
        <div class="alarmbanner" id="alarmbanner"></div>
        <div class="tipp" id="tipp"></div>
        <div class="hinweis"><span class="lang">Ziehen = drehen · rechte Maustaste = schieben · Mausrad = zoomen · Raum, Fenster oder Gerät anklicken</span><span class="kurz">1 Finger drehen · 2 Finger zoomen/schieben · antippen = Details</span></div>
        <div class="info" id="info"></div>
        <div class="lcars" id="lcars"></div>
        <div class="diagnose" id="diagnose"></div>
      </ha-card>`;
    const B = R.getElementById('buehne');
    // Qualität: per Konfiguration oder automatisch (Touch-Gerät = mittel, sonst hoch)
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const stufe = ['niedrig', 'mittel', 'hoch'].includes(this._c.qualitaet) ? this._c.qualitaet : touch ? 'mittel' : 'hoch';
    let w;
    try { w = this._welt = new Welt(B, { stufe }); } catch (e) {
      // Ohne WebGL (z. B. Browser ohne Grafikbeschleunigung) kein 3D: Hinweis statt Fehlerkarte
      this._keinGL = true; this._built = true;
      B.innerHTML = '<div class="keingl"><b>3D-Ansicht nicht möglich</b><br>Dieser Browser stellt kein WebGL bereit. '
        + 'Bitte Hardwarebeschleunigung einschalten oder ein anderes Gerät nutzen.</div>';
      console.warn('haus3d-gl-card: kein WebGL', e);
      return;
    }
    w.hass = this._h;
    this._haus = new Haus(w, { raeume: this._raeume, elemente: this._elemente, daecher: this._daecher });
    if (this._c.modell && this._c.modell.obj && !this._einzel) this._modellLaden(w);
    if (!this._einzel) {
      this._netz = new NetzEbene(w, this._haus);
      this._heizEb = new HeizungsEbene(w, this._haus);
      this._wasserEb = new WasserEbene(w, this._haus);
      this._wasserEb.aufbauen();
    }
    w.tick.add((dt, jetzt) => this._schritt(dt, jetzt));
    w.nachZeichnen = (jetzt) => this._nachZeichnen(jetzt);
    this._kameraStart();
    this._leiste();
    this._eingaben(B);
    const karte = R.querySelector('ha-card');
    if (this._einzel) karte.classList.add('einzel');
    this._resize = () => { const b = karte.getBoundingClientRect().width || 1000; karte.classList.toggle('handy', b < 760); w.groesse(); };
    if (window.ResizeObserver) new ResizeObserver(() => this._resize()).observe(karte);
    setTimeout(() => { this._resize(); if (!this._einzel) this._uebersicht(); }, 30);
    clearInterval(this._inetTimer);
    if (!this._einzel) this._inetTimer = setInterval(() => { if (this.isConnected && this._h && this._netz) this._netz.internet(wert(this._h, NETZ.runter), wert(this._h, NETZ.hoch)); }, 350);
    this._built = true;
    w.start();
  }

  /** Sweet-Home-3D-Modell im Hintergrund laden; bis dahin bleibt das erzeugte Haus sichtbar. */
  async _modellLaden(w) {
    const m = new Modell(w, this._c.modell);
    try {
      await m.laden();
      if (this._welt !== w) { m.entsorgen(); return; }
      this._haus.modell = m; this._haus.lagen(this._ansicht); w.schattenNeu(); w.wecken(500);
    } catch (e) {
      console.warn('haus3d-gl-card: Modell konnte nicht geladen werden', e);
      this._modellFehler = String(e && e.message || e);
    }
  }

  _kameraStart() {
    const w = this._welt;
    if (this._einzel) {
      const r = this._raeume[0]; const gross = r ? Math.max(r.w, r.h) : 5;
      w.steuerung.target.set(0, 1, 0); w.kamera.position.set(gross * 0.9, gross * 1.1 + 2, gross * 1.3);
      w.steuerung.autoRotate = true; w.steuerung.autoRotateSpeed = 0.6;
      w.tick.add(() => true);
      return;
    }
    w.steuerung.target.set(0, 2.5, 2);
    w.kamera.position.set(-22, 30, 44);
  }

  _ansichtSetzen(o) {
    Object.assign(this._ansicht, o);
    const a = this._ansicht;
    const ebeneAn = this._netzModus !== 'aus' || this._heiz || this._wasser;
    a.roentgen = this._roentgenWahl || (ebeneAn && a.modus === 'haus');
    this._haus.lagen(a);
    const zeigen = a.filter === 'alle' && !a.fokus;
    if (this._netz) {
      this._netz.modus = this._netzModus;
      this._netz.sichtbar = zeigen && this._netzModus !== 'aus';
      if (this._netz.sichtbar) this._netz.aufbauen();
    }
    if (this._heizEb) { this._heizEb.sichtbar = zeigen && this._heiz; if (this._heiz) { if (!this._heizEb.koerper.length && this._h) this._heizEb.finden(this._h); this._heizEb.aufbauen(); } }
    if (this._wasserEb) { this._wasserEb.sichtbar = zeigen && this._wasser; if (this._wasser) this._wasserEb.aufbauen(); }
    this.shadowRoot.querySelector('ha-card').classList.toggle('ebenen', ebeneAn);
    this._knoepfe();
    this._update();
  }

  _leiste() {
    const L = this.shadowRoot.getElementById('leiste'); if (this._einzel) { L.style.display = 'none'; return; }
    const KURZ = { alle: 'Alle', keller: 'Keller', eg: 'EG', anbau: 'Anbau', og: 'OG', dg: 'DG' };
    const k = (attr, lang, kurz) => `<button ${attr}><span class="lang">${lang}</span><span class="kurz">${kurz || lang}</span></button>`;
    const schalter = Array.isArray(this._c.schalter) ? this._c.schalter : [];
    L.innerHTML = [k('data-f="alle"', 'Alle Etagen', 'Alle'), ...ETAGEN.map((e) => k(`data-f="${e.id}"`, e.name, KURZ[e.id]))].join('')
      + k('data-x="haus"', '🏠 Haus', '🏠') + k('data-x="spreiz"', '↕ Auseinander', '↕') + k('data-x="dach"', '⛰ Dach', '⛰') + k('data-x="roentgen"', '🩻 Röntgen', '🩻')
      + k('data-x="draussen"', '🌳 Draußen', '🌳') + k('data-x="netz"', '📶 <span class="nz">Netz</span>', '📶') + k('data-x="zbscan"', '⬡ Zigbee scannen', '⬡ Scan')
      + k('data-x="heiz"', '🔥 Heizung', '🔥') + k('data-x="wasser"', '💧 Wasser', '💧') + k('data-x="reset"', '⟲ Ansicht', '⟲') + k('data-x="raeume"', '☰ Räume', '☰')
      + '<input class="suche" id="suche" type="search" placeholder="🔍 Wo ist …?" list="suchliste"><datalist id="suchliste"></datalist>'
      + schalter.map((s) => `<button data-s="${esc(s.entity)}">${esc(s.name || s.entity)}</button>`).join('');
    L.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.s) { if (this._h) this._h.callService('homeassistant', 'toggle', { entity_id: b.dataset.s }); return; }
      const x = b.dataset.x;
      if (b.dataset.f) { this._fokusWeg(true); this._ansichtSetzen({ filter: b.dataset.f, modus: b.dataset.f === 'alle' ? this._ansicht.modus : 'plan', spreiz: b.dataset.f === 'alle' ? this._ansicht.spreiz : 1 }); this._uebersicht(); return; }
      if (x === 'haus') { this._fokusWeg(true); this._ansichtSetzen({ modus: 'haus', filter: 'alle', spreiz: 1 }); this._uebersicht(); return; }
      if (x === 'spreiz') { this._fokusWeg(true); this._ansichtSetzen({ modus: 'plan', filter: 'alle', spreiz: 2.4 }); this._uebersicht(2.4); return; }
      if (x === 'dach') return this._ansichtSetzen({ dach: !this._ansicht.dach });
      if (x === 'roentgen') { this._roentgenWahl = !this._roentgenWahl; return this._ansichtSetzen({}); }
      if (x === 'draussen') return this._ansichtSetzen({ draussen: !this._ansicht.draussen });
      if (x === 'netz') { this._netzModus = MODI[(MODI.indexOf(this._netzModus) + 1) % MODI.length]; this._apWahl = null; return this._ansichtSetzen({ filter: 'alle', fokus: null }); }
      if (x === 'zbscan') return this._zigbeeScan();
      if (x === 'heiz') { this._heiz = !this._heiz; return this._ansichtSetzen({ filter: 'alle', fokus: null }); }
      if (x === 'wasser') { this._wasser = !this._wasser; return this._ansichtSetzen({ filter: 'alle', fokus: null }); }
      if (x === 'raeume') { this._auswahl = '__alle'; this._apWahl = null; this._update(); return; }
      if (x === 'reset') { this._fokusWeg(true); this._roentgenWahl = false; this._ansichtSetzen({ modus: 'haus', filter: 'alle', spreiz: 1, dach: true, draussen: true }); this._uebersicht(); }
    });
    const S = this.shadowRoot.getElementById('suche');
    S.addEventListener('change', () => this._suchen(S.value));
    S.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') this._suchen(S.value); ev.stopPropagation(); });
  }

  _knoepfe() {
    const R = this.shadowRoot, a = this._ansicht;
    R.querySelectorAll('.leiste button').forEach((b) => {
      const f = b.dataset.f, x = b.dataset.x;
      b.classList.toggle('an', (f && a.filter === f) || (x === 'haus' && a.modus === 'haus' && a.filter === 'alle') || (x === 'spreiz' && a.spreiz > 1.5)
        || (x === 'dach' && a.dach) || (x === 'roentgen' && a.roentgen) || (x === 'draussen' && a.draussen) || (x === 'netz' && this._netzModus !== 'aus')
        || (x === 'heiz' && this._heiz) || (x === 'wasser' && this._wasser));
      if (x === 'zbscan') b.style.display = this._netzModus === 'zigbee' || this._netzModus === 'alle' ? '' : 'none';
    });
    const nz = R.querySelector('.nz'); if (nz) nz.textContent = NETZ_TEXT[this._netzModus];
    const L = R.getElementById('legende');
    const teile = ['<span><i style="background:#ffc070"></i>Licht an</span><span><i style="background:#6cd4ff"></i>Bewegung / Person</span><span><i style="background:#ff5a4a"></i>offen</span>'];
    if (this._netzModus !== 'aus') teile.push('<span><i style="background:#4cd97b"></i>Empfang gut</span><span><i style="background:#ffc84a"></i>mittel</span><span><i style="background:#ff5a4a"></i>schwach</span><span><i class="strich"></i>blass = Verbindung geschätzt</span>');
    if (this._wasser) teile.push('<span><i style="background:#3aa0ff"></i>Kaltwasser</span><span><i style="background:#ff6a3a"></i>Warmwasser</span><span><i style="background:#45d0c0"></i>Garten</span>');
    if (this._heiz) teile.push('<span><i style="background:#ff4a2a"></i>Heizkörper heizt</span>');
    teile.push('<span class="blass">Lage geschätzt bis zu den Scans</span>');
    L.innerHTML = teile.join('');
  }

  /** Kamera auf das ganze Haus. */
  _uebersicht(spreiz = 1) {
    const w = this._welt, a = this._ansicht;
    const hoch = a.filter === 'alle' ? (spreiz > 1.5 ? 1.1 * H * spreiz : 2.5) : 0.5;
    const hochkant = Math.max(1, Math.sqrt(1.3 / (w.kamera.aspect || 1.5))); // schmaler Bildschirm (Handy): weiter weg
    w.fliegen(new THREE.Vector3(0, hoch, 2), (spreiz > 1.5 ? 64 : a.filter === 'alle' ? 50 : 34) * hochkant);
  }

  _fokusSetzen(r) {
    if (this._einzel || !r) return;
    this._fokus = r.area;
    this._ansichtSetzen({ fokus: r.area, filter: 'alle' });
    const m = this._haus.raumMitte(r.area);
    if (m) {
      const w = this._welt, d = w.kamera.position.clone().sub(w.steuerung.target);
      w.fliegen(m, Math.max(8, Math.max(r.w, r.h) * 2.2), { winkel: { polar: 0.8, azimut: Math.atan2(d.x, d.z) } });
    }
  }
  _fokusWeg(still) {
    if (!this._fokus) return;
    this._fokus = null; this._ansicht.fokus = null;
    if (!still) { this._ansichtSetzen({ fokus: null }); this._uebersicht(this._ansicht.spreiz); }
  }

  _suchen(text) {
    const t = (text || '').trim().toLowerCase(); if (!t) return;
    const r = this._raeume.find((x) => this._areaName(x.area).toLowerCase().includes(t));
    if (r) { this._auswahl = r.area; this._fokusSetzen(r); this._update(); return; }
    const k = this._knoten.find((x) => (x.name || '').toLowerCase().includes(t));
    if (k) {
      if (this._netzModus === 'aus') { this._netzModus = k.art === 'zigbee' ? 'zigbee' : 'alle'; this._ansichtSetzen({}); }
      if (k.p) { this._welt.fliegen(k.p.clone(), 8); k.blink = performance.now() + 2500; this._tipp(`${k.name} · ${this._areaName(k.area)}`); }
    }
  }

  async _zigbeeScan() {
    if (this._zbLaeuft) return;
    this._zbLaeuft = true; this._meldung('⬡ Zigbee-Netz wird gescannt … (bis zu einer Minute)');
    try {
      const karte = await zigbeeKarteHolen(this._h, this._c.zigbee_basis || 'zigbee2mqtt');
      this._zbKarte = karte;
      try { localStorage.setItem(ZB_SPEICHER, JSON.stringify(karte)); } catch (e) { /* kein Speicher */ }
      const n = zigbeeAnwenden(this._netz.knoten, karte);
      this._netz.aufbauen();
      this._meldung(`⬡ Zigbee-Karte: ${karte.links.length} Verbindungen, ${n} Geräte zugeordnet`, 6000);
    } catch (e) {
      this._meldung(`⬡ Zigbee-Scan fehlgeschlagen: ${e.message || e}`, 9000);
    }
    this._zbLaeuft = false;
  }

  _meldung(text, ms) {
    const el = this.shadowRoot.getElementById('tipp');
    el.textContent = text; el.classList.add('zeigen', 'meldung');
    clearTimeout(this._meldT); if (ms) this._meldT = setTimeout(() => el.classList.remove('zeigen', 'meldung'), ms);
  }
  _tipp(text, ev) {
    const el = this.shadowRoot.getElementById('tipp'); if (el.classList.contains('meldung')) return;
    if (!text) { el.classList.remove('zeigen'); return; }
    el.textContent = text; el.classList.add('zeigen');
    if (ev) { const kr = this.shadowRoot.querySelector('ha-card').getBoundingClientRect(); el.style.left = `${ev.clientX - kr.left + 14}px`; el.style.top = `${ev.clientY - kr.top + 14}px`; }
  }

  _eingaben(B) {
    const w = this._welt, ziel = w.css.domElement;
    ziel.addEventListener('click', (ev) => {
      if (w.bewegt) return;
      const o = w.treffer(ev), p = o && o.userData.pick;
      if (!p) { this._auswahl = null; this._apWahl = null; if (this._fokus) this._fokusWeg(); this._update(); return; }
      if (p.art === 'raum' || p.art === 'element' || p.art === 'anlage') {
        const area = p.area || (p.c && p.c.raum) || HEIZUNG.raum;
        if (p.art === 'element' && p.c.licht && this._h) { this._h.callService('homeassistant', 'toggle', { entity_id: p.c.licht }); return; }
        if (this._einzel) { this._auswahl = this._auswahl ? null : area; this._update(); return; }
        this._auswahl = area; this._apWahl = null;
        const r = this._raeume.find((x) => x.area === area);
        if (r && !this._handy() && this._fokus !== area) this._fokusSetzen(r);
        this._update(); return;
      }
      if (p.art === 'licht' && this._h) { this._h.callService('homeassistant', 'toggle', { entity_id: p.eid }); return; }
      if (p.art === 'netz') {
        const k = p.k;
        if (['ap', 'koord', 'fritz'].includes(k.art)) { this._apWahl = this._apWahl === k ? null : k; this._auswahl = null; this._update(); return; }
        this._mehr(k.ziel); return;
      }
      if (p.eid) this._mehr(p.eid);
    });
    ziel.addEventListener('pointermove', (ev) => {
      if (ev.buttons || ev.pointerType !== 'mouse') return;
      const o = w.treffer(ev), p = o && o.userData.pick;
      ziel.style.cursor = p ? 'pointer' : '';
      this._tipp(p ? this._tippText(p) : '', ev);
    });
    ziel.addEventListener('pointerleave', () => this._tipp(''));
    const LC = this.shadowRoot.getElementById('lcars');
    LC.addEventListener('pointerdown', () => { this._lcHalt = Date.now() + 1500; });
    LC.addEventListener('click', (ev) => { ev.stopPropagation(); this._lcAktion(ev); });
    LC.addEventListener('change', (ev) => { ev.stopPropagation(); this._lcAktion(ev); });
    LC.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); this._wisch = ev.target.closest('input') ? null : { x: ev.clientX, y: ev.clientY, t: Date.now() }; });
    LC.addEventListener('pointerup', (ev) => {
      const wi = this._wisch; this._wisch = null; if (!wi || !this._auswahl || this._auswahl === '__alle') return;
      const dx = ev.clientX - wi.x, dy = ev.clientY - wi.y;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && Date.now() - wi.t < 700) { this._lcBlaettern(dx < 0 ? 1 : -1); this._wischT = Date.now(); }
    });
    this.shadowRoot.getElementById('info').addEventListener('click', (ev) => {
      if (ev.target.closest('.zu')) { this._auswahl = null; this._apWahl = null; this._update(); return; }
      const mi = ev.target.closest('[data-more]'); if (mi) this._mehr(mi.dataset.more);
    });
  }

  _tippText(p) {
    const h = this._h;
    if (p.art === 'raum') return this._areaName(p.area);
    if (p.art === 'element') { const z = elZustand(h, p.c); return `${p.c.name || p.c.typ}: ${z.text.join(' · ') || '–'}`; }
    if (p.art === 'licht') { const s = h.states[p.eid]; return `${p.name}: ${s ? (s.state === 'on' ? 'an' : s.state === 'off' ? 'aus' : s.state) : '?'} (antippen = schalten)`; }
    if (p.art === 'netz') {
      const k = p.k, q = guete(h, k, k.zbLqi);
      const ueber = (k.hops || []).map((x) => x.name).join(' → ');
      return `${k.name}${k.aus ? ' – OFFLINE' : ''}${q != null ? ` · Empfang ${gueteText(q)}` : ''}${ueber ? ` · über ${ueber}${k.geschaetzt ? ' (geschätzt)' : ''}` : ''}`;
    }
    if (p.art === 'heiz') { const s = h.states[p.eid]; return `Heizkörper ${this._areaName(p.k.area)}${s ? ` · ${s.attributes.current_temperature ?? '–'} → ${s.attributes.temperature ?? '–'} °C${p.k.heizt ? ' · heizt' : ''}` : ''}`; }
    if (p.art === 'wasser') return p.name || 'Wasser';
    if (p.art === 'anlage') return 'Heizungsanlage';
    return '';
  }

  _update() {
    if (!this._built || !this._h || !this._ix) return;
    const u0 = performance.now();
    try { this._updateInnen(); } finally { this._updMs = (this._updMs || 0) * 0.7 + (performance.now() - u0) * 0.3; }
  }

  _updateInnen() {
    const h = this._h, R = this.shadowRoot, w = this._welt, haus = this._haus;
    const sonne = h.states['sun.sun'];
    if (sonne) {
      const wetter = h.states['weather.birkenweg_3_home'];
      const wolkig = wetter && wetter.attributes.cloud_coverage != null ? wetter.attributes.cloud_coverage / 100 : 0;
      w.sonnenstand(sonne.attributes.azimuth || 180, sonne.attributes.elevation != null ? sonne.attributes.elevation : 30, wolkig);
    }
    const nacht = !!w.nacht;
    R.querySelector('ha-card').classList.toggle('nacht', nacht);
    const { proRaum, unterwegs } = personenOrte(h, this._ix, this._personen, this._roboter, ROBO_RAUM);
    this._cache = {};
    const alarm = [], nass = [], lichtListe = [];
    for (const r of this._raeume) {
      const a = r.area, d = raumDaten(h, this._ix, this._raeume, a); this._cache[a] = d;
      haus.raumZustand(a, d, { gewaehlt: this._auswahl === a, belegt: !!proRaum[a], nacht });
      if (d.alarm) alarm.push(this._areaName(a));
      if (d.leck) nass.push(this._areaName(a));
      if (d.an > 0 && !r.draussen) lichtListe.push({ r, n: d.an });
      const rd = haus.raum[a];
      const pers = (proRaum[a] || []).map((p) => `<span class="pers" title="${esc(p.name)}">${p.emoji || '👤'}<small>${esc(p.name)}</small></span>`).join('');
      const fk = d.feuchte != null ? `<span class="f-${d.schimmel}">💧${Math.round(d.feuchte)}%${d.lueften === 'ja' ? ' 💨' : ''}</span>` : '';
      const info = [d.temp != null ? `${d.temp.toFixed(1).replace('.', ',')}°` : '', fk, d.heizt ? '🔥' : '', d.an ? `💡${d.an}` : '', d.offen.length ? '<span class="rot">▲ offen</span>' : ''].filter(Boolean).join(' ');
      const html = `${pers ? `<div>${pers}</div>` : ''}<div class="rname">${esc(this._areaName(a))}</div>${info ? `<div class="rinfo">${info}</div>` : ''}`;
      const box = rd.schild.element.firstChild;
      if (box.__h !== html) { box.innerHTML = html; box.__h = html; }
      const wichtig = !!pers || d.alarm || d.leck || d.offen.length > 0 || this._auswahl === a || this._fokus === a;
      // Haus-Ansicht mit Dach: nur wichtige Schilder (Personen, Alarm, offen), sonst alle (Überlappungen blendet _nachZeichnen aus)
      const verdeckt = haus._o.modus === 'haus' && haus._o.filter === 'alle' && haus._o.dach && !haus._o.roentgen && !haus._o.fokus && !r.draussen;
      rd.schild.element.classList.toggle('stumm', verdeckt && !wichtig);
      rd.schild.userData.prio = (this._fokus === a ? 100 : 0) + (pers ? 50 : 0) + (d.alarm || d.leck ? 80 : 0) + (d.offen.length ? 20 : 0) + (d.an ? 10 : 0) + r.w * r.h / 10 + (r.draussen ? -5 : 0);
    }
    // Punktlichter für die hellsten Räume der sichtbaren Etagen
    const a = this._ansicht;
    const sichtbar = lichtListe.filter(({ r }) => (a.filter === 'alle' || a.filter === r.etage) && !(a.fokus && ebene(r) > ebene(this._raeume.find((x) => x.area === a.fokus)) + 0.01));
    w.lichter(sichtbar.slice(0, w.lampen.length).map(({ r }) => {
      const rd = haus.raum[r.area], wh = a.modus === 'haus' && a.filter === 'alle' ? rd.f * H : 1.2;
      const lz = a.filter === 'alle' ? ebene(r) : 0;
      return { pos: w.p(r.x + r.w / 2, r.y + r.h / 2, lz, Math.max(0.8, wh - 0.4)), staerke: nacht ? 6 : 2.5 };
    }));
    for (const e of haus.els) {
      const z = elZustand(h, e.c); e.z = z;
      const rdat = this._cache[e.c.raum];
      haus.elementZustand(e, z, { leuchtet: !!rdat && rdat.an > 0, nacht });
    }
    haus.aussenZustand(h, nacht);
    haus.anlageZustand(istAn(h, HEIZUNG.brenner), wert(h, HEIZUNG.speicher));
    // Ebenen
    const zeilen = [];
    if (this._netz && this._netz.sichtbar) {
      this._netz.zustand(h);
      const kb = (v) => (v == null ? '–' : v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} MB/s` : `${Math.round(v)} kB/s`);
      const kn = this._netz.knoten.filter((k) => this._netz.zeigt(k) && !['ap', 'fest', 'koord', 'fritz'].includes(k.art));
      const n = (art) => kn.filter((k) => k.art === art).length;
      const off = kn.filter((k) => k.aus), schwach = kn.filter((k) => k.q != null && k.q < 0.33);
      zeilen.push(`📶 WLAN ${n('shelly') + n('wlan')} · Zigbee ${n('zigbee')} · DECT ${n('dect')} · ${this._netz.knoten.filter((k) => k.art === 'ap').length} Access Points`);
      if (this._netzModus !== 'zigbee') zeilen.push(`🌐 ↓ ${kb(wert(h, NETZ.runter))}  ↑ ${kb(wert(h, NETZ.hoch))}`);
      if (this._netzModus !== 'wlan') zeilen.push(this._zbKarte ? `⬡ Zigbee-Karte vom ${new Date(this._zbKarte.zeit).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : '⬡ Zigbee-Wege geschätzt · „Zigbee scannen“ für echte Wege');
      if (schwach.length) zeilen.push(`📉 schwacher Empfang: ${schwach.map((k) => k.name).slice(0, 3).join(', ')}${schwach.length > 3 ? ` +${schwach.length - 3}` : ''}`);
      if (off.length) zeilen.push(`⚠ offline: ${off.map((k) => k.name).slice(0, 3).join(', ')}${off.length > 3 ? ` +${off.length - 3}` : ''}`);
    }
    if (this._heizEb && this._heizEb.sichtbar) zeilen.push(this._heizEb.zustand(h));
    if (this._wasserEb) {
      const t = this._wasserEb.zustand(h, nass);
      if (this._wasserEb.sichtbar) zeilen.push(t);
    }
    const ri = R.getElementById('netzinfo'), rtxt = zeilen.join('\n');
    if (ri.textContent !== rtxt) ri.textContent = rtxt;
    const ab = R.getElementById('alarmbanner');
    const abt = alarm.length ? `🚨 RAUCHALARM: ${alarm.join(', ')}` : this._wasserEb ? this._wasserEb.leckText(nass) : '';
    if (ab.textContent !== abt) { ab.textContent = abt; ab.classList.toggle('an', !!abt); }
    this._knoepfe();
    const uw = R.getElementById('unterwegs');
    const uwText = unterwegs.length ? `Unterwegs: ${unterwegs.map((p) => `${p.emoji || ''} ${esc(p.name)}`).join(' · ')}` : '';
    if (uw.__h !== uwText) { uw.innerHTML = uwText; uw.__h = uwText; }
    this._suchliste();
    w.wecken(300);
    // Infofenster: Access Point / Koordinator / FRITZ!Box mit allen Geräten, die darüber sprechen
    const I = R.getElementById('info');
    if (this._apWahl && this._netz && this._netz.sichtbar) {
      const ap = this._apWahl, dran = this._netz.knoten.filter((k) => k !== ap && k.hops && k.hops.includes(ap));
      const zeile = (k) => { const q = guete(h, k, k.zbLqi); return `<div class="zeile${k.ziel ? ' klick' : ''}"${k.ziel ? ` data-more="${esc(k.ziel)}"` : ''}><span>${esc(k.name)}</span><span>${k.aus ? '<span style="color:#ff6b5a">offline</span>' : `${esc(this._areaName(k.area))}${q != null ? ` · <span class="q q${q >= 0.66 ? 3 : q >= 0.33 ? 2 : 1}">${gueteText(q)}</span>` : ''}`}</span></div>`; };
      const art = ap.art === 'koord' ? 'ZIGBEE' + (this._zbKarte ? ' (ECHT, GESCANNT)' : ' (GESCHÄTZT)') : ap.art === 'fritz' ? 'DECT · INTERNET LÄUFT HIER DURCH' : 'WLAN (ZUORDNUNG GESCHÄTZT NACH NÄHE)';
      const html = `<span class="zu">✕</span><h3>${ap.art === 'koord' ? '⬡ ' : ap.art === 'fritz' ? '📞 ' : '📶 '}${esc(ap.name)}</h3><div class="ueber">${dran.length} GERÄTE · ${art}</div>${dran.map(zeile).join('')}`
        + (ap.ziel ? '<div class="ueber">GERÄT</div><div class="zeile klick" data-more="' + esc(ap.ziel) + '"><span>Status / Details</span><span>›</span></div>' : '');
      if (I.__h !== html) { I.innerHTML = html; I.__h = html; }
      I.classList.add('zeigen'); this._lcarsZeigen(null); return;
    }
    I.classList.remove('zeigen');
    if (!this._auswahl) { this._lcarsZeigen(null); w.verschieben(0); return; }
    this._lcarsZeigen(this._auswahl, proRaum);
    const lc = R.getElementById('lcars');
    w.verschieben(!this._handy() && !this._einzel && !this._lcVoll ? Math.round((lc.getBoundingClientRect().width || 0) / 2) : 0);
  }

  _suchliste() {
    const dl = this.shadowRoot.getElementById('suchliste'); if (!dl || this._suchFertig) return;
    const namen = new Set([...this._raeume.map((r) => this._areaName(r.area)), ...(this._knoten || []).map((k) => k.name)]);
    dl.innerHTML = [...namen].sort().map((n) => `<option value="${esc(n)}">`).join('');
    this._suchFertig = this._knoten && this._knoten.length > 0;
  }

  _schritt(dt, jetzt) {
    let w = this._haus.schritt(dt, jetzt);
    for (const e of [this._netz, this._heizEb, this._wasserEb]) if (e && e.sichtbar && e.schritt(dt, jetzt)) w = true;
    return w;
  }

  /** Diagnose-Einblendung (Konfiguration diagnose: true): zeigt, was das Gerät wirklich macht. */
  _diagnose() {
    const el = this.shadowRoot.getElementById('diagnose'); if (!el) return;
    const w = this._welt, st = w.stat, cv = w.renderer.domElement, gl = w.renderer.getContext();
    let gpu = '';
    try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { /* egal */ }
    el.textContent = [
      `Haus 3D v${VERSION} · Stufe ${w.stufe}`,
      `${st.fps} Bilder/s · Auflösung ${w.pr.toFixed(2)}× (${cv.width}×${cv.height}) · Gerät ${window.devicePixelRatio}×`,
      `${st.calls} Zeichenaufrufe · ${st.dreiecke} Dreiecke`,
      `Zeichnen ${st.renderMs.toFixed(1)} ms · Schilder ${st.cssMs.toFixed(1)} ms · Daten ${(this._updMs || 0).toFixed(1)} ms`,
      `Modell ${this._haus.modell ? `geladen (${this._haus.modell.zeichenaufrufe} Teile)` : this._modellFehler ? `Fehler: ${this._modellFehler}` : this._c.modell ? 'lädt …' : 'keins (erzeugtes Haus)'}`,
      `Schatten ${w.renderer.shadowMap.enabled ? 'an' : 'aus'} · Lampen ${w.lampen.length} · ${gpu}`,
    ].join('\n');
  }

  /** Nach jedem Bild: Kompass drehen, überlappende Schilder ausblenden (das wichtigere bleibt). */
  _nachZeichnen(jetzt, interaktiv) {
    const nadel = this.shadowRoot.getElementById('nadel');
    const richtung = Math.round(-this._welt.blickrichtung());
    if (nadel && richtung !== this._richtung) { this._richtung = richtung; nadel.style.transform = `rotate(${richtung}deg)`; }
    // Entzerren misst die Schilder (teuer): bei Bewegung alle 160 ms, im Stand nur alle 1,5 s
    if (this._c.diagnose && jetzt - (this._diagT || 0) > 500) { this._diagT = jetzt; this._diagnose(); }
    if (jetzt - (this._entzT || 0) < (interaktiv ? 160 : 1500)) return;
    this._entzT = jetzt;
    const schilder = Object.values(this._haus.raum).map((rd) => rd.schild).filter((s) => !s.element.classList.contains('stumm') && s.element.style.display !== 'none');
    const boxen = schilder.map((s) => ({ s, r: s.element.getBoundingClientRect(), prio: s.userData.prio || 0 })).filter((b) => b.r.width > 0).sort((a, b) => b.prio - a.prio);
    // Feste Schilder (Wasserzähler) haben immer Vorrang
    const frei = [];
    const zs = this._wasserEb && this._wasserEb.sichtbar && this._wasserEb.zaehlerSchild;
    if (zs) { const r = zs.element.getBoundingClientRect(); if (r.width > 0) frei.push(r); }
    for (const b of boxen) {
      const ueber = frei.some((f) => !(b.r.right < f.left + 4 || b.r.left > f.right - 4 || b.r.bottom < f.top + 2 || b.r.top > f.bottom - 2));
      b.s.element.classList.toggle('verdeckt', ueber);
      if (!ueber) frei.push(b.r);
    }
  }
}

if (!customElements.get('haus3d-gl-card')) customElements.define('haus3d-gl-card', Haus3dGlCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'haus3d-gl-card', name: 'Haus 3D (three.js)', description: 'Echtes 3D-Haus mit Licht und Schatten, Etagen, Fenstern, Personen, Netz (WLAN/Zigbee), Heizung und Wasser', preview: false });
console.info(`%c HAUS 3D %c v${VERSION} (three.js) `, 'background:#c9a55c;color:#000;font-weight:700', 'background:#222;color:#fff');
