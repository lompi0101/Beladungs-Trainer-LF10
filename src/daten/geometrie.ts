import type { Bereich, Punkt } from './typen';

/** Liegt der Punkt im Polygon? (Ray-Casting) */
export function punktImPolygon(p: Punkt, poly: Bereich): boolean {
  if (poly.length < 3) return false;
  const [x, y] = p;
  let drin = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const schneidet = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (schneidet) drin = !drin;
  }
  return drin;
}

function abstandZuStrecke(p: Punkt, a: Punkt, b: Punkt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const qx = a[0] + t * dx;
  const qy = a[1] + t * dy;
  return Math.hypot(p[0] - qx, p[1] - qy);
}

/** Abstand eines Punkts zum Polygon (0, wenn innen). */
export function abstandZuPolygon(p: Punkt, poly: Bereich): number {
  if (poly.length === 0) return Infinity;
  if (poly.length >= 3 && punktImPolygon(p, poly)) return 0;
  let min = Infinity;
  for (let i = 0; i < poly.length; i++) {
    min = Math.min(min, abstandZuStrecke(p, poly[i], poly[(i + 1) % poly.length]));
  }
  return min;
}

/** Fläche (für die Auswahl des kleinsten Treffers bei Überlappungen). */
export function flaeche(poly: Bereich): number {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    s += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]);
  }
  return Math.abs(s / 2);
}

/**
 * Welcher Bereich wurde angetippt?
 * - Liegt der Punkt in mehreren Bereichen, gewinnt der kleinste (z. B. Fach im Fach).
 * - Liegt er knapp daneben (innerhalb `toleranz`), zählt der nächstgelegene –
 *   das hilft bei dicken Fingern und kleinen Fächern.
 */
export function trefferTest<T extends { bereich: Bereich }>(p: Punkt, elemente: T[], toleranz = 0.03): T | undefined {
  let bester: T | undefined;
  let besterWert = Infinity;
  for (const e of elemente) {
    if (e.bereich.length < 3) continue;
    const d = abstandZuPolygon(p, e.bereich);
    // innen: nach Fläche sortieren (negativ, damit innen immer vor "knapp daneben" liegt)
    const wert = d === 0 ? flaeche(e.bereich) - 10 : d <= toleranz ? d : Infinity;
    if (wert < besterWert) {
      besterWert = wert;
      bester = e;
    }
  }
  return bester;
}

/** Schwerpunkt der Eckpunkte (für Beschriftungen). */
export function mittelpunkt(poly: Bereich): Punkt {
  if (poly.length === 0) return [0.5, 0.5];
  let x = 0;
  let y = 0;
  for (const [px, py] of poly) {
    x += px;
    y += py;
  }
  return [x / poly.length, y / poly.length];
}

export function rechteck(a: Punkt, b: Punkt): Bereich {
  const x1 = Math.min(a[0], b[0]);
  const x2 = Math.max(a[0], b[0]);
  const y1 = Math.min(a[1], b[1]);
  const y2 = Math.max(a[1], b[1]);
  return [
    [x1, y1],
    [x2, y1],
    [x2, y2],
    [x1, y2],
  ];
}

export function begrenze(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Bereich verschieben, ohne ihn aus dem Bild zu schieben. */
export function verschiebe(poly: Bereich, dx: number, dy: number): Bereich {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const ddx = Math.max(-Math.min(...xs), Math.min(1 - Math.max(...xs), dx));
  const ddy = Math.max(-Math.min(...ys), Math.min(1 - Math.max(...ys), dy));
  return poly.map(([x, y]) => [runde(x + ddx), runde(y + ddy)] as Punkt);
}

/** Auf 4 Nachkommastellen runden, damit die JSON-Datei lesbar bleibt. */
export function runde(v: number): number {
  return Math.round(v * 10000) / 10000;
}
