import { Kopf } from '../../komponenten/Kopf';
import { gehe } from '../../router';
import { eindeutigeId } from '../../daten/text';
import type { Geraet } from '../../daten/typen';
import { FotoWahl, Textfeld, type EditorProps } from './gemeinsam';
import { NichtGefunden } from '../RaumSeite';

export function EditorFach({ f, idx, aendere, id }: EditorProps & { id: string }) {
  const fach = idx.fach.get(id);
  const raum = fach && idx.raum.get(fach.raumId);
  if (!fach || !raum) return <NichtGefunden />;
  const geraete = idx.geraeteJeFach.get(id) ?? [];
  const setzeGeraet = (gid: string, fn: (g: Geraet) => void) => aendere((x) => fn(x.geraete.find((g) => g.id === gid)!));

  const neuesGeraet = () => {
    const name = prompt('Name des Geräts:');
    if (!name?.trim()) return;
    const gid = eindeutigeId(name, new Set(f.geraete.map((g) => g.id)));
    aendere((x) => void x.geraete.push({ id: gid, name: name.trim(), anzahl: 1, fachId: id }));
  };

  const loeschen = () => {
    if (!confirm(`Fach „${fach.name}“ mit ${geraete.length} Geräten löschen?`)) return;
    aendere((x) => {
      x.faecher = x.faecher.filter((y) => y.id !== id);
      x.geraete = x.geraete.filter((g) => g.fachId !== id);
    });
    gehe(`/editor/raum/${raum.id}`, true);
  };

  return (
    <>
      <Kopf zurueck={`/editor/raum/${raum.id}`} zurueckText={`Geräteraum ${raum.kuerzel}`} titel={fach.name} untertitel={`Fach in ${raum.kuerzel} – ${raum.name}`} />
      <section class="karte">
        <Textfeld label="Name des Fachs" wert={fach.name} onSpeichern={(v) => aendere((x) => void (x.faecher.find((y) => y.id === id)!.name = v))} />
        <label class="feld">
          <strong>Geräteraum</strong>
          <select value={fach.raumId} onChange={(e) => aendere((x) => void (x.faecher.find((y) => y.id === id)!.raumId = (e.target as HTMLSelectElement).value))}>
            {f.geraeteraeume.map((r) => (
              <option key={r.id} value={r.id}>
                {r.kuerzel} – {r.name}
              </option>
            ))}
          </select>
          <small>Der eingezeichnete Bereich bezieht sich auf das Foto des Raums – nach dem Verschieben neu einzeichnen.</small>
        </label>
      </section>

      <h2 class="abschnitt">Geräte in diesem Fach ({geraete.length})</h2>
      {geraete.map((g) => (
        <section key={g.id} class="karte geraet-karte">
          <div class="zwei-spalten breit-schmal">
            <Textfeld label="Gerät" wert={g.name} onSpeichern={(v) => setzeGeraet(g.id, (y) => void (y.name = v))} />
            <Textfeld
              label="Anzahl"
              typ="number"
              wert={String(g.anzahl)}
              onSpeichern={(v) => setzeGeraet(g.id, (y) => void (y.anzahl = Math.max(1, parseInt(v, 10) || 1)))}
            />
          </div>
          <Textfeld
            label="Andere Bezeichnungen (mit Komma trennen)"
            wert={(g.synonyme ?? []).join(', ')}
            hinweis="Für die Suche, z. B. „B-Schlauch, B-Länge“"
            onSpeichern={(v) =>
              setzeGeraet(g.id, (y) => {
                const liste = v.split(',').map((s) => s.trim()).filter(Boolean);
                if (liste.length) y.synonyme = liste;
                else delete y.synonyme;
              })
            }
          />
          <FotoWahl label="Foto des Geräts (optional)" aktuell={g.foto} praefix={`geraet-${g.id}`} onFoto={(name) => setzeGeraet(g.id, (y) => void (y.foto = name))} />
          <div class="knopf-reihe">
            <label class="feld feld-inline">
              <span>Verschieben nach</span>
              <select
                value={g.fachId}
                onChange={(e) => setzeGeraet(g.id, (y) => void (y.fachId = (e.target as HTMLSelectElement).value))}
              >
                {f.faecher.map((x) => (
                  <option key={x.id} value={x.id}>
                    {idx.raum.get(x.raumId)?.kuerzel} – {x.name}
                  </option>
                ))}
              </select>
            </label>
            {g.foto && (
              <button class="knopf klein-knopf" onClick={() => setzeGeraet(g.id, (y) => void delete y.foto)}>
                Foto entfernen
              </button>
            )}
            <button
              class="knopf klein-knopf knopf-gefahr"
              onClick={() => confirm(`„${g.name}“ löschen?`) && aendere((x) => void (x.geraete = x.geraete.filter((y) => y.id !== g.id)))}
            >
              Löschen
            </button>
          </div>
        </section>
      ))}
      <button class="knopf knopf-haupt" onClick={neuesGeraet}>
        + Gerät hinzufügen
      </button>
      <button class="knopf knopf-gefahr" onClick={loeschen}>
        Fach löschen
      </button>
    </>
  );
}
