/**
 * Datenmodell der Beladung.
 *
 * Alle Koordinaten sind RELATIV zum jeweiligen Foto: x und y liegen zwischen 0 und 1
 * (0,0 = oben links, 1,1 = unten rechts). Dadurch passen die Bereiche zu jeder
 * Bildgröße und bleiben auch nach dem Verkleinern der Fotos gültig.
 */

/** Ein Punkt [x, y] in relativen Koordinaten (0..1). */
export type Punkt = [number, number];

/** Ein Bereich ist ein Polygon. Ein Rechteck ist einfach ein Polygon mit 4 Punkten. Leer = noch nicht eingezeichnet. */
export type Bereich = Punkt[];

export interface Ansicht {
  id: string;
  /** z. B. "Fahrerseite" */
  name: string;
  /** Dateiname im Ordner public/fotos, z. B. "ansicht-fahrerseite.webp" */
  foto: string;
}

export interface Geraeteraum {
  id: string;
  /** Kurzbezeichnung, z. B. "G1" oder "GR" */
  kuerzel: string;
  /** z. B. "Stromerzeuger und Beleuchtung" */
  name: string;
  /** Foto des geöffneten Geräteraums */
  foto: string;
  /** Auf welcher Fahrzeugansicht der Raum zu sehen ist */
  ansichtId: string;
  /** Umriss des Raums auf dem Übersichtsfoto der Ansicht */
  bereich: Bereich;
}

export interface Fach {
  id: string;
  raumId: string;
  /** z. B. "Oberes Fach links" */
  name: string;
  /** Umriss des Fachs auf dem Foto des Geräteraums */
  bereich: Bereich;
}

export interface Geraet {
  id: string;
  name: string;
  /** Andere Bezeichnungen, unter denen das Gerät gesucht wird, z. B. "B-Schlauch" */
  synonyme?: string[];
  foto?: string;
  anzahl: number;
  fachId: string;
}

export interface Fahrzeug {
  version: 1;
  /** z. B. "LF 10 KatS" */
  name: string;
  /** z. B. "Freiwillige Feuerwehr Burgwald" */
  organisation?: string;
  /** Einfache PIN für den Editor (keine echte Sicherheit) */
  editorPin?: string;
  ansichten: Ansicht[];
  geraeteraeume: Geraeteraum[];
  faecher: Fach[];
  geraete: Geraet[];
}

export function leeresFahrzeug(): Fahrzeug {
  return { version: 1, name: 'Neues Fahrzeug', editorPin: '112', ansichten: [], geraeteraeume: [], faecher: [], geraete: [] };
}

/** Schneller Zugriff auf Daten über IDs. */
export interface Index {
  ansicht: Map<string, Ansicht>;
  raum: Map<string, Geraeteraum>;
  fach: Map<string, Fach>;
  geraet: Map<string, Geraet>;
  raeumeJeAnsicht: Map<string, Geraeteraum[]>;
  faecherJeRaum: Map<string, Fach[]>;
  geraeteJeFach: Map<string, Geraet[]>;
}

function gruppiere<T>(liste: T[], schluessel: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const e of liste) {
    const k = schluessel(e);
    const l = m.get(k);
    if (l) l.push(e);
    else m.set(k, [e]);
  }
  return m;
}

export function erzeugeIndex(f: Fahrzeug): Index {
  return {
    ansicht: new Map(f.ansichten.map((a) => [a.id, a])),
    raum: new Map(f.geraeteraeume.map((r) => [r.id, r])),
    fach: new Map(f.faecher.map((x) => [x.id, x])),
    geraet: new Map(f.geraete.map((g) => [g.id, g])),
    raeumeJeAnsicht: gruppiere(f.geraeteraeume, (r) => r.ansichtId),
    faecherJeRaum: gruppiere(f.faecher, (x) => x.raumId),
    geraeteJeFach: gruppiere(f.geraete, (g) => g.fachId),
  };
}

/** Raum-ID eines Geräts (über das Fach). */
export function raumVonGeraet(idx: Index, g: Geraet): Geraeteraum | undefined {
  const fach = idx.fach.get(g.fachId);
  return fach ? idx.raum.get(fach.raumId) : undefined;
}
