import { useApp } from '../kontext';
import { Kopf } from '../komponenten/Kopf';
import { FotoMitHotspots } from '../komponenten/FotoMitHotspots';
import { Symbol } from '../komponenten/Symbole';
import { gehe } from '../router';
import { stufeVon, SICHER_AB_STUFE } from '../logik/leitner';
import { NichtGefunden } from './RaumSeite';

export function FachSeite({ fachId, geraetId }: { fachId: string; geraetId?: string }) {
  const { idx, fotoUrl, lernstand } = useApp();
  const fach = idx.fach.get(fachId);
  const raum = fach && idx.raum.get(fach.raumId);
  if (!fach || !raum) return <NichtGefunden />;

  const faecher = idx.faecherJeRaum.get(raum.id) ?? [];
  const pos = faecher.findIndex((x) => x.id === fach.id);
  const vorher = faecher[pos - 1];
  const nachher = faecher[pos + 1];
  const geraete = idx.geraeteJeFach.get(fach.id) ?? [];
  const gesucht = geraetId ? idx.geraet.get(geraetId) : undefined;
  const ansicht = idx.ansicht.get(raum.ansichtId);

  return (
    <>
      <Kopf zurueck={`/raum/${raum.id}`} zurueckText={`${raum.kuerzel} – ${raum.name}`} titel={fach.name} untertitel={`Geräteraum ${raum.kuerzel}${ansicht ? ` · ${ansicht.name}` : ''}`} />
      {gesucht && (
        <div class="meldung meldung-info" role="status">
          <Symbol name="ziel" /> <span>
            <strong>{gesucht.name}</strong> liegt hier: {raum.kuerzel} – {fach.name}
          </span>
        </div>
      )}
      <FotoMitHotspots
        foto={fotoUrl(raum.foto)}
        alt={`Geräteraum ${raum.kuerzel}, markiert: ${fach.name}`}
        hotspots={faecher.map((x) => ({ id: x.id, bereich: x.bereich, klasse: x.id === fach.id ? 'hs-markiert' : 'hs-blass' }))}
        onTipp={(id) => id && id !== fach.id && gehe(`/fach/${id}`, true)}
      />
      {fach.bereich.length < 3 && <p class="hinweis klein">Für dieses Fach ist noch kein Bereich auf dem Foto eingezeichnet.</p>}

      <h2 class="abschnitt">Inhalt ({geraete.length})</h2>
      <ul class="liste">
        {geraete.map((g) => {
          const sicher = stufeVon(lernstand, g.id) >= SICHER_AB_STUFE;
          return (
            <li key={g.id} class={g.id === geraetId ? 'gesucht' : ''}>
              <div class="zeile zeile-statisch">
                {g.foto ? <img class="geraet-foto" src={fotoUrl(g.foto)} alt="" loading="lazy" /> : <span class="anzahl">{g.anzahl}×</span>}
                <span class="zeile-text">
                  <strong>
                    {g.foto && `${g.anzahl}× `}
                    {g.name}
                  </strong>
                  {g.synonyme && g.synonyme.length > 0 && <small>auch: {g.synonyme.join(', ')}</small>}
                </span>
                {sicher && (
                  <span class="abzeichen" title="sicher gelernt">
                    <Symbol name="haken" groesse={18} />
                  </span>
                )}
              </div>
            </li>
          );
        })}
        {geraete.length === 0 && <li class="hinweis">In diesem Fach sind noch keine Geräte eingetragen.</li>}
      </ul>

      <div class="knopf-reihe zwei">
        {vorher ? (
          <a class="knopf" href={`#/fach/${vorher.id}`}>
            <Symbol name="zurueck" /> {vorher.name}
          </a>
        ) : (
          <span />
        )}
        {nachher ? (
          <a class="knopf" href={`#/fach/${nachher.id}`}>
            {nachher.name} <Symbol name="weiter" />
          </a>
        ) : (
          <span />
        )}
      </div>
    </>
  );
}
