# Hinweise für Claude

- Sprache im Code, in Kommentaren und Texten: Deutsch (wie im Rest des Projekts). Rene liest auf Deutsch.
- Nach jeder Änderung: `npm test` und `npm run build`; `dist/haus3d-gl-card.js` wird mit eingecheckt (HACS und
  Home Assistant laden die fertige Datei).
- `legacy/haus3d-card.js` ist die alte Karte, die in Home Assistant noch läuft. Nicht ändern, außer Rene bittet darum.
- Hausdaten (Räume, Fenster, Leitungen) nur in `src/data/haus.js` pflegen. Geschätzte Lagen als geschätzt kommentieren.
- Sichtprüfung ohne Home Assistant: `dev/vorschau.html` mit erfundenen Zuständen.
- Am bestehenden Home-Assistant-Dashboard „Haus 3D“ nichts ändern, ohne dass Rene zugestimmt hat.
