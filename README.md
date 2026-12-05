# Haus 3D für Home Assistant

Eine Lovelace-Karte, die das Haus als echtes 3D-Modell zeigt (three.js / WebGL): Etagen, Wände, Dächer, Fenster mit
Rollläden, Licht und Schatten nach dem Sonnenstand, Personen im Raum, und als zuschaltbare Ebenen das **Netzwerk**
(WLAN, Zigbee, DECT, Kabel), die **Heizung** und das **Wasser**.

Version 2 ersetzt die alte CSS-3D-Karte (`legacy/haus3d-card.js`, v31). Beide laufen nebeneinander: die alte heißt
`custom:haus3d-card`, die neue `custom:haus3d-gl-card`.

## Bedienung

| Knopf | Wirkung |
| --- | --- |
| Alle Etagen / Keller / EG / Anbau / OG / DG | eine Etage als Grundriss mit niedrigen Wänden |
| 🏠 Haus | ganzes Haus mit Dächern, Fenstern und Garten |
| ↕ Auseinander | Etagen übereinander auseinandergezogen |
| ⛰ Dach | Dächer ein/aus |
| 🩻 Röntgen | Wände und Dächer durchsichtig (schaltet sich bei Netz, Heizung und Wasser von selbst ein) |
| 🌳 Draußen | Garten, Hof, Straße ein/aus |
| 📶 Netz | wechselt: aus → WLAN → Zigbee → alles |
| ⬡ Zigbee scannen | holt die echte Zigbee-Netzwerkkarte von Zigbee2MQTT (dauert bis zu einer Minute) |
| 🔥 Heizung | Rohre vom Kessel zu den Heizkörpern; rot und fließend, wenn ein Heizkörper heizt |
| 💧 Wasser | Kalt- und Warmwasser, Zirkulation, Gartenleitung; fließt, wenn der Wasserzähler Durchfluss misst |
| ⟲ Ansicht | alles zurücksetzen |
| ☰ Räume | Raumsteuerung (LCARS/Borg) für alle Räume |
| 🔍 Wo ist …? | Raum oder Gerät suchen, die Kamera fliegt hin |

Maus: ziehen = drehen, rechte Taste = schieben, Rad = zoomen. Handy: ein Finger dreht, zwei Finger zoomen und schieben.
Raum antippen = hineinfliegen und Steuerung öffnen. Gerät antippen = Details. Access Point oder Zigbee-Koordinator
antippen = Liste aller Geräte, die darüber funken, mit Empfangsqualität.

### Was echt ist und was geschätzt

* **Echt:** alle Zustände (Licht, Bewegung, Fenster, Rollläden, Temperatur, Heizkörper, Brenner, Wasserzähler,
  Hauswasserwerk), WLAN-Empfang aus den RSSI-Sensoren, Zigbee-Wege nach „Zigbee scannen“.
* **Geschätzt:** Grundriss, Lage von Fenstern, Verteilern und Leitungen, und welches WLAN-Gerät an welchem Access Point
  hängt. Die Leitungen laufen automatisch entlang der Wände (kürzester Weg). Genaue Lage kommt mit den Raum-Scans.

### Leck-Wächter

Fließt länger als 45 Minuten ununterbrochen Wasser, oder meldet ein Wassermelder (`binary_sensor` mit
`device_class: moisture`) Nässe, erscheint oben ein Hinweis und die Leitung blinkt. Wassermelder werden automatisch
dem Raum zugeordnet, in dem sie in Home Assistant liegen.

## Einbau

1. Datei `dist/haus3d-gl-card.js` nach `/config/www/haus3d-gl-card.js` kopieren.
2. Einstellungen → Dashboards → Ressourcen: `/local/haus3d-gl-card.js?v=2.0.0` als JavaScript-Modul hinzufügen.
3. Karte einfügen:

```yaml
type: custom:haus3d-gl-card
hoehe: calc(100vh - 70px)
personen:
  - { name: René, emoji: 🦁, person: person.rene_ostmann }
  - { name: Persica, emoji: 🦖, person: person.lars_ostmann, sensor: sensor.bermuda_..._area }
schalter:
  - { entity: input_boolean.jarvis_beobachter, name: 👁 JARVIS Beobachter }
# optional:
# qualitaet: mittel       # niedrig | mittel | hoch – ohne Angabe: Handy/Tablet = mittel, PC = hoch
# diagnose: true          # blendet Version, Gerätestufe, Bilder/s und Zeichenaufrufe ein
# zigbee_basis: zigbee2mqtt
# raum: kuche             # nur ein Raum, dreht sich langsam (für Raum-Dashboards)
```

„Zigbee scannen“ braucht einen Admin-Benutzer, weil die Karte dafür MQTT abonniert.

## Aufbau

```
src/
  data/haus.js        Räume, Etagen, Dächer, Fenster, Netz, Heizung, Wasser (Maße in Metern)
  lib/wege.js         Leitungswege entlang der Wände (Dijkstra), reine Funktionen
  ha/daten.js         Home-Assistant-Zustände je Raum, Fenster, Personen
  ha/netz.js          Netz-Geräte, Empfangsqualität, Zigbee-Karte über MQTT
  scene/welt.js       Renderer, Kamera, Sonne, Lichter, Klick-Auswahl
  scene/haus.js       das Haus: Böden, Wände, Dächer, Fenster, Garten, Heizungsanlage
  scene/leitung.js    Rohre mit Fließrichtung, Pakete, Funklinien
  layers/             Ebenen Netz, Heizung, Wasser
  ui/                 Raumsteuerung (LCARS/Borg) und Stil
  card.js             die Lovelace-Karte
legacy/haus3d-card.js die alte Karte v31 (unverändert)
dev/vorschau.html     Vorschau mit erfundenen Daten, ohne Home Assistant
test/                 Tests (node --test)
```

## Entwickeln

```bash
npm install
npm test          # Tests
npm run build     # dist/haus3d-gl-card.js bauen
npm run dev       # neu bauen bei jeder Änderung
python3 -m http.server   # dann http://localhost:8000/dev/vorschau.html öffnen
```

Raum- und Leitungsdaten stehen in `src/data/haus.js`. Ein Raum ist `{ area, etage, x, y, w, h }` in Metern
(Norden oben, Straße im Süden); `dz` verschiebt um Teile einer Etage, `f` ist die Wandhöhe in Etagen.

## Echtes Hausmodell aus Sweet Home 3D

Statt der aus Maßen erzeugten Wände kann die Karte ein in [Sweet Home 3D](https://www.sweethome3d.com) gezeichnetes
Modell zeigen. Raumdaten, Personen, Netz, Wasser und Heizung liegen weiter darüber.

1. Haus in Sweet Home 3D zeichnen, je Etage eine Ebene. Vorlage: Grundrissbilder mit 1-m-Raster
   (Plan → Hintergrundbild importieren). Nullpunkt des Plans = Nordwestecke des Grundstücks, wie in `src/data/haus.js`.
2. 3D-Ansicht → In OBJ-Format exportieren. OBJ, MTL und Texturen nach `/config/www/haus3d-modell/` kopieren.
3. In der Karte:

```yaml
modell:
  pfad: /local/haus3d-modell/
  obj: haus.obj
  ebenen:          # Fußbodenhöhe jeder Etage im Modell in Metern (Sweet Home 3D: Ebene → Höhe)
    keller: 0
    eg: 2.6
    og: 5.4
    dg: 8.2
# versatz: [0, 0]  # falls der Modell-Nullpunkt nicht die Nordwestecke ist (m)
# drehung: 0       # falls Norden im Modell nicht oben ist (Grad)
```

Teile mit gleichem Material und gleicher Etage werden beim Laden zusammengefasst, damit auch Handys flüssig bleiben.
Testmodell für die Vorschau: `node dev/modell-test/erzeugen.mjs`, dann `dev/vorschau.html?modell`.

Vorlage zum Weiterzeichnen: `node dev/sh3d/vorlage.mjs Home.xml && zip haus3d-vorlage.sh3d Home.xml` erzeugt eine
Sweet-Home-3D-Datei mit Ebenen, Wänden und benannten Räumen aus `src/data/haus.js` (Etagenabstand 3,5 m wie in der Karte).
