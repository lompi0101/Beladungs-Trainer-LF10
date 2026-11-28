import { useState } from 'preact/hooks';
import { Kopf } from '../../komponenten/Kopf';
import { HotspotEditor } from '../../komponenten/HotspotEditor';
import { Symbol } from '../../komponenten/Symbole';
import { gehe } from '../../router';
import { eindeutigeId } from '../../daten/text';
import type { Geraeteraum } from '../../daten/typen';
import { FotoWahl, Textfeld, fotoUrl, type EditorProps } from './gemeinsam';
import { NichtGefunden } from '../RaumSeite';

export function EditorRaum({ f, idx, aendere, id }: EditorProps & { id: string }) {
  const raum = idx.raum.get(id);
  const faecher = idx.faecherJeRaum.get(id) ?? [];
  const [aktiv, setAktiv] = useState<string | undefined>(() => faecher.find((x) => x.bereich.length < 3)?.id ?? faecher[0]?.id);
  if (!raum) return <NichtGefunden />;
  const setze = (fn: (r: Geraeteraum) => void) => aendere((x) => fn(x.geraeteraeume.find((r) => r.id === id)!));

  const neuesFach = () => {
    const name = prompt('Name des Fachs (z. B. „Oberes Fach links“):');
    if (!name?.trim()) return;
    const fid = eindeutigeId(`${raum.kuerzel} ${name}`, new Set(f.faecher.map((x) => x.id)));
    aendere((x) => void x.faecher.push({ id: fid, raumId: id, name: name.trim(), bereich: [] }));
    setAktiv(fid);
    // direkt zum Foto springen, damit der Bereich gleich eingezeichnet werden kann
    setTimeout(() => document.querySelector('.hs-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const loeschen = () => {
    const anzahl = faecher.reduce((n, x) => n + (idx.geraeteJeFach.get(x.id)?.length ?? 0), 0);
    if (!confirm(`Geräteraum ${raum.kuerzel} mit ${faecher.length} Fächern und ${anzahl} Geräten löschen?`)) return;
    const fachIds = new Set(faecher.map((x) => x.id));
    aendere((x) => {
      x.geraeteraeume = x.geraeteraeume.filter((r) => r.id !== id);
      x.faecher = x.faecher.filter((y) => y.raumId !== id);
      x.geraete = x.geraete.filter((g) => !fachIds.has(g.fachId));
    });
    gehe('/editor', true);
  };

  const verschiebeFach = (fid: string, richtung: -1 | 1) =>
    aendere((x) => {
      // Reihenfolge innerhalb des Raums tauschen
      const imRaum = x.faecher.filter((y) => y.raumId === id);
      const i = imRaum.findIndex((y) => y.id === fid);
      const j = i + richtung;
      if (j < 0 || j >= imRaum.length) return;
      const a = x.faecher.indexOf(imRaum[i]);
      const b = x.faecher.indexOf(imRaum[j]);
      [x.faecher[a], x.faecher[b]] = [x.faecher[b], x.faecher[a]];
    });

  return (
    <>
      <Kopf zurueck="/editor" zurueckText="Editor" titel={`Geräteraum ${raum.kuerzel}`} />
      <section class="karte">
        <div class="zwei-spalten">
          <Textfeld label="Kürzel" wert={raum.kuerzel} onSpeichern={(v) => setze((r) => void (r.kuerzel = v))} />
          <Textfeld label="Name" wert={raum.name} onSpeichern={(v) => setze((r) => void (r.name = v))} />
        </div>
        <label class="feld">
          <strong>Ansicht</strong>
          <select value={raum.ansichtId} onChange={(e) => setze((r) => void (r.ansichtId = (e.target as HTMLSelectElement).value))}>
            {f.ansichten.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <a class="knopf klein-knopf" href={`#/editor/ansicht/${raum.ansichtId}?raum=${raum.id}`}>
          {raum.bereich.length < 3 ? '○ Bereich auf der Ansicht einzeichnen' : '● Bereich auf der Ansicht bearbeiten'}
        </a>
        <FotoWahl label="Foto des geöffneten Raums" aktuell={raum.foto} praefix={`raum-${id}`} onFoto={(name) => setze((r) => void (r.foto = name))} />
      </section>

      <section class="karte">
        <h2>Fächer einzeichnen</h2>
        {faecher.length > 0 ? (
          <HotspotEditor
            key={raum.foto}
            foto={fotoUrl(raum.foto)}
            alt={`Geräteraum ${raum.kuerzel}`}
            bereiche={faecher.map((x) => ({ id: x.id, label: x.name, bereich: x.bereich }))}
            aktivId={aktiv}
            onAktiv={setAktiv}
            onChange={(fid, b) => aendere((x) => void (x.faecher.find((y) => y.id === fid)!.bereich = b))}
          />
        ) : (
          <p class="klein">Noch keine Fächer. Lege unten das erste Fach an.</p>
        )}
      </section>

      <section class="karte">
        <h2>Fächer und Inhalt</h2>
        <ul class="liste kompakt">
          {faecher.map((x, i) => (
            <li key={x.id}>
              <div class="zeile zeile-statisch">
                <span class="nummer">{i + 1}</span>
                <a class="zeile-text" href={`#/editor/fach/${x.id}`}>
                  <strong>{x.name}</strong>
                  <small>
                    {idx.geraeteJeFach.get(x.id)?.length ?? 0} Geräte{x.bereich.length < 3 && ' · Bereich fehlt'}
                  </small>
                </a>
                <button class="symbol-knopf" aria-label="nach oben" disabled={i === 0} onClick={() => verschiebeFach(x.id, -1)}>
                  ▲
                </button>
                <button class="symbol-knopf" aria-label="nach unten" disabled={i === faecher.length - 1} onClick={() => verschiebeFach(x.id, 1)}>
                  ▼
                </button>
                <a class="symbol-knopf" href={`#/editor/fach/${x.id}`} aria-label={`${x.name} bearbeiten`}>
                  <Symbol name="weiter" />
                </a>
              </div>
            </li>
          ))}
        </ul>
        <button class="knopf" onClick={neuesFach}>
          + Fach hinzufügen
        </button>
      </section>

      <button class="knopf knopf-gefahr" onClick={loeschen}>
        Geräteraum löschen
      </button>
    </>
  );
}
