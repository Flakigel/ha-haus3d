// Netzwerk-Modell: Geräte (WLAN, Shelly, Zigbee, DECT, Access Points, Koordinator, FRITZ!Box) aus der Geräteliste von
// Home Assistant, ihre Lage im Haus und mit wem sie sprechen. Zigbee-Verbindungen kommen echt aus der Netzwerkkarte von
// Zigbee2MQTT (MQTT), WLAN-Empfang aus den RSSI-Sensoren. Die Zuordnung WLAN-Gerät → Access Point bleibt geschätzt.
import { NETZ, VERTEILER, ZIGBEE } from '../data/haus.js';

/** Alle Netz-Knoten. Lage als Anteil im Raum (fx, fy) und Höhe hm in Metern über dem Boden. */
export function netzKnoten(h, raeume) {
  const devs = h.devices || {}, ents = h.entities || {};
  const proGeraet = {};
  for (const [eid, e] of Object.entries(ents)) if (e.device_id) (proGeraet[e.device_id] = proGeraet[e.device_id] || []).push(eid);
  const raum = {}; for (const r of raeume) raum[r.area] = r;
  const liste = [];
  const neu = (o) => ({ eids: [], ziel: null, e: '', letzte: {}, aus: false, blink: 0, ...o });
  for (const [id, d] of Object.entries(devs)) {
    const m = d.manufacturer || '', mod = d.model || '', via = d.via_device_id && devs[d.via_device_id];
    let art = null;
    if (/^EAP/.test(mod)) art = 'ap';                                   // Omada Access Point
    else if (/^(ER\d|SG\d|Controller)/.test(mod)) art = null;           // Router/Switch/Controller = Rack
    else if (NETZ.shelly.test(m)) art = 'shelly';
    else if (via && /zigbee2mqtt/i.test(`${via.manufacturer || ''} ${via.name || ''}`)) art = 'zigbee';
    else if (NETZ.dect.test(m) && /fritz!?box/i.test(`${mod} ${d.name || ''}`)) art = 'fritz';
    else if (NETZ.dect.test(m)) art = 'dect';
    else if (NETZ.wlan.test(m)) art = 'wlan';
    const vt = VERTEILER.find((v) => v.geraete.includes(id));
    const area = art === 'fritz' ? NETZ.fritzbox.raum : vt ? vt.raum : d.area_id;
    if (!art || !area || !raum[area] || !proGeraet[id]) continue;
    const eids = proGeraet[id];
    const name = d.name_by_user || d.name || m;
    liste.push(neu({ id, art, area, vt, name, hersteller: m, zname: d.name || '', eids,
      router: art === 'zigbee' && ZIGBEE.router.test(`${d.name_by_user || ''} ${d.name || ''} ${mod}`),
      ziel: eids.find((x) => !(ents[x] && ents[x].entity_category)) || eids[0],
      rssi: eids.find((x) => /(_rssi|_wifi_signal|_signal_strength|_wlan_signal)$/.test(x)) || null,
      lqi: eids.find((x) => /_linkquality$/.test(x)) || null,
      e: /(^|\W)tv(\W|$)|fernseh/i.test(`${mod} ${d.name || ''} ${d.name_by_user || ''}`) ? '📺' : '' }));
  }
  for (const f of NETZ.fest) if (raum[f.raum]) liste.push(neu({ id: `fest:${f.name}`, art: 'fest', area: f.raum, name: f.name, e: f.e }));
  for (const v of VERTEILER) for (const x of v.extra || []) if (raum[v.raum]) liste.push(neu({ id: `fest:${x}`, art: 'fest', area: v.raum, vt: v, name: `${x} (nicht in HA)` }));
  // FRITZ!Box an der Hauptverteilung (Internet + DECT-Basis); ohne HA-Gerät als Platzhalter
  const fb = NETZ.fritzbox, fr = raum[fb.raum];
  if (fr) {
    let f = liste.find((g) => g.art === 'fritz');
    if (!f) { f = neu({ id: 'fritzbox', art: 'fritz', area: fb.raum, name: 'FRITZ!Box' }); liste.push(f); }
    f.area = fb.raum; f.fx = (fb.x - fr.x) / fr.w; f.fy = (fb.y + 0.25 - fr.y) / fr.h; f.hm = 1.55;
    for (const g of liste.filter((x) => x.art === 'fritz' && x !== f)) liste.splice(liste.indexOf(g), 1);
  }
  const ko = ZIGBEE.koordinator;
  if (raum[ko.raum] && liste.some((g) => g.art === 'zigbee')) liste.push(neu({ id: 'koordinator', art: 'koord', area: ko.raum, name: ko.name, fx: ko.fx, fy: ko.fy, hm: 1.2 }));
  // Geräte im Verteiler: nebeneinander im Kasten
  for (const v of VERTEILER) {
    const r = raum[v.raum]; if (!r) continue;
    const drin = liste.filter((g) => g.vt === v), quer = v.wand === 'n' || v.wand === 's';
    drin.forEach((g, i) => { const o = (i - (drin.length - 1) / 2) * 0.16; g.fx = (v.x + (quer ? o : 0) - r.x) / r.w; g.fy = (v.y + (quer ? 0 : o) - r.y) / r.h; g.hm = v.z + 0.35; });
  }
  // Übrige Geräte im Raum verteilen (goldener Schnitt), Access Points in die Raummitte unter die Decke
  const proRaum = {};
  for (const g of liste) if (!g.vt && g.fx == null) (proRaum[g.area] = proRaum[g.area] || []).push(g);
  for (const gs of Object.values(proRaum)) {
    const rest = gs.filter((g) => g.art !== 'ap');
    rest.forEach((g, i) => { g.fx = 0.2 + 0.6 * ((i + 0.5) / rest.length); g.fy = 0.25 + 0.5 * ((i * 0.618 + 0.3) % 1); g.hm = 0.9; });
    gs.filter((g) => g.art === 'ap').forEach((g) => { g.fx = 0.5; g.fy = 0.5; g.hm = null; });
  }
  return liste;
}

/** Empfangsqualität 0..1 (1 = sehr gut) aus RSSI (dBm) oder Zigbee-LQI (0–255). null = unbekannt. */
export function guete(h, k, zigbeeLqi) {
  if (k.art === 'zigbee') {
    const l = zigbeeLqi != null ? zigbeeLqi : k.lqi && h.states[k.lqi] ? parseFloat(h.states[k.lqi].state) : NaN;
    return isNaN(l) ? null : Math.max(0, Math.min(1, (l - 30) / 170));
  }
  const s = k.rssi && h.states[k.rssi]; const v = s ? parseFloat(s.state) : NaN;
  return isNaN(v) ? null : Math.max(0, Math.min(1, (v + 88) / 38)); // −88 dBm = 0, −50 dBm = 1
}

export const gueteText = (q) => (q == null ? 'unbekannt' : q >= 0.66 ? 'gut' : q >= 0.33 ? 'mittel' : 'schwach');

/**
 * Echte Zigbee-Netzwerkkarte über Zigbee2MQTT anfordern (MQTT über die Home-Assistant-Verbindung, nur für Admins).
 * Antwort: { links: [{ von, nach, lqi, beziehung }], zeit } mit Gerätenamen wie in Zigbee2MQTT.
 * Der Scan dauert je nach Netz 10–60 Sekunden und belastet das Funknetz kurz, deshalb nur auf Knopfdruck.
 */
export async function zigbeeKarteHolen(hass, basis = 'zigbee2mqtt', timeoutMs = 90000) {
  const conn = hass && hass.connection;
  if (!conn) throw new Error('Keine Verbindung zu Home Assistant');
  return new Promise((resolve, reject) => {
    let abmelden = null, fertig = false;
    const ende = (fn, wert) => { if (fertig) return; fertig = true; clearTimeout(t); if (abmelden) abmelden.then((f) => f && f()).catch(() => {}); fn(wert); };
    const t = setTimeout(() => ende(reject, new Error('Zigbee2MQTT hat nicht rechtzeitig geantwortet')), timeoutMs);
    abmelden = conn.subscribeMessage((msg) => {
      try {
        const daten = JSON.parse(msg.payload);
        if (daten.status && daten.status !== 'ok') return ende(reject, new Error(daten.error || 'Zigbee2MQTT meldet einen Fehler'));
        const v = (daten.data && daten.data.value) || daten.data || {};
        const name = {}; for (const n of v.nodes || []) name[n.ieeeAddr] = n.friendlyName;
        const links = (v.links || []).map((l) => ({
          von: name[(l.source && l.source.ieeeAddr) || l.sourceIeeeAddr] || null,
          nach: name[(l.target && l.target.ieeeAddr) || l.targetIeeeAddr] || null,
          lqi: l.lqi != null ? l.lqi : l.linkquality, beziehung: l.relationship,
        })).filter((l) => l.von && l.nach);
        ende(resolve, { links, typen: Object.fromEntries((v.nodes || []).map((n) => [n.friendlyName, n.type])), zeit: Date.now() });
      } catch (e) { ende(reject, e); }
    }, { type: 'mqtt/subscribe', topic: `${basis}/bridge/response/networkmap` });
    abmelden.then(() => hass.callService('mqtt', 'publish', { topic: `${basis}/bridge/request/networkmap`, payload: JSON.stringify({ type: 'raw', routes: false }) }))
      .catch((e) => ende(reject, new Error(`MQTT nicht erreichbar (${e && e.message ? e.message : e}). Nur Admins dürfen MQTT abonnieren.`)));
  });
}

/**
 * Zigbee-Karte auf die Knoten legen: jedes Endgerät/Router bekommt seinen echten Eltern-Knoten (bester LQI zum
 * Koordinator hin). Knoten ohne Treffer behalten die geschätzte Verbindung.
 */
export function zigbeeAnwenden(knoten, karte) {
  if (!karte) return 0;
  const zb = knoten.filter((k) => k.art === 'zigbee' || k.art === 'koord');
  const nachName = new Map();
  for (const k of zb) for (const n of [k.zname, k.name]) if (n) nachName.set(n.toLowerCase(), k);
  const koord = zb.find((k) => k.art === 'koord');
  const finde = (n) => (n ? nachName.get(n.toLowerCase()) || (karte.typen && karte.typen[n] === 'Coordinator' ? koord : null) : null);
  let treffer = 0;
  for (const k of zb) { k.zbEltern = null; k.zbLqi = null; k.zbNachbarn = []; }
  // Zigbee2MQTT: target = Router, dessen Nachbartabelle gelesen wurde; source = Nachbar. relationship aus Sicht des
  // Routers: 0 = Nachbar ist sein Elternteil, 1 = Nachbar ist sein Kind, 2 = Geschwister (Router untereinander).
  const setze = (kind, eltern, lqi) => { if (!kind.zbEltern || (lqi || 0) > (kind.zbLqi || 0)) { kind.zbEltern = eltern; kind.zbLqi = lqi; } };
  const geschwister = [];
  for (const l of karte.links) {
    const a = finde(l.von), b = finde(l.nach); if (!a || !b || a === b) continue;
    a.zbNachbarn.push({ k: b, lqi: l.lqi, beziehung: l.beziehung });
    b.zbNachbarn.push({ k: a, lqi: l.lqi, beziehung: l.beziehung });
    if (l.beziehung === 1 || l.beziehung === 4) setze(a, b, l.lqi);
    else if (l.beziehung === 0) setze(b, a, l.lqi);
    else geschwister.push([a, b, l.lqi]);
  }
  // Router ohne Elternteil: direkt zum Koordinator, wenn sie ihn hören, sonst zum Router mit dem besten Empfang
  for (const [a, b, lqi] of geschwister) {
    for (const [x, y] of [[a, b], [b, a]]) {
      if (x.art === 'koord' || x.zbEltern === koord) continue;
      if (y.art === 'koord') { x.zbEltern = y; x.zbLqi = lqi; } else if (y.router || y.art === 'koord') setze(x, y, lqi);
    }
  }
  for (const k of zb) if (k.zbEltern) treffer++;
  return treffer;
}
