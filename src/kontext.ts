import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { Fahrzeug, Index } from './daten/typen';
import type { Lernstand } from './logik/leitner';
import type { Einstellungen } from './speicher/lokal';

export interface AppKontext {
  fahrzeug: Fahrzeug;
  idx: Index;
  /** true, wenn gerade der Editor-Entwurf statt der veröffentlichten Daten angezeigt wird */
  istEntwurf: boolean;
  lernstand: Lernstand;
  /** Antwort im Leitner-System verbuchen */
  antworte: (bewertungen: { id: string; richtig: boolean }[]) => void;
  setzeLernstandZurueck: () => void;
  einstellungen: Einstellungen;
  setzeEinstellungen: (e: Partial<Einstellungen>) => void;
  /** URL zu einem Foto (Dateiname aus der JSON-Datei) */
  fotoUrl: (name: string | undefined) => string | undefined;
  /** Daten neu laden (z. B. nach Änderungen im Editor) */
  neuLaden: () => Promise<void>;
}

export const Kontext = createContext<AppKontext | null>(null);

export function useApp(): AppKontext {
  const k = useContext(Kontext);
  if (!k) throw new Error('useApp außerhalb des App-Kontexts');
  return k;
}
