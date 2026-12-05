// Haus 3D – 3D-Ansicht aller Etagen (ohne externe Bibliotheken, reines CSS-3D).
// Pro Raum (HA-Bereich) live: Licht an, Bewegung/Anwesenheit, offene Fenster/Türen, Raumtemperatur, Heizung heizt,
// Personen über Bermuda-Raumsensoren, Saugroboter. Ab v11: Haus-Ansicht mit Fassaden, Dächern (Satteldach, Flachdächer,
// Solar auf der Garage), Fenstern mit Rollladen-Stand, Fenster-/Türkontakten, Dachfenster (öffnet sichtbar) und Klimageräten.
// Maus ziehen = drehen, Mausrad = zoomen, Raum anklicken = Details, Fenster/Rollladen/Klima anklicken = Steuerung.
// type: custom:haus3d-card
//   personen: [{ name: Persica, sensor: sensor.bermuda_..._area, emoji: '🦖', person: person.x }]
//   raeume:   optional eigene Liste { area, etage, x, y, w, h, dz, f, dach: 'flach', solar, draussen }  (Meter)
//   elemente: optional eigene Liste (siehe ELEMENTE)
(() => {
  const ETAGEN = [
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
  const RAEUME = [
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
  const DEKO = {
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
  const quader = (l, t, w, d, z0, h, kl) => `<div class="quader ${kl || ''}" style="left:${l}px;top:${t}px;width:${w}px;height:${d}px;transform:translateZ(${z0}px)">`
    + `<div style="left:0;top:0;width:${w}px;height:${h}px;transform:rotateX(90deg)"></div>`
    + `<div style="left:0;top:${d}px;width:${w}px;height:${h}px;transform:rotateX(90deg)"></div>`
    + `<div style="left:0;top:0;width:${d}px;height:${h}px;transform:rotateZ(90deg) rotateX(90deg)"></div>`
    + `<div style="left:${w}px;top:0;width:${d}px;height:${h}px;transform:rotateZ(90deg) rotateX(90deg)"></div>`
    + `<div class="deckel" style="left:0;top:0;width:${w}px;height:${d}px;transform:translateZ(${h}px)"></div></div>`;
  // Heizungsraum schematisch: Kessel (Flamme bei Brenner an), Warmwasserspeicher (Farbe nach Temperatur),
  // Rohre mit Fließrichtung: Vorlauf/Rücklauf bei Heizungspumpe, Speicherladung, Zirkulation. Lage geschätzt.
  const HEIZUNG = {
    raum: 'heizung',
    brenner: 'binary_sensor.boiler_burngas', brenner2: 'binary_sensor.boiler_burngas2', leistung: 'sensor.boiler_curburnpow',
    pumpe: 'binary_sensor.boiler_heatingpump', ladepumpe: 'binary_sensor.boiler_dhw_chargepump', zirkulation: 'switch.boiler_dhw_circpump',
    vorlauf: 'sensor.boiler_curflowtemp', ruecklauf: 'sensor.boiler_rettemp', speicher: 'sensor.boiler_dhw_curtemp',
    schacht: [10.5, 25.5], // Steigleitung zwischen den Etagen (geschätzt); Rohre laufen sonst an den Wänden entlang
  };
  // Rauchmelder: in diesen Räumen schon vorbereitet (Deckenpunkt, blass). Sobald ein binary_sensor mit device_class
  // smoke / carbon_monoxide / gas / heat in einem Raum liegt, wird der Melder automatisch aktiv; Alarm = Raum blinkt rot + Banner.
  const RAUCHMELDER = ['zimmer_sarah', 'zimmer_rene', 'oma', 'anbau', 'anbauflur', 'zimmer_maya', 'kind_persica', 'flur_oben', 'flur', 'flur_hinten',
    'haupteingang', 'wintergarten', 'kuche', 'kuche_obergeschoss', 'dachboden', 'werkstatt', 'heizung', 'waschkuche', 'keller'];
  const DAECHER = [
    { id: 'altbau', x: 4, y: 25.5, w: 9.4, h: 12.9, z: 2, knie: 0.35, first: 1.45 }, // First Nord–Süd (drehen: true wäre Ost–West)
    { id: 'anbau', x: 6.2, y: 18.3, w: 3.7, h: 7.2, z: 1.5, knie: 0.9, first: 0.45 },                  // Ziegeldach Anbau, Traufe zum Hof
  ];
  // Fenster, Türen, Dachfenster, Klima. Lage geschätzt (wand n/s/w/o, pos 0–1 entlang der Wand von West bzw. Nord),
  // wird nach den Polycam-Scans genau gesetzt. kontakt = Fenster-/Türkontakt, rollladen = cover, klima = climate.
  const ELEMENTE = [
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
  const MASSE = { // breite in m, sill/hochf als Anteil der Wandhöhe
    fenster: [1.2, 0.27, 0.4], tuer: [1.0, 0, 0.62], schiebetuer: [2.4, 0, 0.7], tor: [2.5, 0, 0.72], klima: [0.9, 0.74, 0.13],
    glas: [1.8, 0.37, 0.3],     // Glasbausteine (fest, ohne Kontakt)
    schalter: [0.25, 0.29, 0.07], // Lichtschalter (licht: light.x) – Lage kommt aus den Scans
  };
  // Netzwerk-Ansicht: WLAN-Geräte nach Hersteller in ihrem Raum; bei jeder Meldung an Home Assistant fliegt ein Paket
  // zum Server-Rack. Internet-Verkehr (NAS-Durchsatz) als Pakete von/zur Straße. Knopf „📶“: Shelly → alle WLAN → aus.
  const NETZ = {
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
  const VERTEILER = [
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
  const ZIGBEE = { koordinator: { name: 'Zigbee-Koordinator', raum: 'wintergarten', fx: 0.9, fy: 0.85 }, router: /router/i };
  // Raumsteuerung: nie anzeigen (Kamera/Frigate, Diagnose …) bzw. Ausschalten nur mit Sicherheitsabfrage
  const SPERRE = /kamera|camera|floodlight|_detect|_motion|_recordings|_snapshots|_review|_privacy|_ptz|_siren|_auto_track|_notification|_indicator|_led\b|_flip|_record|_audio|_reboot|_firmware|_segment_|_do_not_disturb|_child_lock|_sleep_mode/;
  const KRITISCH = /k(ü|ue|u)hltruhe|gefrier|k(ü|ue|u)hlschrank|hauswasser|pumpe|server|nas\b|rack|router|switch\.boiler|heizung|wp_|w(ä|ae|a)rmepumpe|relais|klima.*relais|garagentor/;
  const ROBO_RAUM = { 'Küche': 'kuche', 'Flur': 'flur_hinten', 'Bad': 'badezimmer_wintergarten', 'Wohnzimmer': 'wintergarten' };
  const U = 30; // px pro Meter
  const HOEHE = 105; // Etagenabstand (px) = 3,5 m
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const WAND_TF = { n: 'rotateX(90deg)', s: 'rotateX(90deg)', w: 'rotateZ(90deg) rotateX(90deg)', o: 'rotateZ(90deg) rotateX(90deg)' };

  class Haus3dCard extends HTMLElement {
    setConfig(c) {
      this._c = c || {};
      // raum: <area> = Einzelraum-Ansicht (nur dieser Raum, dreht sich langsam, ohne Leiste) für Raum-Dashboards
      this._einzel = this._c.raum || null;
      const alleRaeume = Array.isArray(this._c.raeume) && this._c.raeume.length ? this._c.raeume : RAEUME;
      const alleEl = Array.isArray(this._c.elemente) ? this._c.elemente : ELEMENTE;
      this._raeume = this._einzel ? alleRaeume.filter((r) => r.area === this._einzel).map((r) => ({ ...r, dz: 0, f: r.f && r.f >= 0.6 ? r.f : 1 })) : alleRaeume;
      this._elemente = this._einzel ? alleEl.filter((e) => e.raum === this._einzel && !e.dach && !e.giebel) : alleEl;
      this._daecher = this._einzel ? [] : Array.isArray(this._c.daecher) ? this._c.daecher : DAECHER;
      this._fokus = null; this._fokusPos = null; this._wegCache = {};
      this._netzModus = this._einzel || this._c.netz === false ? 0 : 1;
      this._heizModus = this._einzel || this._c.heizrohre === false ? 0 : 1;
      this._personen = Array.isArray(this._c.personen) ? this._c.personen : [];
      this._roboter = this._c.roboter === undefined ? { vacuum: 'vacuum.qrevo_curv_2_pro', raum: 'sensor.qrevo_curv_2_pro_aktueller_raum' } : this._c.roboter;
      this._az = -8; this._el = 55; this._zoom = 0.72; this._spreiz = 1; this._dach = true; this._filter = 'alle'; this._draussen = true; this._auswahl = null;
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      this._built = false;
    }
    getCardSize() { return 12; }
    getGridOptions() { return { columns: 'full', rows: 'auto' }; }
    set hass(h) {
      this._h = h;
      if (!this._built) this._build();
      const jetzt = Date.now();
      if (!this._idx || jetzt - (this._idxZeit || 0) > 60000) this._index();
      if (jetzt - (this._lastUpd || 0) > 900) { this._lastUpd = jetzt; this._update(); }
      else { clearTimeout(this._t); this._t = setTimeout(() => this._update(), 950); }
    }

    // Bereich → Entitäten (Entitäts- oder Geräte-Bereich)
    _index() {
      const h = this._h, idx = {};
      const ents = h.entities || {}, devs = h.devices || {};
      for (const [eid, e] of Object.entries(ents)) {
        if (e.hidden || e.entity_category) continue;
        const a = e.area_id || (e.device_id && devs[e.device_id] && devs[e.device_id].area_id);
        if (!a) continue;
        (idx[a] = idx[a] || []).push(eid);
      }
      this._idx = idx; this._idxZeit = Date.now();
      this._nameZuArea = {};
      for (const [id, a] of Object.entries(h.areas || {})) { this._nameZuArea[(a.name || '').toLowerCase()] = id; this._nameZuArea[id] = id; }
      if (!this._knoten) this._netzIndex();
      if (!this._heizkoerper) this._heizIndex();
      // Humidity Intelligence: Raumfeuchte je Zone (sensor.humidity_intelligence_hi_<zone>_humidity_delta, Attribut room_humidity)
      this._hiRaum = {};
      for (const eid of Object.keys(h.states)) {
        const m = eid.match(/^sensor\.humidity_intelligence_hi_(.+)_humidity_delta$/); if (!m) continue;
        const a = { heizungskeller: 'heizung' }[m[1]] || m[1];
        if (this._raeume.some((r) => r.area === a)) this._hiRaum[a] = eid;
      }
    }
    _areaName(id) { const a = this._h && this._h.areas && this._h.areas[id]; if (a) return a.name; const r = (this._raeume || []).find((x) => x.area === id); return (r && r.name) || id; }
    _mehr(eid) { if (eid) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: eid }, bubbles: true, composed: true })); }

    _raumDaten(area) {
      const h = this._h, ids = (this._idx && this._idx[area]) || [], d = { lichter: [], an: 0, bewegung: false, offen: [], temp: null, heizt: false, rauch: [], alarm: false, feuchte: null, ids };
      const feuchten = [];
      const temps = [];
      for (const eid of ids) {
        const s = h.states[eid]; if (!s) continue;
        const dom = eid.split('.')[0], dc = s.attributes.device_class;
        if (dom === 'light' && !/_segment_|floodlight/.test(eid)) { d.lichter.push(eid); if (s.state === 'on') d.an++; }
        else if (dom === 'binary_sensor') {
          if (['motion', 'occupancy', 'presence'].includes(dc) && s.state === 'on') d.bewegung = true;
          if (['window', 'door', 'garage_door', 'opening'].includes(dc) && s.state === 'on') d.offen.push(s.attributes.friendly_name || eid);
          if (['smoke', 'carbon_monoxide', 'gas', 'heat'].includes(dc)) { d.rauch.push(eid); if (s.state === 'on') d.alarm = true; }
        } else if (dom === 'sensor' && dc === 'temperature' && !isNaN(parseFloat(s.state))) {
          if (/raumtemperatur/.test(eid)) d.temp = parseFloat(s.state);
          else if (!/heizkorper|heizkörper|outdoor|chip|cpu|boiler|kessel|_ema|wetter|ecowit|aussen/.test(eid)) temps.push(parseFloat(s.state));
        } else if (dom === 'sensor' && dc === 'humidity' && !isNaN(parseFloat(s.state)) && !/outdoor|aussen|wetter|ecowit/.test(eid)) feuchten.push(parseFloat(s.state));
        else if (dom === 'climate' && /thermostat_/.test(eid) && s.attributes.hvac_action === 'heating') d.heizt = true;
      }
      if (d.temp == null && temps.length) { temps.sort((a, b) => a - b); d.temp = temps[Math.floor(temps.length / 2)]; }
      // Feuchte: Humidity Intelligence (room_humidity) vor Raum-Sensoren
      const hi = this._hiRaum && this._hiRaum[area] && h.states[this._hiRaum[area]];
      if (hi && !isNaN(parseFloat(hi.attributes.room_humidity))) d.feuchte = parseFloat(hi.attributes.room_humidity);
      else if (feuchten.length) { feuchten.sort((a, b) => a - b); d.feuchte = feuchten[Math.floor(feuchten.length / 2)]; }
      if (d.feuchte != null) {
        const ziel = h.states['sensor.humidity_intelligence_hi_house_humidity_target_high'];
        const hoch = ziel && !isNaN(parseFloat(ziel.state)) ? parseFloat(ziel.state) : 60;
        const gefahr = ziel && !isNaN(parseFloat(ziel.attributes.high_risk)) ? parseFloat(ziel.attributes.high_risk) : hoch + 10;
        const schlimm = h.states['sensor.humidity_intelligence_hi_worst_room_mould'];
        const schlimmRisk = h.states['sensor.humidity_intelligence_hi_worst_room_mould_risk'];
        const istSchlimm = schlimm && schlimm.state === this._areaName(area) && schlimmRisk && !['OK', 'ok', 'unknown'].includes(schlimmRisk.state);
        d.schimmel = d.feuchte >= gefahr ? 'hoch' : (d.feuchte >= hoch || istSchlimm) ? 'mittel' : 'ok';
        // Lüften lohnt, wenn draußen absolut trockener ist (g/m³) und es drinnen zu feucht ist
        const abs = (t, rf) => 6.112 * Math.exp((17.67 * t) / (t + 243.5)) * rf * 2.1674 / (273.15 + t);
        const w = h.states['weather.birkenweg_3_home'];
        const tA = w && parseFloat(w.attributes.temperature), rA = w && parseFloat(w.attributes.humidity);
        const ahIn = d.temp != null ? abs(d.temp, d.feuchte) : null, ahOut = !isNaN(tA) && !isNaN(rA) ? abs(tA, rA) : null;
        d.lueften = d.schimmel !== 'ok' ? (ahIn != null && ahOut != null ? (ahOut < ahIn - 1 ? 'ja' : 'nein') : 'ja') : 'nicht nötig';
        d.ah = [ahIn, ahOut];
      }
      return d;
    }

    _build() {
      const R = this.shadowRoot;
      R.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { display: block; padding: 0; overflow: hidden; position: relative; height: ${this._c.hoehe || (this._einzel ? '340px' : '78vh')}; min-height: ${this._einzel ? 240 : 520}px; --wb: 26px; --wf: 0px;
          background: radial-gradient(ellipse at 50% 30%, rgba(40,60,95,.55), rgba(8,10,16,.95) 70%); user-select: none; }
        ha-card.haus { --wb: 0px; --wf: ${HOEHE}px; background: radial-gradient(ellipse at 50% 12%, rgba(120,165,220,.55), rgba(16,24,40,.96) 72%); }
        ha-card.haus.nacht { background: radial-gradient(1.5px 1.5px at 12% 18%, rgba(255,255,255,.9), transparent 60%), radial-gradient(1px 1px at 33% 9%, rgba(255,255,255,.8), transparent 60%),
          radial-gradient(1.5px 1.5px at 58% 22%, rgba(255,255,255,.85), transparent 60%), radial-gradient(1px 1px at 76% 12%, rgba(255,255,255,.7), transparent 60%),
          radial-gradient(1.2px 1.2px at 88% 30%, rgba(255,255,255,.8), transparent 60%), radial-gradient(1px 1px at 45% 35%, rgba(255,255,255,.6), transparent 60%),
          radial-gradient(1px 1px at 22% 40%, rgba(255,255,255,.55), transparent 60%), radial-gradient(ellipse at 50% 25%, rgba(30,42,85,.7), rgba(4,5,12,.98) 72%); }
        ha-card { --putz: rgba(238,232,220,.38); --putz2: rgba(238,232,220,.22); --klinker: rgba(160,78,60,.82); --fuge: rgba(210,200,190,.7); --holz: rgba(135,92,58,.88); --beton: rgba(150,150,150,.38); }
        ha-card.nacht { --putz: rgba(120,126,152,.34); --putz2: rgba(110,116,142,.2); --klinker: rgba(95,48,40,.86); --fuge: rgba(120,115,120,.7); --holz: rgba(80,58,40,.9); --beton: rgba(90,92,100,.38); }
        .buehne { position: absolute; inset: 0; perspective: 1900px; perspective-origin: 50% 35%; cursor: grab; touch-action: none; }
        .buehne.zieht { cursor: grabbing; }
        .szene { position: absolute; left: 50%; top: 74%; width: 0; height: 0; transition: top .6s; transform-style: preserve-3d; }
        .etage { position: absolute; transform-style: preserve-3d; transition: transform .6s cubic-bezier(.3,.8,.3,1), opacity .5s; }
        .platte { position: absolute; border-radius: 6px; background: rgba(120,140,180,.07); border: 1px solid rgba(160,180,220,.18); }
        .etagenname { position: absolute; font: 700 13px var(--ha-font-family-body, sans-serif); color: rgba(220,228,245,.75); letter-spacing: 2px; white-space: nowrap; }
        ha-card.haus .platte, ha-card.haus .etagenname { display: none; }
        .raum { position: absolute; transform-style: preserve-3d; cursor: pointer; transition: transform .6s cubic-bezier(.3,.8,.3,1); }
        .boden { position: absolute; inset: 1px; border-radius: 4px; background: rgba(60,72,95,.55); border: 1px solid rgba(170,190,230,.35);
          transition: background .6s, box-shadow .6s, border-color .6s; }
        .raum.draussen .boden { background: rgba(50,90,60,.28); border-style: dashed; border-color: rgba(120,190,130,.35); }
        ha-card.haus .raum.draussen .boden { background: rgba(55,95,60,.45); border-style: solid; border-color: rgba(120,190,130,.25); }
        ha-card.haus .raum.draussen.mat-pflaster .boden, .pflaster { background: repeating-linear-gradient(0deg, rgba(118,104,92,.75) 0 7px, rgba(80,72,66,.75) 7px 8px), rgba(118,104,92,.75);
          background-blend-mode: multiply; border-color: rgba(160,150,140,.3); }
        ha-card.nacht.haus .raum.draussen.mat-pflaster .boden, ha-card.nacht .pflaster { filter: brightness(.55); }
        .pflaster { position: absolute; transform: translateZ(-0.5px); border-radius: 3px; }
        .quader.vordach > div { background: repeating-linear-gradient(90deg, rgba(52,56,64,.95) 0 9px, rgba(30,33,38,.95) 9px 10px); }
        .quader.vordach > .deckel { background: rgba(78,84,92,.92); }
        .tonnen { position: absolute; left: 0; top: 0; transform-style: preserve-3d; }
        .quader.tonne > div { background: linear-gradient(rgba(38,40,46,.98), rgba(24,26,30,.98)); border-radius: 2px; }
        .quader.tonne > .deckel { background: var(--deckel); }
        .el.glas { border: 2px solid rgba(90,95,100,.9); pointer-events: none;
          background: linear-gradient(90deg, rgba(60,65,70,.8) 1px, transparent 1px) 0 0 / 9px 100%, linear-gradient(0deg, rgba(60,65,70,.8) 1px, transparent 1px) 0 0 / 100% 9px,
          radial-gradient(circle, rgba(235,240,245,.85), rgba(170,185,200,.6)); }
        ha-card.nacht .raum.licht .el.glas { box-shadow: 0 0 14px 4px rgba(255,190,100,.7); background-color: rgba(255,215,150,.85); }
        .raum.licht .boden { background: rgba(255,200,100,.42); box-shadow: 0 0 40px rgba(255,190,90,.65), inset 0 0 30px rgba(255,230,160,.5); border-color: rgba(255,220,150,.8); }
        .raum.bewegt .boden { border-color: rgba(110,220,255,.95); box-shadow: 0 0 22px rgba(90,200,255,.7), inset 0 0 18px rgba(90,200,255,.35); }
        .raum.licht.bewegt .boden { box-shadow: 0 0 40px rgba(255,190,90,.65), 0 0 22px rgba(90,200,255,.7), inset 0 0 30px rgba(255,230,160,.5); }
        .raum.offen .boden { border-color: #ff5a4a; }
        .raum.gewaehlt .boden { border: 2px solid #fff; }
        .wand { position: absolute; height: calc(var(--wb) + var(--wf) * var(--f, 1)); transform-origin: 0 0; transform-style: preserve-3d; pointer-events: none;
          background: linear-gradient(rgba(170,190,230,.22), rgba(170,190,230,.06)); border-bottom: 1px solid rgba(200,215,245,.45); box-sizing: border-box; }
        ha-card.haus .wand { background: linear-gradient(var(--putz), var(--putz2)); border-bottom-color: rgba(245,235,215,.55); }
        ha-card.haus .mat-klinker > .wand { background: repeating-linear-gradient(0deg, var(--klinker) 0 5px, var(--fuge) 5px 6px); }
        ha-card.haus .mat-holz > .wand { background: repeating-linear-gradient(90deg, var(--holz) 0 7px, rgba(50,35,25,.9) 7px 8px); }
        ha-card.haus .mat-glas > .wand { background: repeating-linear-gradient(90deg, rgba(235,242,250,.6) 0 2px, rgba(160,205,240,.13) 2px 38px); border-bottom-color: rgba(235,242,250,.8); }
        ha-card.haus .mat-beton > .wand { background: linear-gradient(var(--beton), rgba(120,120,125,.2)); }
        ha-card.haus .raum.licht > .wand { box-shadow: inset 0 0 26px rgba(255,200,110,.55); }
        .raum.draussen .wand { display: none; }
        ha-card:not(.haus) .raum.licht .wand { background: linear-gradient(rgba(255,210,130,.38), rgba(255,210,130,.1)); }
        .decke { position: absolute; inset: 0; display: none; pointer-events: none; transform: translateZ(calc(var(--wf) * var(--f, 1)));
          background: rgba(88,94,108,.62); border: 1px solid rgba(210,215,230,.3); box-sizing: border-box; }
        ha-card.haus .decke { display: block; }
        .decke.solar { background: linear-gradient(90deg, rgba(150,170,210,.5) 1px, transparent 1px) 0 0 / 30px 100%,
          linear-gradient(0deg, rgba(150,170,210,.5) 1px, transparent 1px) 0 0 / 100% 50px, rgba(22,40,88,.88); }
        .dach { position: absolute; left: 0; top: 0; transform-style: preserve-3d; pointer-events: none; display: none; }
        .dachdreh { position: absolute; left: 0; top: 0; transform-style: preserve-3d; }
        ha-card.haus.mitdach .dach { display: block; }
        .dachflaeche { position: absolute; transform-style: preserve-3d; box-sizing: border-box; border: 1px solid rgba(190,165,150,.45);
          background: repeating-linear-gradient(0deg, transparent 0 15px, rgba(0,0,0,.16) 15px 16px), repeating-linear-gradient(90deg, var(--ziegel) 0 9px, var(--ziegel2) 9px 10px); }
        .dachflaeche[data-s="w"] { --ziegel: rgba(92,70,66,.62); --ziegel2: rgba(58,44,42,.62); }
        .dachflaeche[data-s="o"] { --ziegel: rgba(132,100,92,.55); --ziegel2: rgba(82,63,58,.55); }
        ha-card.nacht .dachflaeche[data-s] { --ziegel: rgba(62,60,76,.62); --ziegel2: rgba(38,36,50,.62); }
        .firstziegel { position: absolute; background: rgba(70,52,48,.92); border-radius: 3px; pointer-events: none; }
        .giebel { position: absolute; transform-style: preserve-3d; background: var(--putz); }
        .quader { position: absolute; transform-style: preserve-3d; pointer-events: none; }
        .quader > div { position: absolute; transform-origin: 0 0; background: repeating-linear-gradient(0deg, var(--klinker) 0 4px, var(--fuge) 4px 5px); }
        .quader > .deckel { background: rgba(45,38,36,.95); }
        ha-card:not(.haus) .quader.kaminzug { display: none; }
        .quader.kaminofen > .deckel { background: rgba(92,52,32,.95); }
        .vt { position: absolute; left: 0; top: 0; transform-style: preserve-3d; transform: translateZ(3px); pointer-events: none; }
        ha-card.haus .vt { transform: translateZ(var(--vz)); }
        .quader.vtkasten > div { background: linear-gradient(rgba(236,238,242,.96), rgba(200,204,212,.96)); box-shadow: inset 0 0 0 1px rgba(120,125,140,.8); }
        .quader.vtkasten > .deckel { background: rgba(225,228,234,.98); }
        ha-card.netzan .quader.vtkasten > div { box-shadow: inset 0 0 0 1px rgba(255,215,70,.9), 0 0 10px rgba(255,215,70,.55); }
        .vt.vorl .quader.vtkasten > div { opacity: .6; }
        .vtschild { display: none; }
        ha-card.netzan:not(.ohnenetz) .vtschild, .raum.imfokus .vtschild { display: block; }
        .vtname { font-size: 9px; font-weight: 700; color: #ffe08a; background: rgba(20,22,30,.72); padding: 1px 5px; border-radius: 6px; text-shadow: 0 1px 2px #000; }
        .luke { position: absolute; background: rgba(8,8,12,.85); border: 2px solid rgba(170,125,80,.95); box-sizing: border-box; transform: translateZ(1px); pointer-events: none; }
        .leiter { position: absolute; display: none; pointer-events: none; transform-origin: 50% 0; box-sizing: border-box;
          border-left: 2px solid rgba(200,145,80,.95); border-right: 2px solid rgba(200,145,80,.95);
          background: repeating-linear-gradient(0deg, transparent 0 7px, rgba(200,145,80,.95) 7px 9px); }
        ha-card.haus .leiter { display: block; }
        .deko { position: absolute; left: 0; top: 0; transform-style: preserve-3d; pointer-events: none; display: none; transition: transform .6s cubic-bezier(.3,.8,.3,1); }
        ha-card.haus .deko { display: block; }
        ha-card.ohnedraussen .deko, ha-card.fokus .deko { display: none; }
        .rasen { position: absolute; border-radius: 12px; transform: translateZ(-1px); background: radial-gradient(ellipse at 40% 30%, rgba(70,122,62,.55), rgba(34,68,38,.55)); }
        ha-card.nacht .rasen { background: radial-gradient(ellipse at 40% 30%, rgba(30,56,40,.6), rgba(14,28,20,.6)); }
        .gehweg { position: absolute; transform: translateZ(-1px); background: repeating-linear-gradient(90deg, rgba(170,170,176,.55) 0 29px, rgba(118,118,124,.55) 29px 30px); }
        .strasse { position: absolute; transform: translateZ(-1px);
          background: linear-gradient(90deg, rgba(45,47,52,.9) 0 30px, transparent 30px) 0 0 / 60px 100%, linear-gradient(transparent 46%, rgba(240,240,240,.7) 46% 54%, transparent 54%), rgba(45,47,52,.85); }
        .baum > div { font-size: var(--g); line-height: 1; filter: drop-shadow(0 6px 6px rgba(0,0,0,.5)); }
        ha-card.nacht .baum > div { filter: brightness(.4) drop-shadow(0 6px 6px rgba(0,0,0,.6)); }
        .leuchte i { position: absolute; left: -5px; top: -5px; width: 10px; height: 10px; border-radius: 50%; pointer-events: auto; cursor: pointer;
          background: rgba(120,120,130,.8); border: 1px solid rgba(220,220,230,.6); transition: background .6s, box-shadow .6s; }
        .leuchte.an i { background: rgb(var(--f, 255,205,130)); box-shadow: 0 0 10px 4px rgba(var(--f, 255,205,130), .85); }
        ha-card.nacht .leuchte.an i { box-shadow: 0 0 18px 8px rgba(var(--f, 255,205,130), .9); }
        .leuchte.weg i { opacity: .35; }
        .kegel { position: absolute; border-radius: 50%; transform: translateZ(1px); opacity: 0; pointer-events: none; transition: opacity .8s;
          background: radial-gradient(circle, rgba(var(--f, 255,205,130), .55), rgba(var(--f, 255,205,130), 0) 70%); }
        .kegel.an { opacity: .35; } ha-card.nacht .kegel.an { opacity: .85; }
        .band { position: absolute; transform-origin: 0 0; pointer-events: auto; cursor: pointer; background: rgba(140,140,150,.5); transition: background .6s, box-shadow .6s; }
        .band.an { background: rgb(var(--f, 255,205,130)); box-shadow: 0 0 12px 3px rgba(var(--f, 255,205,130), .8); }
        .band.eis { background: repeating-linear-gradient(90deg, rgba(200,210,230,.55) 0 2px, transparent 2px 9px); }
        .band.eis.an { background: repeating-linear-gradient(90deg, rgb(var(--f, 220,235,255)) 0 2px, transparent 2px 9px); box-shadow: none; filter: drop-shadow(0 0 4px rgb(var(--f, 220,235,255))); }
        .rauch i { position: absolute; left: -14px; top: -14px; width: 28px; height: 28px; border-radius: 50%; opacity: 0;
          background: radial-gradient(circle, rgba(205,208,218,.95) 0 30%, rgba(205,208,218,0) 72%); }
        .rauch.an i { animation: rauch 3.6s linear infinite; }
        .rauch.an i:nth-child(2) { animation-delay: 1.2s; } .rauch.an i:nth-child(3) { animation-delay: 2.4s; }
        @keyframes rauch { 0% { transform: translate(0,0) scale(.5); opacity: 0; } 15% { opacity: .85; } 100% { transform: translate(16px,-75px) scale(2.4); opacity: 0; } }
        .el { position: absolute; pointer-events: auto; cursor: pointer; transform-style: preserve-3d; box-sizing: border-box; }
        .el .fl { position: absolute; inset: 2px; transform-origin: 0 50%; transition: transform .9s ease, background .6s;
          background: linear-gradient(135deg, rgba(160,210,255,.6), rgba(90,140,210,.38)); }
        .el .rolla { position: absolute; left: 0; right: 0; bottom: 0; height: 0; transform: translateZ(1px); transition: height 1.2s ease;
          background: repeating-linear-gradient(0deg, rgba(196,200,210,.96) 0 3px, rgba(128,133,145,.96) 3px 4px); }
        .fenster, .schiebetuer, .dachfenster { background: rgba(18,26,40,.65); border: 2px solid rgba(238,242,250,.9); }
        .tuer { background: rgba(60,45,35,.7); border: 2px solid rgba(235,220,200,.85); }
        .tuer .fl { background: linear-gradient(rgba(150,105,70,.95), rgba(120,82,55,.95)); }
        .tuer.rot .fl { background: linear-gradient(rgba(175,45,40,.95), rgba(140,35,32,.95)); }
        .tor { background: rgba(25,25,30,.6); border: 2px solid rgba(225,225,232,.85); }
        .tor .rolla { background: repeating-linear-gradient(0deg, rgba(232,232,238,.96) 0 6px, rgba(150,150,160,.96) 6px 7px); }
        .el.offen { border-color: #ff5a4a; box-shadow: 0 0 12px rgba(255,90,74,.85); }
        .el.leuchtet:is(.fenster,.dachfenster,.schiebetuer) .fl { background: linear-gradient(135deg, rgba(255,226,160,.75), rgba(255,180,90,.55)); }
        ha-card.nacht .el:is(.fenster,.dachfenster,.schiebetuer):not(.leuchtet) .fl { background: linear-gradient(135deg, rgba(40,55,90,.82), rgba(20,28,50,.82)); }
        ha-card.nacht .el.leuchtet:is(.fenster,.dachfenster,.schiebetuer) { box-shadow: 0 0 18px 5px rgba(255,190,100,.75); }
        ha-card.nacht .el.leuchtet:is(.fenster,.dachfenster,.schiebetuer) .fl { background: linear-gradient(135deg, rgba(255,232,170,.98), rgba(255,175,80,.9)); }
        .el.offen .fl { background: linear-gradient(135deg, rgba(255,160,140,.65), rgba(255,90,74,.4)) !important; }
        .el.unklar { border-style: dashed; opacity: .75; }
        .dachfenster .fl { transform-origin: 100% 50%; }
        .dachfenster.ost .fl { transform-origin: 0 50%; }
        .klima { background: rgba(240,244,250,.94); border-radius: 3px; border: 1px solid rgba(150,160,180,.9); transform: translateZ(4px);
          display: flex; align-items: center; justify-content: center; font-size: 9px; line-height: 1; transition: box-shadow .6s; }
        .klima span { transform: scaleY(-1); }
        .klima.kuehlt { box-shadow: 0 0 14px 4px rgba(90,180,255,.95); }
        .klima.heizt { box-shadow: 0 0 14px 4px rgba(255,150,70,.95); }
        .klima.laeuft { animation: puls 2.4s ease-in-out infinite; }
        .schalter { background: rgba(244,244,240,.95); border: 1px solid rgba(140,140,150,.9); border-radius: 2px; transform: translateZ(2px); }
        .schalter.an { box-shadow: 0 0 9px 3px rgba(255,200,100,.95); }
        ha-card.fokus .raum:not(.imfokus) > .boden, ha-card.fokus .raum:not(.imfokus) > .wand, ha-card.fokus .raum:not(.imfokus) > .decke { opacity: .16; }
        ha-card.fokus .raum:not(.imfokus) .schild { display: none; }
        ha-card.einzel .leiste, ha-card.einzel .legende, ha-card.einzel .hinweis, ha-card.einzel .unterwegs { display: none; }
        ha-card.einzel { min-height: 240px; }
        ha-card.einzel .buehne { touch-action: pan-y; }
        /* Heizungsanlage */
        .anlage { position: absolute; left: 0; top: 0; transform-style: preserve-3d; pointer-events: none; }
        .quader.kessel > div { background: linear-gradient(rgba(238,238,242,.92), rgba(196,198,206,.92)); transition: box-shadow .6s; }
        .quader.kessel > .deckel { background: rgba(215,216,222,.95); }
        .anlage.brennt .quader.kessel > div { box-shadow: inset 0 0 16px rgba(255,120,40,.95); }
        .anlage.brennt2 .quader.kessel > div { box-shadow: inset 0 0 26px rgba(255,80,20,1); }
        .quader.speicher > div { background: linear-gradient(rgba(var(--wt, 120,140,190), .95), rgba(var(--wt, 120,140,190), .7)); border-radius: 3px; }
        .quader.speicher > .deckel { border-radius: 50%; }
        .flamme { display: none; } .anlage.brennt .flamme { display: block; }
        .flamme > div { font-size: 22px; animation: flackern .5s ease-in-out infinite alternate; }
        @keyframes flackern { from { transform: translate(-50%, -100%) scale(.9); } to { transform: translate(-50%, -100%) scale(1.12); } }
        .hzginfo > div { font: 700 10px var(--ha-font-family-body, sans-serif); color: #ffe0c8; background: rgba(30,16,10,.72); border-radius: 6px; padding: 2px 6px; white-space: nowrap; }
        .rohr { position: absolute; transform-origin: 0 0; pointer-events: none; background: rgba(165,170,180,.8); }
        .rohr.senk { width: 5px; } .rohr.waag { height: 5px; }
        .rohr.vorlauf { background: rgba(200,90,70,.65); } .rohr.ruecklauf { background: rgba(70,120,200,.65); }
        .rohr.ladung { background: rgba(220,140,60,.6); } .rohr.zirk { background: rgba(200,110,190,.55); }
        .anlage.pumpe .rohr.senk.vorlauf { background: repeating-linear-gradient(0deg, #ff5a36 0 8px, #ffb08a 8px 14px); animation: hoch .5s linear infinite; }
        .anlage.pumpe .rohr.senk.ruecklauf { background: repeating-linear-gradient(0deg, #3d8bff 0 8px, #a9cbff 8px 14px); animation: runter .6s linear infinite; }
        .anlage.ladung .rohr.waag.ladung { background: repeating-linear-gradient(90deg, #ff9a2e 0 8px, #ffd39a 8px 14px); animation: quer .5s linear infinite; }
        .anlage.zirk .rohr.senk.zirk { background: repeating-linear-gradient(0deg, #e05ad0 0 8px, #f5b5ec 8px 14px); animation: hoch .8s linear infinite; }
        @keyframes hoch { from { background-position: 0 0; } to { background-position: 0 14px; } }
        @keyframes runter { from { background-position: 0 14px; } to { background-position: 0 0; } }
        @keyframes quer { from { background-position: 0 0; } to { background-position: 14px 0; } }
        ha-card:not(.haus) .rohr.senk, ha-card:not(.haus) .hzginfo { display: none; }
        /* Rauchmelder */
        .rauchmelder { display: none; position: absolute; left: 50%; top: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
          transform: translateZ(calc(var(--wb) + var(--wf) * var(--rh, 1) - 2px)); pointer-events: none;
          background: rgba(240,240,245,.25); border: 1px dashed rgba(240,240,245,.55); box-sizing: border-box; }
        .rauchmelder.geplant, .rauchmelder.aktiv { display: block; }
        .rauchmelder.aktiv { background: rgba(245,245,248,.95); border: 1px solid rgba(180,180,190,.9); }
        .rauchmelder.aktiv i { position: absolute; left: 6px; top: 6px; width: 3px; height: 3px; border-radius: 50%; background: #3ee07a; animation: led 4s steps(1) infinite; }
        @keyframes led { 0% { opacity: 1; } 8% { opacity: 0; } }
        .rauchmelder.alarm { background: #ff3b30; border-color: #fff; box-shadow: 0 0 24px 10px rgba(255,59,48,.9); animation: alarm .5s steps(2) infinite; }
        @keyframes alarm { 50% { box-shadow: 0 0 6px 2px rgba(255,59,48,.4); } }
        .raum.feuer .boden { background: rgba(255,59,48,.55); box-shadow: 0 0 50px rgba(255,59,48,.9), inset 0 0 30px rgba(255,120,80,.6); animation: alarm .5s steps(2) infinite; }
        .alarmbanner { display: none; position: absolute; left: 50%; top: 54px; transform: translateX(-50%); z-index: 4; padding: 8px 16px; border-radius: 12px;
          background: #d62a20; color: #fff; font: 800 14px var(--ha-font-family-body, sans-serif); box-shadow: 0 6px 24px rgba(214,42,32,.6); animation: alarm .8s steps(2) infinite; }
        .alarmbanner.an { display: block; }
        .netzcanvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
        ha-card.ohneebenen .netzcanvas, ha-card.fokus .netzcanvas { display: none; }
        .netzinfo { position: absolute; right: 12px; top: 54px; z-index: 3; font: 600 12px var(--ha-font-family-body, sans-serif); color: #c4f0ff;
          background: rgba(10,20,30,.8); border: 1px solid rgba(90,200,255,.45); border-radius: 10px; padding: 5px 10px; }
        ha-card.ohneebenen .netzinfo, ha-card.fokus .netzinfo, ha-card.einzel .netzinfo { display: none; }
        .netzinfo { white-space: pre-line; line-height: 1.45; text-align: right; font-size: 11px; max-width: 42%; }
        .rinfo .f-ok { color: #8fdcab; } .rinfo .f-mittel { color: #ffd36b; } .rinfo .f-hoch { color: #ff6b5a; font-weight: 700; }
        .handy .netzinfo { top: auto; bottom: 30px; left: 8px; right: auto; }
        /* Netz an: Fassaden und Dach durchsichtiger, damit Geräte und Pakete gut zu sehen sind */
        ha-card.netzan { --putz: rgba(238,232,220,.15); --putz2: rgba(238,232,220,.07); --klinker: rgba(160,78,60,.45); --fuge: rgba(210,200,190,.3); --holz: rgba(135,92,58,.45); }
        ha-card.netzan .dachflaeche[data-s] { --ziegel: rgba(92,70,66,.22); --ziegel2: rgba(58,44,42,.22); }
        ha-card.haus .szene, ha-card.einzel .szene { top: 54%; }
        ha-card:not(.handy) .hinweis { display: none; }
        @keyframes puls { 50% { filter: brightness(1.25); } }
        .schild { position: absolute; left: 50%; top: 50%; transform-style: preserve-3d; pointer-events: none; }
        .schild > div { position: absolute; transform: translate(-50%, -100%); text-align: center; white-space: nowrap; font-family: var(--ha-font-family-body, sans-serif); }
        .rname { font-size: 11px; font-weight: 700; color: #f2f5fb; text-shadow: 0 1px 3px #000; }
        .schild > .inhalt { background: rgba(10,13,20,.62); border: 1px solid rgba(255,255,255,.1); border-radius: 9px; padding: 1px 7px 2px; line-height: 1.25; }
        .schild > .inhalt:empty { display: none; }
        ha-card.netzan .schild > .inhalt { opacity: .8; }
        ha-card.netzan .schild > .inhalt .rinfo { display: none; }
        .rinfo { font-size: 11px; color: #cfd8ea; text-shadow: 0 1px 3px #000; }
        .rinfo .warm { color: #ffb36b; } .rinfo .rot { color: #ff6b5a; }
        .pers { display: inline-block; font-size: 20px; filter: drop-shadow(0 2px 4px #000); margin: 0 1px; }
        .pers small { display: block; font-size: 9px; font-weight: 700; color: #fff; text-shadow: 0 1px 3px #000; margin-top: -3px; }
        .leiste { position: absolute; left: 12px; top: 12px; display: flex; flex-wrap: wrap; gap: 6px; z-index: 3; }
        .leiste button { border: 1px solid rgba(255,255,255,.16); background: rgba(20,24,34,.8); color: #e8ecf4; border-radius: 999px; padding: 6px 12px; font: 600 12px var(--ha-font-family-body, sans-serif); cursor: pointer; }
        .leiste button.an { background: rgba(201,165,92,.35); border-color: rgba(201,165,92,.7); }
        .legende { position: absolute; left: 12px; bottom: 10px; right: 30%; z-index: 3; font: 11px var(--ha-font-family-body, sans-serif); color: #c9d2e3; display: flex; gap: 4px 12px; flex-wrap: wrap; }
        .legende [data-l] { display: none; }
        ha-card.netzan:not(.ohnenetz) .legende [data-l="netz"], ha-card.mitrohren .legende [data-l="heiz"] { display: inline; }
        .legende i { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: 5px; vertical-align: -1px; }
        .info { position: absolute; right: 12px; top: 12px; width: 290px; max-height: calc(100% - 24px); overflow: auto; z-index: 3; background: rgba(16,19,27,.92);
          border: 1px solid rgba(255,255,255,.12); border-radius: 16px; padding: 12px 14px; color: #e8ecf4; font: 13px var(--ha-font-family-body, sans-serif); display: none; }
        .info.zeigen { display: block; }
        /* ── Raum-Steuerung im LCARS-Stil ── */
        .lcars { display: none; position: absolute; z-index: 6; top: 56px; right: 12px; bottom: 12px; width: min(600px, 62%); overflow: hidden;
          background: #000; border-radius: 22px; box-shadow: 0 10px 40px rgba(0,0,0,.7);
          --o: #ff9c00; --p: #ffcc99; --l: #cc99cc; --b: #9999ff; --r: #e0605a; --h: #99ccff; --g: #e8c440;
          font-family: Antonio, 'Oswald', 'Bebas Neue', 'Roboto Condensed', 'Arial Narrow', sans-serif; font-stretch: condensed; text-transform: uppercase; color: var(--o); }
        .lcars.zeigen { display: grid; grid-template-columns: 74px 1fr; grid-template-rows: 64px 1fr; }
        .lcars.voll, .handy .lcars, ha-card.einzel .lcars { top: 0; right: 0; bottom: 0; left: 0; width: auto; border-radius: 0; }
        .lc-ecke { grid-column: 1; grid-row: 1; background: var(--l); border-radius: 36px 0 0 0; position: relative; }
        .lc-ecke::after { content: ''; position: absolute; right: 0; bottom: 0; width: 22px; height: 18px; background: #000; border-radius: 18px 0 0 0; }
        .lc-kopf { grid-column: 2; grid-row: 1; display: flex; align-items: flex-start; gap: 6px; padding: 0 10px 0 6px; }
        .lc-balken { height: 18px; border-radius: 0 9px 9px 0; flex: 0 0 auto; }
        .lc-titel { flex: 1 1 auto; font-size: 30px; font-weight: 700; letter-spacing: .04em; line-height: 1; padding: 0 6px; color: var(--o); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 14px; }
        .lc-knopf { text-transform: inherit; flex: 0 0 auto; border: none; border-radius: 16px; padding: 7px 14px; font: inherit; font-size: 14px; font-weight: 700; letter-spacing: .06em; cursor: pointer; color: #000; background: var(--b); margin-top: 6px; }
        .lc-knopf.zu { background: var(--r); }
        .lc-knopf.nav { padding: 7px 11px; background: var(--p); }
        .lc-titel[data-act], .lc-ecke[data-act] { cursor: pointer; }
        .handy .lc-titel { font-size: 24px; }
        .lc-seite { grid-column: 1; grid-row: 2; display: flex; flex-direction: column; gap: 5px; padding-top: 5px; overflow: hidden; }
        .lc-seite span { display: block; color: #000; font-size: 12px; font-weight: 700; text-align: right; padding: 6px 8px 4px; cursor: pointer; letter-spacing: .05em; }
        .lc-seite span:last-child { flex: 1 1 auto; border-radius: 0 0 0 36px; }
        .lc-inhalt { grid-column: 2; grid-row: 2; overflow-y: auto; padding: 8px 12px 16px 12px; -webkit-overflow-scrolling: touch; }
        .lc-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
        .lc-chip { border: 2px solid var(--p); color: var(--p); border-radius: 12px; padding: 2px 10px; font-size: 13px; letter-spacing: .05em; }
        .lc-chip.rot { border-color: var(--r); color: var(--r); } .lc-chip.gelb { border-color: var(--g); color: var(--g); }
        .lc-sek { margin: 10px 0 4px; display: flex; align-items: center; gap: 8px; color: var(--l); font-size: 14px; letter-spacing: .12em; }
        .lc-sek::after { content: ''; flex: 1; height: 6px; border-radius: 3px; background: currentColor; opacity: .7; }
        .lc-raster { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
        .lc-kachel { display: flex; flex-direction: column; gap: 6px; }
        .lc-kachel.breit { grid-column: span 2; }
        .handy .lc-kachel.breit { grid-column: 1 / -1; }
        .lc-taste { text-transform: inherit; border: none; border-radius: 22px; min-height: 46px; padding: 6px 16px; font: inherit; font-size: 16px; font-weight: 700; letter-spacing: .05em;
          text-align: right; color: #000; background: var(--c, var(--o)); cursor: pointer; display: flex; flex-direction: column; align-items: flex-end; justify-content: center;
          filter: saturate(.45) brightness(.55); transition: filter .25s, transform .08s, box-shadow .25s; -webkit-tap-highlight-color: transparent; }
        .lc-taste, .lc-name span { overflow-wrap: anywhere; overflow: hidden; }
        .handy .lc-knopf[data-act="voll"], ha-card.einzel .lc-knopf[data-act="voll"] { display: none; }
        .lc-taste small { font-size: 12px; opacity: .85; letter-spacing: .04em; }
        .lc-taste .lc-leute { display: block; font-size: 15px; font-weight: 700; line-height: 1.15; margin-bottom: 2px; }
        .lc-taste.an { filter: none; box-shadow: 0 0 14px rgba(255,170,60,.35); }
        .lc-taste.neutral { filter: none; }
        .lc-taste:active { transform: scale(.97); }
        .lc-taste.scharf { filter: none; background: var(--r) !important; animation: lcblink .5s steps(2) infinite; }
        @keyframes lcblink { 50% { opacity: .55; } }
        .lc-reihe { display: flex; gap: 6px; }
        .lc-reihe .lc-taste { flex: 1; min-height: 40px; align-items: center; font-size: 15px; filter: none; }
        .lc-reihe .lc-taste.aus { filter: saturate(.45) brightness(.55); }
        .lc-name { display: flex; justify-content: space-between; color: var(--p); font-size: 15px; letter-spacing: .05em; padding: 0 4px; }
        .lc-name small { color: var(--h); }
        .lc-regler { width: 100%; accent-color: var(--o); height: 22px; margin: 0; }
        .lc-temp { display: flex; align-items: center; gap: 8px; }
        .lc-temp b { flex: 1; text-align: center; font-size: 34px; color: var(--h); letter-spacing: .02em; }
        .lc-temp .lc-taste { flex: 0 0 64px; align-items: center; font-size: 26px; filter: none; }
        .lc-zeile { display: flex; justify-content: space-between; gap: 8px; border-bottom: 1px solid rgba(255,156,0,.25); padding: 5px 4px; color: var(--p); font-size: 14px; letter-spacing: .04em; cursor: pointer; }
        .lc-zeile span:last-child { color: var(--h); }
        .lc-zeile .rot { color: var(--r); }
        ha-card.lcarsan .netzinfo, ha-card.lcarsan .alarmbanner { visibility: hidden; }
        /* ── Stil „Borg“: Kubus-Gitter, grünes Leuchten, abgeschrägte Kanten ── */
        .lcars.borg { --o: #3dff7a; --p: #a8ffbf; --l: #1fd65f; --b: #7dffa8; --r: #ff3b30; --h: #b8ffd2; --g: #d8ff3d;
          font-family: 'Share Tech Mono', 'OCR A Std', Consolas, 'DejaVu Sans Mono', monospace; font-stretch: normal; color: var(--o);
          background: radial-gradient(ellipse at 30% 0%, rgba(30,120,60,.25), transparent 60%),
            linear-gradient(rgba(61,255,122,.06) 1px, transparent 1px) 0 0 / 22px 22px, linear-gradient(90deg, rgba(61,255,122,.06) 1px, transparent 1px) 0 0 / 22px 22px, #030603;
          border-radius: 0; border: 1px solid rgba(61,255,122,.35); box-shadow: 0 0 30px rgba(61,255,122,.18), inset 0 0 40px rgba(0,0,0,.9);
          clip-path: polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px); }
        .lcars.borg::before { content: ''; position: absolute; left: 0; right: 0; height: 120px; pointer-events: none; z-index: 2;
          background: linear-gradient(transparent, rgba(61,255,122,.07), transparent); animation: borgscan 6s linear infinite; }
        @keyframes borgscan { from { top: -120px; } to { top: 100%; } }
        .lcars.borg::after { content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 2; background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px); }
        .borg .lc-ecke { border-radius: 0; background: linear-gradient(135deg, #1a221b, #0a0f0b); border-right: 1px solid rgba(61,255,122,.4); border-bottom: 1px solid rgba(61,255,122,.4);
          clip-path: polygon(18px 0, 100% 0, 100% 100%, 0 100%, 0 18px); }
        .borg .lc-ecke::after { width: 26px; height: 26px; right: 18px; bottom: 16px; border-radius: 50%; background: radial-gradient(circle, #9dffbf 0 18%, #3dff7a 30%, rgba(61,255,122,.15) 62%, transparent 70%);
          box-shadow: 0 0 16px #3dff7a; animation: borgauge 2.4s ease-in-out infinite; }
        @keyframes borgauge { 50% { opacity: .45; box-shadow: 0 0 4px #3dff7a; } }
        .borg .lc-balken { border-radius: 0; height: 4px; margin-top: 30px; background: var(--o) !important; box-shadow: 0 0 8px var(--o); opacity: .7; }
        .borg .lc-titel { color: var(--o); letter-spacing: .22em; font-size: 24px; margin-top: 20px; text-shadow: 0 0 10px rgba(61,255,122,.8); }
        .borg .lc-knopf { border-radius: 0; background: transparent; color: var(--o); border: 1px solid var(--o); box-shadow: inset 0 0 8px rgba(61,255,122,.35); font-size: 12px;
          clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px); }
        .borg .lc-knopf.zu { color: var(--r); border-color: var(--r); box-shadow: inset 0 0 8px rgba(255,59,48,.35); }
        .borg .lc-seite { gap: 3px; padding: 6px 6px 0 0; }
        .borg .lc-seite span { background: rgba(10,18,11,.9) !important; color: var(--o); border-left: 3px solid var(--o); font-size: 11px; text-align: left; border-radius: 0 !important;
          text-shadow: 0 0 6px rgba(61,255,122,.6); }
        .borg .lc-seite span:last-child { background: repeating-linear-gradient(0deg, rgba(61,255,122,.08) 0 2px, transparent 2px 9px) !important; border-left-color: rgba(61,255,122,.3); }
        .borg .lc-chip { border-radius: 0; border-width: 1px; background: rgba(61,255,122,.06); text-shadow: 0 0 6px currentColor; font-size: 12px; }
        .borg .lc-sek { letter-spacing: .25em; font-size: 12px; text-shadow: 0 0 8px currentColor; }
        .borg .lc-sek::before { content: '▣'; } .borg .lc-sek::after { height: 1px; opacity: .6; background: repeating-linear-gradient(90deg, currentColor 0 6px, transparent 6px 10px); }
        .borg .lc-taste { border-radius: 0; background: rgba(8,16,9,.92) !important; color: var(--c, var(--o)); border: 1px solid color-mix(in srgb, var(--c, var(--o)) 55%, transparent);
          clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px); filter: none; opacity: .55; text-shadow: 0 0 6px currentColor; font-size: 13px; letter-spacing: .06em; overflow-wrap: normal; word-break: normal; hyphens: auto; }
        .borg .lc-taste.an, .borg .lc-taste.neutral, .borg .lc-reihe .lc-taste, .borg .lc-temp .lc-taste { opacity: 1; }
        .borg .lc-taste.an { background: color-mix(in srgb, var(--c, var(--o)) 22%, #050a05) !important; box-shadow: inset 0 0 18px color-mix(in srgb, var(--c, var(--o)) 45%, transparent), 0 0 12px color-mix(in srgb, var(--c, var(--o)) 35%, transparent); }
        .borg .lc-reihe .lc-taste.aus { opacity: .45; }
        .borg .lc-taste.scharf { background: rgba(60,6,4,.95) !important; color: #ff6b5a; border-color: #ff3b30; }
        .borg .lc-temp b { color: var(--o); text-shadow: 0 0 14px rgba(61,255,122,.8); font-weight: 400; }
        .borg .lc-name { color: var(--p); font-size: 13px; letter-spacing: .12em; } .borg .lc-name small { color: var(--o); }
        .borg .lc-zeile { border-bottom: 1px dashed rgba(61,255,122,.25); color: var(--p); font-size: 13px; letter-spacing: .1em; }
        .borg .lc-regler { accent-color: #3dff7a; }
        .info h3 { margin: 0 0 6px; font-size: 16px; }
        .info .zeile { display: flex; justify-content: space-between; gap: 8px; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,.06); cursor: default; }
        .info .zeile.klick { cursor: pointer; } .info .zeile.klick:hover { color: #ffd88a; }
        .info .zu { position: absolute; right: 10px; top: 8px; cursor: pointer; opacity: .7; }
        .info .ueber { margin-top: 8px; opacity: .7; font-size: 11px; }
        .unterwegs { position: absolute; right: 12px; bottom: 10px; z-index: 3; font: 12px var(--ha-font-family-body, sans-serif); color: #c9d2e3; text-align: right; }
        .hinweis { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); z-index: 2; font: 11px var(--ha-font-family-body, sans-serif); color: rgba(200,210,230,.45); white-space: nowrap; }
        .kurz { display: none; }
        /* Handy: Leiste wischbar in einer Zeile, Details als Blatt von unten, keine Legende */
        ha-card.handy { min-height: 420px; }
        .handy .leiste { right: 8px; left: 8px; top: 8px; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
        .handy .leiste::-webkit-scrollbar { display: none; }
        .handy .leiste button { flex: 0 0 auto; padding: 8px 12px; font-size: 13px; }
        .handy .lang { display: none; } .handy .kurz { display: inline; }
        .handy .legende { display: none; }
        .handy .unterwegs { bottom: 30px; right: 8px; }
        .handy .info { left: 8px; right: 8px; top: auto; bottom: 8px; width: auto; max-height: 48%; border-radius: 18px 18px 14px 14px; font-size: 14px; }
        .handy .info .zeile { padding: 7px 0; }
        .handy .rname { font-size: 13px; } .handy .rinfo { font-size: 12px; } .handy .pers { font-size: 24px; }
      </style>
      <ha-card>
        <div class="leiste" id="leiste"></div>
        <div class="buehne" id="buehne"><div class="szene" id="szene"></div></div>
        <div class="legende"><span><i style="background:rgba(255,200,100,.8)"></i>Licht an</span><span><i style="border:2px solid #6cd4ff"></i>Bewegung/Anwesenheit</span><span><i style="border:2px solid #ff5a4a"></i>Fenster/Tür offen</span><span><i style="background:rgba(196,200,210,.95)"></i>Rollladen</span><span>❄ Klima</span><span>🔥 Heizung heizt</span><span>🤖 Saugroboter</span><span data-l="netz"><i style="background:#2bb8f0;border-radius:50%"></i>Shelly</span><span data-l="netz"><i style="background:#9a6cf0;border-radius:50%"></i>WLAN</span><span data-l="netz"><i style="background:#ffd746;border-radius:50%"></i>Zigbee</span><span data-l="netz"><i style="background:#ff7d5f;border-radius:50%"></i>DECT</span><span data-l="netz"><i style="border:2px solid #6effd7;border-radius:50%"></i>AP (antippen = Geräte)</span><span data-l="netz"><i style="background:rgba(110,255,215,.7);height:3px"></i>LAN-Kabel</span><span data-l="netz"><i style="background:rgba(90,255,140,.8);height:3px"></i>Internet</span><span data-l="netz"><i style="background:#e0392b;border-radius:50%"></i>offline</span><span data-l="heiz"><i style="background:#ff5f3c;height:3px"></i>Vorlauf</span><span data-l="heiz"><i style="background:#4696ff;height:3px"></i>Rücklauf</span><span><i style="border:1px dashed #eee;border-radius:50%"></i>Rauchmelder (vorbereitet)</span></div>
        <div class="unterwegs" id="unterwegs"></div>
        <div class="netzinfo" id="netzinfo"></div>
        <div class="alarmbanner" id="alarmbanner"></div>
        <div class="hinweis"><span class="lang">Ziehen = drehen · Mausrad = zoomen · Raum oder Fenster anklicken · Lage geschätzt bis zu den Scans</span><span class="kurz">1 Finger drehen · 2 Finger zoomen · antippen</span></div>
        <div class="info" id="info"></div>
        <div class="lcars" id="lcars"></div>
      </ha-card>`;
      // Leiste
      const L = R.getElementById('leiste');
      const KURZ = { alle: 'Alle', keller: 'Keller', eg: 'EG', anbau: 'Anbau', og: 'OG', dg: 'DG' };
      const knoepfe = [['alle', '<span class="lang">Alle Etagen</span><span class="kurz">Alle</span>'], ...ETAGEN.map((e) => [e.id, `<span class="lang">${e.name}</span><span class="kurz">${KURZ[e.id] || e.name}</span>`])];
      const schalter = Array.isArray(this._c.schalter) ? this._c.schalter : [];
      L.innerHTML = knoepfe.map(([id, n]) => `<button data-f="${id}">${n}</button>`).join('')
        + '<button data-x="haus">🏠 Haus</button><button data-x="dach">⛰ Dach</button><button data-x="spreiz">↕ <span class="lang">Auseinander</span><span class="kurz">Etagen</span></button>'
        + '<button data-x="draussen">🌳 Draußen</button><button data-x="netz">📶 <span class="nz">Shelly</span></button><button data-x="heiz">🔥 Rohre</button><button data-x="reset">⟲ Ansicht</button><button data-x="raeume">☰ Räume</button>'
        + schalter.map((s) => `<button data-s="${esc(s.entity)}">${esc(s.name || s.entity)}</button>`).join('');
      L.addEventListener('click', (ev) => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.s) { if (this._h) this._h.callService('homeassistant', 'toggle', { entity_id: b.dataset.s }); return; }
        if (b.dataset.f) this._filter = b.dataset.f;
        if (b.dataset.x === 'haus') { this._spreiz = 1; this._filter = 'alle'; }
        if (b.dataset.x === 'spreiz') { this._spreiz = 2.6; this._filter = 'alle'; }
        if (b.dataset.x === 'dach') this._dach = !this._dach;
        if (b.dataset.x === 'draussen') this._draussen = !this._draussen;
        if (b.dataset.x === 'netz') this._netzModus = (this._netzModus + 1) % 3;
        if (b.dataset.x === 'heiz') this._heizModus = this._heizModus ? 0 : 1;
        if (b.dataset.x === 'raeume') { this._auswahl = '__alle'; this._apWahl = null; this._update(); return; }
        if (b.dataset.x === 'reset') { this._az = -8; this._el = 55; this._zoom = this._grundZoom(); this._spreiz = 1; this._dach = true; this._filter = 'alle'; }
        this._flug(); this._kamera(); this._etagen(); this._knoepfe();
      });
      // Szene aufbauen
      const S = R.getElementById('szene');
      const maxX = Math.max(...this._raeume.map((r) => r.x + r.w)), maxY = Math.max(...this._raeume.map((r) => r.y + r.h));
      this._mitte = [maxX * U / 2, maxY * U / 2];
      const [mx, my] = this._mitte;
      // Haus-Ansicht: Kamera auf die Mitte des Gebäudes (ohne Garten/Hof) richten
      const innen = this._raeume.filter((r) => !r.draussen);
      if (innen.length) {
        const bx0 = Math.min(...innen.map((r) => r.x)), bx1 = Math.max(...innen.map((r) => r.x + r.w));
        const by0 = Math.min(...innen.map((r) => r.y)), by1 = Math.max(...innen.map((r) => r.y + r.h));
        this._basisPos = [(bx0 + bx1) / 2 * U - mx, (by0 + by1) / 2 * U - my, 1.5 * HOEHE];
      }
      this._etagenEl = {};
      for (const et of ETAGEN) {
        const raeume = this._raeume.filter((r) => r.etage === et.id); if (!raeume.length) continue;
        const el = document.createElement('div'); el.className = 'etage'; el.dataset.e = et.id;
        const x0 = Math.min(...raeume.map((r) => r.x)), y0 = Math.min(...raeume.map((r) => r.y));
        const x1 = Math.max(...raeume.filter((r) => !r.draussen).map((r) => r.x + r.w), x0 + 1), y1 = Math.max(...raeume.filter((r) => !r.draussen).map((r) => r.y + r.h), y0 + 1);
        el.innerHTML = `<div class="platte" style="left:${x0 * U - 8 - mx}px;top:${y0 * U - 8 - my}px;width:${(x1 - x0) * U + 16}px;height:${(y1 - y0) * U + 16}px"></div>`
          + `<div class="etagenname" style="left:${x0 * U - mx}px;top:${y0 * U - 30 - my}px">${et.name.toUpperCase()}</div>`;
        for (const r of raeume) {
          const rd = document.createElement('div'); rd.className = 'raum' + (r.draussen ? ' draussen' : '') + ' mat-' + (r.mat || (r.etage === 'keller' ? 'beton' : 'putz')); rd.dataset.a = r.area; rd.dataset.dz = r.dz || 0;
          const w = r.w * U, hh = r.h * U, f = r.f != null ? r.f : 1;
          rd.style.cssText = `left:${r.x * U - mx}px;top:${r.y * U - my}px;width:${w}px;height:${hh}px;--f:${f}`;
          const wand = (k, left, top, breite) => `<div class="wand" data-w="${k}" data-b="${breite}" style="left:${left}px;top:${top}px;width:${breite}px;transform:${WAND_TF[k]}"></div>`;
          rd.innerHTML = `<div class="boden"></div>`
            + wand('n', 0, 0, w) + wand('s', 0, hh, w) + wand('w', 0, 0, hh) + wand('o', w, 0, hh)
            + (r.dach === 'flach' ? `<div class="decke${r.solar ? ' solar' : ''}"></div>` : '')
            + (r.luke ? `<div class="luke" style="left:${(r.luke.x - r.x) * U}px;top:${(r.luke.y - r.y) * U}px;width:${r.luke.w * U}px;height:${r.luke.h * U}px"></div>` : '')
            + (r.leiter ? `<div class="leiter" style="left:${(r.leiter.x - r.x) * U}px;top:${(r.leiter.y - r.y) * U}px;width:${(r.leiter.b || 0.5) * U}px;height:${Math.hypot(HOEHE, (r.leiter.lauf || 1) * U)}px;transform:translateZ(${HOEHE}px) rotateX(${-Math.atan2(HOEHE, (r.leiter.lauf || 1) * U) * 180 / Math.PI}deg)"></div>` : '')
            + (r.draussen ? '' : `<div class="rauchmelder${RAUCHMELDER.includes(r.area) ? ' geplant' : ''}" style="--rh:${r.f != null && r.f < 0.6 ? 0.75 : (r.f != null ? r.f : 1)}"><i></i></div>`)
            + (r.kamin ? quader((r.kamin.x - r.x) * U, (r.kamin.y - r.y) * U, r.kamin.w * U, r.kamin.d * U, 0, 0.35 * HOEHE, 'kaminofen')
              + quader((r.kamin.x - r.x + 0.1) * U, (r.kamin.y - r.y + 0.1) * U, (r.kamin.w - 0.2) * U, (r.kamin.d - 0.2) * U, 0.35 * HOEHE, ((r.f || 1) - 0.35) * HOEHE + 42, 'kaminzug') : '')
            + (r.area === HEIZUNG.raum && !this._einzel ? this._anlageHtml() : '')
            + `<div class="schild"><div class="inhalt"></div></div>`
            + VERTEILER.filter((v) => v.raum === r.area).map((v) => {
              const quer = v.wand === 'n' || v.wand === 's', bw = (quer ? 0.6 : 0.16) * U, bd = (quer ? 0.16 : 0.6) * U;
              const l = (v.x - r.x) * U - bw / 2, t = (v.y - r.y) * U - bd / 2;
              return `<div class="vt${v.vorlaeufig ? ' vorl' : ''}" style="--vz:${v.z * HOEHE / 3.5}px">${quader(l, t, bw, bd, 0, 0.75 * HOEHE / 3.5, 'vtkasten')}</div>`
                + `<div class="schild vtschild" data-z="${(v.z + 1.1) * HOEHE / 3.5}" style="left:${(v.x - r.x) * U}px;top:${(v.y - r.y) * U}px"><div class="vtname">⚡ ${esc(v.name)}</div></div>`;
            }).join('');
          rd.addEventListener('click', (ev) => {
            if (this._bewegt) return; ev.stopPropagation();
            if (this._einzel) { this._auswahl = this._auswahl ? null : r.area; this._update(); return; }
            this._auswahl = r.area; this._apWahl = null; if (!this._handy()) this._fokusSetzen(r); this._update();
          });
          el.appendChild(rd);
        }
        S.appendChild(el); this._etagenEl[et.id] = { el, z: et.z };
      }
      // Dächer (nur Haus-Ansicht)
      this._dachEl = {};
      for (const d of this._daecher) {
        const g = document.createElement('div'); g.className = 'dach'; g.dataset.z = d.z + d.knie;
        // drehen: Dach lokal mit First in y-Richtung bauen und um 90° um die Grundriss-Mitte drehen (First Ost–West)
        const cx = d.x + d.w / 2, cy = d.y + d.h / 2, lw = d.drehen ? d.h : d.w, lh = d.drehen ? d.w : d.h;
        const L = { x: cx - lw / 2, y: cy - lh / 2, w: lw, h: lh };
        const lokal = (wx, wy) => (d.drehen ? [cx + (wy - cy), cy - (wx - cx)] : [wx, wy]);
        const b = lw / 2 * U, rise = d.first * HOEHE, Lp = Math.hypot(b, rise), th = Math.atan2(rise, b) * 180 / Math.PI;
        const X = L.x * U - mx, Y = L.y * U - my, H = lh * U, W = lw * U, knie = d.knie * HOEHE;
        const k = (knie / (knie + rise) * 100).toFixed(2);
        const giebel = (top) => `<div class="giebel" style="left:${X}px;top:${top}px;width:${W}px;height:${knie + rise}px;transform-origin:0 0;transform:translateZ(${-knie}px) rotateX(90deg);clip-path:polygon(0 0,100% 0,100% ${k}%,50% 100%,0 ${k}%)"></div>`;
        const teile = `<div class="dachflaeche" data-s="w" style="left:${X}px;top:${Y}px;width:${Lp}px;height:${H}px;transform-origin:0 0;transform:rotateY(${-th}deg)"></div>`
          + `<div class="dachflaeche" data-s="o" style="left:${X + W - Lp}px;top:${Y}px;width:${Lp}px;height:${H}px;transform-origin:100% 0;transform:rotateY(${th}deg)"></div>`
          + giebel(Y).replace('class="giebel"', 'class="giebel" data-g="n"') + giebel(Y + H).replace('class="giebel"', 'class="giebel" data-g="s"')
          + `<div class="firstziegel" style="left:${X + W / 2 - 4}px;top:${Y - 2}px;width:8px;height:${H + 4}px;transform:translateZ(${rise + 1}px)"></div>`;
        g.innerHTML = d.drehen ? `<div class="dachdreh" style="transform-origin:${cx * U - mx}px ${cy * U - my}px;transform:rotateZ(90deg)">${teile}</div>` : teile;
        const km = d.id === 'altbau' && !this._einzel ? DEKO.kamin : null;
        if (km) {
          const q = d.drehen ? [km.y + km.d / 2, d.y, d.h] : [km.x + km.w / 2, d.x, d.w];
          const abst = Math.min(q[0] - q[1], q[1] + q[2] - q[0]), basis = Math.min(1, abst / (q[2] / 2)) * rise - 12, hk = rise + 28 - basis;
          const kl = km.x * U - mx, kt = km.y * U - my, kw = km.w * U, kd = km.d * U;
          g.insertAdjacentHTML('beforeend', quader(kl, kt, kw, kd, basis, hk, 'kamin')
            + `<div class="schild rauch" data-z="${basis + hk + 2}" style="left:${kl + kw / 2}px;top:${kt + kd / 2}px"><div><i></i><i></i><i></i></div></div>`);
          this._rauch = g.querySelector('.rauch');
        }
        S.appendChild(g);
        this._dachEl[d.id] = { g, d, Lp, knie, L, lokal };
      }
      // Gelände: Rasen, Gehweg, Straße, Bäume (nur Haus-Ansicht), auf Geländehöhe eine halbe Etage unter dem Altbau-EG
      const egE = this._etagenEl.eg;
      if (egE && !this._einzel) {
        const dk = document.createElement('div'); dk.className = 'deko'; dk.dataset.dz = -0.5;
        const p = (x, y) => `left:${x * U - mx}px;top:${y * U - my}px`;
        const vd = DEKO.vordach, hv = vd.z * HOEHE;
        dk.innerHTML = `<div class="rasen" style="${p(-3, -3)};width:${24 * U}px;height:${45 * U}px"></div>`
          + `<div class="pflaster" style="${p(DEKO.einfahrt.x, DEKO.einfahrt.y)};width:${DEKO.einfahrt.w * U}px;height:${DEKO.einfahrt.h * U}px"></div>`
          + quader(vd.x * U - mx, vd.y * U - my, vd.w * U, vd.tiefe * U, hv - 9, 9, 'vordach')
          + DEKO.tonnen.map(([n, c, x]) => `<div class="tonnen" style="--deckel:${c}" title="${esc(n)}">${quader(x * U - 8 - mx, (vd.y + 0.15) * U - my, 16, 19, 0, 30, 'tonne')}</div>`).join('')
          + `<div class="gehweg" style="${p(-3, 42)};width:${24 * U}px;height:${1.6 * U}px"></div>`
          + `<div class="strasse" style="${p(-3, 43.6)};width:${24 * U}px;height:${6 * U}px"></div>`
          + DEKO.baeume.map((b) => `<div class="schild baum" data-z="0" style="${p(b.x, b.y)}"><div style="--g:${b.g}px">${b.e}</div></div>`).join('')
          + DEKO.leuchten.map((l, i) => (l.kegel ? `<div class="kegel" data-l="${i}" style="left:${(l.x - l.kegel) * U - mx}px;top:${(l.y - l.kegel) * U - my}px;width:${2 * l.kegel * U}px;height:${2 * l.kegel * U}px"></div>` : '')
            + `<div class="schild leuchte" data-l="${i}" data-z="${l.z * U}" style="${p(l.x, l.y)}"><div><i title="${esc(l.name)}"></i></div></div>`).join('')
          + DEKO.baender.map((b, i) => `<div class="band ${b.art}" data-b="${i}" title="${esc(b.name)}" style="${p(b.x0, b.y)};width:${(b.x1 - b.x0) * U}px;height:${b.h * U}px;transform:translateZ(${b.z * U}px) rotateX(90deg)"></div>`).join('');
        egE.el.insertBefore(dk, egE.el.firstChild);
        this._aussen = { leuchten: [...dk.querySelectorAll('.leuchte')], kegel: [...dk.querySelectorAll('.kegel')], baender: [...dk.querySelectorAll('.band')] };
        const schalte = (eid) => { if (this._h && eid) this._h.callService('homeassistant', 'toggle', { entity_id: eid }); };
        dk.addEventListener('click', (ev) => {
          if (this._bewegt) return;
          const l = ev.target.closest('.leuchte'), b = ev.target.closest('.band');
          if (l) { ev.stopPropagation(); schalte(DEKO.leuchten[+l.dataset.l].licht); }
          else if (b) { ev.stopPropagation(); schalte(DEKO.baender[+b.dataset.b].licht); }
        });
      }
      // Netzwerk-Ebene: Canvas über der Szene (Geräte und Pakete liegen immer sichtbar obendrauf, Lage per 3D-Projektion)
      const cv = document.createElement('canvas'); cv.className = 'netzcanvas';
      R.querySelector('ha-card').appendChild(cv); this._netzCanvas = cv; this._pakete = [];
      if (!this._einzel) {
        clearInterval(this._netzTimer);
        this._netzTimer = setInterval(() => {
          if (!this.isConnected || !this._h || !this._netzSichtbar()) return;
          const wert = (id) => { const st = this._h.states[id]; const v = st ? parseFloat(st.state) : NaN; return isNaN(v) ? 0 : v; };
          if (!this._inetWeg) return;
          if (Math.random() < Math.min(0.85, wert(NETZ.runter) / 300)) this._paket(this._inetWeg, 'runter');
          if (Math.random() < Math.min(0.85, wert(NETZ.hoch) / 300)) this._paket(this._inetWeg.slice().reverse(), 'hoch');
        }, 350);
      }
      // Fenster, Türen, Dachfenster, Klima
      this._els = [];
      this._elemente.forEach((c, i) => {
        let parent = null, left = 0, top = 0, bw = 0, hoehe = '', extra = '';
        const m = MASSE[c.typ] || MASSE.fenster;
        if (c.typ === 'dachfenster') {
          const de = this._dachEl[c.dach]; if (!de) return;
          parent = de.g.querySelector(`.dachflaeche[data-s="${c.seite === 'w' ? 'w' : 'o'}"]`);
          bw = (c.breite || 0.8) * U; const hp = (c.hoch || 1.1) * U;
          const sx = c.seite === 'w' ? (c.s || 0.5) * de.Lp : (1 - (c.s || 0.5)) * de.Lp;
          const [, ly] = de.lokal(c.x != null ? c.x : de.d.x + de.d.w / 2, c.y != null ? c.y : de.d.y + de.d.h / 2);
          left = sx - hp / 2; top = (ly - de.L.y) * U - bw / 2;
          hoehe = `height:${bw}px;width:${hp}px`; bw = null; // auf der Dachfläche: Breite entlang des Gefälles
          extra = c.seite === 'w' ? '' : ' ost';
        } else if (c.giebel) {
          const de = this._dachEl[c.dachgiebel]; if (!de) return;
          parent = de.g.querySelector(`.giebel[data-g="${c.giebel}"]`);
          const [lx] = de.lokal(c.x, c.y != null ? c.y : de.d.y);
          bw = (c.breite || m[0]) * U; left = (lx - de.L.x) * U - bw / 2; top = (c.z || 0.9) * U;
          hoehe = `height:${(c.hoch || 1.3) * U}px`;
        } else {
          const rd = S.querySelector(`.raum[data-a="${c.raum}"]`); if (!rd) return;
          parent = rd.querySelector(`.wand[data-w="${c.wand}"]`); if (!parent) return;
          const W = parseFloat(parent.dataset.b);
          bw = Math.min((c.breite || m[0]) * U, W - 4); left = Math.max(2, Math.min(W - bw - 2, (c.pos != null ? c.pos : 0.5) * W - bw / 2));
          const sill = c.sill != null ? c.sill : m[1], hf = c.hochf != null ? c.hochf : m[2];
          top = null; hoehe = `top:${(sill * 100).toFixed(1)}%;height:${(hf * 100).toFixed(1)}%`;
        }
        if (!parent) return;
        const el = document.createElement('div');
        el.className = `el ${c.typ}${extra}${c.rot ? ' rot' : ''}`;
        el.style.cssText = `left:${left}px;${top != null ? `top:${top}px;` : ''}${bw != null ? `width:${bw}px;` : ''}${hoehe}`;
        el.innerHTML = c.typ === 'klima' ? '<span>❄</span>' : c.typ === 'schalter' || c.typ === 'glas' ? '' : `<div class="fl"></div>${c.rollladen || c.typ === 'tor' ? '<div class="rolla"></div>' : ''}`;
        el.title = c.name || '';
        el.addEventListener('click', (ev) => {
          ev.stopPropagation(); if (this._bewegt) return;
          if (c.licht && this._h) { this._h.callService('homeassistant', 'toggle', { entity_id: c.licht }); return; }
          // Fenster, Tor, Klima … antippen = Raumsteuerung öffnen (dort steuern)
          const r = this._raeume.find((x) => x.area === c.raum);
          this._auswahl = c.raum; this._apWahl = null;
          if (r && !this._einzel && !this._handy() && this._fokus !== c.raum) this._fokusSetzen(r);
          this._update();
        });
        parent.appendChild(el);
        this._els.push({ c, el, fl: el.querySelector('.fl'), rolla: el.querySelector('.rolla'), sym: el.querySelector('span') });
      });
      // Ziehen (1 Finger/Maus = drehen) und Zoomen (2 Finger = Pinch, Mausrad)
      const B = R.getElementById('buehne');
      const zeiger = new Map();
      let start = null, pinch = null;
      const abstand = () => { const p = [...zeiger.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
      B.addEventListener('pointerdown', (e) => {
        zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
        clearTimeout(this._flugT); R.getElementById('szene').style.transition = 'none';
        if (zeiger.size === 1) { start = { x: e.clientX, y: e.clientY, az: this._az, el: this._el }; this._bewegt = false; B.classList.add('zieht'); }
        if (zeiger.size === 2) { pinch = { d: abstand(), zoom: this._zoom }; start = null; this._bewegt = true; }
      });
      B.addEventListener('pointermove', (e) => {
        if (!zeiger.has(e.pointerId)) return;
        zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && zeiger.size >= 2) { this._zoom = Math.max(0.25, Math.min(2.5, pinch.zoom * abstand() / Math.max(1, pinch.d))); this._kamera(); return; }
        if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 10) this._bewegt = true;
        this._az = start.az - dx * 0.28; if (!this._einzel) this._el = Math.max(15, Math.min(85, start.el - dy * 0.22)); this._kamera();
      });
      const loslassen = (e) => {
        zeiger.delete(e.pointerId);
        if (zeiger.size < 2) pinch = null;
        if (zeiger.size === 0) { start = null; B.classList.remove('zieht'); setTimeout(() => { this._bewegt = false; }, 60); }
      };
      B.addEventListener('pointerup', loslassen); B.addEventListener('pointercancel', loslassen);
      // Bildschirmbreite: Handy-Layout und passender Grundzoom
      const karte = R.querySelector('ha-card');
      const anpassen = () => {
        const b = karte.getBoundingClientRect().width || 1000;
        const handy = b < 760; const war = karte.classList.contains('handy');
        karte.classList.toggle('handy', handy);
        if (!this._zoomGesetzt || war !== handy) {
          this._zoomGesetzt = true;
          const fr = this._fokus && this._raeume.find((r) => r.area === this._fokus);
          if (fr) this._fokusSetzen(fr); else { this._zoom = this._grundZoom(); this._kamera(); }
        }
      };
      if (this._einzel) karte.classList.add('einzel');
      if (window.ResizeObserver) new ResizeObserver(anpassen).observe(karte);
      setTimeout(anpassen, 50);
      if (this._einzel) setTimeout(() => { const r = this._raeume[0]; if (r) { this._el = 58; this._fokusSetzen(r); } }, 90);
      B.addEventListener('wheel', (e) => { if (this._einzel) return; e.preventDefault(); this._zoom = Math.max(0.4, Math.min(2.5, this._zoom * (e.deltaY > 0 ? 0.92 : 1.08))); this._kamera(); }, { passive: false });
      const geraetBei = (ev) => {
        if (!this._netzSichtbar() && !this._heizSichtbar()) return null;
        const kr = this.shadowRoot.querySelector('ha-card').getBoundingClientRect(), x = ev.clientX - kr.left, y = ev.clientY - kr.top;
        let best = null, bd = 16;
        for (const k of [...(this._knoten || []), ...(this._heizkoerper || [])]) { if (k.sx == null) continue; const d = Math.hypot(k.sx - x, k.sy - y); if (d < bd) { bd = d; best = k; } }
        return best;
      };
      B.addEventListener('click', (ev) => {
        if (this._bewegt) return; const g = geraetBei(ev);
        if (g && (g.art === 'ap' || g.art === 'koord' || g.art === 'fritz')) { ev.stopPropagation(); this._apWahl = this._apWahl === g ? null : g; this._auswahl = null; this._update(); this._netzStart(); return; }
        if (g && g.ziel) { ev.stopPropagation(); this._mehr(g.ziel); }
      }, true);
      B.addEventListener('pointermove', (ev) => { if (ev.buttons || ev.pointerType !== 'mouse') return; const g = geraetBei(ev); const t = g ? `${g.name}${g.aus ? ' – offline' : ''}` : ''; if (B.title !== t) B.title = t; });
      B.addEventListener('click', () => { if (!this._bewegt) { this._auswahl = null; this._apWahl = null; if (!this._einzel && this._fokus) this._fokusWeg(); this._update(); } });
      const LC = R.getElementById('lcars');
      LC.addEventListener('pointerdown', () => { this._lcHalt = Date.now() + 1500; });
      LC.addEventListener('click', (ev) => { ev.stopPropagation(); this._lcAktion(ev); });
      LC.addEventListener('change', (ev) => { ev.stopPropagation(); this._lcAktion(ev); });
      LC.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); this._wisch = ev.target.closest('input') ? null : { x: ev.clientX, y: ev.clientY, t: Date.now() }; });
      LC.addEventListener('pointerup', (ev) => {
        const w = this._wisch; this._wisch = null; if (!w || !this._auswahl || this._auswahl === '__alle') return;
        const dx = ev.clientX - w.x, dy = ev.clientY - w.y;
        if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && Date.now() - w.t < 700) { this._lcBlaettern(dx < 0 ? 1 : -1); this._wischT = Date.now(); }
      });
      R.getElementById('info').addEventListener('click', (ev) => {
        if (ev.target.closest('.zu')) { this._auswahl = null; this._apWahl = null; if (!this._einzel && this._fokus) this._fokusWeg(); this._update(); return; }
        const z = ev.target.closest('[data-toggle]');
        if (z && this._h) { this._h.callService('light', 'toggle', { entity_id: z.dataset.toggle }); return; }
        const mi = ev.target.closest('[data-more]'); if (mi) this._mehr(mi.dataset.more);
      });
      this._built = true;
      this._kamera(); this._etagen(); this._knoepfe();
    }

    // ── Heizungsanlage (schematisch, Maße relativ zum Raum Heizung) ──
    _anlageHtml() {
      const m = (v) => v * U;
      const senk = (x, y, z0, h, kl) => `<div class="rohr senk ${kl}" style="left:${m(x)}px;top:${m(y)}px;height:${h}px;transform:translateZ(${z0}px) rotateX(90deg)"></div>`
        + `<div class="rohr senk ${kl}" style="left:${m(x)}px;top:${m(y)}px;height:${h}px;transform:translateZ(${z0}px) rotateZ(90deg) rotateX(90deg)"></div>`;
      const waag = (x0, x1, y, z, kl) => `<div class="rohr waag ${kl}" style="left:${m(x0)}px;top:${m(y)}px;width:${m(x1 - x0)}px;transform:translateZ(${z}px) rotateX(90deg)"></div>`;
      return `<div class="anlage">`
        + quader(m(0.3), m(0.4), m(1.0), m(1.1), 0, 48, 'kessel')
        + `<div class="schild flamme" data-z="20" style="left:${m(0.8)}px;top:${m(0.95)}px"><div>🔥</div></div>`
        + quader(m(1.8), m(0.4), m(0.8), m(0.8), 0, 56, 'speicher')
        + senk(0.55, 1.5, 48, 57, 'vorlauf') + senk(0.95, 1.5, 8, 97, 'ruecklauf')
        + waag(1.3, 1.8, 0.8, 30, 'ladung') + senk(2.15, 0.8, 56, 49, 'zirk')
        + `<div class="schild hzginfo" data-z="86" style="left:${m(1.4)}px;top:${m(1.3)}px"><div></div></div>`
        + `</div>`;
    }
    // ── Netzwerk ──
    _netzSichtbar() { return !!this._netzModus && this._filter === 'alle' && !this._fokus && !this._einzel; }
    _heizSichtbar() { return !!this._heizModus && this._filter === 'alle' && !this._fokus && !this._einzel; }
    // Heizkörper = Räume mit climate.heizkorper_* / climate.thermostat_* (Thermostate); Rohre schematisch vom Kessel
    _heizIndex() {
      const h = this._h; if (!h || this._einzel) return;
      const ents = h.entities || {}, devs = h.devices || {};
      const raum = {}; for (const r of this._raeume) raum[r.area] = r;
      const pro = {};
      for (const [eid, e] of Object.entries(ents)) {
        if (!/^climate\.(heizkorper_|thermostat_)/.test(eid) || /thermostat_hc\d/.test(eid)) continue;
        const a = e.area_id || (e.device_id && devs[e.device_id] && devs[e.device_id].area_id);
        if (a && raum[a]) (pro[a] = pro[a] || []).push(eid);
      }
      this._heizkoerper = Object.entries(pro).map(([area, eids]) => ({ area, eids, heizt: false, wand: this._heizWand(raum[area]),
        ziel: eids.find((x) => x.startsWith('climate.thermostat_')) || eids[0], name: `Heizkörper ${this._areaName(area)}` }));
      this._netzLage();
    }
    _netzIndex() {
      const h = this._h; if (!h || this._einzel) return;
      const devs = h.devices || {}, ents = h.entities || {};
      const proGeraet = {};
      for (const [eid, e] of Object.entries(ents)) if (e.device_id) (proGeraet[e.device_id] = proGeraet[e.device_id] || []).push(eid);
      const raum = {}; for (const r of this._raeume) raum[r.area] = r;
      const liste = [];
      for (const [id, d] of Object.entries(devs)) {
        const m = d.manufacturer || '';
        const mod = d.model || '', via = d.via_device_id && devs[d.via_device_id];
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
        liste.push({ id, art, area, vt, router: art === 'zigbee' && ZIGBEE.router.test(`${d.name_by_user || ''} ${d.name || ''} ${mod}`), name: `${d.name_by_user || d.name || m} (${m})`, eids,
          ziel: eids.find((x) => !(ents[x] && ents[x].entity_category)) || eids[0], letzte: {}, aus: false, blink: 0,
          e: /(^|\W)tv(\W|$)|fernseh/i.test(`${mod} ${d.name || ''} ${d.name_by_user || ''}`) ? '📺' : '' });
      }
      for (const f of NETZ.fest) if (raum[f.raum]) liste.push({ id: `fest:${f.name}`, art: 'fest', area: f.raum, name: f.name, eids: [], ziel: null, e: f.e, letzte: {}, aus: false, blink: 0 });
      for (const v of VERTEILER) for (const x of v.extra || []) if (raum[v.raum]) liste.push({ id: `fest:${x}`, art: 'fest', area: v.raum, vt: v, name: `${x} (nicht in HA)`, eids: [], ziel: null, e: '', letzte: {}, aus: false, blink: 0 });
      // FRITZ!Box: an der Hauptverteilung (Internet-Modem + DECT-Basis); ohne HA-Gerät als Platzhalter
      const fb = NETZ.fritzbox, fr = raum[fb.raum];
      if (fr) {
        let f = liste.find((g) => g.art === 'fritz');
        if (!f) { f = { id: 'fritzbox', art: 'fritz', area: fb.raum, name: 'FRITZ!Box', eids: [], ziel: null, e: '', letzte: {}, aus: false, blink: 0 }; liste.push(f); }
        f.area = fb.raum; f.fx = (fb.x - fr.x) / fr.w; f.fy = (fb.y + 0.25 - fr.y) / fr.h;
        liste.filter((g) => g.art === 'fritz' && g !== f).forEach((g) => liste.splice(liste.indexOf(g), 1));
      }
      const ko = ZIGBEE.koordinator;
      if (raum[ko.raum] && liste.some((g) => g.art === 'zigbee')) liste.push({ id: 'koordinator', art: 'koord', area: ko.raum, name: ko.name, eids: [], ziel: null, e: '', letzte: {}, aus: false, blink: 0, fx: ko.fx, fy: ko.fy });
      // Geräte im Verteiler: nebeneinander im Kasten
      for (const v of VERTEILER) {
        const r = raum[v.raum]; if (!r) continue;
        const drin = liste.filter((g) => g.vt === v), quer = v.wand === 'n' || v.wand === 's';
        drin.forEach((g, i) => { const o = (i - (drin.length - 1) / 2) * 0.16; g.fx = (v.x + (quer ? o : 0) - r.x) / r.w; g.fy = (v.y + (quer ? 0 : o) - r.y) / r.h; });
      }
      const proRaum = {}; for (const g of liste) if (!g.vt && g.art !== 'koord' && g.art !== 'fritz') (proRaum[g.area] = proRaum[g.area] || []).push(g);
      for (const gs of Object.values(proRaum)) {
        const rest = gs.filter((g) => g.art !== 'ap');
        rest.forEach((g, i) => { g.fx = 0.2 + 0.6 * ((i + 0.5) / rest.length); g.fy = 0.25 + 0.5 * ((i * 0.618 + 0.3) % 1); });
        gs.filter((g) => g.art === 'ap').forEach((g) => { g.fx = 0.5; g.fy = 0.5; });
      }
      this._knoten = liste;
      this._netzLage();
    }
    _netzPunkt(area, fx, fy, hoehe) {
      const r = this._raeume.find((x) => x.area === area); if (!r) return null;
      const et = ETAGEN.find((e) => e.id === r.etage) || { z: 0 };
      return [(r.x + fx * r.w) * U - this._mitte[0], (r.y + fy * r.h) * U - this._mitte[1], (et.z + (r.dz || 0)) * HOEHE * this._spreiz + hoehe];
    }
    _ebene(r) { const et = ETAGEN.find((e) => e.id === r.etage) || { z: 0 }; return et.z + (r.dz || 0); }
    _p3(x, y, lz, h) { return [x * U - this._mitte[0], y * U - this._mitte[1], lz * HOEHE * this._spreiz + h]; }
    // Wandhöhe einer Ebene (niedrigste Wand dort), für Leitungen unter der Decke
    _ebenenHoehe(lz) {
      if (!this._haus()) return 26;
      const fs = this._raeume.filter((r) => !r.draussen && r.f && Math.abs(this._ebene(r) - lz) < 0.01).map((r) => r.f);
      return (fs.length ? Math.min(...fs) : 1) * HOEHE;
    }
    // Heizkörper an der längsten Außenwand (dort sitzen sie meist unter dem Fenster), sonst an der Südwand
    _heizWand(r) {
      const lz = this._ebene(r);
      const andere = this._raeume.filter((o) => o !== r && !o.draussen && o.f !== 0 && o.area !== NETZ.ziel && Math.abs(this._ebene(o) - lz) < 0.01);
      const drin = (x, y) => andere.some((o) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);
      const w = [{ x: r.x + r.w / 2, y: r.y + r.h, l: r.w, nx: 0, ny: 1 }, { x: r.x + r.w / 2, y: r.y, l: r.w, nx: 0, ny: -1 },
        { x: r.x, y: r.y + r.h / 2, l: r.h, nx: -1, ny: 0 }, { x: r.x + r.w, y: r.y + r.h / 2, l: r.h, nx: 1, ny: 0 }];
      // außen = in Blickrichtung bis 3,5 m kein Raum derselben Ebene (ein Treppenhaus dazwischen zählt nicht als außen)
      const aussen = w.filter((v) => ![0.4, 1, 1.6, 2.2, 2.8, 3.4].some((t) => drin(v.x + v.nx * t, v.y + v.ny * t))).sort((a, b) => b.l - a.l);
      return aussen[0] || w[0];
    }
    // Leitungsweg auf einer Ebene: kürzester Weg über die Wandlinien der Räume (Dijkstra); Anfang/Ende ggf. rechtwinklig angeschlossen
    _wandWeg(lz, a, b) {
      const r2 = (v) => Math.round(v * 100) / 100;
      a = [r2(a[0]), r2(a[1])]; b = [r2(b[0]), r2(b[1])];
      const ck = `${lz}|${a}|${b}`; this._wegCache = this._wegCache || {};
      if (this._wegCache[ck]) return this._wegCache[ck];
      const rs = this._raeume.filter((r) => !r.draussen && r.f !== 0 && r.area !== NETZ.ziel && Math.abs(this._ebene(r) - lz) < 0.01);
      if (!rs.length) return (this._wegCache[ck] = [a, [b[0], a[1]], b]);
      const xs = new Set([a[0], b[0]]), ys = new Set([a[1], b[1]]);
      for (const r of rs) { xs.add(r2(r.x)); xs.add(r2(r.x + r.w)); ys.add(r2(r.y)); ys.add(r2(r.y + r.h)); }
      const X = [...xs].sort((p, q) => p - q), Y = [...ys].sort((p, q) => p - q);
      const nb = new Map(), key = (p) => `${p[0]},${p[1]}`;
      const kante = (p, q) => {
        const l = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); if (!l) return;
        for (const v of [p, q]) if (!nb.has(key(v))) nb.set(key(v), { p: v, n: [] });
        nb.get(key(p)).n.push([key(q), l]); nb.get(key(q)).n.push([key(p), l]);
      };
      for (const r of rs) {
        const x0 = r2(r.x), x1 = r2(r.x + r.w), y0 = r2(r.y), y1 = r2(r.y + r.h);
        for (const y of [y0, y1]) { const pts = X.filter((x) => x >= x0 && x <= x1); for (let i = 1; i < pts.length; i++) kante([pts[i - 1], y], [pts[i], y]); }
        for (const x of [x0, x1]) { const pts = Y.filter((y) => y >= y0 && y <= y1); for (let i = 1; i < pts.length; i++) kante([x, pts[i - 1]], [x, pts[i]]); }
      }
      const naechster = (p, nur) => { let best = null, bd = Infinity; for (const [k, v] of nb) { if (nur && !nur.has(k)) continue; const d = Math.abs(v.p[0] - p[0]) + Math.abs(v.p[1] - p[1]); if (d < bd) { bd = d; best = k; } } return best; };
      const ak = nb.has(key(a)) ? key(a) : naechster(a);
      if (!ak) return (this._wegCache[ck] = [a, [b[0], a[1]], b]);
      const dist = new Map([[ak, 0]]), vor = new Map(), offen = new Set([ak]), fertig = new Set();
      while (offen.size) {
        let u = null, du = Infinity; for (const k of offen) { const d = dist.get(k); if (d < du) { du = d; u = k; } }
        offen.delete(u); fertig.add(u);
        for (const [v, l] of nb.get(u).n) {
          if (fertig.has(v)) continue;
          const nd = du + l;
          if (nd < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, nd); vor.set(v, u); offen.add(v); }
        }
      }
      const bk = nb.has(key(b)) && dist.has(key(b)) ? key(b) : naechster(b, fertig);
      const kette = []; for (let k = bk; k; k = vor.get(k)) kette.unshift(nb.get(k).p);
      const A0 = nb.get(ak).p, B0 = nb.get(bk).p;
      const pts = [a, [A0[0], a[1]], ...kette, [b[0], B0[1]], b];
      const out = [];
      for (const p of pts) {
        const l = out[out.length - 1];
        if (l && l[0] === p[0] && l[1] === p[1]) continue;
        if (out.length >= 2) { const o = out[out.length - 2]; if ((o[0] === l[0] && l[0] === p[0]) || (o[1] === l[1] && l[1] === p[1])) out.pop(); }
        out.push(p);
      }
      return (this._wegCache[ck] = out);
    }
    _netzLage() {
      if (!this._mitte) return;
      const haus = this._haus(), hz = haus ? 32 : 10;
      const vh = (v) => (haus ? (v.z + 0.35) * HOEHE / 3.5 : 14);
      const raumVon = (a) => this._raeume.find((r) => r.area === a);
      const P3 = (q, lz, h) => this._p3(q[0], q[1], lz, h);
      // ── Heizung: Kessel → unter der Kellerdecke zur Steigleitung → hoch → an den Wänden (Fußleiste) zum Heizkörper ──
      const hr = raumVon(HEIZUNG.raum);
      this._kesselP = hr ? this._netzPunkt(HEIZUNG.raum, 0.8 / hr.w, 0.95 / hr.h, haus ? 48 : 12) : null;
      this._heizSeg = [];
      if (hr) {
        const lz0 = this._ebene(hr), hK = this._ebenenHoehe(lz0) * 0.9, k2 = [hr.x + 0.8, hr.y + 0.95], sch = HEIZUNG.schacht;
        const kopf = [this._kesselP, P3(k2, lz0, hK), ...this._wandWeg(lz0, k2, sch).slice(1).map((q) => P3(q, lz0, hK))];
        const fuss = haus ? 4 : 3, segs = new Map();
        for (const k of this._heizkoerper || []) {
          const r = raumVon(k.area); if (!r || !k.wand) { k.p = null; continue; }
          const lz = this._ebene(r), wp = [k.wand.x, k.wand.y];
          k.p = this._p3(wp[0] - k.wand.nx * 0.15, wp[1] - k.wand.ny * 0.15, lz, haus ? 12 : 6);
          const weg = [...kopf, P3(sch, lz, fuss), ...this._wandWeg(lz, sch, wp).slice(1).map((q) => P3(q, lz, fuss)), k.p];
          for (let i = 1; i < weg.length; i++) {
            const sk = `${weg[i - 1].map(Math.round)}|${weg[i].map(Math.round)}`;
            if (!segs.has(sk)) segs.set(sk, { a: weg[i - 1], b: weg[i], hk: [] });
            segs.get(sk).hk.push(k);
          }
        }
        this._heizSeg = [...segs.values()];
      }
      for (const k of this._knoten || []) k.p = this._netzPunkt(k.area, k.fx, k.fy, k.vt ? vh(k.vt) : hz);
      // ── Netz: Straße → Hausanschluss (Keller) → an den Kellerwänden zum Rack; vom Rack Kabel durch den Schacht zu APs und Koordinator ──
      const rack = raumVon(NETZ.ziel), rack2 = rack ? [rack.x + rack.w / 2, rack.y + rack.h / 2] : [0, 0], rlz = rack ? this._ebene(rack) : 0;
      this._rackP = rack ? this._p3(rack2[0], rack2[1], rlz, haus ? 24 : 10) : null;
      const hKel = this._ebenenHoehe(rlz) * 0.85, an = NETZ.anschluss;
      this._anschlussP = this._p3(an.x, an.y, rlz, hKel * 0.6);
      this._inetP = this._p3(NETZ.internet.x, NETZ.internet.y, 0.5, 0);
      const fbK = (this._knoten || []).find((k) => k.art === 'fritz'), fb2 = [NETZ.fritzbox.x, NETZ.fritzbox.y];
      if (fbK) fbK.p = this._p3(fb2[0], fb2[1] + 0.25, rlz, haus ? (1.2 + 0.35) * HOEHE / 3.5 : 14);
      const zuFb = fbK ? [...this._wandWeg(rlz, [an.x, an.y], fb2).map((q) => P3(q, rlz, hKel)), fbK.p] : [];
      const abFb = fbK ? [fbK.p, ...this._wandWeg(rlz, fb2, rack2).map((q) => P3(q, rlz, hKel))] : [...this._wandWeg(rlz, [an.x, an.y], rack2).map((q) => P3(q, rlz, hKel))];
      this._inetWeg = rack ? [this._inetP, this._p3(an.x, an.y + 1.2, 0.5, 0), this._p3(an.x, an.y + 0.3, rlz, hKel * 0.6), this._anschlussP,
        ...zuFb, ...abFb, this._rackP] : null;
      const kopfN = rack ? [this._rackP, ...this._wandWeg(rlz, rack2, NETZ.schacht).map((q) => P3(q, rlz, hKel))] : [];
      for (const k of this._knoten || []) {
        k.kabel = null;
        if (k.art === 'fritz' && rack && k.p) { k.kabel = [this._rackP, ...abFb.slice().reverse()]; continue; }
        if ((k.art !== 'ap' && k.art !== 'koord') || !rack) continue;
        const r = raumVon(k.area); if (!r) continue;
        const lz = this._ebene(r), h = r.draussen ? (haus ? 70 : 20) : this._ebenenHoehe(lz) * 0.85, ap2 = [r.x + k.fx * r.w, r.y + k.fy * r.h];
        k.p = this._p3(ap2[0], ap2[1], lz, h);
        k.kabel = [...kopfN, ...this._wandWeg(lz, NETZ.schacht, ap2).map((q) => P3(q, lz, h)), k.p];
      }
      this._kabelSeg = new Map();
      for (const k of this._knoten || []) if (k.kabel) for (let i = 1; i < k.kabel.length; i++) {
        const sk = `${k.kabel[i - 1].map(Math.round)}|${k.kabel[i].map(Math.round)}`;
        if (!this._kabelSeg.has(sk)) this._kabelSeg.set(sk, { a: k.kabel[i - 1], b: k.kabel[i], art: k.art, aps: [] });
        this._kabelSeg.get(sk).aps.push(k);
      }
      // WLAN-Geräte melden sich über den nächsten Access Point (gleicher Raum zuerst) – geschätzt, HA kennt die echte Zuordnung nicht
      const aps = (this._knoten || []).filter((k) => k.art === 'ap' && k.p);
      for (const k of this._knoten || []) {
        k.ap = null;
        if (!k.p || !['shelly', 'wlan', 'fest'].includes(k.art) || !aps.length) continue;
        let best = null, bd = Infinity;
        for (const a of aps) { const d = a.area === k.area ? 0 : Math.hypot(a.p[0] - k.p[0], a.p[1] - k.p[1], (a.p[2] - k.p[2]) * 1.5); if (d < bd) { bd = d; best = a; } }
        k.ap = best;
      }
      // Zigbee: über den nächsten Router (oder direkt) zum Koordinator
      const koord = (this._knoten || []).find((k) => k.art === 'koord' && k.p);
      const router = (this._knoten || []).filter((k) => k.router && k.p);
      for (const k of this._knoten || []) {
        k.hops = k.ap ? [k.ap] : [];
        if (k.art === 'dect' && fbK && fbK.p) { k.hops = [fbK]; continue; }
        if (k.art !== 'zigbee' || !k.p || !koord) continue;
        if (k.router) { k.hops = [koord]; continue; }
        const dist = (a) => (a.area === k.area ? 0 : Math.hypot(a.p[0] - k.p[0], a.p[1] - k.p[1], (a.p[2] - k.p[2]) * 1.5));
        let best = koord, bd = dist(koord);
        for (const r of router) { const d = dist(r) * 1.15; if (d < bd) { bd = d; best = r; } }
        k.hops = best === koord ? [koord] : [best, koord];
      }
      this._netzStart();
    }
    // Weg eines Pakets: durch die Luft zum AP/Router/Koordinator, dann im Kabel zum Rack
    _wegZumRack(k) {
      const hops = k.hops || [], l = hops[hops.length - 1];
      if (l && l.kabel) return [k.p, ...hops.map((x) => x.p), ...l.kabel.slice(0, -1).reverse()];
      if (k.kabel) return k.kabel.slice().reverse();
      return [k.p, ...hops.map((x) => x.p), this._rackP];
    }
    _paket(pfad, art) {
      if (!pfad || pfad.some((p) => !p) || pfad.length < 2 || !this._pakete || this._pakete.length > 60) return;
      const teile = []; let laenge = 0;
      for (let i = 1; i < pfad.length; i++) { const l = Math.hypot(pfad[i][0] - pfad[i - 1][0], pfad[i][1] - pfad[i - 1][1], pfad[i][2] - pfad[i - 1][2]); teile.push(l); laenge += l; }
      this._pakete.push({ pfad, teile, laenge: laenge || 1, art, t0: performance.now(), dauer: 700 + laenge * 1.4 });
      this._netzStart();
    }
    _netzZeigt(k) { return this._netzModus === 2 || k.art === 'shelly' || k.art === 'ap' || k.art === 'fritz'; } // Koordinator/Zigbee nur bei „Alle“
    // 3D-Punkt der Szene → Bildschirm (gleiche Rechnung wie CSS: perspective 1900px, Ursprung 50 %/35 %)
    _projektion() {
      const karte = this.shadowRoot.querySelector('ha-card'), B = this.shadowRoot.getElementById('buehne');
      const r = B.getBoundingClientRect(), kr = karte.getBoundingClientRect();
      const oy = r.height * (karte.classList.contains('haus') || this._einzel ? 0.54 : 0.74), ox = r.width * 0.5;
      const pox = r.width * 0.5, poy = r.height * 0.35, d = 1900, dx = r.left - kr.left, dy = r.top - kr.top;
      const fp = this._fokusPos || (this._haus() && this._basisPos) || [0, 0, 0];
      const m = new DOMMatrix().scaleSelf(this._zoom, this._zoom).rotateAxisAngleSelf(1, 0, 0, this._el).rotateAxisAngleSelf(0, 0, 1, this._az).translateSelf(-fp[0], -fp[1], -fp[2]);
      return (p) => {
        const q = m.transformPoint(new DOMPoint(p[0], p[1], p[2]));
        const f = d / Math.max(50, d - q.z);
        return [dx + pox + (ox + q.x - pox) * f, dy + poy + (oy + q.y - poy) * f, f];
      };
    }
    _netzStart() { if (!this._netzRaf && this._netzCanvas && this.isConnected) this._netzRaf = requestAnimationFrame((t) => this._netzZeichnen(t)); }
    _netzZeichnen(jetzt) {
      this._netzRaf = null;
      const C = this._netzCanvas; if (!C || !this.isConnected) return;
      const karte = this.shadowRoot.querySelector('ha-card');
      const w = karte.clientWidth, hh = karte.clientHeight, dpr = window.devicePixelRatio || 1;
      if (C.width !== Math.round(w * dpr) || C.height !== Math.round(hh * dpr)) { C.width = Math.round(w * dpr); C.height = Math.round(hh * dpr); }
      const ctx = C.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, hh);
      for (const k of this._knoten || []) k.sx = null;
      for (const k of this._heizkoerper || []) k.sx = null;
      const sNetz = this._netzSichtbar(), sHeiz = this._heizSichtbar();
      if (!sNetz) this._pakete = [];
      if (!sNetz && !sHeiz) return; // Schleife ruht, bis _netzStart() sie wieder anwirft
      const P = this._projektion();
      const FARBE = { shelly: '80,205,255', wlan: '175,130,255', zigbee: '255,215,70', dect: '255,125,95', fest: '225,228,240', ap: '110,255,215', koord: '255,215,70', fritz: '255,125,95', runter: '90,255,140', hoch: '255,175,70', aus: '240,65,50' };
      const groesse = Math.max(0.7, Math.min(1.6, this._zoom * 1.2));
      const kreis = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
      // Heizung: Vorlauf (rot) und Rücklauf (blau) vom Kessel über die Steigleitung zu jedem Heizkörper; fließt, wenn der Heizkörper heizt und die Pumpe läuft
      if (sHeiz && this._kesselP) {
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const pumpe = this._heizPumpe;
        // Rücklauf leicht versetzt neben dem Vorlauf; erst alle Rohre blass, dann die durchströmten mit Fließrichtung
        const linie = (a, b, d) => { const p = P(a), q = P([b[0] + d, b[1] + d, b[2]]); const p2 = d ? P([a[0] + d, a[1] + d, a[2]]) : p; ctx.beginPath(); ctx.moveTo(p2[0], p2[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
        ctx.lineWidth = 2 * groesse; ctx.setLineDash([]);
        for (const [farbe, d] of [['255,95,60', 0], ['70,150,255', 5]]) {
          ctx.strokeStyle = `rgba(${farbe},.2)`;
          for (const sg of this._heizSeg || []) linie(sg.a, sg.b, d);
        }
        if (pumpe) {
          ctx.setLineDash([5, 9]); ctx.shadowBlur = 7;
          for (const [farbe, d, r] of [['255,95,60', 0, -1], ['70,150,255', 5, 1]]) {
            ctx.strokeStyle = `rgba(${farbe},.95)`; ctx.shadowColor = `rgb(${farbe})`; ctx.lineDashOffset = (r * jetzt / 35) % 14;
            for (const sg of this._heizSeg || []) if (sg.hk.some((k) => k.heizt)) linie(sg.a, sg.b, d);
          }
        }
        ctx.restore();
        for (const k of this._heizkoerper || []) {
          if (!k.p) continue;
          const [x, y, f] = P(k.p), bw = 16 * f * groesse, bh = 9 * f * groesse, c = k.heizt ? '255,130,60' : '150,158,175';
          ctx.shadowColor = `rgb(${c})`; ctx.shadowBlur = k.heizt ? 14 : 0;
          ctx.fillStyle = `rgba(${c},.92)`; ctx.fillRect(x - bw / 2, y - bh / 2, bw, bh);
          ctx.shadowBlur = 0; ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
          for (let i = 1; i < 4; i++) { const xx = x - bw / 2 + (bw / 4) * i; ctx.beginPath(); ctx.moveTo(xx, y - bh / 2); ctx.lineTo(xx, y + bh / 2); ctx.stroke(); }
          k.sx = x; k.sy = y;
        }
      }
      if (sNetz) {
      // Kabel: Internet (Straße → Hausanschluss → Rack) und LAN (Rack → Schacht → APs/Koordinator), an den Wänden entlang
      const wahl = this._apWahl;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
      if (this._inetWeg) {
        const sp = this._inetWeg.map(P); ctx.lineWidth = 2.4 * groesse; ctx.strokeStyle = 'rgba(90,255,140,.45)';
        ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (const q of sp.slice(1)) ctx.lineTo(q[0], q[1]); ctx.stroke();
      }
      ctx.lineWidth = 1.6 * groesse;
      for (const sg of (this._kabelSeg && this._kabelSeg.values()) || []) {
        if (sg.art === 'koord' && this._netzModus !== 2) continue;
        const hell = wahl && sg.aps.includes(wahl);
        ctx.strokeStyle = sg.art === 'fritz' ? `rgba(255,125,95,${hell ? 0.95 : 0.45})` : sg.art === 'koord' ? `rgba(255,215,70,${hell ? 0.9 : 0.35})` : `rgba(110,255,215,${hell ? 0.95 : wahl ? 0.18 : 0.38})`;
        const a = P(sg.a), b = P(sg.b); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      // Funk: jedes Gerät mit seinem AP / Zigbee-Router (gepunktet); gewählter AP hervorgehoben
      ctx.lineWidth = 1; ctx.setLineDash([2, 4]);
      for (const k of this._knoten || []) {
        if (!k.p || !this._netzZeigt(k) || !(k.hops && k.hops.length)) continue;
        const h0 = k.hops[0]; if (!h0.p) continue;
        const dabei = wahl && (k.ap === wahl || k.hops.includes(wahl) || k === wahl);
        const c = FARBE[k.ap ? 'ap' : k.art === 'dect' ? 'dect' : 'zigbee'];
        ctx.strokeStyle = `rgba(${c},${dabei ? 0.9 : wahl ? 0.04 : 0.22})`;
        const a = P(k.p), b = P(h0.p); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      // Pakete mit kurzem Schweif
      this._pakete = this._pakete.filter((pk) => jetzt - pk.t0 < pk.dauer);
      for (const pk of this._pakete) {
        const t = Math.max(0, (jetzt - pk.t0) / pk.dauer);
        const ein = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
        const pos = (u) => {
          let rest = ein(u) * pk.laenge, i = 0;
          while (i < pk.teile.length - 1 && rest > pk.teile[i]) { rest -= pk.teile[i]; i++; }
          const a = pk.pfad[i], b = pk.pfad[i + 1], e = pk.teile[i] ? Math.min(1, rest / pk.teile[i]) : 1;
          return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
        };
        const [x, y, f] = P(pos(t)), [x0, y0] = P(pos(Math.max(0, t - 0.09)));
        const c = FARBE[pk.art], r = 2.6 * f * groesse, a = t > 0.85 ? (1 - t) / 0.15 : 1;
        ctx.shadowBlur = 0; ctx.lineCap = 'round'; ctx.lineWidth = r * 1.3;
        ctx.strokeStyle = `rgba(${c},${0.35 * a})`; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
        ctx.shadowColor = `rgb(${c})`; ctx.shadowBlur = 10; ctx.fillStyle = `rgba(${c},${0.95 * a})`; kreis(x, y, r);
      }
      // Geräte
      for (const k of this._knoten || []) {
        if (!k.p || !this._netzZeigt(k)) continue;
        const [x, y, f] = P(k.p);
        const c = k.aus ? FARBE.aus : FARBE[k.art];
        const blink = k.blink ? Math.max(0, 1 - Math.abs(jetzt - k.blink) / 700) : 0;
        const puls = k.aus ? 0.55 + 0.45 * Math.sin(jetzt / 220) : 1;
        if (k.art === 'ap' || k.art === 'koord' || k.art === 'fritz') {
          // Access Point: Ring mit Funkwellen
          const r = 6 * f * groesse, w = (jetzt / 1600) % 1;
          ctx.shadowColor = `rgb(${c})`; ctx.shadowBlur = 10 + 14 * blink; ctx.lineWidth = 2;
          ctx.strokeStyle = `rgba(${c},.9)`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
          ctx.shadowBlur = 0; ctx.lineWidth = 1.2; ctx.strokeStyle = `rgba(${c},${0.5 * (1 - w)})`; ctx.beginPath(); ctx.arc(x, y, r + 14 * w * f * groesse, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = `rgba(${c},.95)`; kreis(x, y, r * 0.35);
          if (k.art === 'koord') { ctx.fillStyle = 'rgba(20,20,20,.9)'; ctx.font = `bold ${Math.round(8 * f * groesse)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Z', x, y + 0.5); ctx.textAlign = 'start'; }
        } else {
          const r = (3.6 + 3 * blink) * f * groesse;
          ctx.shadowColor = `rgb(${c})`; ctx.shadowBlur = 8 + 16 * blink;
          ctx.fillStyle = `rgba(${c},${0.9 * puls})`; kreis(x, y, r);
          ctx.shadowBlur = 0; ctx.fillStyle = `rgba(255,255,255,${0.75 * puls})`; kreis(x, y, r * 0.4);
          if (k.router) { ctx.lineWidth = 1.3; ctx.strokeStyle = `rgba(${c},${0.55 * puls})`; ctx.beginPath(); ctx.arc(x, y, r + 3.5 * f * groesse, 0, Math.PI * 2); ctx.stroke(); }
        }
        if (k.e) {
          ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
          ctx.font = `${Math.round(13 * f * groesse)}px sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText(k.e, x + 6 * f * groesse, y - 6 * f * groesse);
          ctx.restore();
        }
        k.sx = x; k.sy = y;
      }
      // Rack (Router + Server) als Basis, Hausanschluss
      if (this._rackP) {
        const [x, y, f] = P(this._rackP), r = 8 * f * groesse, s = 0.5 + 0.5 * Math.sin(jetzt / 400);
        ctx.shadowColor = 'rgb(120,230,255)'; ctx.shadowBlur = 14; ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(150,235,255,${0.55 + 0.35 * s})`; ctx.strokeRect(x - r, y - r * 0.75, 2 * r, 1.5 * r);
        ctx.fillStyle = 'rgba(150,235,255,.85)'; for (let i = 0; i < 3; i++) ctx.fillRect(x - r * 0.7, y - r * 0.5 + i * r * 0.42, r * 1.4, r * 0.22);
      }
      if (this._anschlussP) {
        const [x, y, f] = P(this._anschlussP), r = 5 * f * groesse;
        ctx.shadowColor = 'rgb(90,255,140)'; ctx.shadowBlur = 10; ctx.fillStyle = 'rgba(90,255,140,.9)';
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
      }
      ctx.shadowBlur = 0;
      // Beschriftungen (nur Knotenpunkte, ohne Überlappung)
      ctx.globalCompositeOperation = 'source-over';
      const belegt = [];
      const marke = (x, y, text, c) => {
        ctx.font = `600 ${Math.round(10.5 * Math.min(1.2, groesse))}px sans-serif`;
        const w = ctx.measureText(text).width + 10, h = 16, bx = x - w / 2, by = y - 14 - h;
        if (belegt.some((b) => bx < b[2] && bx + w > b[0] && by < b[3] && by + h > b[1])) return;
        belegt.push([bx, by, bx + w, by + h]);
        ctx.fillStyle = 'rgba(10,14,22,.82)'; ctx.strokeStyle = `rgba(${c},.7)`; ctx.lineWidth = 1;
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx, by, w, h, 8); ctx.fill(); ctx.stroke(); } else { ctx.fillRect(bx, by, w, h); }
        ctx.fillStyle = `rgb(${c})`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, by + h / 2 + 0.5); ctx.textAlign = 'start';
      };
      const zahlAm = (a) => (this._knoten || []).filter((k) => this._netzZeigt(k) && (k.ap === a || (k.hops && k.hops.includes(a))) && k !== a).length;
      if (this._rackP) { const [x, y] = P(this._rackP); marke(x, y, 'Router · Server', '150,235,255'); }
      if (this._anschlussP) { const [x, y] = P(this._anschlussP); marke(x, y, '🌐 Hausanschluss', '90,255,140'); }
      for (const k of this._knoten || []) {
        if (!k.sx || !(k.art === 'ap' || k.art === 'koord' || k.art === 'fritz')) continue;
        const n = zahlAm(k), name = k.art === 'koord' ? 'Zigbee' : k.art === 'fritz' ? 'FRITZ!Box' : k.name.replace(/ \(.*\)$/, '').replace(/^AP /, '');
        marke(k.sx, k.sy, `${k.art === 'koord' ? '⬡' : k.art === 'fritz' ? '📞' : '📶'} ${name}${n ? ` · ${n}` : ''}`, FARBE[k.art]);
      }
      } // Ende Netz
      ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
      // ~30 Bilder pro Sekunde reichen
      setTimeout(() => this._netzStart(), 16);
    }

    _grundZoom() {
      const k = this.shadowRoot && this.shadowRoot.querySelector('ha-card');
      const b = (k && k.getBoundingClientRect().width) || 1200;
      return Math.max(0.3, Math.min(0.85, b / 1500));
    }
    _haus() { return this._spreiz < 1.7 && this._filter === 'alle'; }
    // Raum anklicken: hinfliegen, reinzoomen, Etagen darüber ausblenden, langsam drehen
    _fokusSetzen(r) {
      const et = ETAGEN.find((e) => e.id === r.etage) || { z: 0 };
      const alle = this._filter === 'alle';
      const z = alle ? (et.z + (r.dz || 0)) * HOEHE * this._spreiz : 0;
      const wh = this._haus() ? (r.f != null ? r.f : 1) * HOEHE : 26;
      this._fokus = r.area;
      this._fokusPos = [(r.x + r.w / 2) * U - this._mitte[0], (r.y + r.h / 2) * U - this._mitte[1], z + wh / 2];
      const k = this.shadowRoot.querySelector('ha-card').getBoundingClientRect();
      const groesse = Math.max(r.w, r.h, 2.5) * U;
      this._zoom = Math.max(0.5, Math.min(2.8, Math.min(k.width || 800, k.height || 600) * (this._einzel ? 0.8 : 0.38) / groesse));
      this._flug(); this._etagen(); this._kamera(); // ohne automatisches Drehen (störte Touch)
    }
    _fokusWeg() {
      this._fokus = null; this._fokusPos = null; this._zoom = this._grundZoom();
      this._flug(); this._etagen(); this._kamera(); this._drehen(false);
    }
    _flug() {
      const S = this.shadowRoot.getElementById('szene');
      S.style.transition = 'transform 1.2s cubic-bezier(.3,.8,.3,1)';
      clearTimeout(this._flugT); this._flugT = setTimeout(() => { S.style.transition = ''; this._entzerren(); }, 1250);
      this._drehPause = Date.now() + 1300;
    }
    _drehen(an) {
      this._dreh = an;
      if (!an || this._raf) return;
      const S = this.shadowRoot.getElementById('szene');
      const schritt = () => {
        if (!this._dreh || !this.isConnected) { this._raf = null; return; }
        if (Date.now() > (this._drehPause || 0)) { S.style.transition = 'none'; this._az += 0.12; this._kamera(); }
        this._raf = requestAnimationFrame(schritt);
      };
      this._raf = requestAnimationFrame(schritt);
    }
    connectedCallback() { if (this._dreh && !this._raf && this._built) this._drehen(true); }
    _knoepfe() {
      this.shadowRoot.querySelectorAll('#leiste button').forEach((b) => {
        const sw = b.dataset.s && this._h && this._h.states[b.dataset.s];
        const x = b.dataset.x;
        b.classList.toggle('an', !!((b.dataset.f && b.dataset.f === this._filter && !(b.dataset.f === 'alle' && this._haus()))
          || (x === 'haus' && this._haus()) || (x === 'spreiz' && this._spreiz > 1.7 && this._filter === 'alle')
          || (x === 'dach' && this._dach && this._haus()) || (x === 'draussen' && this._draussen) || (x === 'netz' && this._netzModus > 0) || (x === 'heiz' && this._heizModus > 0) || (sw && sw.state === 'on')));
        if (x === 'netz') { const n = b.querySelector('.nz'); const t = ['aus', 'Shelly', 'Alle'][this._netzModus]; if (n && n.textContent !== t) n.textContent = t; }
      });
    }
    _kamera() {
      const S = this.shadowRoot.getElementById('szene');
      const fp = this._fokusPos || (this._haus() && this._basisPos) || [0, 0, 0];
      S.style.transform = `scale(${this._zoom}) rotateX(${this._el}deg) rotateZ(${this._az}deg) translate3d(${-fp[0]}px, ${-fp[1]}px, ${-fp[2]}px)`;
      // Schilder zur Kamera drehen
      const t = `rotateZ(${-this._az}deg) rotateX(${-this._el}deg)`;
      this.shadowRoot.querySelectorAll('.schild').forEach((s) => { s.style.transform = `translateZ(${s.dataset.z != null ? s.dataset.z : 34}px) ${t}`; });
      this.shadowRoot.querySelectorAll('.etagenname').forEach((s) => { s.style.transform = `translateZ(4px)`; });
      this._entzerrenBald();
    }
    _entzerrenBald(ms) { clearTimeout(this._entzT); this._entzT = setTimeout(() => this._entzerren(), ms || 90); }
    // Schilder, die sich auf dem Bildschirm überdecken: das wichtigere bleibt (Fokus, Personen, Alarm, offen, Licht, große Räume, obere Etagen)
    _entzerren() {
      const R = this.shadowRoot; if (!R || !this._built) return;
      const liste = [];
      R.querySelectorAll('.raum').forEach((el) => {
        const s = el.querySelector(':scope > .schild > .inhalt'); if (!s) return;
        s.style.visibility = '';
        const et = el.closest('.etage'); if (et && (et.style.opacity === '0' || et.style.opacity === '0.05')) return;
        const b = s.getBoundingClientRect(); if (!b.width) return;
        const r = this._raeume.find((x) => x.area === el.dataset.a) || { w: 1, h: 1 };
        let p = Math.min(40, r.w * r.h) + (this._haus() ? this._ebene(r) * 15 : 0);
        if (el.classList.contains('imfokus') || el.dataset.a === this._auswahl) p += 1000;
        if (el.classList.contains('feuer')) p += 600;
        if (s.querySelector('.pers')) p += 300;
        if (el.classList.contains('offen')) p += 120;
        if (el.classList.contains('licht')) p += 50;
        if (el.classList.contains('draussen')) p -= 60;
        liste.push({ s, b, p });
      });
      R.querySelectorAll('.vtschild > div').forEach((s) => { s.style.visibility = ''; const b = s.getBoundingClientRect(); if (b.width) liste.push({ s, b, p: 20 }); });
      liste.sort((a, b) => b.p - a.p);
      const frei = [];
      for (const it of liste) {
        const b = it.b;
        if (frei.some((f) => b.left < f.right + 3 && b.right > f.left - 3 && b.top < f.bottom + 2 && b.bottom > f.top - 2)) it.s.style.visibility = 'hidden';
        else frei.push(b);
      }
    }
    _etagen() {
      const haus = this._haus(), alle = this._filter === 'alle';
      const karte = this.shadowRoot.querySelector('ha-card');
      karte.classList.toggle('haus', haus);
      const fr = this._fokus && !this._einzel && this._raeume.find((r) => r.area === this._fokus);
      const fz = fr ? (ETAGEN.find((e) => e.id === fr.etage) || { z: 0 }).z : null;
      karte.classList.toggle('fokus', !!fr);
      karte.classList.toggle('mitdach', haus && this._dach && !fr);
      karte.classList.toggle('ohnedraussen', !this._draussen);
      karte.classList.toggle('ohnenetz', !this._netzModus || !alle);
      karte.classList.toggle('ohneebenen', !alle || (!this._netzModus && !this._heizModus));
      karte.classList.toggle('nurshelly', this._netzModus === 1);
      karte.classList.toggle('mitrohren', !!this._heizModus && alle && !fr);
      karte.classList.toggle('netzan', (!!this._netzModus || !!this._heizModus) && alle && !fr);
      this._netzLage();
      for (const [id, o] of Object.entries(this._etagenEl)) {
        const sicht = alle || this._filter === id;
        const weg = sicht && fz != null && alle && o.z > fz;
        const z = alle ? o.z * HOEHE * this._spreiz : 0;
        o.el.style.transform = `translateZ(${z}px)`;
        o.el.style.opacity = !sicht ? '0' : weg ? '0.05' : '1';
        o.el.style.pointerEvents = sicht && !weg ? '' : 'none';
        o.el.querySelectorAll('.raum, .deko').forEach((r) => {
          r.classList.toggle('imfokus', r.dataset.a === this._fokus);
          const dz = parseFloat(r.dataset.dz) || 0;
          r.style.transform = alle && dz ? `translateZ(${dz * HOEHE * this._spreiz}px)` : '';
          if (r.classList.contains('draussen')) r.style.display = this._draussen ? '' : 'none';
        });
      }
      for (const de of Object.values(this._dachEl || {})) de.g.style.transform = `translateZ(${parseFloat(de.g.dataset.z) * HOEHE}px)`;
    }

    _elZustand(c) {
      const h = this._h, st = (id) => id && h.states[id];
      const z = { offen: false, unklar: false, pos: null, text: [] };
      for (const id of [c.kontakt, c.kontakt2]) {
        const s = st(id); if (!s) continue;
        if (s.state === 'on') z.offen = true;
        if (['unavailable', 'unknown'].includes(s.state) && id === c.kontakt) z.unklar = true;
      }
      if (c.kontakt) z.text.push(z.unklar ? 'Kontakt nicht erreichbar' : z.offen ? '<span style="color:#ff6b5a">offen</span>' : 'zu');
      const cov = st(c.cover || c.rollladen);
      if (cov) {
        const p = cov.attributes.current_position;
        z.pos = p != null ? Number(p) : cov.state === 'closed' ? 0 : 100;
        if (c.cover) { z.offen = z.offen || z.pos > 0; z.text.push(z.pos > 0 ? `<span style="color:#ff6b5a">offen ${z.pos} %</span>` : 'zu'); }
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

    _update() {
      if (!this._built || !this._h) return;
      const h = this._h, R = this.shadowRoot;
      const sonne = h.states['sun.sun'];
      R.querySelector('ha-card').classList.toggle('nacht', !!sonne && sonne.state === 'below_horizon');
      if (this._rauch) { const br = h.states[DEKO.kamin.sensor]; this._rauch.classList.toggle('an', !!br && br.state === 'on'); }
      if (this._aussen) {
        const lz = (eid) => { const st = h.states[eid]; const an = !!st && st.state === 'on', weg = !st || st.state === 'unavailable';
          const c = st && Array.isArray(st.attributes.rgb_color) ? st.attributes.rgb_color.join(',') : ''; return { an, weg, c }; };
        const setze = (el, z) => { el.classList.toggle('an', z.an); el.classList.toggle('weg', z.weg); if (z.c) el.style.setProperty('--f', z.c); else el.style.removeProperty('--f'); };
        for (const el of this._aussen.leuchten) setze(el, lz(DEKO.leuchten[+el.dataset.l].licht));
        for (const el of this._aussen.kegel) setze(el, lz(DEKO.leuchten[+el.dataset.l].licht));
        for (const el of this._aussen.baender) setze(el, lz(DEKO.baender[+el.dataset.b].licht));
      }
      // Personen → Raum
      const proRaum = {}, unterwegs = [];
      for (const p of this._personen) {
        const s = p.sensor && h.states[p.sensor]; let area = null;
        if (s && !['unknown', 'unavailable', 'not_home', 'away', ''].includes(s.state)) area = this._nameZuArea[s.state.toLowerCase()] || null;
        if (area) (proRaum[area] = proRaum[area] || []).push(p);
        else if (p.person && h.states[p.person] && h.states[p.person].state !== 'home') unterwegs.push(p);
      }
      if (this._roboter && this._roboter.raum) {
        const rs = h.states[this._roboter.raum], vs = h.states[this._roboter.vacuum];
        const a = rs && ROBO_RAUM[rs.state];
        if (a && vs && !['docked', 'charging'].includes(vs.state)) (proRaum[a] = proRaum[a] || []).push({ name: 'Robo', emoji: '🤖' });
      }
      this._cache = {};
      const alarmRaeume = [];
      R.querySelectorAll('.raum').forEach((el) => {
        const area = el.dataset.a, d = this._raumDaten(area); this._cache[area] = d;
        el.classList.toggle('licht', d.an > 0);
        el.classList.toggle('bewegt', d.bewegung || !!proRaum[area]);
        el.classList.toggle('offen', d.offen.length > 0);
        el.classList.toggle('feuer', d.alarm);
        const rm = el.querySelector('.rauchmelder');
        if (rm) { rm.classList.toggle('aktiv', d.rauch.length > 0); rm.classList.toggle('alarm', d.alarm); }
        if (d.alarm) alarmRaeume.push(this._areaName(area));
        el.classList.toggle('gewaehlt', this._auswahl === area);
        const pers = (proRaum[area] || []).map((p) => `<span class="pers" title="${esc(p.name)}">${p.emoji || '👤'}<small>${esc(p.name)}</small></span>`).join('');
        const fk = d.feuchte != null ? `<span class="f-${d.schimmel}">💧${Math.round(d.feuchte)}%${d.lueften === 'ja' ? ' 💨' : ''}</span>` : '';
        const info = [d.temp != null ? `${d.temp.toFixed(1).replace('.', ',')}°` : '', fk, d.heizt ? '🔥' : '', d.an ? `💡${d.an}` : '', d.offen.length ? `<span class="rot">▲ offen</span>` : ''].filter(Boolean).join(' ');
        const html = `${pers ? `<div>${pers}</div>` : ''}<div class="rname">${esc(this._areaName(area))}</div>${info ? `<div class="rinfo">${info}</div>` : ''}`;
        const box = el.querySelector('.inhalt'); if (box.__h !== html) { box.innerHTML = html; box.__h = html; }
      });
      const ab = R.getElementById('alarmbanner');
      const abt = alarmRaeume.length ? `🚨 RAUCHALARM: ${alarmRaeume.join(', ')}` : '';
      if (ab && ab.textContent !== abt) { ab.textContent = abt; ab.classList.toggle('an', !!abt); }
      // Heizungsanlage
      const an = R.querySelector('.anlage');
      if (an) {
        const ist = (id) => { const st = h.states[id]; return !!st && st.state === 'on'; };
        const zahl = (id) => { const st = h.states[id]; const v = st ? parseFloat(st.state) : NaN; return isNaN(v) ? null : v; };
        an.classList.toggle('brennt', ist(HEIZUNG.brenner));
        an.classList.toggle('brennt2', ist(HEIZUNG.brenner2));
        an.classList.toggle('pumpe', ist(HEIZUNG.pumpe));
        an.classList.toggle('ladung', ist(HEIZUNG.ladepumpe));
        an.classList.toggle('zirk', ist(HEIZUNG.zirkulation));
        const ww = zahl(HEIZUNG.speicher);
        if (ww != null) { const t = Math.max(0, Math.min(1, (ww - 25) / 35)); an.style.setProperty('--wt', `${Math.round(70 + 185 * t)},${Math.round(140 - 60 * t)},${Math.round(255 - 205 * t)}`); }
        const vl = zahl(HEIZUNG.vorlauf), rl = zahl(HEIZUNG.ruecklauf), lei = zahl(HEIZUNG.leistung);
        const info = an.querySelector('.hzginfo > div');
        const txt = `${ist(HEIZUNG.brenner) ? `🔥 ${lei != null ? lei + ' %' : 'an'}` : 'Brenner aus'} · VL ${vl != null ? vl.toFixed(0) + '°' : '–'}${rl != null ? ' / RL ' + rl.toFixed(0) + '°' : ''} · WW ${ww != null ? ww.toFixed(0) + '°' : '–'}`;
        if (info && info.textContent !== txt) info.textContent = txt;
      }
      // Fenster, Rollläden, Dachfenster, Klima
      for (const e of this._els || []) {
        const c = e.c, z = this._elZustand(c);
        e.el.classList.toggle('offen', z.offen);
        e.el.classList.toggle('unklar', z.unklar);
        const rdat = this._cache[c.raum]; e.el.classList.toggle('leuchtet', !!rdat && rdat.an > 0);
        if (c.licht) e.el.classList.toggle('an', !!z.an);
        if (c.typ === 'dachfenster' && e.fl) { const w = (z.pos || 0) * 0.4; e.fl.style.transform = `rotateY(${c.seite === 'w' ? w : -w}deg)`; }
        else if (e.fl && c.typ !== 'tor') e.fl.style.transform = z.offen ? `rotateY(${c.typ === 'schiebetuer' ? 0 : -55}deg)${c.typ === 'schiebetuer' ? ' translateX(45%)' : ''}` : '';
        if (e.rolla) e.rolla.style.height = c.typ === 'tor' ? (z.offen ? '8%' : '100%') : `${100 - (z.pos != null ? z.pos : 100)}%`;
        if (c.typ === 'klima') {
          ['kuehlt', 'heizt', 'laeuft'].forEach((k) => e.el.classList.toggle(k, z.klima === k || (k === 'laeuft' && z.klima && z.klima !== 'aus')));
          if (e.sym) e.sym.textContent = z.klima === 'heizt' ? '🔥' : z.klima === 'aus' ? '·' : '❄';
        }
        const t = `${c.name || ''}: ${z.text.join(' · ').replace(/<[^>]+>/g, '')}`;
        if (e.el.title !== t) e.el.title = t;
        e.z = z;
      }
      if (this._heizkoerper) {
        for (const k of this._heizkoerper) k.heizt = k.eids.some((eid) => { const st = h.states[eid]; return !!st && st.attributes.hvac_action === 'heating'; });
        const pu = h.states[HEIZUNG.pumpe]; this._heizPumpe = !!pu && pu.state === 'on';
      }
      let netzZeile = '', heizZeile = '';
      if (this._heizkoerper && this._heizSichtbar()) {
        const n = this._heizkoerper.filter((k) => k.heizt).length;
        heizZeile = `🔥 ${n}/${this._heizkoerper.length} Heizkörper heizen · Pumpe ${this._heizPumpe ? 'an' : 'aus'}`;
      }
      // Netzwerk: jede neue Meldung eines Geräts = ein Paket zum Server-Rack; offline = rot
      if (this._knoten && this._netzSichtbar()) {
        const jetzt = performance.now();
        for (const k of this._knoten) {
          let neu = false, alleWeg = true;
          for (const eid of k.eids) {
            const st = h.states[eid]; if (!st) continue;
            if (st.state !== 'unavailable') alleWeg = false;
            if (k.letzte[eid] && k.letzte[eid] !== st) neu = true;
            k.letzte[eid] = st;
          }
          k.aus = alleWeg;
          if (neu && !alleWeg && this._netzZeigt(k)) {
            this._paket(this._wegZumRack(k), k.art);
            k.blink = jetzt; (k.hops || []).forEach((x, i) => { x.blink = jetzt + 350 * (i + 1); });
          }
        }
        const wert = (id) => { const st = h.states[id]; return st && !isNaN(parseFloat(st.state)) ? parseFloat(st.state) : null; };
        const kb = (v) => (v == null ? '–' : v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} MB/s` : `${Math.round(v)} kB/s`);
        const zeigen = this._knoten.filter((k) => this._netzZeigt(k) && !['ap', 'fest', 'koord', 'fritz'].includes(k.art));
        const zahl = (a) => zeigen.filter((k) => k.art === a).length;
        const aps = this._knoten.filter((k) => k.art === 'ap').length;
        const off = zeigen.filter((k) => k.aus);
        const was = this._netzModus === 1 ? `${zahl('shelly')} Shellys` : `WLAN ${zahl('shelly') + zahl('wlan')} · Zigbee ${zahl('zigbee')} · DECT ${zahl('dect')}`;
        netzZeile = [`📶 ${was} · ${aps} APs`, `🌐 ↓ ${kb(wert(NETZ.runter))}  ↑ ${kb(wert(NETZ.hoch))}`,
          off.length ? `⚠ offline: ${off.map((k) => k.name.replace(/ \(.*\)$/, '')).slice(0, 3).join(', ')}${off.length > 3 ? ` +${off.length - 3}` : ''}` : ''].filter(Boolean).join('\n');
      }
      const ri = R.getElementById('netzinfo'), rtxt = [netzZeile, heizZeile].filter(Boolean).join('\n');
      if (ri && ri.textContent !== rtxt) ri.textContent = rtxt;
      this._entzerrenBald(150);
      this._knoepfe();
      const uw = R.getElementById('unterwegs');
      const uwText = unterwegs.length ? `Unterwegs: ${unterwegs.map((p) => `${p.emoji || ''} ${esc(p.name)}`).join(' · ')}` : '';
      if (uw.__h !== uwText) { uw.innerHTML = uwText; uw.__h = uwText; }
      // Infofenster
      const I = R.getElementById('info');
      if (this._apWahl && this._netzSichtbar()) {
        const ap = this._apWahl, dran = (this._knoten || []).filter((k) => k !== ap && (k.ap === ap || (k.hops && k.hops.includes(ap))));
        const zeile = (k) => `<div class="zeile${k.ziel ? ' klick' : ''}"${k.ziel ? ` data-more="${esc(k.ziel)}"` : ''}><span>${esc(k.name.replace(/ \(.*\)$/, ''))}</span><span>${k.aus ? '<span style="color:#ff6b5a">offline</span>' : esc(this._areaName(k.area))}</span></div>`;
        const html = `<span class="zu">✕</span><h3>${ap.art === 'koord' ? '⬡ ' : ap.art === 'fritz' ? '📞 ' : '📶 '}${esc(ap.name.replace(/ \(.*\)$/, ''))}</h3>`
          + `<div class="ueber">${dran.length} GERÄTE ${ap.art === 'koord' ? '(ZIGBEE, ÜBER ROUTER)' : ap.art === 'fritz' ? '(DECT · INTERNET LÄUFT HIER DURCH)' : '(ZUORDNUNG GESCHÄTZT NACH RAUM/NÄHE)'}</div>${dran.map(zeile).join('')}`
          + (ap.ziel ? `<div class="ueber">AP</div><div class="zeile klick" data-more="${esc(ap.ziel)}"><span>Status / Details</span><span>›</span></div>` : '');
        if (I.__h !== html) { I.innerHTML = html; I.__h = html; }
        I.classList.add('zeigen'); this._lcarsZeigen(null); return;
      }
      if (!this._auswahl) { I.classList.remove('zeigen'); this._lcarsZeigen(null); return; }
      I.classList.remove('zeigen');
      this._lcarsZeigen(this._auswahl, proRaum);
    }

    // ── Raum-Steuerung (LCARS) ──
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
  if (!customElements.get('haus3d-card')) customElements.define('haus3d-card', Haus3dCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'haus3d-card', name: 'Haus 3D', description: '3D-Haus mit Etagen, Dächern, Fenstern, Rollläden, Dachfenster, Klima, Licht, Bewegung und Personen (Bermuda)' });
})();

