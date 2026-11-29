import type { Fach, Geraet, Index } from '../daten/typen';
import { normalisiere } from '../daten/text';
import { istFaellig, istNeu, stufeVon, type Lernstand } from './leitner';

/** Zufallsquelle (in Tests austauschbar). Liefert Zahlen in [0, 1). */
export type Zufall = () => number;

/** Fisher-Yates – gibt eine gemischte Kopie zurück. */
export function mische<T>(liste: T[], zufall: Zufall): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deterministischer Zufall für Tests (Mulberry32). */
export function zufallMitStartwert(seed: number): Zufall {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Geräte für eine Übungsrunde auswählen:
 *  1. fällige Geräte (niedrigste Stufe zuerst – also zuletzt falsch beantwortete),
 *  2. neue Geräte (höchstens `maxNeu` pro Runde, damit es nicht überfordert),
 *  3. auffüllen mit noch nicht fälligen Geräten (niedrigste Stufe / am längsten fällig zuerst).
 * Innerhalb gleicher Priorität wird gemischt.
 */
export function waehleGeraete(geraete: Geraet[], ls: Lernstand, jetzt: number, anzahl: number, zufall: Zufall, maxNeu = Math.ceil(anzahl / 2)): Geraet[] {
  const gemischt = mische(geraete, zufall);
  const nachStufe = (a: Geraet, b: Geraet) => stufeVon(ls, a.id) - stufeVon(ls, b.id) || ls.karten[a.id].faellig - ls.karten[b.id].faellig;

  const faellig = gemischt.filter((g) => istFaellig(ls, g.id, jetzt)).sort(nachStufe);
  const neu = gemischt.filter((g) => istNeu(ls, g.id));
  const rest = gemischt.filter((g) => !istNeu(ls, g.id) && !istFaellig(ls, g.id, jetzt)).sort(nachStufe);

  const auswahl = faellig.slice(0, anzahl);
  const anzahlNeu = Math.max(0, Math.min(maxNeu, anzahl - auswahl.length));
  auswahl.push(...neu.slice(0, anzahlNeu));
  // Noch Platz? Erst bereits gelernte (Auffrischung), dann weitere neue Geräte.
  auswahl.push(...rest.slice(0, anzahl - auswahl.length));
  auswahl.push(...neu.slice(anzahlNeu, anzahlNeu + Math.max(0, anzahl - auswahl.length)));
  return auswahl;
}

/**
 * Falsch beantwortet? Dann kommt das Gerät in derselben Runde noch einmal dran –
 * ein paar Fragen später (höchstens einmal pro Gerät).
 */
export function planeWiederholung<T extends { id: string }>(runde: T[], index: number, wiederholt: Set<string>, abstand = 3): T[] {
  const e = runde[index];
  if (!e || wiederholt.has(e.id)) return runde;
  wiederholt.add(e.id);
  const neu = [...runde];
  neu.splice(Math.min(index + 1 + abstand, neu.length), 0, e);
  return neu;
}

/** Wie dringend soll ein Gerät geübt werden? (höher = dringender) */
function dringlichkeit(ls: Lernstand, g: Geraet, jetzt: number): number {
  if (istFaellig(ls, g.id, jetzt)) return 3 + (5 - stufeVon(ls, g.id)) / 10;
  if (istNeu(ls, g.id)) return 2;
  return 1 - stufeVon(ls, g.id) / 10;
}

/** Fach für "Was liegt hier?" wählen: das mit den dringendsten Geräten (nicht das zuletzt gefragte). */
export function waehleFach(idx: Index, faecher: Fach[], ls: Lernstand, jetzt: number, zufall: Zufall, ausser?: string): Fach | undefined {
  const kandidaten = mische(faecher, zufall).filter((x) => (idx.geraeteJeFach.get(x.id)?.length ?? 0) > 0);
  const auswahl = kandidaten.length > 1 && ausser ? kandidaten.filter((x) => x.id !== ausser) : kandidaten;
  let bestes: Fach | undefined;
  let besterWert = -Infinity;
  for (const x of auswahl) {
    const gs = idx.geraeteJeFach.get(x.id)!;
    const wert = gs.reduce((s, g) => s + dringlichkeit(ls, g, jetzt), 0) / gs.length;
    if (wert > besterWert + 1e-9) {
      besterWert = wert;
      bestes = x;
    }
  }
  return bestes;
}

export interface Zuordnungsaufgabe {
  fach: Fach;
  richtige: Geraet[];
  ablenker: Geraet[];
  /** alle Geräte gemischt – so werden sie angezeigt */
  karten: Geraet[];
}

/**
 * Aufgabe für "Was liegt hier?" bauen.
 * Ablenker kommen bevorzugt aus anderen Fächern DESSELBEN Raums – das ist schwerer
 * und trainiert genau die Verwechslungen, die in der Praxis passieren.
 * Geräte mit gleichem Namen wie ein richtiges Gerät (z. B. Kupplungsschlüssel in mehreren Fächern)
 * werden nie als Ablenker genommen.
 */
export function erzeugeZuordnung(fach: Fach, idx: Index, alleGeraete: Geraet[], ls: Lernstand, jetzt: number, zufall: Zufall, maxRichtige = 6): Zuordnungsaufgabe {
  const imFach = idx.geraeteJeFach.get(fach.id) ?? [];
  // die dringendsten Geräte des Fachs zeigen, wenn es sehr viele sind
  const richtige = mische(imFach, zufall)
    .sort((a, b) => dringlichkeit(ls, b, jetzt) - dringlichkeit(ls, a, jetzt))
    .slice(0, maxRichtige);
  const namen = new Set(imFach.map((g) => normalisiere(g.name)));
  const andere = alleGeraete.filter((g) => g.fachId !== fach.id && !namen.has(normalisiere(g.name)));
  const gleicherRaum = andere.filter((g) => idx.fach.get(g.fachId)?.raumId === fach.raumId);
  const sonst = andere.filter((g) => idx.fach.get(g.fachId)?.raumId !== fach.raumId);

  const anzahlAblenker = Math.max(3, Math.min(6, richtige.length));
  const ablenker: Geraet[] = [];
  const gesehen = new Set<string>();
  for (const g of [...mische(gleicherRaum, zufall), ...mische(sonst, zufall)]) {
    if (ablenker.length >= anzahlAblenker) break;
    const n = normalisiere(g.name);
    if (gesehen.has(n)) continue;
    gesehen.add(n);
    ablenker.push(g);
  }
  return { fach, richtige, ablenker, karten: mische([...richtige, ...ablenker], zufall) };
}

export interface Zuordnungsergebnis {
  /** Ergebnisse für das Leitner-System */
  bewertungen: { id: string; richtig: boolean }[];
  vergessen: string[];
  falschGewaehlt: string[];
  richtigGewaehlt: string[];
  allesRichtig: boolean;
}

/**
 * Zuordnung auswerten:
 *  - richtiges Gerät gewählt → richtig, nicht gewählt → falsch,
 *  - Ablenker gewählt → für DIESES Gerät falsch (man weiß nicht, wo es hingehört),
 *  - Ablenker nicht gewählt → keine Wertung (sagt nichts über seinen echten Platz aus).
 */
export function bewerteZuordnung(aufgabe: Zuordnungsaufgabe, gewaehlt: Set<string>): Zuordnungsergebnis {
  const bewertungen: { id: string; richtig: boolean }[] = [];
  const vergessen: string[] = [];
  const falschGewaehlt: string[] = [];
  const richtigGewaehlt: string[] = [];
  for (const g of aufgabe.richtige) {
    const ok = gewaehlt.has(g.id);
    bewertungen.push({ id: g.id, richtig: ok });
    (ok ? richtigGewaehlt : vergessen).push(g.id);
  }
  for (const g of aufgabe.ablenker) {
    if (gewaehlt.has(g.id)) {
      bewertungen.push({ id: g.id, richtig: false });
      falschGewaehlt.push(g.id);
    }
  }
  return { bewertungen, vergessen, falschGewaehlt, richtigGewaehlt, allesRichtig: vergessen.length === 0 && falschGewaehlt.length === 0 };
}

export type WoErgebnis = 'richtig' | 'falscherRaum' | 'falschesFach';

/**
 * Wo liegt dieses Gerät in einem bestimmten Raum? Das Gerät selbst – oder ein gleichnamiges
 * (z. B. Rauchvorhang in G2 UND G5, Kupplungsschlüssel in mehreren Räumen).
 */
export function standortImRaum(idx: Index, geraet: Geraet, raumId: string): Geraet | undefined {
  if (idx.fach.get(geraet.fachId)?.raumId === raumId) return geraet;
  const name = normalisiere(geraet.name);
  return (idx.faecherJeRaum.get(raumId) ?? []).flatMap((x) => idx.geraeteJeFach.get(x.id) ?? []).find((g) => normalisiere(g.name) === name);
}

/** Antwort im Quiz "Wo liegt …?" auswerten. Gleichnamige Geräte an anderer Stelle zählen auch als richtig. */
export function bewerteWo(idx: Index, geraet: Geraet, raumId: string, fachId?: string): WoErgebnis {
  const ziel = standortImRaum(idx, geraet, raumId);
  if (!ziel) return 'falscherRaum';
  if (fachId === undefined) return 'richtig'; // Raum richtig, Fach noch offen
  if (fachId === ziel.fachId) return 'richtig';
  const gleichnamig = (idx.geraeteJeFach.get(fachId) ?? []).some((g) => normalisiere(g.name) === normalisiere(geraet.name));
  return gleichnamig && idx.fach.get(fachId)?.raumId === raumId ? 'richtig' : 'falschesFach';
}
