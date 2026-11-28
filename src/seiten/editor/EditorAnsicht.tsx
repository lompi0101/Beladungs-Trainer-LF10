import { useState } from 'preact/hooks';
import { Kopf } from '../../komponenten/Kopf';
import { HotspotEditor } from '../../komponenten/HotspotEditor';
import { gehe, aktuelleRoute } from '../../router';
import { FotoWahl, Textfeld, fotoUrl, type EditorProps } from './gemeinsam';
import { NichtGefunden } from '../RaumSeite';

export function EditorAnsicht({ f, idx, aendere, id }: EditorProps & { id: string }) {
  const ansicht = idx.ansicht.get(id);
  const raeume = idx.raeumeJeAnsicht.get(id) ?? [];
  const [aktiv, setAktiv] = useState<string | undefined>(() => aktuelleRoute().query.get('raum') ?? raeume.find((r) => r.bereich.length < 3)?.id ?? raeume[0]?.id);
  if (!ansicht) return <NichtGefunden />;

  const loeschen = () => {
    if (raeume.length) return alert(`Diese Ansicht enthält noch Geräteräume (${raeume.map((r) => r.kuerzel).join(', ')}). Bitte diese zuerst einer anderen Ansicht zuordnen oder löschen.`);
    if (!confirm(`Ansicht „${ansicht.name}“ löschen?`)) return;
    aendere((x) => void (x.ansichten = x.ansichten.filter((a) => a.id !== id)));
    gehe('/editor', true);
  };

  return (
    <>
      <Kopf zurueck="/editor" zurueckText="Editor" titel={`Ansicht: ${ansicht.name}`} />
      <section class="karte">
        <Textfeld label="Name" wert={ansicht.name} onSpeichern={(v) => aendere((x) => void (x.ansichten.find((a) => a.id === id)!.name = v))} />
        <FotoWahl label="Übersichtsfoto" aktuell={ansicht.foto} praefix={`ansicht-${id}`} onFoto={(name) => aendere((x) => void (x.ansichten.find((a) => a.id === id)!.foto = name))} />
      </section>

      <section class="karte">
        <h2>Geräteräume einzeichnen</h2>
        {raeume.length === 0 ? (
          <p class="klein">Dieser Ansicht ist noch kein Geräteraum zugeordnet. Lege im Editor einen Geräteraum an und wähle dort diese Ansicht.</p>
        ) : (
          <HotspotEditor
            key={ansicht.foto}
            foto={fotoUrl(ansicht.foto)}
            alt={ansicht.name}
            bereiche={raeume.map((r) => ({ id: r.id, label: r.kuerzel, bereich: r.bereich }))}
            aktivId={aktiv}
            onAktiv={setAktiv}
            onChange={(rid, b) => aendere((x) => void (x.geraeteraeume.find((r) => r.id === rid)!.bereich = b))}
          />
        )}
      </section>

      <button class="knopf knopf-gefahr" onClick={loeschen}>
        Ansicht löschen
      </button>
      <p class="klein">{f.ansichten.length} Ansichten insgesamt.</p>
    </>
  );
}
