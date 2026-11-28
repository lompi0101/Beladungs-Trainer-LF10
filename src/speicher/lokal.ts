import { leseLernstand, type Lernstand } from '../logik/leitner';

/** Alles, was nur auf diesem Gerät gespeichert wird (localStorage). */
const SCHLUESSEL_LERNSTAND = 'beladungstrainer.lernstand.v1';
const SCHLUESSEL_EINSTELLUNGEN = 'beladungstrainer.einstellungen.v1';

function lies(key: string): unknown {
  try {
    const t = localStorage.getItem(key);
    return t ? JSON.parse(t) : undefined;
  } catch {
    return undefined;
  }
}

function schreib(key: string, wert: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(wert));
    return true;
  } catch {
    return false; // privater Modus oder Speicher voll
  }
}

export function ladeLernstand(): Lernstand {
  return leseLernstand(lies(SCHLUESSEL_LERNSTAND));
}

export function speichereLernstand(ls: Lernstand): boolean {
  return schreib(SCHLUESSEL_LERNSTAND, ls);
}

export function loescheLernstand(): void {
  try {
    localStorage.removeItem(SCHLUESSEL_LERNSTAND);
  } catch {
    /* egal */
  }
}

export interface Einstellungen {
  /** Größere Schrift für bessere Lesbarkeit */
  grosseSchrift: boolean;
  /** Entwurf aus dem Editor statt der veröffentlichten Beladung verwenden (nur dieses Gerät) */
  entwurfVerwenden: boolean;
  /** Fragen pro Übungsrunde */
  rundenlaenge: number;
}

const STANDARD: Einstellungen = { grosseSchrift: false, entwurfVerwenden: false, rundenlaenge: 10 };

export function ladeEinstellungen(): Einstellungen {
  const roh = lies(SCHLUESSEL_EINSTELLUNGEN);
  return { ...STANDARD, ...(roh && typeof roh === 'object' ? (roh as Partial<Einstellungen>) : {}) };
}

export function speichereEinstellungen(e: Einstellungen): void {
  schreib(SCHLUESSEL_EINSTELLUNGEN, e);
}

/** Browser bitten, die Daten nicht bei Speicherknappheit zu löschen (vor allem iOS). */
export function dauerhaftSpeichernAnfragen(): void {
  try {
    void navigator.storage?.persist?.();
  } catch {
    /* nicht unterstützt */
  }
}
