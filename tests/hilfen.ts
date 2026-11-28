import type { Fahrzeug } from '../src/daten/typen';

/** Kleines Testfahrzeug: 2 Räume, 4 Fächer, 9 Geräte. */
export function testFahrzeug(): Fahrzeug {
  const r = (x1: number, y1: number, x2: number, y2: number): [number, number][] => [
    [x1, y1],
    [x2, y1],
    [x2, y2],
    [x1, y2],
  ];
  return {
    version: 1,
    name: 'Test-LF',
    ansichten: [{ id: 'links', name: 'Links', foto: 'links.webp' }],
    geraeteraeume: [
      { id: 'g1', kuerzel: 'G1', name: 'Strom', foto: 'g1.webp', ansichtId: 'links', bereich: r(0.1, 0.1, 0.4, 0.9) },
      { id: 'g3', kuerzel: 'G3', name: 'Wasser', foto: 'g3.webp', ansichtId: 'links', bereich: r(0.5, 0.1, 0.9, 0.9) },
    ],
    faecher: [
      { id: 'g1-oben', raumId: 'g1', name: 'Oben', bereich: r(0, 0, 1, 0.5) },
      { id: 'g1-unten', raumId: 'g1', name: 'Unten', bereich: r(0, 0.5, 1, 1) },
      { id: 'g3-oben', raumId: 'g3', name: 'Oben', bereich: r(0, 0, 1, 0.5) },
      { id: 'g3-unten', raumId: 'g3', name: 'Unten', bereich: r(0, 0.5, 1, 1) },
    ],
    geraete: [
      { id: 'strahler', name: 'Flutlichtstrahler', synonyme: ['Scheinwerfer'], anzahl: 2, fachId: 'g1-oben' },
      { id: 'stativ', name: 'Stativ', anzahl: 2, fachId: 'g1-oben' },
      { id: 'trommel', name: 'Leitungstrommel', synonyme: ['Kabeltrommel'], anzahl: 2, fachId: 'g1-oben' },
      { id: 'aggregat', name: 'Stromerzeuger', synonyme: ['Aggregat', 'Generator'], anzahl: 1, fachId: 'g1-unten' },
      { id: 'verteiler', name: 'Verteiler B-CBC', anzahl: 1, fachId: 'g3-oben' },
      { id: 'ks-g3', name: 'Kupplungsschlüssel', anzahl: 2, fachId: 'g3-oben' },
      { id: 'hsr', name: 'Hohlstrahlrohr C', synonyme: ['HSR'], anzahl: 3, fachId: 'g3-oben' },
      { id: 'c-schlauch', name: 'C-Druckschlauch 15 m', synonyme: ['C-Schlauch'], anzahl: 8, fachId: 'g3-unten' },
      { id: 'ks-g1', name: 'Kupplungsschlüssel', anzahl: 1, fachId: 'g1-unten' },
    ],
  };
}

/** Feste Uhrzeit für Tests: 15.03.2026, 10:00 Uhr lokale Zeit. */
export const JETZT = new Date(2026, 2, 15, 10, 0, 0).getTime();
export const TAG = 24 * 60 * 60 * 1000;
