// Home-Assistant-Daten je Raum: Bereichs-Index, Licht, Bewegung, offene Fenster, Temperatur, Feuchte, Rauch, Wasser.
// Reine Funktionen auf dem hass-Objekt, ohne three.js.

const UNBRAUCHBAR = ['unknown', 'unavailable', 'not_home', 'away', ''];

/** Bereich → Entitäten (Bereich der Entität oder ihres Geräts); Namen → Bereichs-ID. */
export function bereichsIndex(h, raeume) {
  const idx = {};
  const ents = h.entities || {}, devs = h.devices || {};
  for (const [eid, e] of Object.entries(ents)) {
    if (e.hidden || e.entity_category) continue;
    const a = e.area_id || (e.device_id && devs[e.device_id] && devs[e.device_id].area_id);
    if (!a) continue;
    (idx[a] = idx[a] || []).push(eid);
  }
  const nameZuArea = {};
  for (const [id, a] of Object.entries(h.areas || {})) { nameZuArea[(a.name || '').toLowerCase()] = id; nameZuArea[id] = id; }
  // Humidity Intelligence: Raumfeuchte je Zone (sensor.humidity_intelligence_hi_<zone>_humidity_delta, Attribut room_humidity)
  const hiRaum = {};
  for (const eid of Object.keys(h.states)) {
    const m = eid.match(/^sensor\.humidity_intelligence_hi_(.+)_humidity_delta$/); if (!m) continue;
    const a = { heizungskeller: 'heizung' }[m[1]] || m[1];
    if (raeume.some((r) => r.area === a)) hiRaum[a] = eid;
  }
  return { idx, nameZuArea, hiRaum };
}

export function areaName(h, raeume, id) {
  const a = h && h.areas && h.areas[id]; if (a) return a.name;
  const r = (raeume || []).find((x) => x.area === id);
  return (r && r.name) || id;
}

const zahl = (s) => { const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; };
const median = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

/** Zustand eines Raums. */
export function raumDaten(h, ix, raeume, area) {
  const ids = (ix.idx && ix.idx[area]) || [];
  const d = { lichter: [], an: 0, bewegung: false, offen: [], temp: null, heizt: false, rauch: [], alarm: false, nass: [], leck: false, feuchte: null, ids };
  const feuchten = [], temps = [];
  for (const eid of ids) {
    const s = h.states[eid]; if (!s) continue;
    const dom = eid.split('.')[0], dc = s.attributes.device_class;
    if (dom === 'light' && !/_segment_|floodlight/.test(eid)) { d.lichter.push(eid); if (s.state === 'on') d.an++; }
    else if (dom === 'binary_sensor') {
      if (['motion', 'occupancy', 'presence'].includes(dc) && s.state === 'on') d.bewegung = true;
      if (['window', 'door', 'garage_door', 'opening'].includes(dc) && s.state === 'on') d.offen.push(s.attributes.friendly_name || eid);
      if (['smoke', 'carbon_monoxide', 'gas', 'heat'].includes(dc)) { d.rauch.push(eid); if (s.state === 'on') d.alarm = true; }
      if (dc === 'moisture') { d.nass.push(eid); if (s.state === 'on') d.leck = true; }
    } else if (dom === 'sensor' && dc === 'temperature' && zahl(s) != null) {
      if (/raumtemperatur/.test(eid)) d.temp = zahl(s);
      else if (!/heizkorper|heizkörper|outdoor|chip|cpu|boiler|kessel|_ema|wetter|ecowit|aussen/.test(eid)) temps.push(zahl(s));
    } else if (dom === 'sensor' && dc === 'humidity' && zahl(s) != null && !/outdoor|aussen|wetter|ecowit/.test(eid)) feuchten.push(zahl(s));
    else if (dom === 'climate' && /thermostat_/.test(eid) && s.attributes.hvac_action === 'heating') d.heizt = true;
  }
  if (d.temp == null) d.temp = median(temps);
  const hi = ix.hiRaum && ix.hiRaum[area] && h.states[ix.hiRaum[area]];
  if (hi && !isNaN(parseFloat(hi.attributes.room_humidity))) d.feuchte = parseFloat(hi.attributes.room_humidity);
  else d.feuchte = median(feuchten);
  if (d.feuchte != null) {
    const ziel = h.states['sensor.humidity_intelligence_hi_house_humidity_target_high'];
    const hoch = ziel && zahl(ziel) != null ? zahl(ziel) : 60;
    const gefahr = ziel && !isNaN(parseFloat(ziel.attributes.high_risk)) ? parseFloat(ziel.attributes.high_risk) : hoch + 10;
    const schlimm = h.states['sensor.humidity_intelligence_hi_worst_room_mould'];
    const schlimmRisk = h.states['sensor.humidity_intelligence_hi_worst_room_mould_risk'];
    const istSchlimm = schlimm && schlimm.state === areaName(h, raeume, area) && schlimmRisk && !['OK', 'ok', 'unknown'].includes(schlimmRisk.state);
    d.schimmel = d.feuchte >= gefahr ? 'hoch' : (d.feuchte >= hoch || istSchlimm) ? 'mittel' : 'ok';
    // Lüften lohnt, wenn draußen absolut trockener ist (g/m³) und es drinnen zu feucht ist
    const abs = (t, rf) => 6.112 * Math.exp((17.67 * t) / (t + 243.5)) * rf * 2.1674 / (273.15 + t);
    const w = h.states['weather.birkenweg_3_home'];
    const tA = w && parseFloat(w.attributes.temperature), rA = w && parseFloat(w.attributes.humidity);
    const ahIn = d.temp != null ? abs(d.temp, d.feuchte) : null, ahOut = !isNaN(tA) && !isNaN(rA) ? abs(tA, rA) : null;
    d.lueften = d.schimmel !== 'ok' ? (ahIn != null && ahOut != null ? (ahOut < ahIn - 1 ? 'ja' : 'nein') : 'ja') : 'nicht nötig';
  }
  return d;
}

/** Zustand eines Fensters, einer Tür, eines Rollladens, Dachfensters oder Klimageräts. */
export function elZustand(h, c) {
  const st = (id) => id && h.states[id];
  const z = { offen: false, unklar: false, pos: null, text: [] };
  for (const id of [c.kontakt, c.kontakt2]) {
    const s = st(id); if (!s) continue;
    if (s.state === 'on') z.offen = true;
    if (['unavailable', 'unknown'].includes(s.state) && id === c.kontakt) z.unklar = true;
  }
  if (c.kontakt) z.text.push(z.unklar ? 'Kontakt nicht erreichbar' : z.offen ? 'offen' : 'zu');
  const cov = st(c.cover || c.rollladen);
  if (cov) {
    const p = cov.attributes.current_position;
    z.pos = p != null ? Number(p) : cov.state === 'closed' ? 0 : 100;
    if (c.cover) { z.offen = z.offen || z.pos > 0; z.text.push(z.pos > 0 ? `offen ${z.pos} %` : 'zu'); }
    else z.text.push(`Rollladen ${z.pos === 100 ? 'oben' : z.pos === 0 ? 'unten' : z.pos + ' %'}`);
  }
  const li = st(c.licht); if (li) { z.an = li.state === 'on'; z.text.push(z.an ? 'Licht an' : 'Licht aus'); }
  const sl = st(c.schloss); if (sl) z.text.push(sl.state === 'locked' ? '🔒 abgeschlossen' : sl.state === 'unlocked' ? '🔓 offen' : sl.state);
  const k = st(c.klima);
  if (k) {
    const a = k.attributes.hvac_action, mode = k.state;
    z.klima = mode === 'off' || mode === 'unavailable' ? 'aus' : (a === 'cooling' || (!a && mode === 'cool')) ? 'kuehlt' : (a === 'heating' || (!a && mode === 'heat')) ? 'heizt' : 'laeuft';
    z.text.push(mode === 'off' ? 'aus' : `${mode}${k.attributes.temperature != null ? ` · ${k.attributes.temperature} °C` : ''}`);
  }
  return z;
}

/** Personen (Bermuda-Raumsensor) und Saugroboter je Raum; wer nicht zu Hause ist, steht unter „unterwegs“. */
export function personenOrte(h, ix, personen, roboter, roboRaum) {
  const proRaum = {}, unterwegs = [];
  for (const p of personen || []) {
    const s = p.sensor && h.states[p.sensor]; let area = null;
    if (s && !UNBRAUCHBAR.includes(s.state)) area = ix.nameZuArea[s.state.toLowerCase()] || null;
    if (area) (proRaum[area] = proRaum[area] || []).push(p);
    else if (p.person && h.states[p.person] && h.states[p.person].state !== 'home') unterwegs.push(p);
  }
  if (roboter && roboter.raum) {
    const rs = h.states[roboter.raum], vs = h.states[roboter.vacuum];
    const a = rs && roboRaum[rs.state];
    if (a && vs && !['docked', 'charging'].includes(vs.state)) (proRaum[a] = proRaum[a] || []).push({ name: 'Robo', emoji: '🤖' });
  }
  return { proRaum, unterwegs };
}

export const wert = (h, id) => zahl(h && id ? h.states[id] : null);
export const istAn = (h, id) => { const s = h && id ? h.states[id] : null; return !!s && s.state === 'on'; };
