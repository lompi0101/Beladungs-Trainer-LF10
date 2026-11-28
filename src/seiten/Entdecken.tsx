import { useApp } from '../kontext';
import { gehe } from '../router';
import { Kopf } from '../komponenten/Kopf';
import { FahrzeugAnsicht } from '../komponenten/FahrzeugAnsicht';
import { AMPEL_TEXT, ampel, statistikJeRaum } from '../logik/fortschritt';
import { Balken } from '../komponenten/Fortschrittsring';
import { Symbol } from '../komponenten/Symbole';

export function Entdecken({ ansichtId }: { ansichtId?: string }) {
  const { fahrzeug, idx, lernstand } = useApp();
  const aktiv = ansichtId && idx.ansicht.has(ansichtId) ? ansichtId : fahrzeug.ansichten[0]?.id ?? '';
  const stats = statistikJeRaum(fahrzeug, idx, lernstand);
  const raeume = idx.raeumeJeAnsicht.get(aktiv) ?? [];
  const ohneAnsicht = fahrzeug.geraeteraeume.filter((r) => !idx.ansicht.has(r.ansichtId));

  return (
    <>
      <Kopf titel={fahrzeug.name} untertitel="Tippe auf einen Geräteraum, um hineinzuschauen." />
      <FahrzeugAnsicht
        ansichtId={aktiv}
        onAnsicht={(id) => gehe(`/entdecken/${id}`, true)}
        klasse={(r) => 'hs-ampel-' + ampel(stats.get(r.id)!)}
        onRaum={(r) => r && gehe(`/raum/${r.id}`)}
      />
      <ul class="liste">
        {[...raeume, ...ohneAnsicht].map((r) => {
          const s = stats.get(r.id)!;
          return (
            <li key={r.id}>
              <a class="zeile" href={`#/raum/${r.id}`}>
                <span class={'kuerzel ampel-' + ampel(s)}>{r.kuerzel}</span>
                <span class="zeile-text">
                  <strong>{r.name}</strong>
                  <small>
                    {s.gesamt} Geräte · {s.prozent}% sicher · {AMPEL_TEXT[ampel(s)]}
                  </small>
                  <Balken anteil={s.anteil} />
                </span>
                <Symbol name="weiter" />
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
