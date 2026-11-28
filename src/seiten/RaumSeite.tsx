import { useApp } from '../kontext';
import { gehe } from '../router';
import { Kopf } from '../komponenten/Kopf';
import { FotoMitHotspots } from '../komponenten/FotoMitHotspots';
import { Symbol } from '../komponenten/Symbole';
import { istSicher } from '../logik/leitner';

export function RaumSeite({ raumId }: { raumId: string }) {
  const { idx, fotoUrl, lernstand } = useApp();
  const raum = idx.raum.get(raumId);
  if (!raum) return <NichtGefunden />;
  const faecher = idx.faecherJeRaum.get(raum.id) ?? [];
  const ansicht = idx.ansicht.get(raum.ansichtId);

  return (
    <>
      <Kopf zurueck={`/entdecken/${raum.ansichtId}`} zurueckText={ansicht?.name ?? 'Fahrzeug'} titel={`${raum.kuerzel} – ${raum.name}`} untertitel="Tippe auf ein Fach, um zu sehen, was darin liegt." />
      <FotoMitHotspots
        foto={fotoUrl(raum.foto)}
        alt={`Geräteraum ${raum.kuerzel} geöffnet`}
        hotspots={faecher.map((x, i) => ({ id: x.id, bereich: x.bereich, label: String(i + 1) }))}
        onTipp={(id) => id && gehe(`/fach/${id}`)}
      />
      <ul class="liste">
        {faecher.map((x, i) => {
          const geraete = idx.geraeteJeFach.get(x.id) ?? [];
          const sicher = geraete.filter((g) => istSicher(lernstand, g.id)).length;
          return (
            <li key={x.id}>
              <a class="zeile" href={`#/fach/${x.id}`}>
                <span class="nummer">{i + 1}</span>
                <span class="zeile-text">
                  <strong>{x.name}</strong>
                  <small>
                    {geraete.length} {geraete.length === 1 ? 'Gerät' : 'Geräte'}
                    {sicher > 0 && ` · ${sicher} sicher`}
                  </small>
                </span>
                <Symbol name="weiter" />
              </a>
            </li>
          );
        })}
        {faecher.length === 0 && <li class="hinweis">In diesem Geräteraum sind noch keine Fächer angelegt.</li>}
      </ul>
      <div class="knopf-reihe">
        <a class="knopf" href={`#/quiz/wo?raum=${raum.id}`}>
          Wo liegt …? – nur {raum.kuerzel}
        </a>
        <a class="knopf" href={`#/quiz/was?raum=${raum.id}`}>
          Was liegt hier? – nur {raum.kuerzel}
        </a>
      </div>
    </>
  );
}

export function NichtGefunden() {
  return (
    <>
      <Kopf zurueck="/" zurueckText="Start" titel="Nicht gefunden" />
      <p>Diese Seite gibt es nicht (mehr). Vielleicht wurde die Beladung geändert.</p>
    </>
  );
}
