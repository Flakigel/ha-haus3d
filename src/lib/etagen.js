// Zuordnung von Höhen im Hausmodell zu Etagen.

/** Etage zu einer Höhe (m, Unterkante eines Teils) nach der Ebenen-Tabelle; leicht unter dem Boden zählt noch dazu. */
export function etageFuerHoehe(y, ebenen) {
  const liste = Object.entries(ebenen || {}).sort((a, b) => a[1] - b[1]);
  if (!liste.length) return null;
  let treffer = liste[0][0];
  for (const [id, ab] of liste) if (y >= ab - 0.15) treffer = id;
  return treffer;
}
