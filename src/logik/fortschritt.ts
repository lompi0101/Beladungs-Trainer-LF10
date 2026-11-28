import type { Fahrzeug, Geraet, Index } from '../daten/typen';
import { istFaellig, istNeu, istSicher, stufeVon, type Lernstand } from './leitner';

export interface Statistik {
  gesamt: number;
  sicher: number;
  /** mindestens einmal geübt */
  geuebt: number;
  /** Anteil sicher beherrschter Geräte in Prozent (0..100, gerundet) */
  prozent: number;
  /** genauerer Wert für Farbverläufe: berücksichtigt auch Teilfortschritt (0..1) */
  anteil: number;
}

export function statistik(geraete: Geraet[], ls: Lernstand): Statistik {
  const gesamt = geraete.length;
  let sicher = 0;
  let geuebt = 0;
  let punkte = 0;
  for (const g of geraete) {
    if (istSicher(ls, g.id)) sicher++;
    if (!istNeu(ls, g.id)) geuebt++;
    punkte += Math.min(stufeVon(ls, g.id), 4) / 4;
  }
  return {
    gesamt,
    sicher,
    geuebt,
    prozent: gesamt ? Math.round((sicher / gesamt) * 100) : 0,
    anteil: gesamt ? punkte / gesamt : 0,
  };
}

export function geraeteImRaum(idx: Index, raumId: string): Geraet[] {
  return (idx.faecherJeRaum.get(raumId) ?? []).flatMap((x) => idx.geraeteJeFach.get(x.id) ?? []);
}

export function statistikJeRaum(f: Fahrzeug, idx: Index, ls: Lernstand): Map<string, Statistik> {
  return new Map(f.geraeteraeume.map((r) => [r.id, statistik(geraeteImRaum(idx, r.id), ls)]));
}

/** Wie viele Geräte stehen heute zur Übung an? (fällig + neu) */
export function heuteZuUeben(geraete: Geraet[], ls: Lernstand, jetzt: number): { faellig: number; neu: number } {
  let faellig = 0;
  let neu = 0;
  for (const g of geraete) {
    if (istNeu(ls, g.id)) neu++;
    else if (istFaellig(ls, g.id, jetzt)) faellig++;
  }
  return { faellig, neu };
}

/** Ampelstufe für die Anzeige. */
export type Ampel = 'neu' | 'rot' | 'gelb' | 'gruen';

export function ampel(s: Statistik): Ampel {
  if (s.gesamt === 0 || s.geuebt === 0) return 'neu';
  if (s.prozent >= 80) return 'gruen';
  if (s.anteil >= 0.4) return 'gelb';
  return 'rot';
}

export const AMPEL_TEXT: Record<Ampel, string> = {
  neu: 'noch nicht geübt',
  rot: 'noch unsicher',
  gelb: 'wird besser',
  gruen: 'sicher',
};
