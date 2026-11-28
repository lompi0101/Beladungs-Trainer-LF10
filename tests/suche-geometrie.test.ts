import { describe, expect, it } from 'vitest';
import { suche } from '../src/logik/suche';
import { abstandZuPolygon, punktImPolygon, rechteck, trefferTest, verschiebe } from '../src/daten/geometrie';
import { normalisiere, slug, eindeutigeId } from '../src/daten/text';
import { testFahrzeug } from './hilfen';

const f = testFahrzeug();
const namen = (q: string) => suche(f.geraete, q).map((t) => t.geraet.id);

describe('Suche "Wo ist …?"', () => {
  it('findet über Namen und Synonyme', () => {
    expect(namen('Stromerzeuger')[0]).toBe('aggregat');
    expect(namen('aggregat')).toEqual(['aggregat']);
    expect(namen('HSR')).toEqual(['hsr']);
    expect(namen('c-schlauch')).toEqual(['c-schlauch']);
  });

  it('ignoriert Groß-/Kleinschreibung, Bindestriche, Leerzeichen und Umlaute', () => {
    expect(namen('c schlauch')).toEqual(['c-schlauch']);
    expect(namen('cschlauch')).toEqual(['c-schlauch']);
    expect(namen('KUPPLUNGSSCHLUESSEL').sort()).toEqual(['ks-g1', 'ks-g3']);
  });

  it('findet Teilwörter, beste Treffer zuerst', () => {
    expect(namen('trommel')).toEqual(['trommel']);
    expect(namen('strahl')[0]).toBe('strahler'); // Wortanfang vor "Hohlstrahlrohr"
    expect(namen('strahl')).toContain('hsr');
  });

  it('liefert nichts bei leerer Eingabe oder ohne Treffer', () => {
    expect(namen('')).toEqual([]);
    expect(namen('   ')).toEqual([]);
    expect(namen('Drehleiter')).toEqual([]);
  });
});

describe('Geometrie', () => {
  const quadrat = rechteck([0.2, 0.2], [0.6, 0.6]);

  it('Punkt im Polygon', () => {
    expect(punktImPolygon([0.4, 0.4], quadrat)).toBe(true);
    expect(punktImPolygon([0.7, 0.4], quadrat)).toBe(false);
    const dreieck: [number, number][] = [
      [0, 0],
      [1, 0],
      [0, 1],
    ];
    expect(punktImPolygon([0.2, 0.2], dreieck)).toBe(true);
    expect(punktImPolygon([0.8, 0.8], dreieck)).toBe(false);
  });

  it('Abstand zum Polygon', () => {
    expect(abstandZuPolygon([0.4, 0.4], quadrat)).toBe(0);
    expect(abstandZuPolygon([0.7, 0.4], quadrat)).toBeCloseTo(0.1);
  });

  it('Treffer: kleinster Bereich gewinnt, knapp daneben zählt auch', () => {
    const gross = { id: 'gross', bereich: rechteck([0, 0], [1, 1]) };
    const klein = { id: 'klein', bereich: rechteck([0.4, 0.4], [0.5, 0.5]) };
    const leer = { id: 'leer', bereich: [] };
    expect(trefferTest([0.45, 0.45], [gross, klein, leer])?.id).toBe('klein');
    expect(trefferTest([0.2, 0.2], [gross, klein])?.id).toBe('gross');
    expect(trefferTest([0.52, 0.45], [klein])?.id).toBe('klein'); // 2 % daneben
    expect(trefferTest([0.6, 0.45], [klein])).toBeUndefined();
  });

  it('Verschieben bleibt im Bild', () => {
    expect(verschiebe(quadrat, 0.1, 0)).toEqual(rechteck([0.3, 0.2], [0.7, 0.6]));
    const amRand = verschiebe(quadrat, 0.9, -0.9);
    expect(Math.max(...amRand.map((p) => p[0]))).toBe(1);
    expect(Math.min(...amRand.map((p) => p[1]))).toBe(0);
  });
});

describe('Text', () => {
  it('normalisiert und erzeugt IDs', () => {
    expect(normalisiere('Überflur-Hydranten­schlüssel')).toBe('ueberflur hydrantenschluessel');
    expect(slug('B-Druckschlauch 20 m')).toBe('b-druckschlauch-20-m');
    const s = new Set(['axt']);
    expect(eindeutigeId('Axt', s)).toBe('axt-2');
    expect(eindeutigeId('Axt', s)).toBe('axt-3');
  });
});
