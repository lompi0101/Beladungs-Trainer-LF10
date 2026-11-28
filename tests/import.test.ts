import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { alsBeladeliste, dekodiere, leseBeladeliste, uebernehmeBeladeliste, zerlegeCsv } from '../src/daten/csv';
import { erstellePaket, lesePaket } from '../src/daten/paket';
import { leseFahrzeug, pruefeFahrzeug } from '../src/daten/validieren';
import { leeresFahrzeug } from '../src/daten/typen';
import { testFahrzeug } from './hilfen';

describe('CSV zerlegen', () => {
  it('erkennt Semikolon, Komma und Tab', () => {
    expect(zerlegeCsv('a;b;c\n1;2;3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
    expect(zerlegeCsv('a,b,c\r\n1,2,3\r\n')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
    expect(zerlegeCsv('a\tb\n1\t2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('versteht Anführungszeichen, Trennzeichen und Zeilenumbrüche darin', () => {
    expect(zerlegeCsv('G1;"Fach; oben";"Gerät ""Spezial""";2\nG2;"zwei\nZeilen";X;1')).toEqual([
      ['G1', 'Fach; oben', 'Gerät "Spezial"', '2'],
      ['G2', 'zwei\nZeilen', 'X', '1'],
    ]);
  });
});

describe('Text dekodieren', () => {
  it('liest UTF-8 mit BOM', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Gerät')]);
    expect(dekodiere(bytes)).toBe('Gerät');
  });
  it('fällt auf Windows-1252 zurück (typischer Excel-Export)', () => {
    const bytes = new Uint8Array([0x47, 0x65, 0x72, 0xe4, 0x74]); // "Gerät" in Windows-1252
    expect(dekodiere(bytes)).toBe('Gerät');
  });
});

describe('Beladeliste lesen', () => {
  it('überspringt Kopfzeile und Leerzeilen, Anzahl optional', () => {
    const { zeilen, fehler } = leseBeladeliste('Geräteraum;Fach;Gerät;Anzahl\nG1;Oben;Stativ;2\n\n;;;\nG3;Unten;C-Schlauch;\n');
    expect(fehler).toEqual([]);
    expect(zeilen).toEqual([
      { raum: 'G1', fach: 'Oben', geraet: 'Stativ', anzahl: 2, zeile: 2 },
      { raum: 'G3', fach: 'Unten', geraet: 'C-Schlauch', anzahl: 1, zeile: 5 },
    ]);
  });

  it('meldet unvollständige Zeilen und ungültige Anzahl', () => {
    const { zeilen, fehler } = leseBeladeliste('G1;Oben;;1\nG1;Oben;Stativ;viele\nG1;Oben;Axt;3 Stk.');
    expect(fehler).toHaveLength(2);
    expect(fehler[0]).toContain('Zeile 1');
    expect(fehler[1]).toContain('Zeile 2');
    expect(zeilen.map((z) => [z.geraet, z.anzahl])).toEqual([
      ['Stativ', 1],
      ['Axt', 3],
    ]);
  });
});

describe('Beladeliste übernehmen', () => {
  it('erkennt Vorhandenes über Kürzel/Namen (unabhängig von Schreibweise) und legt Neues an', () => {
    const alt = testFahrzeug();
    const { zeilen } = leseBeladeliste(
      ['g1;OBEN;Flutlichtstrahler;2', 'Strom;oben;Stativ;4', 'G3;Oben;Hohlstrahlrohr C;3', 'G3;Mitte;Schlauchhalter;4', 'G7;Dachkasten;Wathose;2'].join('\n'),
    );
    const { fahrzeug, bericht } = uebernehmeBeladeliste(alt, zeilen, { fehlendeEntfernen: false });

    expect(bericht.neueRaeume).toEqual(['G7']);
    expect(bericht.neueFaecher).toEqual(['G3 – Mitte', 'G7 – Dachkasten']);
    expect(bericht.neueGeraete).toEqual(['Schlauchhalter (G3 – Mitte)', 'Wathose (G7 – Dachkasten)']);
    expect(bericht.geaenderteAnzahl).toEqual(['Stativ: 2 → 4']);
    expect(bericht.nichtInListe).toHaveLength(6);

    // IDs bleiben erhalten (Lernfortschritt geht nicht verloren)
    expect(fahrzeug.geraete.find((g) => g.id === 'stativ')?.anzahl).toBe(4);
    expect(fahrzeug.geraete).toHaveLength(alt.geraete.length + 2);
    // neuer Raum/Fächer haben noch keinen Bereich
    const g7 = fahrzeug.geraeteraeume.find((r) => r.kuerzel === 'G7')!;
    expect(g7.bereich).toEqual([]);
    expect(g7.ansichtId).toBe('links');
    // Original unverändert
    expect(alt.geraete.find((g) => g.id === 'stativ')?.anzahl).toBe(2);
    // Ergebnis ist gültig
    expect(pruefeFahrzeug(fahrzeug).fehler).toEqual([]);
  });

  it('entfernt auf Wunsch Geräte, die nicht in der Liste stehen', () => {
    const { zeilen } = leseBeladeliste('G1;Oben;Stativ;2');
    const { fahrzeug, bericht } = uebernehmeBeladeliste(testFahrzeug(), zeilen, { fehlendeEntfernen: true });
    expect(fahrzeug.geraete.map((g) => g.id)).toEqual(['stativ']);
    expect(bericht.entfernt).toBe(true);
  });

  it('addiert doppelte Zeilen für dasselbe Gerät im selben Fach', () => {
    const { zeilen } = leseBeladeliste('G1;Oben;Stativ;1\nG1;Oben;Stativ;2');
    const { fahrzeug } = uebernehmeBeladeliste(testFahrzeug(), zeilen, { fehlendeEntfernen: false });
    expect(fahrzeug.geraete.find((g) => g.id === 'stativ')?.anzahl).toBe(3);
  });

  it('funktioniert mit einem leeren Fahrzeug und erzeugt eindeutige IDs', () => {
    const { zeilen } = leseBeladeliste('G1;Oben;Axt;1\nG1;Unten;Axt;1');
    const { fahrzeug } = uebernehmeBeladeliste(leeresFahrzeug(), zeilen, { fehlendeEntfernen: false });
    expect(fahrzeug.geraete.map((g) => g.id)).toEqual(['axt', 'axt-2']);
    expect(fahrzeug.faecher.map((x) => x.id)).toEqual(['g1-oben', 'g1-unten']);
  });

  it('Export und erneuter Import ergeben dieselbe Beladung', () => {
    const f = testFahrzeug();
    const csv = alsBeladeliste(f);
    const { zeilen, fehler } = leseBeladeliste(dekodiere(new TextEncoder().encode(csv)));
    expect(fehler).toEqual([]);
    const { bericht } = uebernehmeBeladeliste(f, zeilen, { fehlendeEntfernen: true });
    expect(bericht.neueGeraete).toEqual([]);
    expect(bericht.neueFaecher).toEqual([]);
    expect(bericht.geaenderteAnzahl).toEqual([]);
    expect(bericht.nichtInListe).toEqual([]);
  });
});

describe('JSON lesen und prüfen', () => {
  it('ergänzt fehlende Felder und korrigiert Anzahl', () => {
    const f = leseFahrzeug({ name: 'X', geraete: [{ id: 'a', name: 'A', fachId: 'f', anzahl: '3' }, { id: 'b', name: 'B', fachId: 'f', anzahl: -1 }] });
    expect(f.ansichten).toEqual([]);
    expect(f.geraete.map((g) => g.anzahl)).toEqual([3, 1]);
  });

  it('lehnt offensichtlich falsche Dateien ab', () => {
    expect(() => leseFahrzeug([])).toThrow();
    expect(() => leseFahrzeug({ foo: 1 })).toThrow(/richtige Datei/);
  });

  it('findet kaputte Verweise, doppelte IDs und ungültige Koordinaten', () => {
    const f = testFahrzeug();
    f.geraete.push({ id: 'stativ', name: 'Doppelt', anzahl: 1, fachId: 'gibtsnicht' });
    f.faecher[0].bereich = [
      [0, 0],
      [1.5, 0],
      [1, 1],
    ];
    f.geraeteraeume[1].bereich = [];
    const p = pruefeFahrzeug(f);
    expect(p.fehler).toContain('Gerät-ID "stativ" kommt mehrfach vor.');
    expect(p.fehler).toContain('Gerät "Doppelt": Fach "gibtsnicht" gibt es nicht.');
    expect(p.fehler.some((t) => t.includes('zwischen 0 und 1'))).toBe(true);
    expect(p.warnungen.some((t) => t.includes('G3') && t.includes('nicht eingezeichnet'))).toBe(true);
  });

  // Schutz vor dem Veröffentlichen kaputter Daten: läuft auch im GitHub-Workflow vor jedem Deployment.
  // Warnungen (z. B. "Bereich noch nicht eingezeichnet") stoppen das Deployment nicht – nur echte Fehler.
  it('public/daten/fahrzeug.json ist fehlerfrei', () => {
    const roh = JSON.parse(readFileSync(new URL('../public/daten/fahrzeug.json', import.meta.url), 'utf8'));
    const f = leseFahrzeug(roh);
    expect(pruefeFahrzeug(f).fehler).toEqual([]);
    expect(f.geraete.length).toBeGreaterThan(0);
  });
});

describe('ZIP-Paket', () => {
  it('Export → Import liefert Fahrzeug und Fotos zurück', () => {
    const f = testFahrzeug();
    const foto = new Uint8Array([1, 2, 3, 4, 5]);
    const zip = erstellePaket(f, { 'g1.webp': foto });
    const { fahrzeug, fotos } = lesePaket(zip);
    expect(fahrzeug).toEqual(f);
    expect(fotos['g1.webp']).toEqual(foto);
  });

  it('liest auch reines JSON (mit BOM)', () => {
    const bytes = new TextEncoder().encode('﻿' + JSON.stringify(testFahrzeug()));
    expect(lesePaket(bytes).fahrzeug.name).toBe('Test-LF');
  });

  it('meldet unlesbare Dateien verständlich', () => {
    expect(() => lesePaket(new TextEncoder().encode('kein json'))).toThrow(/weder ein ZIP/);
  });
});
