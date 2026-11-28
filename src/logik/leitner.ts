/**
 * Einfaches Leitner-System.
 *
 * Jedes Gerät liegt in einer "Stufe" (Karteikasten-Fach) von 0 bis 5:
 *   0 = noch nie geübt
 *   1 = zuletzt falsch → kommt sofort wieder dran
 *   2..5 = mehrfach richtig → kommt nach 1 / 3 / 7 / 14 Tagen wieder
 * Richtig: eine Stufe höher. Falsch: zurück auf Stufe 1.
 * Ab Stufe 4 gilt ein Gerät als "sicher beherrscht".
 */

export interface Karte {
  stufe: number;
  /** Zeitpunkt (ms), ab dem die Karte wieder fällig ist */
  faellig: number;
  richtig: number;
  falsch: number;
  /** Zeitpunkt der letzten Antwort (ms) */
  zuletzt: number;
}

export interface Lernstand {
  version: 1;
  karten: Record<string, Karte>;
  /** Tage mit mindestens einer Antwort, als "JJJJ-MM-TT" (lokale Zeit), aufsteigend */
  lerntage: string[];
}

export const MAX_STUFE = 5;
export const SICHER_AB_STUFE = 4;
/** Wartezeit in Tagen, nachdem eine Karte diese Stufe erreicht hat (Index = Stufe). */
export const INTERVALL_TAGE = [0, 0, 1, 3, 7, 14];

const TAG_MS = 24 * 60 * 60 * 1000;

export function leererLernstand(): Lernstand {
  return { version: 1, karten: {}, lerntage: [] };
}

/** Lokales Datum als "JJJJ-MM-TT". */
export function tagSchluessel(ms: number): string {
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const tt = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${tt}`;
}

/** Beginn des lokalen Tages. */
export function tagesbeginn(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Fälligkeit: Tagesbeginn + n Tage (über setDate, damit Zeitumstellungen keine Rolle spielen). */
function plusTage(ms: number, tage: number): number {
  const d = new Date(tagesbeginn(ms));
  d.setDate(d.getDate() + tage);
  return d.getTime();
}

export function stufeVon(ls: Lernstand, id: string): number {
  return ls.karten[id]?.stufe ?? 0;
}

export function istSicher(ls: Lernstand, id: string): boolean {
  return stufeVon(ls, id) >= SICHER_AB_STUFE;
}

export function istNeu(ls: Lernstand, id: string): boolean {
  return !ls.karten[id];
}

export function istFaellig(ls: Lernstand, id: string, jetzt: number): boolean {
  const k = ls.karten[id];
  return !!k && k.faellig <= jetzt;
}

/** Antwort verbuchen. Gibt einen NEUEN Lernstand zurück (der alte bleibt unverändert). */
export function bewerte(ls: Lernstand, id: string, richtig: boolean, jetzt: number): Lernstand {
  const alt = ls.karten[id];
  const stufe = richtig ? Math.min(MAX_STUFE, (alt?.stufe ?? 0) + 1) : 1;
  const karte: Karte = {
    stufe,
    faellig: plusTage(jetzt, INTERVALL_TAGE[stufe]),
    richtig: (alt?.richtig ?? 0) + (richtig ? 1 : 0),
    falsch: (alt?.falsch ?? 0) + (richtig ? 0 : 1),
    zuletzt: jetzt,
  };
  const tag = tagSchluessel(jetzt);
  const lerntage = ls.lerntage.includes(tag) ? ls.lerntage : [...ls.lerntage, tag].sort();
  return { ...ls, karten: { ...ls.karten, [id]: karte }, lerntage };
}

/**
 * Serie: Anzahl aufeinanderfolgender Lerntage bis heute.
 * Wurde heute noch nicht gelernt, zählt die Serie bis gestern weiter (sie ist dann "in Gefahr").
 */
export function serie(lerntage: string[], jetzt: number): { tage: number; heuteGelernt: boolean } {
  const tage = new Set(lerntage);
  const heute = tagSchluessel(jetzt);
  const heuteGelernt = tage.has(heute);
  let n = 0;
  const d = new Date(tagesbeginn(jetzt));
  if (!heuteGelernt) d.setDate(d.getDate() - 1);
  while (tage.has(tagSchluessel(d.getTime()))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return { tage: n, heuteGelernt };
}

/** Prüft einen gespeicherten Lernstand und repariert ihn notfalls. */
export function leseLernstand(roh: unknown): Lernstand {
  const ls = leererLernstand();
  if (!roh || typeof roh !== 'object') return ls;
  const r = roh as Partial<Lernstand>;
  if (r.karten && typeof r.karten === 'object') {
    for (const [id, k] of Object.entries(r.karten)) {
      if (k && typeof k.stufe === 'number' && typeof k.faellig === 'number') {
        ls.karten[id] = {
          stufe: Math.max(0, Math.min(MAX_STUFE, Math.round(k.stufe))),
          faellig: k.faellig,
          richtig: Number(k.richtig) || 0,
          falsch: Number(k.falsch) || 0,
          zuletzt: Number(k.zuletzt) || 0,
        };
      }
    }
  }
  if (Array.isArray(r.lerntage)) ls.lerntage = r.lerntage.filter((t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t)).sort();
  return ls;
}

export { TAG_MS };
