import { describe, expect, it } from 'vitest';
import { bewerte, istFaellig, istNeu, istSicher, leererLernstand, leseLernstand, serie, stufeVon, tagSchluessel, tagesbeginn } from '../src/logik/leitner';
import { JETZT, TAG } from './hilfen';

describe('Leitner-System', () => {
  it('neues Gerät ist Stufe 0 und weder fällig noch sicher', () => {
    const ls = leererLernstand();
    expect(stufeVon(ls, 'x')).toBe(0);
    expect(istNeu(ls, 'x')).toBe(true);
    expect(istFaellig(ls, 'x', JETZT)).toBe(false);
    expect(istSicher(ls, 'x')).toBe(false);
  });

  it('richtig → eine Stufe höher, mit wachsenden Abständen', () => {
    let ls = bewerte(leererLernstand(), 'x', true, JETZT);
    expect(stufeVon(ls, 'x')).toBe(1);
    expect(istFaellig(ls, 'x', JETZT)).toBe(true); // Stufe 1: sofort wieder

    ls = bewerte(ls, 'x', true, JETZT);
    expect(stufeVon(ls, 'x')).toBe(2);
    expect(istFaellig(ls, 'x', JETZT)).toBe(false);
    expect(istFaellig(ls, 'x', tagesbeginn(JETZT) + 1 * TAG)).toBe(true); // morgen

    ls = bewerte(ls, 'x', true, JETZT);
    expect(stufeVon(ls, 'x')).toBe(3);
    expect(istFaellig(ls, 'x', tagesbeginn(JETZT) + 2 * TAG)).toBe(false);
    expect(istFaellig(ls, 'x', tagesbeginn(JETZT) + 3 * TAG)).toBe(true);

    ls = bewerte(ls, 'x', true, JETZT);
    expect(stufeVon(ls, 'x')).toBe(4);
    expect(istSicher(ls, 'x')).toBe(true);
    expect(istFaellig(ls, 'x', tagesbeginn(JETZT) + 7 * TAG)).toBe(true);
  });

  it('Stufe 5 ist das Maximum', () => {
    let ls = leererLernstand();
    for (let i = 0; i < 10; i++) ls = bewerte(ls, 'x', true, JETZT);
    expect(stufeVon(ls, 'x')).toBe(5);
    expect(istFaellig(ls, 'x', tagesbeginn(JETZT) + 13 * TAG)).toBe(false);
    expect(istFaellig(ls, 'x', tagesbeginn(JETZT) + 14 * TAG)).toBe(true);
  });

  it('falsch → zurück auf Stufe 1 und sofort fällig', () => {
    let ls = leererLernstand();
    for (let i = 0; i < 4; i++) ls = bewerte(ls, 'x', true, JETZT);
    expect(istSicher(ls, 'x')).toBe(true);
    ls = bewerte(ls, 'x', false, JETZT);
    expect(stufeVon(ls, 'x')).toBe(1);
    expect(istSicher(ls, 'x')).toBe(false);
    expect(istFaellig(ls, 'x', JETZT)).toBe(true);
    expect(ls.karten.x.richtig).toBe(4);
    expect(ls.karten.x.falsch).toBe(1);
  });

  it('verändert den alten Lernstand nicht', () => {
    const alt = leererLernstand();
    const neu = bewerte(alt, 'x', true, JETZT);
    expect(alt.karten).toEqual({});
    expect(neu).not.toBe(alt);
  });

  it('merkt sich Lerntage nur einmal pro Tag', () => {
    let ls = bewerte(leererLernstand(), 'a', true, JETZT);
    ls = bewerte(ls, 'b', false, JETZT + 1000);
    ls = bewerte(ls, 'c', true, JETZT + TAG);
    expect(ls.lerntage).toEqual([tagSchluessel(JETZT), tagSchluessel(JETZT + TAG)]);
  });
});

describe('Serie', () => {
  const tage = (...offsets: number[]) => offsets.map((o) => tagSchluessel(JETZT + o * TAG));

  it('zählt aufeinanderfolgende Tage bis heute', () => {
    expect(serie(tage(-2, -1, 0), JETZT)).toEqual({ tage: 3, heuteGelernt: true });
  });

  it('läuft weiter, wenn heute noch nicht gelernt wurde', () => {
    expect(serie(tage(-3, -2, -1), JETZT)).toEqual({ tage: 3, heuteGelernt: false });
  });

  it('reißt nach einem ausgelassenen Tag ab', () => {
    expect(serie(tage(-5, -4, -2), JETZT)).toEqual({ tage: 0, heuteGelernt: false });
    expect(serie(tage(-5, -4, -1, 0), JETZT)).toEqual({ tage: 2, heuteGelernt: true });
  });

  it('ist 0 ohne Lerntage', () => {
    expect(serie([], JETZT).tage).toBe(0);
  });
});

describe('Lernstand laden', () => {
  it('repariert kaputte oder fremde Daten', () => {
    expect(leseLernstand(null)).toEqual(leererLernstand());
    expect(leseLernstand('quatsch')).toEqual(leererLernstand());
    const ls = leseLernstand({
      karten: { a: { stufe: 9, faellig: 1 }, b: { stufe: 'x' }, c: null },
      lerntage: ['2026-03-14', 'kein-datum', 5],
    });
    expect(Object.keys(ls.karten)).toEqual(['a']);
    expect(ls.karten.a.stufe).toBe(5);
    expect(ls.lerntage).toEqual(['2026-03-14']);
  });
});
