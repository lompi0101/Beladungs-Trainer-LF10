import { useState } from 'preact/hooks';
import { useApp } from '../../kontext';
import { Kopf } from '../../komponenten/Kopf';
import { Symbol } from '../../komponenten/Symbole';
import { gehe } from '../../router';
import { eindeutigeId } from '../../daten/text';
import { pruefeFahrzeug } from '../../daten/validieren';
import { alsBeladeliste, dekodiere, leseBeladeliste, uebernehmeBeladeliste, type CsvZeile, type ImportBericht } from '../../daten/csv';
import { alsJson, erstellePaket, lesePaket } from '../../daten/paket';
import { ladeVeroeffentlicht } from '../../daten/laden';
import type { Fahrzeug } from '../../daten/typen';
import { ladeFoto, verwirfEntwurf } from '../../speicher/entwurf';
import { fuegeEntwurfFotoHinzu, hatEntwurfFoto, vergissEntwurfFotos } from '../../speicher/fotos';
import { speichereDatei, Textfeld, type EditorProps } from './gemeinsam';

const heute = () => new Date().toISOString().slice(0, 10);

export function EditorStart({ f, idx, aendere, ersetze }: EditorProps) {
  const app = useApp();
  const pruefung = pruefeFahrzeug(f);
  const [meldung, setMeldung] = useState<{ art: 'ok' | 'fehler'; text: string }>();
  const [zeigeWarnungen, setZeigeWarnungen] = useState(false);

  const neueAnsicht = () => {
    const name = prompt('Name der neuen Ansicht (z. B. „Fahrerseite“):');
    if (!name?.trim()) return;
    const id = eindeutigeId(name, new Set(f.ansichten.map((a) => a.id)));
    aendere((x) => void x.ansichten.push({ id, name: name.trim(), foto: '' }));
    gehe(`/editor/ansicht/${id}`);
  };

  const neuerRaum = () => {
    if (f.ansichten.length === 0) return alert('Bitte zuerst eine Ansicht (z. B. „Fahrerseite“) anlegen.');
    const kuerzel = prompt('Kürzel des Geräteraums (z. B. „G1“):');
    if (!kuerzel?.trim()) return;
    const id = eindeutigeId(kuerzel, new Set(f.geraeteraeume.map((r) => r.id)));
    aendere((x) => void x.geraeteraeume.push({ id, kuerzel: kuerzel.trim(), name: kuerzel.trim(), foto: '', ansichtId: f.ansichten[0].id, bereich: [] }));
    gehe(`/editor/raum/${id}`);
  };

  const exportZip = async () => {
    const fotos: Record<string, Uint8Array> = {};
    const namen = new Set([...f.ansichten, ...f.geraeteraeume, ...f.geraete].map((e) => e.foto).filter((n): n is string => !!n));
    for (const n of namen) {
      if (!hatEntwurfFoto(n)) continue; // veröffentlichte Fotos liegen schon im Repository
      const b = await ladeFoto(n);
      if (b) fotos[n] = new Uint8Array(await b.arrayBuffer());
    }
    const zip = erstellePaket(f, fotos);
    speichereDatei(new Blob([zip as BlobPart], { type: 'application/zip' }), `beladung-${heute()}.zip`);
    setMeldung({ art: 'ok', text: `ZIP-Paket erstellt (fahrzeug.json + ${Object.keys(fotos).length} neue Fotos).` });
  };

  const importDatei = async (datei: File) => {
    try {
      const { fahrzeug, fotos } = lesePaket(new Uint8Array(await datei.arrayBuffer()));
      const p = pruefeFahrzeug(fahrzeug);
      if (p.fehler.length && !confirm(`Die Datei enthält ${p.fehler.length} Fehler:\n\n${p.fehler.slice(0, 5).join('\n')}\n\nTrotzdem übernehmen?`)) return;
      if (!confirm(`„${fahrzeug.name}“ mit ${fahrzeug.geraete.length} Geräten übernehmen? Der aktuelle Entwurf wird ersetzt.`)) return;
      for (const [name, daten] of Object.entries(fotos)) {
        const typ = name.endsWith('.png') ? 'image/png' : name.match(/\.jpe?g$/) ? 'image/jpeg' : 'image/webp';
        await fuegeEntwurfFotoHinzu(name, new Blob([daten as BlobPart], { type: typ }));
      }
      ersetze(fahrzeug);
      setMeldung({ art: 'ok', text: `Importiert: ${fahrzeug.geraete.length} Geräte, ${Object.keys(fotos).length} Fotos.` });
    } catch (e) {
      setMeldung({ art: 'fehler', text: e instanceof Error ? e.message : String(e) });
    }
  };

  const verwerfen = async () => {
    if (!confirm('Entwurf verwerfen und wieder mit der veröffentlichten Beladung beginnen? Alle Änderungen im Editor gehen verloren (außer du hast sie exportiert).')) return;
    await verwirfEntwurf();
    vergissEntwurfFotos();
    ersetze(await ladeVeroeffentlicht());
    setMeldung({ art: 'ok', text: 'Entwurf zurückgesetzt.' });
  };

  return (
    <>
      <Kopf zurueck="/einstellungen" zurueckText="Zur App" titel="Editor" untertitel="Änderungen werden als Entwurf auf diesem Gerät gespeichert. Zum Veröffentlichen exportieren (siehe unten)." />
      {meldung && (
        <div class={'meldung ' + (meldung.art === 'ok' ? 'meldung-richtig' : 'meldung-falsch')} role="alert">
          <span>{meldung.text}</span>
        </div>
      )}

      <section class="karte">
        <h2>Fahrzeug</h2>
        <Textfeld label="Name" wert={f.name} onSpeichern={(v) => aendere((x) => void (x.name = v))} />
        <Textfeld label="Feuerwehr" wert={f.organisation ?? ''} onSpeichern={(v) => aendere((x) => void (x.organisation = v || undefined))} />
        <Textfeld label="Editor-PIN" wert={f.editorPin ?? ''} hinweis="Leer = kein PIN. Gilt erst nach dem Veröffentlichen. Keine echte Sicherheit." onSpeichern={(v) => aendere((x) => void (x.editorPin = v || undefined))} />
      </section>

      <section class="karte">
        <h2>Prüfung</h2>
        {pruefung.fehler.length === 0 ? (
          <p class="ok-text">
            <Symbol name="haken" /> Keine Fehler. {f.ansichten.length} Ansichten, {f.geraeteraeume.length} Geräteräume, {f.faecher.length} Fächer, {f.geraete.length} Geräte.
          </p>
        ) : (
          <ul class="fehlerliste">
            {pruefung.fehler.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {pruefung.warnungen.length > 0 && (
          <>
            <button class="knopf klein-knopf" onClick={() => setZeigeWarnungen(!zeigeWarnungen)}>
              {pruefung.warnungen.length} Hinweise {zeigeWarnungen ? 'ausblenden' : 'anzeigen'}
            </button>
            {zeigeWarnungen && (
              <ul class="warnliste">
                {pruefung.warnungen.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section class="karte">
        <h2>Ansichten</h2>
        <p class="klein">Übersichtsfotos des Fahrzeugs. Darauf werden die Geräteräume eingezeichnet.</p>
        <ul class="liste kompakt">
          {f.ansichten.map((a) => (
            <li key={a.id}>
              <a class="zeile" href={`#/editor/ansicht/${a.id}`}>
                <span class="zeile-text">
                  <strong>{a.name}</strong>
                  <small>
                    {(idx.raeumeJeAnsicht.get(a.id) ?? []).map((r) => r.kuerzel).join(', ') || 'keine Geräteräume'}
                    {!a.foto && ' · kein Foto'}
                  </small>
                </span>
                <Symbol name="weiter" />
              </a>
            </li>
          ))}
        </ul>
        <button class="knopf" onClick={neueAnsicht}>
          + Ansicht hinzufügen
        </button>
      </section>

      <section class="karte">
        <h2>Geräteräume</h2>
        <ul class="liste kompakt">
          {f.geraeteraeume.map((r) => {
            const faecher = idx.faecherJeRaum.get(r.id) ?? [];
            const geraete = faecher.reduce((n, x) => n + (idx.geraeteJeFach.get(x.id)?.length ?? 0), 0);
            const offen = (r.bereich.length < 3 ? 1 : 0) + faecher.filter((x) => x.bereich.length < 3).length;
            return (
              <li key={r.id}>
                <a class="zeile" href={`#/editor/raum/${r.id}`}>
                  <span class="kuerzel">{r.kuerzel}</span>
                  <span class="zeile-text">
                    <strong>{r.name}</strong>
                    <small>
                      {faecher.length} Fächer · {geraete} Geräte{offen > 0 && ` · ${offen}× Bereich fehlt`}
                      {!r.foto && ' · kein Foto'}
                    </small>
                  </span>
                  <Symbol name="weiter" />
                </a>
              </li>
            );
          })}
        </ul>
        <button class="knopf" onClick={neuerRaum}>
          + Geräteraum hinzufügen
        </button>
      </section>

      <CsvImport f={f} ersetze={ersetze} />

      <section class="karte">
        <h2>Exportieren und veröffentlichen</h2>
        <p class="klein">
          <strong>ZIP-Paket</strong> enthält <code>fahrzeug.json</code> und alle im Editor neu geladenen Fotos. Im Repository: <code>fahrzeug.json</code> nach <code>public/daten/</code>, Fotos nach{' '}
          <code>public/fotos/</code> – dann committen. GitHub baut und veröffentlicht die App automatisch (siehe README).
        </p>
        <div class="knopf-reihe">
          <button class="knopf knopf-haupt" onClick={exportZip}>
            ZIP-Paket herunterladen
          </button>
          <button class="knopf" onClick={() => speichereDatei(new Blob([alsJson(f)], { type: 'application/json' }), 'fahrzeug.json')}>
            Nur fahrzeug.json
          </button>
          <button class="knopf" onClick={() => speichereDatei(new Blob([alsBeladeliste(f)], { type: 'text/csv;charset=utf-8' }), `beladeliste-${heute()}.csv`)}>
            Beladeliste (CSV)
          </button>
        </div>
        <label class="knopf">
          ZIP oder JSON importieren …
          <input
            type="file"
            accept=".zip,.json,application/zip,application/json"
            hidden
            onChange={(e) => {
              const input = e.target as HTMLInputElement;
              const d = input.files?.[0];
              input.value = '';
              if (d) void importDatei(d);
            }}
          />
        </label>
      </section>

      <section class="karte">
        <h2>Testen und zurücksetzen</h2>
        <label class="schalter">
          <input
            type="checkbox"
            checked={app.einstellungen.entwurfVerwenden}
            onChange={(e) => app.setzeEinstellungen({ entwurfVerwenden: (e.target as HTMLInputElement).checked })}
          />
          <span>
            <strong>Entwurf in der App verwenden</strong>
            <small>Nur auf diesem Gerät – zum Ausprobieren vor dem Veröffentlichen. Wird beim Verlassen des Editors übernommen.</small>
          </span>
        </label>
        <button class="knopf knopf-gefahr" onClick={verwerfen}>
          Entwurf verwerfen
        </button>
      </section>
    </>
  );
}

function CsvImport({ f, ersetze }: { f: Fahrzeug; ersetze: (f: Fahrzeug) => void }) {
  const [zeilen, setZeilen] = useState<CsvZeile[]>();
  const [csvFehler, setCsvFehler] = useState<string[]>([]);
  const [entfernen, setEntfernen] = useState(false);
  const [bericht, setBericht] = useState<ImportBericht>();

  const vorschau = zeilen ? uebernehmeBeladeliste(f, zeilen, { fehlendeEntfernen: entfernen }) : undefined;
  const b = vorschau?.bericht;

  return (
    <section class="karte">
      <h2>Beladeliste importieren (CSV)</h2>
      <p class="klein">
        Spalten: <code>Geräteraum; Fach; Gerät; Anzahl</code> – z. B. aus Excel „Speichern unter → CSV“. Vorhandene Räume, Fächer und Geräte werden über den Namen erkannt; Neues wird angelegt (Bereiche
        danach einzeichnen).
      </p>
      <label class="knopf">
        CSV-Datei wählen …
        <input
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          hidden
          onChange={async (e) => {
            const input = e.target as HTMLInputElement;
            const d = input.files?.[0];
            input.value = '';
            if (!d) return;
            const r = leseBeladeliste(dekodiere(await d.arrayBuffer()));
            setZeilen(r.zeilen);
            setCsvFehler(r.fehler);
            setBericht(undefined);
          }}
        />
      </label>

      {zeilen && b && (
        <div class="csv-vorschau">
          <p>
            <strong>{zeilen.length}</strong> Zeilen gelesen.
          </p>
          {csvFehler.length > 0 && (
            <ul class="fehlerliste">
              {csvFehler.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          <Liste titel="Neue Geräteräume" eintraege={b.neueRaeume} />
          <Liste titel="Neue Fächer" eintraege={b.neueFaecher} />
          <Liste titel="Neue Geräte" eintraege={b.neueGeraete} />
          <Liste titel="Geänderte Anzahl" eintraege={b.geaenderteAnzahl} />
          <Liste titel="Nicht in der Liste (bisher vorhanden)" eintraege={b.nichtInListe} />
          {b.nichtInListe.length > 0 && (
            <label class="schalter">
              <input type="checkbox" checked={entfernen} onChange={(e) => setEntfernen((e.target as HTMLInputElement).checked)} />
              <span>
                <strong>Diese {b.nichtInListe.length} Geräte entfernen</strong>
                <small>Sonst bleiben sie erhalten.</small>
              </span>
            </label>
          )}
          <div class="knopf-reihe">
            <button
              class="knopf knopf-haupt"
              disabled={zeilen.length === 0}
              onClick={() => {
                ersetze(vorschau!.fahrzeug);
                setBericht(b);
                setZeilen(undefined);
              }}
            >
              Übernehmen
            </button>
            <button class="knopf" onClick={() => setZeilen(undefined)}>
              Abbrechen
            </button>
          </div>
        </div>
      )}
      {bericht && (
        <p class="ok-text">
          <Symbol name="haken" /> Übernommen: {bericht.neueGeraete.length} neue Geräte, {bericht.neueFaecher.length} neue Fächer, {bericht.neueRaeume.length} neue Räume
          {bericht.entfernt && bericht.nichtInListe.length > 0 && `, ${bericht.nichtInListe.length} entfernt`}.
        </p>
      )}
    </section>
  );
}

function Liste({ titel, eintraege }: { titel: string; eintraege: string[] }) {
  if (eintraege.length === 0) return null;
  return (
    <details>
      <summary>
        {titel}: <strong>{eintraege.length}</strong>
      </summary>
      <ul class="klein">
        {eintraege.map((e, i) => (
          <li key={i}>{e}</li>
        ))}
      </ul>
    </details>
  );
}
