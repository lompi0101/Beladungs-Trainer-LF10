import type { Bereich, Fahrzeug, Punkt } from './typen';

export interface Pruefergebnis {
  /** Schwere Fehler: Daten können so nicht verwendet werden. */
  fehler: string[];
  /** Hinweise: App funktioniert, aber etwas fehlt (z. B. Bereich noch nicht eingezeichnet). */
  warnungen: string[];
}

function istObjekt(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function text(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : fallback;
}

function bereich(v: unknown): Bereich {
  if (!Array.isArray(v)) return [];
  const pkte: Punkt[] = [];
  for (const p of v) {
    if (Array.isArray(p) && p.length >= 2 && typeof p[0] === 'number' && typeof p[1] === 'number') {
      pkte.push([p[0], p[1]]);
    }
  }
  return pkte;
}

function liste(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.filter(istObjekt) : [];
}

/**
 * Wandelt beliebiges JSON in ein Fahrzeug um. Fehlende optionale Felder werden ergänzt.
 * Wirft einen Fehler, wenn es offensichtlich keine Beladungsdatei ist.
 */
export function leseFahrzeug(roh: unknown): Fahrzeug {
  if (!istObjekt(roh)) throw new Error('Die Datei enthält kein gültiges Fahrzeug (kein JSON-Objekt).');
  if (!Array.isArray(roh.geraeteraeume) && !Array.isArray(roh.geraete)) {
    throw new Error('Die Datei enthält weder "geraeteraeume" noch "geraete" – ist das die richtige Datei?');
  }
  return {
    version: 1,
    name: text(roh.name, 'Fahrzeug'),
    organisation: roh.organisation === undefined ? undefined : text(roh.organisation),
    editorPin: roh.editorPin === undefined ? undefined : text(roh.editorPin),
    ansichten: liste(roh.ansichten).map((a) => ({ id: text(a.id), name: text(a.name), foto: text(a.foto) })),
    geraeteraeume: liste(roh.geraeteraeume).map((r) => ({
      id: text(r.id),
      kuerzel: text(r.kuerzel),
      name: text(r.name),
      foto: text(r.foto),
      ansichtId: text(r.ansichtId),
      bereich: bereich(r.bereich),
    })),
    faecher: liste(roh.faecher).map((x) => ({ id: text(x.id), raumId: text(x.raumId), name: text(x.name), bereich: bereich(x.bereich) })),
    geraete: liste(roh.geraete).map((g) => {
      const anzahl = typeof g.anzahl === 'number' ? g.anzahl : parseInt(text(g.anzahl, '1'), 10);
      const synonyme = Array.isArray(g.synonyme) ? g.synonyme.map((s) => text(s)).filter(Boolean) : undefined;
      return {
        id: text(g.id),
        name: text(g.name),
        ...(synonyme && synonyme.length ? { synonyme } : {}),
        ...(g.foto ? { foto: text(g.foto) } : {}),
        anzahl: Number.isFinite(anzahl) && anzahl > 0 ? anzahl : 1,
        fachId: text(g.fachId),
      };
    }),
  };
}

/** Prüft die Verweise und Inhalte eines Fahrzeugs. */
export function pruefeFahrzeug(f: Fahrzeug): Pruefergebnis {
  const fehler: string[] = [];
  const warnungen: string[] = [];

  const doppelt = (art: string, ids: string[]) => {
    const gesehen = new Set<string>();
    for (const id of ids) {
      if (!id) fehler.push(`${art} ohne ID gefunden.`);
      else if (gesehen.has(id)) fehler.push(`${art}-ID "${id}" kommt mehrfach vor.`);
      gesehen.add(id);
    }
    return gesehen;
  };

  const ansichten = doppelt('Ansicht', f.ansichten.map((a) => a.id));
  const raeume = doppelt('Geräteraum', f.geraeteraeume.map((r) => r.id));
  const faecher = doppelt('Fach', f.faecher.map((x) => x.id));
  doppelt('Gerät', f.geraete.map((g) => g.id));

  const pruefeBereich = (wo: string, b: Bereich) => {
    if (b.length === 0) {
      warnungen.push(`${wo}: Bereich ist noch nicht eingezeichnet.`);
      return;
    }
    if (b.length < 3) fehler.push(`${wo}: Bereich braucht mindestens 3 Punkte.`);
    if (b.some(([x, y]) => !(x >= 0 && x <= 1 && y >= 0 && y <= 1))) {
      fehler.push(`${wo}: Koordinaten müssen zwischen 0 und 1 liegen.`);
    }
  };

  for (const a of f.ansichten) if (!a.foto) warnungen.push(`Ansicht "${a.name}": kein Foto.`);

  for (const r of f.geraeteraeume) {
    const wo = `Geräteraum ${r.kuerzel || r.id}`;
    if (!ansichten.has(r.ansichtId)) fehler.push(`${wo}: Ansicht "${r.ansichtId}" gibt es nicht.`);
    if (!r.foto) warnungen.push(`${wo}: kein Foto.`);
    pruefeBereich(wo, r.bereich);
  }

  const faecherMitGeraet = new Set(f.geraete.map((g) => g.fachId));
  for (const x of f.faecher) {
    const wo = `Fach "${x.name}"`;
    if (!raeume.has(x.raumId)) fehler.push(`${wo}: Geräteraum "${x.raumId}" gibt es nicht.`);
    pruefeBereich(wo, x.bereich);
    if (!faecherMitGeraet.has(x.id)) warnungen.push(`${wo}: enthält keine Geräte.`);
  }

  for (const g of f.geraete) {
    if (!faecher.has(g.fachId)) fehler.push(`Gerät "${g.name}": Fach "${g.fachId}" gibt es nicht.`);
    if (!g.name.trim()) fehler.push(`Gerät "${g.id}": Name fehlt.`);
  }

  return { fehler, warnungen };
}
