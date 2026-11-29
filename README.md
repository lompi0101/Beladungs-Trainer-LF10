# Beladungs-Trainer – LF 10 KatS der FF Burgwald

Lern-App für das Handy: Wo liegt welches Gerät auf unserem Fahrzeug?

- **Fahrzeug entdecken:** Fahrzeugseite → Geräteraum antippen → Fach antippen → Inhalt sehen
- **Wo ist …?** Suche (auch mit Kurzbezeichnungen wie „TS“, „HSR“, „B-Schlauch“)
- **Quiz „Wo liegt …?“:** Gerät wird genannt – erst den Geräteraum, dann das Fach antippen
- **Quiz „Was liegt hier?“:** Fach wird gezeigt – passende Geräte hineinziehen oder antippen
- **Lernkurve:** Leitner-System – was falsch war, kommt öfter dran
- **Fortschritt:** Prozent sicher beherrschter Geräte, Farbe je Geräteraum auf dem Fahrzeugbild, Serie in Tagen
- **Editor:** Fotos laden, Bereiche einzeichnen, Fächer und Geräte pflegen, CSV-Beladeliste importieren

Kein Server, kein Login. Der Lernfortschritt bleibt **nur auf dem jeweiligen Handy**. Nach dem ersten Öffnen funktioniert die App **ohne Internet** und lässt sich wie eine normale App installieren („Zum Home-Bildschirm“).

> **Stand:** Echte Fotos des Fahrzeugs (Kennzeichen unkenntlich gemacht). Die Beladung ist für G3, Heck und Dach aus den Beladungslisten übernommen, die übrigen Räume werden noch Fach für Fach ergänzt.

---

## Inhalt

1. [Schnellstart auf dem eigenen Rechner](#1-schnellstart-auf-dem-eigenen-rechner)
2. [Veröffentlichen auf GitHub Pages (einmalig einrichten)](#2-veröffentlichen-auf-github-pages-einmalig-einrichten)
3. [Beladung pflegen – Weg A: mit dem Editor in der App](#3-beladung-pflegen--weg-a-mit-dem-editor-in-der-app)
4. [Beladung pflegen – Weg B: direkt im Repository](#4-beladung-pflegen--weg-b-direkt-im-repository)
5. [Beladeliste als CSV importieren](#5-beladeliste-als-csv-importieren)
6. [Fotos: Tipps und automatische Verkleinerung](#6-fotos-tipps-und-automatische-verkleinerung)
7. [Für Mitglieder: App installieren](#7-für-mitglieder-app-installieren)
8. [Technik und Wartung](#8-technik-und-wartung)

---

## 1. Schnellstart auf dem eigenen Rechner

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20 (empfohlen: 22 LTS).

```bash
npm install
```

```bash
npm run dev
```

Dann die angezeigte Adresse (meist `http://localhost:5173`) im Browser öffnen. Zum Testen am Handy im selben WLAN:

```bash
npm run dev -- --host
```

Weitere Befehle:

| Befehl | Was passiert |
|---|---|
| `npm test` | Unit-Tests (Quiz-Logik, Leitner, Import, Suche) und Prüfung von `fahrzeug.json` |
| `npm run build` | Fotos komprimieren, Typen prüfen, fertige App nach `dist/` bauen |
| `npm run preview` | Gebaute App lokal ansehen (inkl. Offline-Funktion) |
| `npm run fotos` | Nur die Fotos aus `fotos-original/` komprimieren |
| `npm run platzhalter -- --ueberschreiben` | ⚠ Beispieldaten und Platzhalterbilder erzeugen – **überschreibt `fahrzeug.json`** |

---

## 2. Veröffentlichen auf GitHub Pages (einmalig einrichten)

1. Auf GitHub ein neues Repository anlegen (z. B. `beladungs-trainer`) und den Projektordner hochladen:

   ```bash
   git remote add origin https://github.com/<DEIN-NAME>/beladungs-trainer.git
   ```

   ```bash
   git push -u origin main
   ```

2. Im Repository: **Settings → Pages → Build and deployment → Source: „GitHub Actions“** auswählen.
3. Unter **Actions** läuft jetzt „Deploy auf GitHub Pages“. Nach 1–2 Minuten ist die App erreichbar unter
   `https://<DEIN-NAME>.github.io/beladungs-trainer/`

Ab jetzt gilt: **Jede Änderung auf dem Branch `main` wird automatisch getestet und veröffentlicht.** Schlägt ein Test fehl (z. B. weil `fahrzeug.json` einen kaputten Verweis enthält), wird **nicht** veröffentlicht – die alte Version bleibt online. Die Fehlermeldung steht unter *Actions*.

Die Handys der Mitglieder holen sich die neue Version beim nächsten Öffnen der App mit Internet automatisch.

---

## 3. Beladung pflegen – Weg A: mit dem Editor in der App

Der bequemste Weg, besonders für Fotos und Bereiche. Geht am Handy, besser aber am Tablet oder PC.

**Editor öffnen:** In der App *Einstellungen* (Zahnrad auf der Startseite) → **5× schnell auf die unterste Zeile** (Versionsnummer) tippen. Oder direkt `…/beladungs-trainer/#/editor` aufrufen. PIN: **112** (änderbar im Editor unter „Fahrzeug“; das ist bewusst keine echte Sicherheit).

**Im Editor:**

| Aufgabe | So geht's |
|---|---|
| Übersichtsfoto einer Fahrzeugseite | Editor → *Ansichten* → Seite wählen → *Foto wählen* (Kamera oder Galerie) |
| Geräteraum auf dem Fahrzeugfoto markieren | Ansicht öffnen → Raum unten auswählen → mit dem Finger ein **Rechteck aufziehen** |
| Schräge oder unregelmäßige Form | *⬠ Vieleck neu* → Eckpunkte nacheinander antippen → *Fertig* |
| Form korrigieren | Gelbe Eckpunkte ziehen. Kleine weiße Punkte auf den Kanten ziehen = neue Ecke. In die Fläche tippen und ziehen = verschieben |
| Foto des geöffneten Raums + Fächer | Editor → *Geräteräume* → Raum → *Foto wählen*, dann unter „Fächer einzeichnen“ wie oben |
| Fächer/Geräte anlegen, ändern, verschieben | Raum → Fach antippen → Geräte bearbeiten (Name, Anzahl, Suchbegriffe, Foto, „Verschieben nach“) |

Fotos werden **beim Laden automatisch verkleinert** (max. 1600 px, Gerätefotos 800 px).

Alles wird sofort als **Entwurf nur auf diesem Gerät** gespeichert. Zum Ausprobieren: *Entwurf in der App verwenden* einschalten – dann zeigt die App auf diesem Gerät den Entwurf (gelber Hinweis oben).

**Veröffentlichen:**

1. Editor → **ZIP-Paket herunterladen**. Das Paket enthält `fahrzeug.json` und einen Ordner `fotos/` mit allen im Editor neu geladenen Fotos.
2. Im Repository:
   - `fahrzeug.json` → ersetzt **`public/daten/fahrzeug.json`**
   - Inhalt von `fotos/` → nach **`public/fotos/`**
3. Committen und auf `main` pushen. Das geht auch ganz ohne Programmierkenntnisse im Browser auf github.com: Ordner öffnen → *Add file → Upload files* → Dateien hineinziehen → *Commit changes*.

Fertig – GitHub veröffentlicht automatisch (siehe Abschnitt 2).

Umgekehrt kannst du mit *ZIP oder JSON importieren* einen Stand wieder in den Editor laden, z. B. um auf einem anderen Gerät weiterzuarbeiten.

---

## 4. Beladung pflegen – Weg B: direkt im Repository

Alle Daten stehen in **`public/daten/fahrzeug.json`**. Aufbau:

```jsonc
{
  "version": 1,
  "name": "LF 10 KatS",
  "organisation": "Freiwillige Feuerwehr Burgwald",
  "editorPin": "112",
  "ansichten": [
    { "id": "fahrerseite", "name": "Fahrerseite", "foto": "ansicht-fahrerseite.webp" }
  ],
  "geraeteraeume": [
    {
      "id": "g3", "kuerzel": "G3", "name": "Wasserführung",
      "foto": "raum-g3.webp",            // Foto des geöffneten Raums
      "ansichtId": "fahrerseite",         // auf welchem Übersichtsfoto
      "bereich": [[0.5, 0.25], [0.69, 0.25], [0.69, 0.77], [0.5, 0.77]]  // Umriss auf dem Übersichtsfoto
    }
  ],
  "faecher": [
    { "id": "g3-oben-links", "raumId": "g3", "name": "Oberes Fach links",
      "bereich": [[0.07, 0.1], [0.48, 0.1], [0.48, 0.33], [0.07, 0.33]] }  // Umriss auf dem Raumfoto
  ],
  "geraete": [
    { "id": "verteiler-b-cbc", "name": "Verteiler B-CBC", "synonyme": ["Verteiler"],
      "anzahl": 1, "fachId": "g3-oben-links", "foto": "geraet-verteiler.webp" }  // foto optional
  ]
}
```

- **Koordinaten** sind relativ zum Foto: `[x, y]` jeweils von 0 bis 1 (0,0 = oben links). Ein Rechteck sind 4 Punkte. Am einfachsten zeichnet man sie im Editor.
- **IDs nicht nachträglich ändern:** Der Lernfortschritt der Mitglieder hängt an der Geräte-ID. Namen dürfen jederzeit geändert werden.
- Die **Reihenfolge** der Fächer in der Datei ist die Reihenfolge in der App (Nummern 1, 2, 3 …).
- Nach dem Push prüft GitHub die Datei automatisch (Tests). Lokal: `npm test`.

---

## 5. Beladeliste als CSV importieren

Für die Ersteinrichtung oder wenn sich die Beladung ändert: eine Tabelle mit **4 Spalten** – z. B. in Excel → *Speichern unter* → *CSV (Trennzeichen-getrennt)*.

```
Geräteraum;Fach;Gerät;Anzahl
G1;Oberes Fach;Flutlichtstrahler 1000 W;2
G1;Auszug unten;Stromerzeuger 8 kVA;1
G3;Oberes Fach links;Verteiler B-CBC;1
```

- Kopfzeile ist optional. Trennzeichen `;`, `,` oder Tab werden erkannt; Umlaute aus Excel (Windows-1252) und UTF-8 funktionieren.
- **Geräteraum** = Kürzel (`G1`) oder Name. **Fach** = Name des Fachs im Raum. Groß-/Kleinschreibung ist egal.
- Import: Editor → *Beladeliste importieren (CSV)* → Datei wählen → **Vorschau** prüfen → *Übernehmen*.
  - Vorhandene Räume/Fächer/Geräte werden erkannt, die Anzahl wird aktualisiert.
  - Neue Räume und Fächer werden angelegt – **ihre Bereiche danach im Editor einzeichnen** (der Editor zeigt „Bereich fehlt“).
  - Geräte, die nicht mehr in der Liste stehen, werden angezeigt und auf Wunsch entfernt.
- Andersherum: *Beladeliste (CSV)* exportiert den aktuellen Stand – praktisch als Vorlage.

---

## 6. Fotos: Tipps und automatische Verkleinerung

**Gute Fotos:** quer für Fahrzeugseiten, hoch für geöffnete Geräteräume; Rolltore ganz offen; gerade von vorn; tagsüber, ohne Blitz. Fotos von der Seite eines Fahrzeugs am besten mit etwas Abstand, damit alle Räume drauf sind.

**Automatische Verkleinerung:**

- Im Editor geladene Fotos werden direkt im Browser verkleinert (WebP, max. 1600 px).
- Fotos, die du ins Repository legst, kommen in **`fotos-original/`** (JPG/PNG, gern in voller Handy-Auflösung). Beim Bauen (`npm run build`, `npm run dev` und im GitHub-Workflow) werden sie automatisch verkleinert, als WebP gespeichert, Metadaten (z. B. GPS) entfernt und nach `public/fotos/` geschrieben.
  - Aus `fotos-original/raum-g3.jpg` wird `public/fotos/raum-g3.webp` → in `fahrzeug.json` also `"foto": "raum-g3.webp"` eintragen.
  - Dateinamen mit `geraet-…` werden auf 800 px verkleinert.
  - Liegt noch ein gleichnamiger Platzhalter (`raum-g3.svg`) daneben, gewinnt das echte Foto. Die Platzhalter kannst du löschen.
  - Das Skript meldet, wenn ein in `fahrzeug.json` genanntes Foto fehlt.
- iPhone-Fotos im Format **HEIC** bitte als JPG exportieren (oder im Editor laden – der Browser wandelt sie um).

Typische Größe: 150–300 kB pro Foto. Bei rund 25 Fotos lädt die App also einmalig etwa 5 MB und hat danach alles offline.

---

## 7. Für Mitglieder: App installieren

Link öffnen (z. B. per QR-Code im Gerätehaus aushängen), dann:

- **iPhone (Safari):** Teilen-Symbol → *Zum Home-Bildschirm*
- **Android (Chrome):** Menü ⋮ → *App installieren* bzw. *Zum Startbildschirm hinzufügen*

Der Fortschritt wird auf dem Handy gespeichert. Wer den Browser-Verlauf/Websitedaten löscht, verliert ihn. *Einstellungen* → *Große Schrift* hilft beim Lesen draußen.

---

## 8. Technik und Wartung

**Bewusst wenige Abhängigkeiten:**

| Paket | Wofür |
|---|---|
| `preact` | Oberfläche (sehr klein, React-ähnlich) |
| `fflate` | ZIP-Export/-Import im Editor |
| `vite`, `typescript` | Bauen |
| `vite-plugin-pwa` | Offline-Funktion (Service Worker) und Installierbarkeit |
| `vitest` | Tests |
| `sharp` | Fotos beim Bauen verkleinern |

**Projektstruktur:**

```
public/daten/fahrzeug.json   ← die Beladung
public/fotos/                ← fertige (komprimierte) Fotos
public/icons/                ← App-Symbole
fotos-original/              ← Originalfotos (werden beim Bauen komprimiert)
scripts/                     ← Foto-Komprimierung, Platzhalter-Generator
src/daten/                   ← Datenmodell, Prüfung, CSV-/ZIP-Import, Geometrie
src/logik/                   ← Leitner-System, Quiz, Fortschritt, Suche (ohne Oberfläche, gut testbar)
src/speicher/                ← localStorage (Fortschritt), IndexedDB (Editor-Entwurf)
src/komponenten/             ← wiederverwendbare Bausteine (Foto mit Bereichen, Drag & Drop, …)
src/seiten/                  ← Bildschirme der App, src/seiten/editor/ = Editor
tests/                       ← Unit-Tests
.github/workflows/deploy.yml ← automatisches Veröffentlichen
```

**Lernlogik (Leitner):** Jedes Gerät hat eine Stufe 0–5. Richtig: +1, Wartezeit bis zur nächsten Abfrage 0 / 1 / 3 / 7 / 14 Tage. Falsch: zurück auf Stufe 1 (sofort wieder dran) – und in derselben Runde kommt es drei Fragen später nochmal. „Sicher beherrscht“ = Stufe 4 oder höher. Einstellbar in `src/logik/leitner.ts`.

**Farben** (Kontrast, Ampel) stehen gesammelt oben in `src/styles.css`.

**Updates der Abhängigkeiten** (etwa einmal im Jahr):

```bash
npm outdated
```

```bash
npm update && npm test && npm run build
```

**Datenschutz:** Die App sendet keine Daten. Es gibt keine Analyse, kein Tracking, keine externen Schriften oder Dienste.
