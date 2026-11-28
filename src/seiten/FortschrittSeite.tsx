import { useState } from 'preact/hooks';
import { useApp } from '../kontext';
import { Kopf } from '../komponenten/Kopf';
import { FahrzeugAnsicht } from '../komponenten/FahrzeugAnsicht';
import { Balken, Fortschrittsring } from '../komponenten/Fortschrittsring';
import { Symbol } from '../komponenten/Symbole';
import { gehe } from '../router';
import { AMPEL_TEXT, ampel, heuteZuUeben, statistik, statistikJeRaum, type Ampel } from '../logik/fortschritt';
import { serie, stufeVon } from '../logik/leitner';

export function FortschrittSeite() {
  const { fahrzeug, idx, lernstand, setzeLernstandZurueck } = useApp();
  const [ansichtId, setAnsichtId] = useState(fahrzeug.ansichten[0]?.id ?? '');
  const jetzt = Date.now();
  const s = statistik(fahrzeug.geraete, lernstand);
  const stats = statistikJeRaum(fahrzeug, idx, lernstand);
  const serieInfo = serie(lernstand.lerntage, jetzt);
  const heute = heuteZuUeben(fahrzeug.geraete, lernstand, jetzt);

  const schwierig = fahrzeug.geraete
    .filter((g) => (lernstand.karten[g.id]?.falsch ?? 0) > 0 && stufeVon(lernstand, g.id) < 4)
    .sort((a, b) => lernstand.karten[b.id].falsch - lernstand.karten[a.id].falsch)
    .slice(0, 5);

  const zuruecksetzen = () => {
    if (confirm('Wirklich den gesamten Lernfortschritt auf diesem Gerät löschen? Das kann nicht rückgängig gemacht werden.')) {
      setzeLernstandZurueck();
    }
  };

  return (
    <>
      <Kopf titel="Dein Fortschritt" />
      <section class="karte start-status">
        <Fortschrittsring prozent={s.prozent} beschriftung="sicher" groesse={130} />
        <div>
          <p>
            <strong>{s.sicher}</strong> von {s.gesamt} Geräten sicher
          </p>
          <p class="klein">{s.geuebt} schon mindestens einmal geübt</p>
          <p class={serieInfo.tage > 0 ? 'serie' : 'serie serie-aus'}>
            <Symbol name="flamme" /> Serie: {serieInfo.tage} {serieInfo.tage === 1 ? 'Tag' : 'Tage'}
          </p>
          <p class="klein">
            Heute dran: {heute.faellig} Wiederholungen, {heute.neu} neue Geräte
          </p>
        </div>
      </section>

      <h2 class="abschnitt">Nach Geräteraum</h2>
      <p class="klein">Die Farbe zeigt, wie gut du jeden Raum kennst. Antippen öffnet den Raum.</p>
      <FahrzeugAnsicht
        ansichtId={ansichtId}
        onAnsicht={setAnsichtId}
        klasse={(r) => 'hs-ampel-' + ampel(stats.get(r.id)!)}
        label={(r) => `${r.kuerzel}\n${stats.get(r.id)!.prozent} %`}
        onRaum={(r) => r && gehe(`/raum/${r.id}`)}
      />
      <Legende />

      <ul class="liste">
        {fahrzeug.geraeteraeume.map((r) => {
          const rs = stats.get(r.id)!;
          return (
            <li key={r.id}>
              <div class="zeile zeile-statisch">
                <span class={'kuerzel ampel-' + ampel(rs)}>{r.kuerzel}</span>
                <span class="zeile-text">
                  <strong>{r.name}</strong>
                  <small>
                    {rs.sicher} / {rs.gesamt} sicher · {AMPEL_TEXT[ampel(rs)]}
                  </small>
                  <Balken anteil={rs.anteil} />
                </span>
                <a class="knopf klein-knopf" href={`#/quiz/wo?raum=${r.id}`} aria-label={`${r.kuerzel} üben`}>
                  Üben
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      {schwierig.length > 0 && (
        <>
          <h2 class="abschnitt">Hier hapert es noch</h2>
          <ul class="liste kompakt">
            {schwierig.map((g) => {
              const fach = idx.fach.get(g.fachId);
              const raum = fach && idx.raum.get(fach.raumId);
              return (
                <li key={g.id}>
                  <a class="zeile" href={`#/fach/${g.fachId}?geraet=${g.id}`}>
                    <span class="kuerzel">{raum?.kuerzel}</span>
                    <span class="zeile-text">
                      <strong>{g.name}</strong>
                      <small>
                        {lernstand.karten[g.id].falsch}× falsch · {fach?.name}
                      </small>
                    </span>
                    <Symbol name="weiter" />
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <h2 class="abschnitt">So funktioniert das Lernen</h2>
      <p class="klein">
        Jedes Gerät hat eine Lernstufe von 1 bis 5. Richtig beantwortet: eine Stufe höher – es kommt erst nach 1, 3, 7 bzw. 14 Tagen wieder dran. Falsch: zurück auf Stufe 1, es kommt gleich
        wieder. Ab Stufe 4 gilt ein Gerät als <strong>sicher</strong>.
      </p>

      <button class="knopf knopf-gefahr knopf-breit" onClick={zuruecksetzen}>
        Fortschritt zurücksetzen
      </button>
    </>
  );
}

function Legende() {
  const eintraege: Ampel[] = ['neu', 'rot', 'gelb', 'gruen'];
  return (
    <ul class="legende" aria-label="Legende">
      {eintraege.map((a) => (
        <li key={a}>
          <span class={'legende-punkt ampel-' + a} /> {AMPEL_TEXT[a]}
        </li>
      ))}
    </ul>
  );
}
