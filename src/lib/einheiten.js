// Umrechnung von Durchflusswerten in Liter pro Minute.
// Home Assistant kann die Einheit eines Sensors umstellen (z. B. m³/h → L/h),
// deshalb zählt die Einheit am Zustand, nicht der Name des Sensors.

const FAKTOR = {
  'l/s': 60, 'l/min': 1, 'l/h': 1 / 60, 'l/d': 1 / 1440,
  'm³/s': 60000, 'm³/min': 1000, 'm³/h': 1000 / 60, 'm³/d': 1000 / 1440,
  'gal/min': 3.78541, 'gal/h': 3.78541 / 60, 'gal/d': 3.78541 / 1440,
  'ft³/min': 28.3168,
};

/** Wert + Einheit → l/min. Ohne bekannte Einheit gilt `standard` (z. B. 'm³/h'). */
export function literProMinute(wert, einheit, standard = 'm³/h') {
  const v = Number(wert);
  if (!isFinite(v)) return null;
  const e = String(einheit || standard).trim().toLowerCase().replace('m3', 'm³').replace(/^cubic meters? per hour$/, 'm³/h');
  const f = FAKTOR[e] ?? FAKTOR[standard];
  return v * f;
}
