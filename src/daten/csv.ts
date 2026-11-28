import type { Fahrzeug, Geraet } from './typen';
import { eindeutigeId, normalisiere } from './text';

/** Eine Zeile der Beladeliste. */
export interface CsvZeile {
  raum: string;
  fach: string;
  geraet: string;
  anzahl: number;
  /** Zeilennummer in der Datei (für Fehlermeldungen) */
  zeile: number;
}

export interface CsvErgebnis {
  zeilen: CsvZeile[];
  fehler: string[];
}

/** Bytes als Text lesen: UTF-8 (mit oder ohne BOM), sonst Windows-1252 (typischer Excel-Export). */
export function dekodiere(bytes: ArrayBuffer | Uint8Array): string {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(u8);
  } catch {
    text = new TextDecoder('windows-1252').decode(u8);
  }
  return text.replace(/^﻿/, '');
}

/** Trennzeichen anhand der ersten Zeile erraten (Semikolon, Tab oder Komma). */
function trennzeichen(ersteZeile: string): string {
  const zaehle = (z: string) => ersteZeile.split(z).length - 1;
  const kandidaten: [string, number][] = [
    [';', zaehle(';')],
    ['\t', zaehle('\t')],
    [',', zaehle(',')],
  ];
  kandidaten.sort((a, b) => b[1] - a[1]);
  return kandidaten[0][1] > 0 ? kandidaten[0][0] : ';';
}

/** CSV in Felder zerlegen – mit Unterstützung für "Anführungszeichen" und Zeilenumbrüche darin. */
export function zerlegeCsv(text: string, trenner?: string): string[][] {
  const t = trenner ?? trennzeichen(text.split(/\r?\n/, 1)[0] ?? '');
  const zeilen: string[][] = [];
  let feld = '';
  let zeile: string[] = [];
  let inQuote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuote) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          feld += '"';
          i++;
        } else inQuote = false;
      } else feld += c;
    } else if (c === '"' && feld === '') inQuote = true;
    else if (c === t) {
      zeile.push(feld);
      feld = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      zeile.push(feld);
      zeilen.push(zeile);
      zeile = [];
      feld = '';
    } else feld += c;
  }
  if (feld !== '' || zeile.length) {
    zeile.push(feld);
    zeilen.push(zeile);
  }
  return zeilen;
}

const KOPF = ['geraeteraum', 'raum', 'fach', 'geraet', 'anzahl'];

/** Beladeliste lesen. Erwartete Spalten: Geräteraum; Fach; Gerät; Anzahl (Kopfzeile optional). */
export function leseBeladeliste(text: string): CsvErgebnis {
  const roh = zerlegeCsv(text);
  const zeilen: CsvZeile[] = [];
  const fehler: string[] = [];
  roh.forEach((felder, i) => {
    const nr = i + 1;
    const werte = felder.map((f) => f.trim());
    if (werte.every((w) => w === '')) return; // Leerzeile
    if (i === 0 && KOPF.includes(normalisiere(werte[0]).replace(/ /g, ''))) return; // Kopfzeile
    const [raum = '', fach = '', geraet = '', anzahlText = ''] = werte;
    if (!raum || !fach || !geraet) {
      fehler.push(`Zeile ${nr}: Geräteraum, Fach und Gerät müssen ausgefüllt sein.`);
      return;
    }
    let anzahl = 1;
    if (anzahlText) {
      anzahl = parseInt(anzahlText.replace(/[^\d]/g, ''), 10);
      if (!Number.isFinite(anzahl) || anzahl < 1) {
        fehler.push(`Zeile ${nr}: Anzahl "${anzahlText}" ist keine gültige Zahl – 1 angenommen.`);
        anzahl = 1;
      }
    }
    zeilen.push({ raum, fach, geraet, anzahl, zeile: nr });
  });
  return { zeilen, fehler };
}

export interface ImportBericht {
  neueRaeume: string[];
  neueFaecher: string[];
  neueGeraete: string[];
  geaenderteAnzahl: string[];
  /** Geräte, die vorher da waren, aber nicht in der CSV stehen */
  nichtInListe: string[];
  /** wurden diese entfernt? */
  entfernt: boolean;
}

export interface ImportOptionen {
  /** Geräte entfernen, die nicht in der CSV stehen */
  fehlendeEntfernen: boolean;
}

/**
 * Beladeliste in ein Fahrzeug übernehmen.
 * - Geräteraum wird über Kürzel ODER Name gefunden (Groß-/Kleinschreibung egal).
 * - Fach wird innerhalb des Raums über den Namen gefunden.
 * - Gerät wird innerhalb des Fachs über den Namen gefunden; sonst neu angelegt.
 * - Neue Räume/Fächer bekommen noch keinen Bereich – der wird im Editor eingezeichnet.
 * Das übergebene Fahrzeug wird nicht verändert.
 */
export function uebernehmeBeladeliste(alt: Fahrzeug, zeilen: CsvZeile[], opt: ImportOptionen): { fahrzeug: Fahrzeug; bericht: ImportBericht } {
  const f: Fahrzeug = structuredClone(alt);
  const bericht: ImportBericht = { neueRaeume: [], neueFaecher: [], neueGeraete: [], geaenderteAnzahl: [], nichtInListe: [], entfernt: opt.fehlendeEntfernen };

  const raumIds = new Set(f.geraeteraeume.map((r) => r.id));
  const fachIds = new Set(f.faecher.map((x) => x.id));
  const geraetIds = new Set(f.geraete.map((g) => g.id));
  const gesehen = new Set<string>();
  const ansichtId = f.ansichten[0]?.id ?? '';

  for (const z of zeilen) {
    const nRaum = normalisiere(z.raum);
    let raum = f.geraeteraeume.find((r) => normalisiere(r.kuerzel) === nRaum || normalisiere(r.name) === nRaum);
    if (!raum) {
      raum = { id: eindeutigeId(z.raum, raumIds), kuerzel: z.raum, name: z.raum, foto: '', ansichtId, bereich: [] };
      f.geraeteraeume.push(raum);
      bericht.neueRaeume.push(z.raum);
    }

    const nFach = normalisiere(z.fach);
    let fach = f.faecher.find((x) => x.raumId === raum!.id && normalisiere(x.name) === nFach);
    if (!fach) {
      fach = { id: eindeutigeId(`${raum.kuerzel} ${z.fach}`, fachIds), raumId: raum.id, name: z.fach, bereich: [] };
      f.faecher.push(fach);
      bericht.neueFaecher.push(`${raum.kuerzel} – ${z.fach}`);
    }

    const nGeraet = normalisiere(z.geraet);
    let geraet: Geraet | undefined = f.geraete.find((g) => g.fachId === fach!.id && normalisiere(g.name) === nGeraet);
    if (!geraet) {
      geraet = { id: eindeutigeId(z.geraet, geraetIds), name: z.geraet, anzahl: z.anzahl, fachId: fach.id };
      f.geraete.push(geraet);
      bericht.neueGeraete.push(`${z.geraet} (${raum.kuerzel} – ${fach.name})`);
    } else if (gesehen.has(geraet.id)) {
      // gleiches Gerät mehrfach im selben Fach aufgeführt → Anzahl addieren
      geraet.anzahl += z.anzahl;
    } else if (geraet.anzahl !== z.anzahl) {
      bericht.geaenderteAnzahl.push(`${geraet.name}: ${geraet.anzahl} → ${z.anzahl}`);
      geraet.anzahl = z.anzahl;
    }
    gesehen.add(geraet.id);
  }

  const fehlend = f.geraete.filter((g) => !gesehen.has(g.id));
  bericht.nichtInListe = fehlend.map((g) => g.name);
  if (opt.fehlendeEntfernen) f.geraete = f.geraete.filter((g) => gesehen.has(g.id));

  return { fahrzeug: f, bericht };
}

/** Fahrzeug als Beladeliste exportieren (gleiches Format wie der Import). */
export function alsBeladeliste(f: Fahrzeug): string {
  const fach = new Map(f.faecher.map((x) => [x.id, x]));
  const raum = new Map(f.geraeteraeume.map((r) => [r.id, r]));
  const q = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const zeilen = ['Geräteraum;Fach;Gerät;Anzahl'];
  for (const g of f.geraete) {
    const x = fach.get(g.fachId);
    const r = x ? raum.get(x.raumId) : undefined;
    zeilen.push([r?.kuerzel ?? '', x?.name ?? '', g.name, String(g.anzahl)].map(q).join(';'));
  }
  return '﻿' + zeilen.join('\r\n') + '\r\n';
}
