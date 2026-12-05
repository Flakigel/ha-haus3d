// Hausdaten: Etagen, Räume, Dächer, Fenster/Türen, Netz, Heizung. Maße in Metern, Norden oben (y = 0 = Garten), Straße im Süden.
// Übernommen aus haus3d-card.js v31 (legacy/). Lage teils geschätzt, bis die Polycam-Scans da sind.
export const ETAGEN = [
  { id: 'keller', name: 'Keller', z: 0 },
  { id: 'eg', name: 'Erdgeschoss', z: 1 },
  { id: 'anbau', name: 'Anbau', z: 1.5 },
  { id: 'og', name: 'Obergeschoss', z: 2 },
  { id: 'dg', name: 'Dachboden', z: 3 },
];
// Lage nach Satellitenbild, alten Luftbildern, Saugroboter-Karte und Renés Beschreibung (5.12.2026).
// Maße in Metern, Norden oben (Garten), Straße im Süden. Grundstück 18 m breit, Garten verkürzt.
// dz = Höhenversatz in Etagen (Hinterteil, Nebengebäude und Gelände liegen eine halbe Etage tiefer als der Altbau-EG
//      = Hochparterre; Keller ist Souterrain). f = Wandhöhe in Etagen in der Haus-Ansicht. dach: 'flach' = Flachdach.
// Innenaufteilung Altbau nur geschätzt, bis die Polycam-Scans da sind.
export const RAEUME = [
  { area: 'werkstatt', etage: 'keller', x: 4, y: 25.5, w: 3.5, h: 6.5 },
  { area: 'waschkuche', etage: 'keller', x: 7.5, y: 25.5, w: 3, h: 6.5 },
  { area: 'server_rack', etage: 'keller', x: 9, y: 26, w: 1.3, h: 1.3, f: 0.6 },
  { area: 'heizung', etage: 'keller', x: 10.5, y: 25.5, w: 2.9, h: 6.5 },
  { area: 'keller', etage: 'keller', x: 4, y: 32, w: 9.4, h: 6.4 },
  // Hinterteil: vom Garten aus Wintergarten (mit Terrasse), dahinter der zweistöckige Anbau: unten Flur + Gäste-WC,
  // dann Küche (Treppe hoch in den Altbau); oben Maya über Flur/WC, Flur + Bad Anbau über der Küche.
  // Garage 3 m breit ganz im Westen (rote Tür hinten bis vorne, Solar auf dem Dach). Schuppen am Haupteingang-Vorbau.
  // Garage (Foto 5.12.): Tor vorne in einer Flucht mit der Glasbaustein-Wand des Wintergartens, davor der Hof mit den Tonnen;
  // nach hinten bis zur roten Tür (Länge geschätzt).
  { area: 'garage', etage: 'eg', x: 0, y: 11.5, w: 3, h: 6.8, dz: -0.5, f: 0.8, dach: 'flach', solar: true, mat: 'klinker' },
  { area: 'schuppen', etage: 'eg', x: 13.4, y: 28, w: 3, h: 3, dz: -0.5, f: 0.7, dach: 'flach', mat: 'holz' },
  { area: 'wintergarten', etage: 'eg', x: 3, y: 14, w: 6.9, h: 4.3, dz: -0.5, f: 0.85, dach: 'flach', mat: 'glas',
    kamin: { x: 5.4, y: 17.55, w: 0.8, d: 0.75 } }, // offener Kamin (Klinker) an der Hofwand, Schornstein über dem Vordach (Video 5.12.)
  { area: 'flur_hinten', name: 'Flur Wintergarten', etage: 'eg', x: 6.2, y: 18.3, w: 1.9, h: 3, dz: -0.5 }, // kein eigener HA-Bereich
  { area: 'badezimmer_wintergarten', etage: 'eg', x: 8.1, y: 18.3, w: 1.8, h: 3, dz: -0.5 },
  { area: 'kuche', etage: 'eg', x: 6.2, y: 21.3, w: 3.7, h: 4.2, dz: -0.5 },
  { area: 'oma', etage: 'eg', x: 4, y: 25.5, w: 3.5, h: 8.5 },
  { area: 'flur', etage: 'eg', x: 7.5, y: 25.5, w: 3, h: 8.5 }, // EG-Flur Altbau (HA-Bereich „Flur“, AP Flur unten); Lage geschätzt
  { area: 'badezimmer', etage: 'eg', x: 10.5, y: 25.5, w: 2.9, h: 4 },
  { area: 'zimmer_rene', etage: 'eg', x: 10.5, y: 29.5, w: 2.9, h: 4.5 }, // zurzeit Persicas Zimmer, neben Sarah
  { area: 'zimmer_sarah', etage: 'eg', x: 4, y: 34, w: 9.4, h: 4.4 },
  { area: 'haupteingang', etage: 'eg', x: 13.4, y: 31, w: 3, h: 6, dz: -0.5, f: 0.8, dach: 'flach', mat: 'klinker' },
  { area: 'garten', etage: 'eg', x: 0, y: 0, w: 18, h: 11, dz: -0.5, draussen: true },
  { area: 'terrasse', etage: 'eg', x: 3, y: 11, w: 6.9, h: 3, dz: -0.5, draussen: true },
  { area: 'hof', etage: 'eg', x: 0, y: 18.3, w: 6.2, h: 7.2, dz: -0.5, draussen: true, mat: 'pflaster' }, // gepflasterter Hof vor Garage + Wintergarten
  { area: 'vorgarten', etage: 'eg', x: 4, y: 38.4, w: 14, h: 3.6, dz: -0.5, draussen: true },
  { area: 'anbau', etage: 'anbau', x: 6.2, y: 18.3, w: 3.7, h: 3, f: 0.9 },
  { area: 'anbauflur', etage: 'anbau', x: 6.2, y: 21.3, w: 1.9, h: 4.2, f: 0.9 },
  { area: 'badezimmer_anbau', etage: 'anbau', x: 8.1, y: 21.3, w: 1.8, h: 4.2, f: 0.9 },
  // Altbau: Satteldach mit First Nord–Süd (Giebel zur Straße und zum Hof; von René am 5.12. bestätigt). Der Altbau steht 2,2 m
  // weiter westlich als die Küche, die Küchen-Westwand trifft innen auf die Altbau-Nordwand (Ecke mit Fallrohr/Kamera).
  // OG liegt unter dem Satteldach: Kniestock 0,35 Etagen. Erker = Gaube vorne, ragt aus der Ostseite des Dachs.
  { area: 'kuche_obergeschoss', etage: 'og', x: 4, y: 25.5, w: 3.5, h: 10.5, f: 0.35 },
  { area: 'flur_oben', etage: 'og', x: 7.5, y: 25.5, w: 3, h: 10.5, f: 0.35, leiter: { x: 9.25, y: 33.4, lauf: 1 } }, // Leiter hoch zur Dachbodenluke
  { area: 'zimmer_maya', etage: 'og', x: 10.5, y: 25.5, w: 2.9, h: 5, f: 0.35 },
  { area: 'kind_persica', etage: 'og', x: 10.5, y: 30.5, w: 2.9, h: 5.5, f: 0.35 },
  { area: 'erker', etage: 'og', x: 10.5, y: 36, w: 2.9, h: 2.4, f: 1, dach: 'flach' },
  // Dachboden = Spitzboden in der Dachschräge über dem Dachfenster (so breit, wie das Dach auf dieser Höhe ist), Luke über der Leiter
  { area: 'dachboden', etage: 'dg', x: 6.1, y: 25.5, w: 5.2, h: 12.9, f: 0, luke: { x: 9, y: 32.2, w: 1, h: 1.2 } },
];
// Satteldach Altbau: Giebel zur Straße (First Nord–Süd). z = Etage des Bodens darunter, knie = Kniestock, first = Firsthöhe (Etagen).
// Gelände-Deko (nur Haus-Ansicht): Rasen, Gehweg, Straße, Bäume (Emoji-Aufsteller), Schornstein mit Rauch, wenn der Brenner läuft
export const DEKO = {
  baeume: [
    { x: 1, y: 40.8, e: '🌳', g: 120 }, { x: 17, y: 40.8, e: '🌳', g: 110 },
    { x: 15.5, y: 2.5, e: '🌲', g: 100 }, { x: 11.5, y: 1.2, e: '🌲', g: 90 }, { x: 2, y: 2.5, e: '🌲', g: 95 },
    { x: 16.8, y: 7.5, e: '🌲', g: 80 }, { x: 6.5, y: 4.5, e: '🌳', g: 90 }, // Birnbaum mit den Birnenspots
  ],
  kamin: { x: 10.2, y: 26.8, w: 0.7, d: 0.7, sensor: 'binary_sensor.boiler_burngas' },
  einfahrt: { x: 0, y: 25.5, w: 4, h: 18.1 },                       // gepflasterte Einfahrt vom Hof zur Straße
  vordach: { x: 0, y: 18.3, w: 6.2, tiefe: 1.0, z: 0.85 },           // Flachdach über Garagentor und Tonnen (Schiefer-Blende)
  tonnen: [['Restabfall', '#2a2d33', 3.35], ['Gelbe Tonne', '#f2c400', 3.95], ['Papier', '#1f5fd6', 4.55], ['Papier', '#1f5fd6', 5.1], ['Bioabfall', '#5a3a26', 5.65]],
  // Außenleuchten (Meter, z = Höhe über Gelände, kegel = Lichtkreis am Boden). Lage nach Renés Beschreibung, geschätzt.
  leuchten: [
    { licht: 'light.garten_sockelleuchte_links_2', name: 'Sockelleuchte', x: 1.6, y: 9.6, z: 0.6, kegel: 2.6 },
    { licht: 'light.terrasse_licht', name: 'Terrassenlampe', x: 5.3, y: 13.9, z: 2.2, kegel: 3.4 },
    ...[9.6, 7.2, 4.8, 2.4].map((y, i) => ({ licht: `light.garten_spotlights_garten_segment_${i + 1}`, name: `Gartenspot ${i + 1}`, x: 16.9, y, z: 0.25, kegel: 2 })),
    ...Array.from({ length: 15 }, (_, i) => ({ licht: `light.garten_birnenbaum_segment_${i + 1}`, name: 'Birnenbaum',
      x: 6.5 + 1.1 * Math.cos(i * 0.42), y: 4.1 + 0.7 * Math.sin(i * 0.42), z: 0.5 + (i % 3) * 0.45, kegel: 0 })),
  ],
  baender: [
    { licht: 'light.terrasse_led_band', name: 'LED-Band Terrasse', x0: 3, x1: 9.9, y: 13.98, z: 2.55, h: 0.12, art: 'band' },
    { licht: 'light.terrasse_icicle_lights', name: 'Eiszapfen-Lichter', x0: 3.2, x1: 9.7, y: 13.96, z: 2.5, h: 0.45, art: 'eis' },
  ],
};
// Quader (z. B. Schornstein): 4 Wände + Deckel
// Rohre mit Fließrichtung: Vorlauf/Rücklauf bei Heizungspumpe, Speicherladung, Zirkulation. Lage geschätzt.
export const HEIZUNG = {
  raum: 'heizung',
  brenner: 'binary_sensor.boiler_burngas', brenner2: 'binary_sensor.boiler_burngas2', leistung: 'sensor.boiler_curburnpow',
  pumpe: 'binary_sensor.boiler_heatingpump', ladepumpe: 'binary_sensor.boiler_dhw_chargepump', zirkulation: 'switch.boiler_dhw_circpump',
  vorlauf: 'sensor.boiler_curflowtemp', ruecklauf: 'sensor.boiler_rettemp', speicher: 'sensor.boiler_dhw_curtemp',
  schacht: [10.5, 25.5], // Steigleitung zwischen den Etagen (geschätzt); Rohre laufen sonst an den Wänden entlang
};
// Rauchmelder: in diesen Räumen schon vorbereitet (Deckenpunkt, blass). Sobald ein binary_sensor mit device_class
// smoke / carbon_monoxide / gas / heat in einem Raum liegt, wird der Melder automatisch aktiv; Alarm = Raum blinkt rot + Banner.
export const RAUCHMELDER = ['zimmer_sarah', 'zimmer_rene', 'oma', 'anbau', 'anbauflur', 'zimmer_maya', 'kind_persica', 'flur_oben', 'flur', 'flur_hinten',
  'haupteingang', 'wintergarten', 'kuche', 'kuche_obergeschoss', 'dachboden', 'werkstatt', 'heizung', 'waschkuche', 'keller'];
export const DAECHER = [
  { id: 'altbau', x: 4, y: 25.5, w: 9.4, h: 12.9, z: 2, knie: 0.35, first: 1.45 }, // First Nord–Süd (drehen: true wäre Ost–West)
  { id: 'anbau', x: 6.2, y: 18.3, w: 3.7, h: 7.2, z: 1.5, knie: 0.9, first: 0.45 },                  // Ziegeldach Anbau, Traufe zum Hof
];
// Fenster, Türen, Dachfenster, Klima. Lage geschätzt (wand n/s/w/o, pos 0–1 entlang der Wand von West bzw. Nord),
// wird nach den Polycam-Scans genau gesetzt. kontakt = Fenster-/Türkontakt, rollladen = cover, klima = climate.
export const ELEMENTE = [
  { typ: 'dachfenster', name: 'Dachfenster Flur', raum: 'flur_oben', cover: 'cover.dachfenster', dach: 'altbau', seite: 'o', y: 30.5, s: 0.3 },
  { typ: 'fenster', name: 'Fenster Maya (OG)', raum: 'zimmer_maya', kontakt: 'binary_sensor.fenster_maya_contact', kontakt2: 'binary_sensor.rollladen_maya_fenster', rollladen: 'cover.rollladen_maya', dachgiebel: 'altbau', giebel: 'n', x: 12, z: 0.9, hoch: 1.3 },
  { typ: 'fenster', name: 'Erker', raum: 'erker', rollladen: 'cover.rollladen_erker', wand: 's', pos: 0.5, breite: 1.8 },
  { typ: 'fenster', name: 'Fenster Sarah', raum: 'zimmer_sarah', rollladen: 'cover.rollladen_sarah', wand: 's', pos: 0.7, breite: 1.4 },
  { typ: 'fenster', name: 'Fenster Persica (EG)', raum: 'zimmer_rene', rollladen: 'cover.rollladen_wohnzimmer', wand: 'o', pos: 0.5 },
  { typ: 'fenster', name: 'Fenster Haupteingang', raum: 'haupteingang', kontakt: 'binary_sensor.fenster_haupteingang_contact', rollladen: 'cover.rollladen_haupteingang', wand: 'o', pos: 0.5 },
  { typ: 'glas', name: 'Glasbausteine Haupteingang', raum: 'haupteingang', wand: 's', pos: 0.2, breite: 0.9, sill: 0.1, hochf: 0.6 },
  { typ: 'tuer', name: 'Haustür', raum: 'haupteingang', kontakt: 'binary_sensor.haustur_haupteingang_contact', wand: 's', pos: 0.5 },
  { typ: 'fenster', name: 'Fenster Gäste-WC', raum: 'badezimmer_wintergarten', rollladen: 'cover.rollladen_gaste_wc', wand: 'o', pos: 0.5, breite: 0.8 },
  { typ: 'fenster', name: 'Fenster Küche', raum: 'kuche', kontakt: 'binary_sensor.fenster_kuche_contact', wand: 'o', pos: 0.35 },
  { typ: 'tuer', name: 'Hintertür', raum: 'kuche', kontakt: 'binary_sensor.hintertur_offen_stabil', schloss: 'lock.birkenweg', wand: 'w', pos: 0.72 }, // vom Hof in die Küche, Keypad links daneben
  { typ: 'klima', name: 'Klima Küche', raum: 'kuche', klima: 'climate.klima_kuche', wand: 'w', pos: 0.5 },
  { typ: 'schiebetuer', name: 'Schiebetür Wintergarten', raum: 'wintergarten', kontakt: 'binary_sensor.wintergarten_schiebetur_contact', wand: 'n', pos: 0.45, breite: 2.6 },
  { typ: 'klima', name: 'Klima Wintergarten', raum: 'wintergarten', klima: 'climate.klima_wintergarten', wand: 'w', pos: 0.5 },
  { typ: 'fenster', name: 'Fenster Maya (Anbau)', raum: 'anbau', kontakt: 'binary_sensor.fenster_anbau_contact', wand: 'n', pos: 0.65 },
  { typ: 'klima', name: 'Klima Anbau', raum: 'anbau', klima: 'climate.klima_anbau_klimaanlage', wand: 'n', pos: 0.2 },
  { typ: 'fenster', name: 'Fenster Bad Anbau', raum: 'badezimmer_anbau', kontakt: 'binary_sensor.fenster_bad_anbau_contact', wand: 'o', pos: 0.5, breite: 0.8 },
  { typ: 'fenster', name: 'Fenster Werkstatt', raum: 'werkstatt', kontakt: 'binary_sensor.fenster_werkstatt_contact', wand: 'w', pos: 0.5, sill: 0.55, hochf: 0.3 },
  { typ: 'fenster', name: 'Fenster Waschküche', raum: 'waschkuche', kontakt: 'binary_sensor.fenster_waschekeller_contact', wand: 'n', pos: 0.5, sill: 0.55, hochf: 0.3 },
  { typ: 'tor', name: 'Garagentor', raum: 'garage', kontakt: 'binary_sensor.garagentor_garagentor', schalter: 'switch.garagentor_garagentor', wand: 's', pos: 0.6, breite: 2.3 },
  { typ: 'glas', name: 'Glasbausteine Wintergarten', raum: 'wintergarten', wand: 's', pos: 0.23, breite: 1.9 },
  { typ: 'glas', name: 'Glasbausteine Flur', raum: 'flur_hinten', wand: 'w', pos: 0.25, breite: 0.6, sill: 0.3, hochf: 0.45 },
  { typ: 'tuer', name: 'Garage Hintertür (rot)', raum: 'garage', kontakt: 'binary_sensor.garage_hintertur', wand: 'n', pos: 0.5, rot: true },
];
export const MASSE = { // breite in m, sill/hochf als Anteil der Wandhöhe
  fenster: [1.2, 0.27, 0.4], tuer: [1.0, 0, 0.62], schiebetuer: [2.4, 0, 0.7], tor: [2.5, 0, 0.72], klima: [0.9, 0.74, 0.13],
  glas: [1.8, 0.37, 0.3],     // Glasbausteine (fest, ohne Kontakt)
  schalter: [0.25, 0.29, 0.07], // Lichtschalter (licht: light.x) – Lage kommt aus den Scans
};
// Netzwerk-Ansicht: WLAN-Geräte nach Hersteller in ihrem Raum; bei jeder Meldung an Home Assistant fliegt ein Paket
// zum Server-Rack. Internet-Verkehr (NAS-Durchsatz) als Pakete von/zur Straße. Knopf „📶“: Shelly → alle WLAN → aus.
export const NETZ = {
  shelly: /shelly/i,
  wlan: /^(TP-Link|Espressif|ESPHome|Meross|SMLIGHT|EMS-ESP|AI on the Edge Device|Reolink|WLED|Govee|Tuya|Tuya Inc\.|LSC Smart Connect|OpenDTU|Calex|Lijun|Zengge|Amazon|Roborock|Nuki|TCL|Samsung Electronics|Growatt|Shenzhen Qianyan Technology)$/i,
  dect: /^AVM$/i,   // FRITZ!-Heizkörperthermostate (DECT) → FRITZ!Box im Rack
  ziel: 'server_rack',
  // Geräte ohne Home-Assistant-Anbindung: nur als Punkt mit Symbol (keine Pakete)
  fest: [
    { name: 'PlayStation 5 (Persica)', raum: 'zimmer_rene', e: '🎮' },
    { name: 'Sky-Box', raum: 'anbau', e: '📡' },
    { name: 'Samsung-Fernseher', raum: 'anbau', e: '📺' },
  ],
  runter: 'sensor.nas_download_durchsatz', hoch: 'sensor.nas_upload_durchsatz',
  internet: { x: 9, y: 47 },          // Straße (Leitung kommt unter dem Vorgarten an)
  anschluss: { x: 9, y: 38.4 },       // Hausanschluss im Keller an der Straßenseite (geschätzt)
  schacht: [9, 25.5],                 // Kabelweg zwischen den Etagen (geschätzt)
  fritzbox: { raum: 'keller', x: 8.6, y: 32.05 }, // FRITZ!Box an der Hauptverteilung im Kellerflur (Video 5.12.): Internet + DECT
};
// Unterverteilungen (Lage geschätzt, genaue Stelle kommt mit den Scans). geraete = Geräte-IDs, die drin sitzen:
// ihre Netz-Punkte sitzen am Kasten. extra = verbaut, aber nicht in Home Assistant. x/y in Metern, z = Höhe (m).
export const VERTEILER = [
  { name: 'UV Flur Wintergarten', raum: 'flur_hinten', x: 6.25, y: 19.2, wand: 'w', z: 1.3,
    geraete: ['12255f5990994d9894aec5e518175023', 'ad076b0d1331507e9d8783d3fd6041bf', 'e6f11029d217a9178192326487ad8e88'] }, // Pro 3 Gartenlicht + 2 Pro Dimmer
  { name: 'Hauptverteilung Kellerflur', raum: 'keller', x: 8.6, y: 32.05, wand: 'n', z: 1.2, vorlaeufig: true,
    geraete: ['13e23a489f1175dbbc2343aa3b79e0a1', 'fd2d76c230edeccac89563c0e1a30fe3'] }, // Pro 4PM + Dimmer 2 „Licht unten“ (Flur)
  { name: 'UV Küche OG', raum: 'kuche_obergeschoss', x: 7.45, y: 27, wand: 'o', z: 0.35,
    geraete: ['4aea0df7705a5d52e8b75425597c6dc3'] },
  { name: 'UV Garage', raum: 'garage', x: 2.95, y: 15.5, wand: 'o', z: 1.2,
    geraete: ['6a245452caf198b274bb156d7d5701f2', '3b0e715e0fe7eadb76f6c463121d35d7'] },
  { name: 'UV Schuppen', raum: 'schuppen', x: 15, y: 28.05, wand: 'n', z: 1.1,
    geraete: ['c54fe780b291d3c6a377ad71c6bde4de'] },
];
// Zigbee-Koordinator (steht im Wintergarten, per LAN am Rack). Zigbee-Pakete: Gerät → nächster Router → Koordinator → Rack.
export const ZIGBEE = { koordinator: { name: 'Zigbee-Koordinator', raum: 'wintergarten', fx: 0.9, fy: 0.85 }, router: /router/i };
// Raumsteuerung: nie anzeigen (Kamera/Frigate, Diagnose …) bzw. Ausschalten nur mit Sicherheitsabfrage
export const SPERRE = /kamera|camera|floodlight|_detect|_motion|_recordings|_snapshots|_review|_privacy|_ptz|_siren|_auto_track|_notification|_indicator|_led\b|_flip|_record|_audio|_reboot|_firmware|_segment_|_do_not_disturb|_child_lock|_sleep_mode/;
export const KRITISCH = /k(ü|ue|u)hltruhe|gefrier|k(ü|ue|u)hlschrank|hauswasser|pumpe|server|nas\b|rack|router|switch\.boiler|heizung|wp_|w(ä|ae|a)rmepumpe|relais|klima.*relais|garagentor/;
export const ROBO_RAUM = { 'Küche': 'kuche', 'Flur': 'flur_hinten', 'Bad': 'badezimmer_wintergarten', 'Wohnzimmer': 'wintergarten' };

// Wasser (neu in v2, Lage geschätzt): Hausanschluss von der Straße in den Keller, Wasserzähler (AI on the Edge),
// Steigleitung, Zapfstellen. warm = auch Warmwasser vom Speicher im Heizungsraum. Gartenleitung vom Hauswasserwerk.
export const WASSER = {
  strasse: { x: 7, y: 47 },                  // Versorgungsleitung unter der Straße
  anschluss: { x: 7, y: 38.2, raum: 'keller' }, // Hauseinführung an der Straßenseite des Kellers (geschätzt)
  zaehler: { x: 7, y: 37.4, raum: 'keller', z: 0.9 },
  schacht: [10.2, 25.8],                     // Steigleitung (geschätzt, nahe der Heizungs-Steigleitung)
  speicher: { raum: 'heizung', x: 12.6, y: 26.4 }, // Warmwasserspeicher (Lage wie in der Heizungsanlage)
  zapfstellen: [
    { name: 'Waschmaschine', raum: 'waschkuche', warm: false },
    { name: 'Heizung / Speicher', raum: 'heizung', warm: false, x: 12.6, y: 26.4 },
    { name: 'Bad', raum: 'badezimmer', warm: true },
    { name: 'Küche', raum: 'kuche', warm: true },
    { name: 'Gäste-WC', raum: 'badezimmer_wintergarten', warm: true },
    { name: 'Bad Anbau', raum: 'badezimmer_anbau', warm: true },
    { name: 'Küche oben', raum: 'kuche_obergeschoss', warm: true },
  ],
  garten: { pumpe: { raum: 'schuppen', x: 14.5, y: 29.5 }, ziel: { x: 9, y: 6 }, leistung: 'sensor.hauswasserwerk_power', ab: 20 },
  sensoren: {
    durchfluss: 'sensor.watermeter_rate_per_time_unit', // Einheit kommt vom Sensor (bei Rene L/h)
    status: 'sensor.watermeter_status',
    heute: 'sensor.wasser_heute_anzeige',
    zapfen: 'binary_sensor.boiler_tapwateractive',
    zirkulation: 'switch.boiler_dhw_circpump',
    speicher: 'sensor.boiler_dhw_curtemp',
  },
  leckMinuten: 45, // so lange Dauerdurchfluss = Leck-Verdacht
};
