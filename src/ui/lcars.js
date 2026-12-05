// Raumsteuerung im LCARS- bzw. Borg-Stil (übernommen aus v31): Übersicht aller Räume, je Raum Licht, Klima, Rollläden,
// Geräte, Zugang (Tor/Schloss mit Sicherheitsabfrage). Die 3D-Karte erbt diese Klasse.
import { ETAGEN, VERTEILER, SPERRE, KRITISCH } from '../data/haus.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class LcarsBasis extends HTMLElement {
    _lcarsZeigen(a, proRaum) {
      const R = this.shadowRoot, LC = R.getElementById('lcars'), karte = R.querySelector('ha-card');
      if (!a) { LC.classList.remove('zeigen'); karte.classList.remove('lcarsan'); LC.__h = ''; return; }
      if (this._lcHalt && Date.now() < this._lcHalt && LC.classList.contains('zeigen') && LC.__a === a) {   // Finger liegt noch drauf: nicht neu zeichnen
        clearTimeout(this._lcT); this._lcT = setTimeout(() => this._update(), this._lcHalt - Date.now() + 50); return;
      }
      const html = this._lcarsHtml(a, proRaum || {});
      if (LC.__h !== html) { const st = LC.querySelector('.lc-inhalt'); const sc = st && LC.__a === a ? st.scrollTop : 0; LC.innerHTML = html; LC.__h = html; LC.__a = a; const n = LC.querySelector('.lc-inhalt'); if (n) n.scrollTop = sc; }
      LC.classList.add('zeigen'); LC.classList.toggle('voll', !!this._lcVoll); LC.classList.toggle('borg', this._stil() === 'borg'); karte.classList.add('lcarsan');
    }
    // Übersicht aller Räume (☰): antippen = Raum öffnen; oben Schnellzugriff Tor/Schlösser
    _lcarsUebersicht(proRaum) {
      proRaum = proRaum || {};
      const h = this._h, st = (e) => h.states[e];
      const basis = this._raumListe();
      const liste = [...basis];
      for (const a of Object.keys(proRaum)) if (!liste.includes(a) && this._raeume.some((r) => r.area === a)) liste.push(a);
      const arm = (k) => this._arm && this._arm.k === k && Date.now() < this._arm.t;
      let zug = '';
      for (const e of (this._els || []).filter((x) => x.c.typ === 'tor' && x.c.schalter)) {
        const k = st(e.c.kontakt), auf = k && k.state === 'on', key = `tor:${e.c.schalter}`;
        zug += `<button class="lc-taste ${auf ? 'an' : 'neutral'}${arm(key) ? ' scharf' : ''}" style="--c:${auf ? 'var(--r)' : 'var(--o)'}" data-act="tor" data-eid="${esc(e.c.schalter)}">${arm(key) ? 'NOCHMAL = TOR' : esc(e.c.name)}<small>${arm(key) ? 'SICHERHEITSABFRAGE' : auf ? 'OFFEN · SCHLIESSEN' : 'ZU · ÖFFNEN'}</small></button>`;
      }
      for (const eid of Object.keys(h.states).filter((x) => x.startsWith('lock.'))) {
        const s = st(eid), zu = s.state === 'locked', key = `unlock:${eid}`;
        if (!['locked', 'unlocked', 'locking', 'unlocking', 'open', 'jammed'].includes(s.state)) continue;
        zug += `<button class="lc-taste ${zu ? 'neutral' : 'an'}${arm(key) ? ' scharf' : ''}" style="--c:${zu ? 'var(--b)' : 'var(--r)'}" data-act="${zu ? 'oeffnen' : 'lock'}" data-eid="${esc(eid)}">${arm(key) ? 'NOCHMAL = ÖFFNEN' : esc(s.attributes.friendly_name || eid)}<small>${arm(key) ? 'SICHERHEITSABFRAGE' : zu ? '🔒 ZU · ÖFFNEN' : '🔓 OFFEN · ZUSCHLIESSEN'}</small></button>`;
      }
      const reihe = ETAGEN.map((e) => [e.id, e.name]);
      const leuteVon = (a) => (proRaum[a] || []).map((p) => `${p.emoji || '👤'} ${esc(p.name)}`).join('  ');
      const kachel = (a) => {
        const d = this._cache[a] || this._raumDaten(a), info = [];
        if (d.temp != null) info.push(`${d.temp.toFixed(1).replace('.', ',')}°`);
        if (d.an) info.push(`💡${d.an}`);
        if (d.offen.length) info.push('OFFEN');
        if (d.heizt) info.push('HEIZT');
        const leute = leuteVon(a), belegt = !!leute;
        return `<button class="lc-taste ${belegt || d.an || d.offen.length ? 'an' : 'neutral'}" style="--c:${belegt ? 'var(--h)' : d.offen.length ? 'var(--r)' : d.an ? 'var(--o)' : 'var(--l)'}" data-act="raum" data-val="${esc(a)}">${belegt ? `<b class="lc-leute">${leute}</b>` : ''}${esc(this._areaName(a))}<small>${info.join(' · ') || '—'}</small></button>`;
      };
      const daheim = new Set();
      for (const ps of Object.values(proRaum)) for (const p of ps) if (p.name) daheim.add(p.name);
      const unterwegs = (this._personen || []).filter((p) => !daheim.has(p.name) && p.person && h.states[p.person] && h.states[p.person].state !== 'home').map((p) => `${p.emoji || '👤'} ${esc(p.name)}`);
      let html = zug ? `<div class="lc-sek" style="color:var(--r)">SCHNELLZUGRIFF</div><div class="lc-raster">${zug}</div>` : '';
      if (unterwegs.length) html += `<div class="lc-sek" style="color:var(--b)">UNTERWEGS</div><div class="lc-chips">${unterwegs.map((t) => `<span class="lc-chip">${t}</span>`).join('')}</div>`;
      for (const [id, name] of reihe) {
        const rs = liste.filter((a) => (this._raeume.find((r) => r.area === a) || {}).etage === id);
        if (rs.length) html += `<div class="lc-sek" style="color:var(--l)">${esc(name.toUpperCase())}</div><div class="lc-raster">${rs.map(kachel).join('')}</div>`;
      }
      return `<div class="lc-ecke"></div><div class="lc-kopf"><div class="lc-balken" style="width:28px;background:var(--o)"></div><div class="lc-titel">RÄUME</div>`
        + `<button class="lc-knopf" data-act="stil">${this._stil() === 'borg' ? 'LCARS' : 'BORG'}</button>${this._einzel || this._handy() ? '' : `<button class="lc-knopf" data-act="voll">${this._lcVoll ? '3D' : 'GROSS'}</button>`}<button class="lc-knopf zu" data-act="zu">✕</button></div>`
        + `<div class="lc-seite"><span style="background:var(--r)">ZUGANG</span><span style="background:var(--l)">${liste.length} RÄUME</span></div><div class="lc-inhalt">${html}</div>`;
    }
    _lcarsHtml(a, proRaum) {
      if (a === '__alle') return this._lcarsUebersicht(proRaum);
      const h = this._h, st = (e) => h.states[e], d = this._cache[a] || this._raumDaten(a);
      const ids = new Set((this._idx && this._idx[a]) || []);
      const els = (this._els || []).filter((e) => e.c.raum === a);
      for (const e of els) for (const k of ['cover', 'rollladen', 'klima', 'schloss']) if (e.c[k]) ids.add(e.c[k]);
      const nm = (e) => { const s = st(e); let n = (s && s.attributes.friendly_name) || e; const raumN = this._areaName(a); if (n.toLowerCase().startsWith(raumN.toLowerCase() + ' ') && n.length > raumN.length + 2) n = n.slice(raumN.length + 1); return esc(n); };
      const arm = (k) => this._arm && this._arm.k === k && Date.now() < this._arm.t;
      const taste = (o) => `<button class="lc-taste ${o.kl || ''}${o.scharf ? ' scharf' : ''}" style="--c:${o.c || 'var(--o)'}" data-act="${o.act}" data-eid="${esc(o.eid || '')}"${o.svc ? ` data-svc="${o.svc}"` : ''}${o.val != null ? ` data-val="${o.val}"` : ''}>${o.text}${o.sub ? `<small>${o.sub}</small>` : ''}</button>`;
      const sek = [];
      const abschnitt = (titel, farbe, inhalt) => { if (inhalt) sek.push({ titel, farbe, html: `<div class="lc-sek" id="lc-${sek.length}" style="color:${farbe}">${titel}</div>${inhalt}` }); };
      // Schnell: mehrere Lichter / Rollläden mit einem Tipp
      const gruppe = (val, liste, text, farbe, kl) => `<button class="lc-taste ${kl || ''}" style="--c:${farbe}" data-act="gruppe" data-val="${val}" data-ids="${esc(liste.join(','))}">${text}</button>`;
      const lAll = [...ids].filter((x) => x.startsWith('light.') && !SPERRE.test(x)), lAn = lAll.filter((x) => st(x) && st(x).state === 'on');
      const cAll = [...ids].filter((x) => x.startsWith('cover.') && !/dachfenster/.test(x));
      let schnell = '';
      if (lAll.length > 1) schnell += lAn.length ? gruppe('light.turn_off', lAn, `ALLE LICHTER AUS<small>${lAn.length} AN</small>`, 'var(--o)', 'an') : gruppe('light.turn_on', lAll, 'ALLE LICHTER AN<small>ALLE AUS</small>', 'var(--o)');
      if (cAll.length > 1) schnell += gruppe('cover.open_cover', cAll, 'ALLE ROLLLÄDEN ▲', 'var(--l)', 'neutral') + gruppe('cover.close_cover', cAll, 'ALLE ROLLLÄDEN ▼', 'var(--b)', 'neutral');
      if (schnell) abschnitt('SCHNELL', 'var(--g)', `<div class="lc-raster">${schnell}</div>`);
      // Zugang: Tor, Schloss, Türen/Fenster
      let zug = '';
      for (const e of els.filter((x) => x.c.typ === 'tor' && x.c.schalter)) {
        const k = st(e.c.kontakt), auf = k && k.state === 'on', key = `tor:${e.c.schalter}`;
        zug += `<div class="lc-kachel breit">${taste({ act: 'tor', eid: e.c.schalter, kl: auf ? 'an' : 'neutral', c: auf ? 'var(--r)' : 'var(--o)', text: arm(key) ? 'NOCHMAL TIPPEN = TOR BEWEGEN' : `${esc(e.c.name)} · ${auf ? 'OFFEN' : k ? 'GESCHLOSSEN' : '?'}`, sub: arm(key) ? 'SICHERHEITSABFRAGE' : (auf ? 'ANTIPPEN = SCHLIESSEN' : 'ANTIPPEN = ÖFFNEN'), scharf: arm(key) })}</div>`;
      }
      for (const eid of [...ids].filter((x) => x.startsWith('lock.'))) {
        const s = st(eid); if (!s) continue; const zu = s.state === 'locked', key = `unlock:${eid}`;
        zug += `<div class="lc-kachel">${taste({ act: zu ? 'oeffnen' : 'lock', eid, kl: zu ? 'neutral' : 'an', c: zu ? 'var(--b)' : 'var(--r)', text: arm(key) ? 'NOCHMAL = ÖFFNEN' : `${nm(eid)}`, sub: arm(key) ? 'SICHERHEITSABFRAGE' : (zu ? '🔒 ABGESCHLOSSEN' : s.state === 'unlocked' ? '🔓 OFFEN · TIPPEN = ZU' : s.state), scharf: arm(key) })}</div>`;
      }
      const kontakte = els.filter((x) => x.c.kontakt && x.c.typ !== 'tor').map((x) => `<div class="lc-zeile" data-act="more" data-eid="${esc(x.c.kontakt)}"><span>${esc(x.c.name)}</span><span${x.z && x.z.offen ? ' class="rot"' : ''}>${x.z && x.z.offen ? 'OFFEN' : x.z && x.z.unklar ? '?' : 'ZU'}</span></div>`).join('');
      abschnitt('ZUGANG', 'var(--r)', (zug ? `<div class="lc-raster">${zug}</div>` : '') + kontakte);
      // Licht
      const lichter = [...ids].filter((x) => x.startsWith('light.') && !SPERRE.test(x)).sort();
      abschnitt('BELEUCHTUNG', 'var(--o)', lichter.length ? `<div class="lc-raster">${lichter.map((eid) => {
        const s = st(eid); if (!s) return ''; const an = s.state === 'on', dimm = (s.attributes.supported_color_modes || []).some((m) => m !== 'onoff');
        const pr = an && s.attributes.brightness != null ? Math.round(s.attributes.brightness / 2.55) : null;
        return `<div class="lc-kachel">${taste({ act: 'toggle', eid, kl: an ? 'an' : '', c: 'var(--o)', text: nm(eid), sub: an ? `AN${pr != null ? ' · ' + pr + ' %' : ''}` : s.state === 'unavailable' ? 'NICHT ERREICHBAR' : 'AUS' })}${dimm ? `<input type="range" class="lc-regler" min="1" max="100" value="${pr || 0}" data-act="hell" data-eid="${esc(eid)}">` : ''}</div>`;
      }).join('')}</div>` : '');
      // Klima / Heizung
      const klimas = [...ids].filter((x) => x.startsWith('climate.') && !/^climate\.heizkorper_/.test(x));
      const MODUS = { off: 'AUS', heat: 'HEIZEN', cool: 'KÜHLEN', heat_cool: 'AUTO', auto: 'AUTO', dry: 'TROCKNEN', fan_only: 'LÜFTER' };
      abschnitt('KLIMA · HEIZUNG', 'var(--h)', klimas.length ? `<div class="lc-raster">${klimas.map((eid) => {
        const s = st(eid); if (!s) return ''; const at = s.attributes, ziel = at.temperature;
        const modi = (at.hvac_modes || []).filter((m) => MODUS[m]).slice(0, 5);
        return `<div class="lc-kachel breit"><div class="lc-name" data-act="more" data-eid="${esc(eid)}"><span>${nm(eid)}</span><small>IST ${at.current_temperature != null ? String(at.current_temperature).replace('.', ',') + '°' : '–'}${at.hvac_action ? ' · ' + ({ heating: 'HEIZT', cooling: 'KÜHLT', idle: 'RUHT', off: 'AUS', drying: 'TROCKNET', fan: 'LÜFTET' }[at.hvac_action] || at.hvac_action) : ''}</small></div>`
          + (ziel != null ? `<div class="lc-temp">${taste({ act: 'temp', eid, val: -0.5, text: '−', c: 'var(--b)' })}<b>${Number(ziel).toFixed(1).replace('.', ',')}°</b>${taste({ act: 'temp', eid, val: 0.5, text: '+', c: 'var(--o)' })}</div>` : '')
          + (modi.length > 1 ? `<div class="lc-reihe">${modi.map((m) => taste({ act: 'modus', eid, val: m, text: MODUS[m], kl: s.state === m ? '' : 'aus', c: m === 'off' ? 'var(--r)' : m === 'cool' ? 'var(--h)' : m === 'heat' ? 'var(--o)' : 'var(--l)' })).join('')}</div>` : '')
          + `</div>`;
      }).join('')}</div>` : '');
      // Rollläden / Fenster mit Antrieb
      const covers = [...ids].filter((x) => x.startsWith('cover.'));
      abschnitt('BESCHATTUNG · FENSTER', 'var(--l)', covers.length ? `<div class="lc-raster">${covers.map((eid) => {
        const s = st(eid); if (!s) return ''; const pos = s.attributes.current_position;
        return `<div class="lc-kachel breit"><div class="lc-name" data-act="more" data-eid="${esc(eid)}"><span>${nm(eid)}</span><small>${pos != null ? (pos >= 100 ? 'OFFEN' : pos <= 0 ? 'ZU' : pos + ' %') : s.state.toUpperCase()}</small></div>`
          + `<div class="lc-reihe">${taste({ act: 'cover', eid, svc: 'open_cover', text: '▲ AUF', c: 'var(--l)' })}${taste({ act: 'cover', eid, svc: 'stop_cover', text: '■ STOP', c: 'var(--p)' })}${taste({ act: 'cover', eid, svc: 'close_cover', text: '▼ ZU', c: 'var(--b)' })}</div>`
          + (pos != null ? `<input type="range" class="lc-regler" min="0" max="100" value="${pos}" data-act="pos" data-eid="${esc(eid)}">` : '') + `</div>`;
      }).join('')}</div>` : '');
      // Geräte: Schalter, Lüfter, Medien
      const geraete = [...ids].filter((x) => /^(switch|fan|input_boolean|media_player)\./.test(x) && !SPERRE.test(x) && !els.some((e) => e.c.schalter === x)).sort();
      abschnitt('GERÄTE', 'var(--p)', geraete.length ? `<div class="lc-raster">${geraete.map((eid) => {
        const s = st(eid); if (!s) return ''; const dom = eid.split('.')[0];
        if (dom === 'media_player') { const spielt = s.state === 'playing'; return `<div class="lc-kachel">${taste({ act: 'medien', eid, kl: spielt || s.state === 'on' ? 'an' : '', c: 'var(--b)', text: nm(eid), sub: ({ playing: '▶ SPIELT', paused: '❚❚ PAUSE', idle: 'BEREIT', off: 'AUS', on: 'AN', standby: 'STANDBY' }[s.state] || s.state).toUpperCase() })}</div>`; }
        const an = s.state === 'on', key = `aus:${eid}`;
        return `<div class="lc-kachel">${taste({ act: 'schalten', eid, kl: an ? 'an' : '', c: 'var(--p)', text: arm(key) ? 'NOCHMAL = AUS' : nm(eid), sub: arm(key) ? 'WIRKLICH AUSSCHALTEN?' : an ? 'AN' : s.state === 'unavailable' ? 'NICHT ERREICHBAR' : 'AUS', scharf: arm(key) })}</div>`;
      }).join('')}</div>` : '');
      // Verteiler im Raum
      abschnitt('VERTEILER', 'var(--g)', VERTEILER.filter((v) => v.raum === a).map((v) => `<div class="lc-zeile" style="cursor:default"><span>⚡ ${esc(v.name)}</span><span>${v.vorlaeufig ? 'LAGE VORLÄUFIG' : ''}</span></div>`
        + (this._knoten || []).filter((k) => k.vt === v && k.ziel).map((k) => { const s = st(k.ziel); return `<div class="lc-zeile" data-act="more" data-eid="${esc(k.ziel)}"><span>${esc(k.name.replace(/ \(.*\)$/, ''))}</span><span${k.aus ? ' class="rot"' : ''}>${k.aus ? 'OFFLINE' : s ? esc(s.state + (s.attributes.unit_of_measurement ? ' ' + s.attributes.unit_of_measurement : '')) : ''}</span></div>`; }).join('')).join(''));
      // Kopf-Chips
      const chips = [];
      for (const p of proRaum[a] || []) chips.push(`<span class="lc-chip">${p.emoji || '👤'} ${esc(p.name)}</span>`);
      if (d.temp != null) chips.push(`<span class="lc-chip">${d.temp.toFixed(1).replace('.', ',')} °C</span>`);
      if (d.feuchte != null) chips.push(`<span class="lc-chip${d.schimmel === 'hoch' ? ' rot' : d.schimmel === 'mittel' ? ' gelb' : ''}">${d.feuchte.toFixed(0)} % RF${d.lueften === 'ja' ? ' · LÜFTEN' : ''}</span>`);
      chips.push(`<span class="lc-chip${d.bewegung ? ' gelb' : ''}">${d.bewegung ? 'BEWEGUNG' : 'RUHIG'}</span>`);
      if (d.heizt) chips.push('<span class="lc-chip gelb">HEIZT</span>');
      if (d.offen.length) chips.push(`<span class="lc-chip rot">${d.offen.length} OFFEN</span>`);
      if (d.alarm) chips.push('<span class="lc-chip rot">🚨 RAUCHALARM</span>');
      const nr = (s) => String(((s.split('').reduce((x, c) => x * 31 + c.charCodeAt(0), 7) >>> 0) % 900) + 100);
      const seite = sek.map((x, i) => `<span style="background:${x.farbe}" data-act="springen" data-val="${i}">${nr(a + i)}-${(x.titel.split(' ')[0]).slice(0, 5)}</span>`).join('') + `<span style="background:var(--l)">${nr(a)}</span>`;
      const leer = sek.length ? '' : '<div class="lc-zeile" style="cursor:default"><span>KEINE STEUERBAREN GERÄTE IN DIESEM RAUM</span><span></span></div>';
      const liste = this._raumListe(), nav = liste.length > 1;
      return `<div class="lc-ecke"${nav ? ' data-act="alle"' : ''}></div><div class="lc-kopf">${nav ? '<button class="lc-knopf nav" data-act="zurueck">◀</button>' : '<div class="lc-balken" style="width:28px;background:var(--o)"></div>'}`
        + `<div class="lc-titel"${nav ? ' data-act="alle"' : ''}>${esc(this._areaName(a))}</div>${nav ? '<button class="lc-knopf nav" data-act="vor">▶</button><button class="lc-knopf" data-act="alle">☰</button>' : ''}`
        + `${this._einzel || this._handy() ? '' : `<button class="lc-knopf" data-act="voll">${this._lcVoll ? '3D' : 'GROSS'}</button>`}<button class="lc-knopf zu" data-act="zu">✕</button></div>`
        + `<div class="lc-seite">${seite}</div><div class="lc-inhalt"><div class="lc-chips">${chips.join('')}</div>${sek.map((x) => x.html).join('')}${leer}</div>`;
    }
    // Stil der Raumsteuerung: Karten-Option „stil: borg|lcars“, sonst zuletzt auf diesem Gerät gewählt
    _stil() {
      if (this._stilWahl) return this._stilWahl;
      let s = null; try { s = localStorage.getItem('haus3d_stil'); } catch (e) { /* ohne Speicher */ }
      return (this._stilWahl = s || this._c.stil || 'lcars');
    }
    _handy() { const k = this.shadowRoot && this.shadowRoot.querySelector('ha-card'); return !!k && (k.classList.contains('handy') || k.classList.contains('einzel')); }
    // Räume, die etwas zum Steuern haben (für ◀ ▶, Wischen und die Übersicht)
    _steuerbar(a) {
      const ids = (this._idx && this._idx[a]) || [];
      const n = ids.filter((x) => /^(light|switch|cover|climate|lock|media_player|fan|input_boolean)\./.test(x) && !SPERRE.test(x) && !/^climate\.heizkorper_/.test(x)).length;
      return n + (this._els || []).filter((e) => e.c.raum === a && (e.c.schalter || e.c.cover || e.c.rollladen || e.c.klima || e.c.schloss)).length;
    }
    _raumListe() {
      if (this._einzel) return [];
      const reihe = ETAGEN.map((e) => e.id);
      return this._raeume.filter((r) => this._steuerbar(r.area) > 0)
        .sort((a, b) => reihe.indexOf(a.etage) - reihe.indexOf(b.etage) || (a.draussen ? 1 : 0) - (b.draussen ? 1 : 0) || a.y - b.y || a.x - b.x).map((r) => r.area);
    }
    _lcBlaettern(schritt) {
      const l = this._raumListe(); if (!l.length) return;
      const i = l.indexOf(this._auswahl), neu = l[(i + schritt + l.length) % l.length];
      this._auswahl = neu; this._arm = null;
      const r = this._raeume.find((x) => x.area === neu);
      if (r && !this._handy() && this._fokus) this._fokusSetzen(r);
      this._update();
    }
    _lcAktion(ev) {
      const t = ev.target.closest('[data-act]'); if (!t || !this._h) return;
      if (this._wischT && Date.now() - this._wischT < 400) return;   // Wischgeste war kein Tippen
      const act = t.dataset.act, eid = t.dataset.eid, val = t.dataset.val, h = this._h;
      if (ev.type === 'click' && t.tagName === 'INPUT') return;
      const ruf = (dom, svc, data) => h.callService(dom, svc, Object.assign({ entity_id: eid }, data || {}));
      const scharf = (k) => { if (this._arm && this._arm.k === k && Date.now() < this._arm.t) { this._arm = null; return true; } this._arm = { k, t: Date.now() + 4000 }; clearTimeout(this._armT); this._armT = setTimeout(() => this._update(), 4100); return false; };
      this._lcHalt = 0;
      switch (act) {
        case 'zu': this._auswahl = null; this._lcVoll = false; this._arm = null; if (!this._einzel && this._fokus) this._fokusWeg(); break;
        case 'voll': this._lcVoll = !this._lcVoll; break;
        case 'raum': { this._auswahl = val; this._arm = null; const r = this._raeume.find((x) => x.area === val); if (r && !this._handy()) this._fokusSetzen(r); break; }
        case 'alle': this._auswahl = '__alle'; this._arm = null; if (!this._einzel && this._fokus) this._fokusWeg(); break;
        case 'vor': this._lcBlaettern(1); return;
        case 'zurueck': this._lcBlaettern(-1); return;
        case 'gruppe': { const ids = (t.dataset.ids || '').split(',').filter(Boolean); if (!ids.length) return;
          const [dom, svc] = val.split('.'); h.callService(dom, svc, { entity_id: ids }); break; }
        case 'stil': { const neu = this._stil() === 'borg' ? 'lcars' : 'borg'; this._stilWahl = neu; try { localStorage.setItem('haus3d_stil', neu); } catch (e) { /* ohne Speicher */ } break; }
        case 'springen': { const z = this.shadowRoot.getElementById(`lc-${val}`); if (z) z.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        case 'more': this._mehr(eid); return;
        case 'toggle': ruf('homeassistant', 'toggle'); break;
        case 'hell': ruf('light', 'turn_on', { brightness_pct: Number(t.value) }); break;
        case 'pos': ruf('cover', 'set_cover_position', { position: Number(t.value) }); break;
        case 'cover': ruf('cover', t.dataset.svc); break;
        case 'temp': { const s = h.states[eid]; if (!s || s.attributes.temperature == null) return; const schritt = Number(val), neu = Math.round((Number(s.attributes.temperature) + schritt) * 2) / 2;
          ruf('climate', 'set_temperature', { temperature: Math.max(s.attributes.min_temp || 5, Math.min(s.attributes.max_temp || 30, neu)) }); break; }
        case 'modus': ruf('climate', 'set_hvac_mode', { hvac_mode: val }); break;
        case 'tor': if (!scharf(`tor:${eid}`)) break; ruf('switch', 'turn_on'); break;   // Impuls an den Torantrieb, mit Sicherheitsabfrage
        case 'lock': ruf('lock', 'lock'); break;
        case 'oeffnen': if (!scharf(`unlock:${eid}`)) break; ruf('lock', 'unlock'); break;
        case 'schalten': { const s = h.states[eid]; if (s && s.state === 'on' && KRITISCH.test(eid + ' ' + ((s.attributes.friendly_name || '').toLowerCase())) && !scharf(`aus:${eid}`)) break; ruf('homeassistant', 'toggle'); break; }
        case 'medien': ruf('media_player', 'media_play_pause'); break;
        default: return;
      }
      this._update();
    }
    static getStubConfig() { return {}; }
  }
