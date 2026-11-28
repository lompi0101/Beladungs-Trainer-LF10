import type { Geraet } from '../daten/typen';
import { normalisiere } from '../daten/text';

export interface Treffer {
  geraet: Geraet;
  /** Unter welchem Begriff gefunden (Name oder Synonym) */
  begriff: string;
  wert: number;
}

/**
 * "Wo ist …?" – sucht in Namen und Synonymen.
 * Groß-/Kleinschreibung, Umlaute (ae/ä), Bindestriche und Leerzeichen sind egal.
 * Alle eingegebenen Wörter müssen vorkommen. Wortanfänge zählen mehr als Treffer mittendrin.
 */
export function suche(geraete: Geraet[], eingabe: string, max = 30): Treffer[] {
  const q = normalisiere(eingabe);
  if (!q) return [];
  const woerter = q.split(' ');
  const qKompakt = q.replace(/ /g, '');
  const treffer: Treffer[] = [];

  for (const g of geraete) {
    let bester: Treffer | undefined;
    for (const [begriff, istName] of [[g.name, true] as const, ...(g.synonyme ?? []).map((s) => [s, false] as const)]) {
      const n = normalisiere(begriff);
      const kompakt = n.replace(/ /g, '');
      let wert = 0;
      if (n === q || kompakt === qKompakt) wert = 100;
      else if (n.startsWith(q) || kompakt.startsWith(qKompakt)) wert = 80;
      else if (woerter.every((w) => n.split(' ').some((t) => t.startsWith(w)))) wert = 60;
      else if (kompakt.includes(qKompakt)) wert = 40;
      if (wert && istName) wert += 5;
      if (wert && (!bester || wert > bester.wert)) bester = { geraet: g, begriff, wert };
    }
    if (bester) treffer.push(bester);
  }
  return treffer.sort((a, b) => b.wert - a.wert || a.geraet.name.localeCompare(b.geraet.name, 'de')).slice(0, max);
}
