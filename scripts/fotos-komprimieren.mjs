/**
 * Verkleinert und komprimiert alle Fotos aus fotos-original/ nach public/fotos/ (als WebP).
 *
 *   npm run fotos
 *
 * - Längste Seite max. 1600 px (Geräte-Fotos: 800 px, wenn der Dateiname mit "geraet-" beginnt)
 * - Drehung laut Kamera (EXIF) wird berücksichtigt, Metadaten (z. B. GPS) werden entfernt
 * - Unveränderte Fotos werden übersprungen (Fingerabdruck in fotos-original/.quellen.json)
 * - Am Ende wird geprüft, ob alle in fahrzeug.json genannten Fotos vorhanden sind
 *
 * Aus "g3.jpg" wird "g3.webp" – in fahrzeug.json also "g3.webp" eintragen.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, extname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..');
const QUELLE = join(wurzel, 'fotos-original');
const ZIEL = join(wurzel, 'public', 'fotos');
const ENDUNGEN = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff', '.avif', '.gif', '.svg']);

mkdirSync(QUELLE, { recursive: true });
mkdirSync(ZIEL, { recursive: true });

let neu = 0;
let uebersprungen = 0;
let fehler = 0;
let vorher = 0;
let nachher = 0;
const QUELLEN_DATEI = join(QUELLE, '.quellen.json'); // nicht in public/, damit es nicht veröffentlicht wird
const quellen = existsSync(QUELLEN_DATEI) ? JSON.parse(readFileSync(QUELLEN_DATEI, 'utf8')) : {};

// Gleicher Name mit verschiedenen Endungen (z. B. raum-g3.svg UND raum-g3.jpg)? → echtes Foto gewinnt
const dateien = readdirSync(QUELLE).sort();
const ziele = new Map();
for (const d of dateien) {
  if (!ENDUNGEN.has(extname(d).toLowerCase())) continue;
  const z = basename(d, extname(d));
  if (ziele.has(z)) {
    const svg = [ziele.get(z), d].find((x) => x.toLowerCase().endsWith('.svg'));
    console.warn(`⚠  ${ziele.get(z)} und ${d} ergeben beide ${z}.webp – ${svg ? `Platzhalter ${svg} wird ignoriert (bitte löschen).` : 'bitte eine Datei umbenennen.'}`);
    if (svg) ziele.set(z, [ziele.get(z), d].find((x) => x !== svg));
  } else ziele.set(z, d);
}
const zuVerarbeiten = new Set(ziele.values());

for (const datei of dateien) {
  const ext = extname(datei).toLowerCase();
  if (ENDUNGEN.has(ext) && !zuVerarbeiten.has(datei)) continue;
  if (!ENDUNGEN.has(ext)) {
    if (!datei.startsWith('.') && datei !== 'LIESMICH.txt') console.warn(`⚠  ${datei}: Dateityp nicht unterstützt (bitte JPG oder PNG verwenden).`);
    continue;
  }
  const quelle = join(QUELLE, datei);
  const zielName = basename(datei, extname(datei)) + '.webp';
  const ziel = join(ZIEL, zielName);
  // Fingerabdruck des Inhalts statt Datum: kopierte Handyfotos behalten oft ihr altes Datum
  const fingerabdruck = `${datei}:${createHash('sha1').update(readFileSync(quelle)).digest('hex')}`;
  if (existsSync(ziel) && quellen[zielName] === fingerabdruck) {
    uebersprungen++;
    continue;
  }
  const max = datei.startsWith('geraet-') ? 800 : 1600;
  try {
    const info = await sharp(quelle, { density: ext === '.svg' ? 96 : undefined })
      .rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toFile(ziel);
    const kb = (n) => Math.round(n / 1024);
    vorher += statSync(quelle).size;
    nachher += info.size;
    quellen[zielName] = fingerabdruck;
    console.log(`✓  ${datei} → ${basename(ziel)}  (${info.width}×${info.height}, ${kb(statSync(quelle).size)} kB → ${kb(info.size)} kB)`);
    neu++;
  } catch (e) {
    fehler++;
    console.error(`✗  ${datei}: ${e.message}`);
  }
}

writeFileSync(QUELLEN_DATEI, JSON.stringify(quellen, null, 2) + '\n');
console.log(`\nFotos: ${neu} komprimiert, ${uebersprungen} unverändert${fehler ? `, ${fehler} FEHLER` : ''}.`);
if (neu) console.log(`Größe: ${Math.round(vorher / 1024)} kB → ${Math.round(nachher / 1024)} kB`);

// Prüfen, ob alle Fotos aus fahrzeug.json existieren
const jsonPfad = join(wurzel, 'public', 'daten', 'fahrzeug.json');
if (existsSync(jsonPfad)) {
  const f = JSON.parse(readFileSync(jsonPfad, 'utf8'));
  const genannt = [...(f.ansichten ?? []), ...(f.geraeteraeume ?? []), ...(f.geraete ?? [])].map((e) => e.foto).filter(Boolean);
  const fehlt = [...new Set(genannt)].filter((n) => !existsSync(join(ZIEL, n)));
  if (fehlt.length) {
    console.warn(`\n⚠  Diese Fotos stehen in fahrzeug.json, fehlen aber in public/fotos/:\n   ${fehlt.join('\n   ')}`);
  }
}
if (fehler) process.exitCode = 1;
