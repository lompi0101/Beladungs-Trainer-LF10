import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Fahrzeug } from './typen';
import { leseFahrzeug } from './validieren';

/**
 * Export-/Import-Paket (ZIP):
 *   fahrzeug.json
 *   fotos/<dateiname>   (nur Fotos, die im Editor neu geladen wurden)
 * Der Inhalt passt 1:1 in den Ordner public/ des Repositorys:
 *   fahrzeug.json → public/daten/fahrzeug.json, fotos/ → public/fotos/
 */

export function alsJson(f: Fahrzeug): string {
  return JSON.stringify(f, null, 2) + '\n';
}

export function erstellePaket(f: Fahrzeug, fotos: Record<string, Uint8Array>): Uint8Array {
  const dateien: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = { 'fahrzeug.json': strToU8(alsJson(f)) };
  // Fotos sind schon komprimiert → nicht noch einmal packen (level 0 spart Rechenzeit am Handy)
  for (const [name, daten] of Object.entries(fotos)) dateien[`fotos/${name}`] = [daten, { level: 0 }];
  return zipSync(dateien, { level: 6 });
}

export interface GelesenesPaket {
  fahrzeug: Fahrzeug;
  fotos: Record<string, Uint8Array>;
}

const BILD = /\.(webp|jpe?g|png|gif|avif)$/i;

/** ZIP oder JSON einlesen. Erkennt das Format am Inhalt, nicht an der Dateiendung. */
export function lesePaket(bytes: Uint8Array): GelesenesPaket {
  const istZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
  if (!istZip) {
    let roh: unknown;
    try {
      roh = JSON.parse(strFromU8(bytes).replace(/^\uFEFF/, ''));
    } catch {
      throw new Error('Die Datei ist weder ein ZIP-Paket noch gültiges JSON.');
    }
    return { fahrzeug: leseFahrzeug(roh), fotos: {} };
  }
  const inhalt = unzipSync(bytes);
  const jsonName = Object.keys(inhalt).find((n) => /(^|\/)fahrzeug\.json$/i.test(n)) ?? Object.keys(inhalt).find((n) => n.toLowerCase().endsWith('.json'));
  if (!jsonName) throw new Error('Im ZIP-Paket fehlt die Datei fahrzeug.json.');
  let roh: unknown;
  try {
    roh = JSON.parse(strFromU8(inhalt[jsonName]).replace(/^﻿/, ''));
  } catch {
    throw new Error(`${jsonName} im ZIP-Paket ist kein gültiges JSON.`);
  }
  const fotos: Record<string, Uint8Array> = {};
  for (const [name, daten] of Object.entries(inhalt)) {
    if (BILD.test(name) && !name.startsWith('__MACOSX')) fotos[name.split('/').pop()!] = daten;
  }
  return { fahrzeug: leseFahrzeug(roh), fotos };
}
