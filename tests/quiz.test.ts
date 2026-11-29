import { describe, expect, it } from 'vitest';
import { erzeugeIndex } from '../src/daten/typen';
import { bewerte, leererLernstand, type Lernstand } from '../src/logik/leitner';
import { bewerteWo, bewerteZuordnung, erzeugeZuordnung, mische, planeWiederholung, standortImRaum, waehleFach, waehleGeraete, zufallMitStartwert } from '../src/logik/quiz';
import { statistik, statistikJeRaum, ampel } from '../src/logik/fortschritt';
import { JETZT, TAG, testFahrzeug } from './hilfen';

const f = testFahrzeug();
const idx = erzeugeIndex(f);
const ids = (l: { id: string }[]) => l.map((x) => x.id);

describe('mischen', () => {
  it('behält alle Elemente und ist mit Startwert reproduzierbar', () => {
    const a = mische([1, 2, 3, 4, 5, 6], zufallMitStartwert(1));
    const b = mische([1, 2, 3, 4, 5, 6], zufallMitStartwert(1));
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('Geräte für eine Runde auswählen', () => {
  it('ohne Vorwissen: nur neue Geräte, maximal die gewünschte Anzahl', () => {
    const r = waehleGeraete(f.geraete, leererLernstand(), JETZT, 5, zufallMitStartwert(2));
    expect(r).toHaveLength(5);
    expect(new Set(ids(r)).size).toBe(5);
  });

  it('fällige (falsch beantwortete) Geräte kommen zuerst', () => {
    let ls = leererLernstand();
    ls = bewerte(ls, 'hsr', false, JETZT - TAG); // Stufe 1, fällig
    ls = bewerte(ls, 'stativ', true, JETZT - 10 * TAG);
    ls = bewerte(ls, 'stativ', true, JETZT - 10 * TAG); // Stufe 2, fällig seit 9 Tagen
    ls = bewerte(ls, 'verteiler', true, JETZT);
    ls = bewerte(ls, 'verteiler', true, JETZT); // Stufe 2, NICHT fällig
    const r = waehleGeraete(f.geraete, ls, JETZT, 4, zufallMitStartwert(3));
    expect(ids(r).slice(0, 2)).toEqual(['hsr', 'stativ']); // niedrigste Stufe zuerst
    expect(ids(r)).not.toContain('verteiler');
  });

  it('begrenzt neue Geräte pro Runde und füllt mit Wiederholungen auf', () => {
    let ls: Lernstand = leererLernstand();
    // 3 Geräte gelernt, aber nicht fällig
    for (const id of ['strahler', 'stativ', 'trommel']) {
      ls = bewerte(ls, id, true, JETZT);
      ls = bewerte(ls, id, true, JETZT);
    }
    const r = waehleGeraete(f.geraete, ls, JETZT, 6, zufallMitStartwert(4), 2);
    const neu = r.filter((g) => !ls.karten[g.id]);
    expect(r).toHaveLength(6);
    // 2 neue (Grenze), 3 Wiederholungen, dann 1 weiteres neues zum Auffüllen
    expect(neu).toHaveLength(3);
    expect(ids(r).slice(2, 5).sort()).toEqual(['stativ', 'strahler', 'trommel']);
  });

  it('kommt mit weniger Geräten als gewünscht klar', () => {
    expect(waehleGeraete(f.geraete.slice(0, 2), leererLernstand(), JETZT, 10, Math.random)).toHaveLength(2);
    expect(waehleGeraete([], leererLernstand(), JETZT, 10, Math.random)).toEqual([]);
  });
});

describe('Wiederholung innerhalb der Runde', () => {
  it('fügt ein falsch beantwortetes Gerät 3 Fragen später erneut ein – nur einmal', () => {
    const runde = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id }));
    const w = new Set<string>();
    const neu = planeWiederholung(runde, 0, w);
    expect(ids(neu)).toEqual(['a', 'b', 'c', 'd', 'a', 'e', 'f']);
    expect(planeWiederholung(neu, 4, w)).toBe(neu); // zweites Mal falsch: nicht noch einmal
  });

  it('hängt am Ende der Runde an', () => {
    const runde = ['a', 'b'].map((id) => ({ id }));
    expect(ids(planeWiederholung(runde, 1, new Set()))).toEqual(['a', 'b', 'b']);
  });
});

describe('Quiz "Wo liegt …?"', () => {
  const g = idx.geraet.get('hsr')!;
  it('prüft Raum und Fach', () => {
    expect(bewerteWo(idx, g, 'g1')).toBe('falscherRaum');
    expect(bewerteWo(idx, g, 'g3')).toBe('richtig');
    expect(bewerteWo(idx, g, 'g3', 'g3-unten')).toBe('falschesFach');
    expect(bewerteWo(idx, g, 'g3', 'g3-oben')).toBe('richtig');
  });

  it('gleichnamiges Gerät in einem ANDEREN Raum zählt auch – mit dem Fach dort', () => {
    // Kupplungsschlüssel liegt in G3 (oben) und G1 (unten)
    const ks = idx.geraet.get('ks-g3')!;
    expect(bewerteWo(idx, ks, 'g1')).toBe('richtig');
    expect(bewerteWo(idx, ks, 'g1', 'g1-unten')).toBe('richtig');
    expect(bewerteWo(idx, ks, 'g1', 'g1-oben')).toBe('falschesFach');
    expect(standortImRaum(idx, ks, 'g1')?.id).toBe('ks-g1');
    expect(standortImRaum(idx, idx.geraet.get('hsr')!, 'g1')).toBeUndefined();
  });

  it('gleichnamiges Gerät in einem anderen Fach desselben Raums zählt auch', () => {
    const f2 = testFahrzeug();
    f2.geraete.push({ id: 'ks-g3-unten', name: 'Kupplungsschlüssel', anzahl: 1, fachId: 'g3-unten' });
    const idx2 = erzeugeIndex(f2);
    expect(bewerteWo(idx2, idx2.geraet.get('ks-g3')!, 'g3', 'g3-unten')).toBe('richtig');
  });
});

describe('Quiz "Was liegt hier?"', () => {
  it('Ablenker kommen bevorzugt aus demselben Raum und nie mit gleichem Namen', () => {
    const fach = idx.fach.get('g3-oben')!;
    const a = erzeugeZuordnung(fach, idx, f.geraete, leererLernstand(), JETZT, zufallMitStartwert(5));
    expect(ids(a.richtige).sort()).toEqual(['hsr', 'ks-g3', 'verteiler']);
    expect(a.ablenker).toHaveLength(3);
    expect(ids(a.ablenker)).toContain('c-schlauch'); // einziges anderes Gerät in G3
    expect(ids(a.ablenker)).not.toContain('ks-g1'); // gleicher Name wie ein richtiges Gerät
    expect(a.karten).toHaveLength(6);
  });

  it('begrenzt die Zahl richtiger Karten', () => {
    const a = erzeugeZuordnung(idx.fach.get('g1-oben')!, idx, f.geraete, leererLernstand(), JETZT, zufallMitStartwert(6), 2);
    expect(a.richtige).toHaveLength(2);
    expect(a.ablenker.length).toBeGreaterThanOrEqual(3);
  });

  it('wertet aus: gewählt/vergessen/falsch gewählt', () => {
    const a = erzeugeZuordnung(idx.fach.get('g3-oben')!, idx, f.geraete, leererLernstand(), JETZT, zufallMitStartwert(7));
    const e = bewerteZuordnung(a, new Set(['hsr', 'verteiler', 'c-schlauch']));
    expect(e.allesRichtig).toBe(false);
    expect(e.richtigGewaehlt.sort()).toEqual(['hsr', 'verteiler']);
    expect(e.vergessen).toEqual(['ks-g3']);
    expect(e.falschGewaehlt).toEqual(['c-schlauch']);
    // Nicht gewählte Ablenker werden nicht bewertet
    expect(e.bewertungen).toHaveLength(4);
    expect(e.bewertungen).toContainEqual({ id: 'c-schlauch', richtig: false });

    const ok = bewerteZuordnung(a, new Set(['hsr', 'verteiler', 'ks-g3']));
    expect(ok.allesRichtig).toBe(true);
    expect(ok.bewertungen.every((b) => b.richtig)).toBe(true);
  });

  it('wählt das Fach mit den dringendsten Geräten, aber nicht das gleiche zweimal', () => {
    let ls = leererLernstand();
    // alles gut gelernt …
    for (const g of f.geraete) for (let i = 0; i < 3; i++) ls = bewerte(ls, g.id, true, JETZT);
    // … außer dem Stromerzeuger (falsch → fällig)
    ls = bewerte(ls, 'aggregat', false, JETZT);
    expect(waehleFach(idx, f.faecher, ls, JETZT, zufallMitStartwert(8))?.id).toBe('g1-unten');
    expect(waehleFach(idx, f.faecher, ls, JETZT, zufallMitStartwert(8), 'g1-unten')?.id).not.toBe('g1-unten');
  });

  it('ignoriert leere Fächer', () => {
    const f2 = testFahrzeug();
    f2.faecher.push({ id: 'leer', raumId: 'g1', name: 'Leer', bereich: [] });
    const idx2 = erzeugeIndex(f2);
    for (let s = 0; s < 20; s++) expect(waehleFach(idx2, f2.faecher, leererLernstand(), JETZT, zufallMitStartwert(s))?.id).not.toBe('leer');
  });
});

describe('Fortschritt', () => {
  it('berechnet Prozent sicherer Geräte gesamt und je Raum', () => {
    let ls = leererLernstand();
    for (let i = 0; i < 4; i++) ls = bewerte(ls, 'aggregat', true, JETZT);
    ls = bewerte(ls, 'hsr', true, JETZT);
    const s = statistik(f.geraete, ls);
    expect(s).toMatchObject({ gesamt: 9, sicher: 1, geuebt: 2, prozent: 11 });
    const je = statistikJeRaum(f, idx, ls);
    expect(je.get('g1')).toMatchObject({ gesamt: 5, sicher: 1, prozent: 20 });
    expect(je.get('g3')).toMatchObject({ gesamt: 4, sicher: 0, geuebt: 1 });
    expect(ampel(je.get('g3')!)).toBe('rot');
    expect(ampel(statistik([], ls))).toBe('neu');
  });
});
