/**
 * Erzeugt die BEISPIEL-Beladung mit Platzhalterbildern (SVG-Zeichnungen).
 *
 *   npm run platzhalter
 *
 * ACHTUNG: überschreibt public/daten/fahrzeug.json und die Platzhalter in fotos-original/.
 * Nur einmalig zum Ausprobieren gedacht – danach pflegst du die echten Daten im Editor
 * oder direkt in public/daten/fahrzeug.json.
 *
 * Die Zuordnung der Geräte ist FIKTIV und dient nur als Beispiel.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

if (!process.argv.includes('--ueberschreiben')) {
  console.error('Dieses Skript überschreibt public/daten/fahrzeug.json mit BEISPIELDATEN.');
  console.error('Wirklich? Dann so starten:  npm run platzhalter -- --ueberschreiben');
  process.exit(1);
}

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIG = join(wurzel, 'fotos-original');
const ICONS = join(wurzel, 'public', 'icons');
mkdirSync(ORIG, { recursive: true });
mkdirSync(ICONS, { recursive: true });
mkdirSync(join(wurzel, 'public', 'daten'), { recursive: true });

const r4 = (v) => Math.round(v * 10000) / 10000;
const rechteck = (x1, y1, x2, y2) => [
  [r4(x1), r4(y1)],
  [r4(x2), r4(y1)],
  [r4(x2), r4(y2)],
  [r4(x1), r4(y2)],
];

// ---------- Beladung (fiktives Beispiel) ----------
// Tür-/Bereichskoordinaten in Pixeln des jeweiligen Ansichtsbildes, Fächer relativ (0..1) zum Raumfoto.
const ANSICHTEN = [
  { id: 'fahrerseite', name: 'Fahrerseite', w: 1600, h: 900 },
  { id: 'beifahrerseite', name: 'Beifahrerseite', w: 1600, h: 900 },
  { id: 'heck', name: 'Heck', w: 1200, h: 900 },
  { id: 'dach', name: 'Dach', w: 1600, h: 800 },
];

const RAEUME = [
  {
    id: 'g1', k: 'G1', name: 'Strom und Beleuchtung', ansicht: 'fahrerseite', tuer: [500, 230, 800, 690],
    faecher: [
      { id: 'g1-oben', name: 'Oberes Fach', r: [0.07, 0.1, 0.93, 0.33], g: [['Flutlichtstrahler 1000 W', 2, ['Scheinwerfer', 'Strahler', 'Flutlicht']], ['Stativ für Flutlicht', 2, ['Lichtstativ', 'Teleskopstativ']]] },
      { id: 'g1-mitte', name: 'Mittleres Fach', r: [0.07, 0.37, 0.93, 0.58], g: [['Leitungstrommel 230 V', 2, ['Kabeltrommel', 'Kabelrolle']], ['Stromverteiler 230 V', 1, ['Verteiler Strom']], ['Verlängerungsleitung 25 m', 2, ['Verlängerungskabel', 'Kabel']]] },
      { id: 'g1-unten', name: 'Auszug unten', r: [0.07, 0.62, 0.93, 0.92], g: [['Stromerzeuger 8 kVA', 1, ['Aggregat', 'Generator', 'Stromaggregat', 'SEA']]] },
    ],
  },
  {
    id: 'g3', k: 'G3', name: 'Wasserführung', ansicht: 'fahrerseite', tuer: [800, 230, 1100, 690],
    faecher: [
      { id: 'g3-oben-links', name: 'Oberes Fach links', r: [0.07, 0.1, 0.48, 0.33], g: [['Verteiler B-CBC', 1, ['Verteiler', 'Wasserverteiler']], ['Übergangsstück B-C', 2, ['Übergangsstück', 'Reduzierstück']]] },
      { id: 'g3-oben-rechts', name: 'Oberes Fach rechts', r: [0.52, 0.1, 0.93, 0.33], g: [['Hohlstrahlrohr C', 3, ['HSR', 'C-Strahlrohr', 'Strahlrohr']], ['Mehrzweckstrahlrohr B', 1, ['BM-Strahlrohr', 'B-Strahlrohr']]] },
      { id: 'g3-mitte', name: 'Mittleres Fach', r: [0.07, 0.37, 0.93, 0.58], g: [['Kupplungsschlüssel ABC', 4, ['Kupplungsschlüssel', 'Schlüssel ABC']], ['Schlauchhalter', 4, ['Seilschlauchhalter']], ['Schlauchbinde', 4, ['Schlauchbandage']]] },
      { id: 'g3-unten', name: 'Unteres Fach', r: [0.07, 0.62, 0.93, 0.92], g: [['C-Druckschlauch 15 m', 8, ['C-Schlauch', 'C-Länge', 'C42']], ['Schlauchtragekorb', 3, ['Tragekorb', 'Schlauchkorb']]] },
    ],
  },
  {
    id: 'g5', k: 'G5', name: 'Wasserentnahme', ansicht: 'fahrerseite', tuer: [1100, 230, 1440, 690],
    faecher: [
      { id: 'g5-oben', name: 'Oberes Fach', r: [0.07, 0.1, 0.93, 0.33], g: [['Standrohr 2B', 1, ['Standrohr']], ['Unterflurhydrantenschlüssel', 1, ['UH-Schlüssel', 'Hydrantenschlüssel']], ['Überflurhydrantenschlüssel', 1, ['ÜH-Schlüssel']]] },
      { id: 'g5-mitte', name: 'Mittleres Fach', r: [0.07, 0.37, 0.93, 0.58], g: [['Saugkorb A', 1, ['Saugkorb']], ['Ventilleine', 1, ['Leine Saugkorb']], ['Halteleine', 1, []]] },
      { id: 'g5-unten', name: 'Unteres Fach', r: [0.07, 0.62, 0.93, 0.92], g: [['Kupplungsschlüssel ABC', 2, ['Kupplungsschlüssel', 'Schlüssel ABC']], ['Schachthaken', 1, ['Gullyhaken', 'Kanaldeckelheber']], ['Sammelstück A-2B', 1, ['Sammelstück']]] },
    ],
  },
  {
    id: 'g2', k: 'G2', name: 'Technische Hilfe', ansicht: 'beifahrerseite', tuer: [800, 230, 1100, 690],
    faecher: [
      { id: 'g2-oben', name: 'Oberes Fach', r: [0.07, 0.1, 0.93, 0.33], g: [['Werkzeugkasten', 1, ['Werkzeug', 'Werkzeugkiste']], ['Bolzenschneider', 1, []], ['Brechstange', 1, ['Kuhfuß', 'Nageleisen']]] },
      { id: 'g2-mitte', name: 'Mittleres Fach', r: [0.07, 0.37, 0.93, 0.58], g: [['Motorsäge', 1, ['Kettensäge', 'Säge']], ['Schnittschutzhose', 1, ['Schnittschutzkleidung']], ['Sonderkraftstoff Motorsäge', 1, ['Alkylatbenzin', 'Kraftstoff Säge']]] },
      { id: 'g2-unten', name: 'Unteres Fach', r: [0.07, 0.62, 0.93, 0.92], g: [['Feuerwehraxt', 1, ['Axt']], ['Einreißhaken', 1, []], ['Schaufel', 2, ['Spaten']], ['Besen', 1, []]] },
    ],
  },
  {
    id: 'g4', k: 'G4', name: 'Pumpe und B-Schläuche', ansicht: 'beifahrerseite', tuer: [500, 230, 800, 690],
    faecher: [
      { id: 'g4-oben', name: 'Oberes Fach', r: [0.07, 0.1, 0.93, 0.33], g: [['Tauchpumpe TP 4/1', 1, ['TP', 'Schmutzwasserpumpe', 'Tauchpumpe']], ['Schlauchbrücke', 2, []]] },
      { id: 'g4-mitte', name: 'Mittleres Fach', r: [0.07, 0.37, 0.93, 0.62], g: [['B-Druckschlauch 20 m', 6, ['B-Schlauch', 'B-Länge', 'B75']]] },
      { id: 'g4-unten', name: 'Unteres Fach', r: [0.07, 0.66, 0.93, 0.92], g: [['Ölbindemittel', 2, ['Bindemittel', 'Ölbinder']], ['Absperrband', 1, ['Flatterband']]] },
    ],
  },
  {
    id: 'g6', k: 'G6', name: 'Sanität und Absicherung', ansicht: 'beifahrerseite', tuer: [160, 230, 500, 690],
    faecher: [
      { id: 'g6-oben', name: 'Oberes Fach', r: [0.07, 0.1, 0.93, 0.33], g: [['Sanitätskasten', 1, ['Verbandkasten', 'San-Kasten', 'Erste-Hilfe-Kasten']], ['Krankentragen-Decke', 2, ['Wolldecke', 'Decke']]] },
      { id: 'g6-mitte', name: 'Mittleres Fach', r: [0.07, 0.37, 0.93, 0.58], g: [['Feuerwehrleine', 4, ['Leine', 'Fangleine']], ['Warnweste', 9, ['Weste']]] },
      { id: 'g6-unten-links', name: 'Unteres Fach links', r: [0.07, 0.62, 0.48, 0.92], g: [['Verkehrsleitkegel', 6, ['Pylonen', 'Leitkegel', 'Hütchen']], ['Warndreieck', 2, []]] },
      { id: 'g6-unten-rechts', name: 'Unteres Fach rechts', r: [0.52, 0.62, 0.93, 0.92], g: [['Krankentrage', 1, ['Trage']], ['Faltsignal', 1, ['Warnschild']]] },
    ],
  },
  {
    id: 'gr', k: 'GR', name: 'Heck – Tragkraftspritze', ansicht: 'heck', tuer: [300, 200, 900, 720],
    faecher: [
      { id: 'gr-oben', name: 'Oberes Fach', r: [0.07, 0.08, 0.93, 0.3], g: [['Schaummittelbehälter 20 l', 2, ['Schaummittel', 'Schaummittelkanister']], ['Zumischer Z 2', 1, ['Zumischer', 'Z2']], ['Mittelschaumrohr M 4', 1, ['M4', 'Schaumrohr']]] },
      { id: 'gr-mitte', name: 'Seitenfach links', r: [0.07, 0.34, 0.3, 0.92], g: [['Kraftstoffkanister 10 l', 2, ['Benzinkanister', 'Kanister']]] },
      { id: 'gr-unten', name: 'Pumpenauszug', r: [0.34, 0.34, 0.93, 0.92], g: [['Tragkraftspritze PFPN 10-1500', 1, ['TS', 'Pumpe', 'PFPN']]] },
    ],
  },
  {
    id: 'dach', k: 'D', name: 'Dach', ansicht: 'dach', tuer: [520, 140, 1520, 660], quer: true,
    faecher: [
      { id: 'dach-saug', name: 'Saugschlauchhalterung', r: [0.05, 0.08, 0.95, 0.38], g: [['A-Saugschlauch 1,6 m', 4, ['Saugschlauch', 'A-Saugschlauch']]] },
      { id: 'dach-leiter', name: 'Leiterhalterung', r: [0.05, 0.44, 0.6, 0.92], g: [['Steckleiterteil', 4, ['Steckleiter', 'Leiter']]] },
      { id: 'dach-kasten', name: 'Dachkasten', r: [0.66, 0.44, 0.95, 0.92], g: [['Wathose', 2, ['Watstiefel']], ['Abdeckplane', 2, ['Plane']]] },
    ],
  },
];

// ---------- SVG-Zeichnungen ----------
const FARBEN = ['#e9c46a', '#2a9d8f', '#f4a261', '#8ecae6', '#e76f51', '#a8dadc', '#ffb703', '#90be6d'];

function svgKopf(w, h, inhalt) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inhalt}</svg>`;
}

function rolltor(x1, y1, x2, y2) {
  let s = `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="#cfd4da" stroke="#6c757d" stroke-width="4"/>`;
  for (let y = y1 + 22; y < y2; y += 22) s += `<line x1="${x1 + 4}" y1="${y}" x2="${x2 - 4}" y2="${y}" stroke="#9aa1a9" stroke-width="2"/>`;
  s += `<rect x="${(x1 + x2) / 2 - 40}" y="${y2 - 34}" width="80" height="16" rx="8" fill="#495057"/>`;
  return s;
}

function rad(cx, cy) {
  return `<circle cx="${cx}" cy="${cy}" r="78" fill="#212529"/><circle cx="${cx}" cy="${cy}" r="38" fill="#adb5bd"/>`;
}

function fahrzeugKoerper() {
  // Fahrerhaus links, Aufbau rechts (Blick auf die Fahrerseite)
  let s = `<rect x="470" y="200" width="1000" height="520" rx="10" fill="#c8102e"/>`;
  s += `<path d="M120 720 L120 330 Q120 250 200 240 L440 230 Q470 230 470 260 L470 720 Z" fill="#c8102e"/>`;
  s += `<path d="M150 360 L180 270 L430 262 L430 400 L150 400 Z" fill="#9fc5e8" stroke="#343a40" stroke-width="4"/>`;
  s += `<rect x="120" y="610" width="1350" height="40" fill="#ffffff"/><rect x="120" y="650" width="1350" height="12" fill="#ffd60a"/>`;
  s += `<rect x="200" y="200" width="200" height="28" rx="6" fill="#1d3557"/>`;
  s += rad(320, 760) + rad(1250, 760);
  return s;
}

function seitenansicht(ansichtId, titel) {
  const spiegeln = ansichtId === 'beifahrerseite';
  let s = `<rect width="1600" height="900" fill="#dfe7ec"/><rect y="760" width="1600" height="140" fill="#8d99a6"/>`;
  s += spiegeln ? `<g transform="translate(1600,0) scale(-1,1)">${fahrzeugKoerper()}</g>` : fahrzeugKoerper();
  // Rolltore (Koordinaten stehen in RAEUME, passend zur jeweiligen Ansicht)
  for (const r of RAEUME.filter((r) => r.ansicht === ansichtId)) s += rolltor(...r.tuer);
  s += `<text x="800" y="120" font-family="DejaVu Sans, sans-serif" font-size="40" text-anchor="middle" fill="#495057">PLATZHALTER – ${titel}</text>`;
  return svgKopf(1600, 900, s);
}

function heckansicht() {
  const [x1, y1, x2, y2] = RAEUME.find((r) => r.id === 'gr').tuer;
  let s = `<rect width="1200" height="900" fill="#dfe7ec"/><rect y="780" width="1200" height="120" fill="#8d99a6"/>`;
  s += `<rect x="230" y="150" width="740" height="620" rx="12" fill="#c8102e"/>`;
  s += rolltor(x1, y1, x2, y2);
  s += `<rect x="250" y="735" width="700" height="30" fill="#ffd60a"/>`;
  for (let i = 0; i < 7; i++) s += `<rect x="${250 + i * 100}" y="735" width="50" height="30" fill="#c8102e"/>`;
  s += `<rect x="250" y="160" width="60" height="30" fill="#ff8800"/><rect x="890" y="160" width="60" height="30" fill="#ff8800"/>`;
  s += `<rect x="270" y="770" width="140" height="60" fill="#212529"/><rect x="790" y="770" width="140" height="60" fill="#212529"/>`;
  s += `<text x="600" y="100" font-family="DejaVu Sans, sans-serif" font-size="40" text-anchor="middle" fill="#495057">PLATZHALTER – Heck</text>`;
  return svgKopf(1200, 900, s);
}

function dachansicht() {
  let s = `<rect width="1600" height="800" fill="#dfe7ec"/>`;
  s += `<rect x="120" y="140" width="380" height="520" rx="40" fill="#c8102e"/><rect x="170" y="190" width="120" height="420" rx="10" fill="#1d3557"/>`;
  s += `<rect x="520" y="140" width="1000" height="520" rx="8" fill="#e9ecef" stroke="#6c757d" stroke-width="4"/>`;
  for (let i = 0; i < 4; i++) s += `<rect x="560" y="${170 + i * 38}" width="900" height="28" rx="14" fill="#343a40"/>`;
  s += `<rect x="560" y="360" width="520" height="260" fill="none" stroke="#8d6e63" stroke-width="10"/>`;
  for (let i = 0; i < 6; i++) s += `<line x1="${600 + i * 80}" y1="360" x2="${600 + i * 80}" y2="620" stroke="#8d6e63" stroke-width="8"/>`;
  s += `<rect x="1150" y="360" width="320" height="260" rx="8" fill="#adb5bd" stroke="#495057" stroke-width="4"/>`;
  s += `<text x="800" y="90" font-family="DejaVu Sans, sans-serif" font-size="40" text-anchor="middle" fill="#495057">PLATZHALTER – Dach (Draufsicht)</text>`;
  return svgKopf(1600, 800, s);
}

function raumfoto(raum) {
  const w = raum.quer ? 1600 : 1200;
  const h = raum.quer ? 900 : 1500;
  let s = `<rect width="${w}" height="${h}" fill="#2b2f33"/>`;
  s += `<rect x="${w * 0.03}" y="${h * 0.03}" width="${w * 0.94}" height="${h * 0.94}" fill="#3d434a" stroke="#6c757d" stroke-width="6"/>`;
  let farbe = 0;
  for (const fach of raum.faecher) {
    const [a, b, c, d] = fach.r;
    const x = a * w;
    const y = b * h;
    const fw = (c - a) * w;
    const fh = (d - b) * h;
    s += `<rect x="${x}" y="${y}" width="${fw}" height="${fh}" fill="#4a525a" stroke="#b8bec6" stroke-width="8"/>`;
    s += `<rect x="${x}" y="${y + fh - 14}" width="${fw}" height="14" fill="#b8bec6"/>`;
    // Geräte als farbige Blöcke
    const n = fach.g.reduce((sum, g) => sum + Math.min(g[1], 4), 0);
    let i = 0;
    for (const g of fach.g) {
      const col = FARBEN[farbe++ % FARBEN.length];
      for (let k = 0; k < Math.min(g[1], 4); k++, i++) {
        const bw = (fw - 30) / n - 8;
        const bh = fh * (0.45 + ((i * 37) % 30) / 100);
        s += `<rect x="${x + 15 + i * (bw + 8)}" y="${y + fh - 18 - bh}" width="${bw}" height="${bh}" rx="10" fill="${col}" stroke="#1b1f23" stroke-width="3"/>`;
      }
    }
  }
  s += `<rect x="0" y="${h - 70}" width="${w}" height="70" fill="#000" opacity="0.6"/>`;
  s += `<text x="${w / 2}" y="${h - 25}" font-family="DejaVu Sans, sans-serif" font-size="36" text-anchor="middle" fill="#fff">PLATZHALTER ${raum.k} – durch echtes Foto ersetzen</text>`;
  return svgKopf(w, h, s);
}

function icon(groesse, maskierbar) {
  const rand = maskierbar ? 0 : groesse * 0.18;
  const sk = groesse / 512;
  const inhalt = `
  <rect width="${groesse}" height="${groesse}" rx="${rand}" fill="#c8102e"/>
  <g transform="scale(${sk}) translate(${maskierbar ? 56 : 0} ${maskierbar ? 56 : 0}) scale(${maskierbar ? 0.78 : 1})">
    <rect x="70" y="190" width="372" height="170" rx="16" fill="#ffffff"/>
    <rect x="70" y="140" width="130" height="60" rx="14" fill="#ffffff"/>
    <rect x="90" y="155" width="90" height="38" rx="6" fill="#c8102e"/>
    <rect x="220" y="215" width="60" height="110" fill="#c8102e" opacity="0.35"/>
    <rect x="295" y="215" width="60" height="110" fill="#c8102e" opacity="0.35"/>
    <rect x="370" y="215" width="50" height="110" fill="#c8102e" opacity="0.35"/>
    <circle cx="150" cy="370" r="42" fill="#1b1f23"/><circle cx="360" cy="370" r="42" fill="#1b1f23"/>
    <circle cx="150" cy="370" r="16" fill="#ffffff"/><circle cx="360" cy="370" r="16" fill="#ffffff"/>
  </g>`;
  return svgKopf(groesse, groesse, inhalt);
}

// ---------- Schreiben ----------
const svgDateien = {
  'ansicht-fahrerseite.svg': seitenansicht('fahrerseite', 'Fahrerseite'),
  'ansicht-beifahrerseite.svg': seitenansicht('beifahrerseite', 'Beifahrerseite'),
  'ansicht-heck.svg': heckansicht(),
  'ansicht-dach.svg': dachansicht(),
};
for (const r of RAEUME) svgDateien[`raum-${r.id}.svg`] = raumfoto(r);
for (const [name, inhalt] of Object.entries(svgDateien)) writeFileSync(join(ORIG, name), inhalt);

// Icons
await sharp(Buffer.from(icon(512, false))).png().toFile(join(ICONS, 'icon-512.png'));
await sharp(Buffer.from(icon(512, false))).resize(192).png().toFile(join(ICONS, 'icon-192.png'));
await sharp(Buffer.from(icon(512, true))).png().toFile(join(ICONS, 'icon-maskable-512.png'));
await sharp(Buffer.from(icon(512, true))).resize(180).png().toFile(join(ICONS, 'apple-touch-icon.png'));
writeFileSync(join(ICONS, 'favicon.svg'), icon(64, false));

// JSON
const ansichtGroesse = Object.fromEntries(ANSICHTEN.map((a) => [a.id, a]));
const fahrzeug = {
  version: 1,
  name: 'LF 10 KatS',
  organisation: 'Freiwillige Feuerwehr Burgwald',
  editorPin: '112',
  ansichten: ANSICHTEN.map((a) => ({ id: a.id, name: a.name, foto: `ansicht-${a.id}.webp` })),
  geraeteraeume: RAEUME.map((r) => {
    const { w, h } = ansichtGroesse[r.ansicht];
    const [x1, y1, x2, y2] = r.tuer;
    return { id: r.id, kuerzel: r.k, name: r.name, foto: `raum-${r.id}.webp`, ansichtId: r.ansicht, bereich: rechteck(x1 / w, y1 / h, x2 / w, y2 / h) };
  }),
  faecher: RAEUME.flatMap((r) => r.faecher.map((x) => ({ id: x.id, raumId: r.id, name: x.name, bereich: rechteck(...x.r) }))),
  geraete: [],
};
const ids = new Set();
const slug = (s) =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const r of RAEUME) {
  for (const x of r.faecher) {
    for (const [name, anzahl, synonyme] of x.g) {
      let id = slug(name);
      if (ids.has(id)) id = `${id}-${r.id}`;
      ids.add(id);
      fahrzeug.geraete.push({ id, name, ...(synonyme.length ? { synonyme } : {}), anzahl, fachId: x.id });
    }
  }
}
writeFileSync(join(wurzel, 'public', 'daten', 'fahrzeug.json'), JSON.stringify(fahrzeug, null, 2) + '\n');
console.log(`Beispieldaten erzeugt: ${fahrzeug.geraeteraeume.length} Geräteräume, ${fahrzeug.faecher.length} Fächer, ${fahrzeug.geraete.length} Geräte.`);
