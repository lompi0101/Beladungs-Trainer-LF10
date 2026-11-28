import { useApp } from '../kontext';
import { Fortschrittsring } from '../komponenten/Fortschrittsring';
import { Symbol } from '../komponenten/Symbole';
import { heuteZuUeben, statistik } from '../logik/fortschritt';
import { serie } from '../logik/leitner';

export function Start() {
  const { fahrzeug, lernstand } = useApp();
  const jetzt = Date.now();
  const s = statistik(fahrzeug.geraete, lernstand);
  const heute = heuteZuUeben(fahrzeug.geraete, lernstand, jetzt);
  const serieInfo = serie(lernstand.lerntage, jetzt);
  const nieGeuebt = s.geuebt === 0;

  return (
    <>
      <header class="start-kopf">
        <div>
          {fahrzeug.organisation && <p class="organisation">{fahrzeug.organisation}</p>}
          <h1>{fahrzeug.name}</h1>
          <p class="untertitel">Beladungs-Trainer</p>
        </div>
        <a class="symbol-knopf" href="#/einstellungen" aria-label="Einstellungen">
          <Symbol name="einstellungen" groesse={28} />
        </a>
      </header>

      <section class="karte start-status" aria-label="Dein Stand">
        <Fortschrittsring prozent={s.prozent} beschriftung="sicher" />
        <div>
          <p>
            <strong>{s.sicher}</strong> von {s.gesamt} Geräten sicher
          </p>
          <p class={serieInfo.tage > 0 ? 'serie' : 'serie serie-aus'}>
            <Symbol name="flamme" /> {serieInfo.tage} {serieInfo.tage === 1 ? 'Tag' : 'Tage'} in Folge
          </p>
          {!serieInfo.heuteGelernt && serieInfo.tage > 0 && <p class="klein">Heute noch üben, damit die Serie weiterläuft!</p>}
          {heute.faellig > 0 && (
            <p class="klein">
              <strong>{heute.faellig}</strong> {heute.faellig === 1 ? 'Gerät ist' : 'Geräte sind'} heute zur Wiederholung dran.
            </p>
          )}
        </div>
      </section>

      {nieGeuebt && (
        <div class="meldung meldung-info">
          <span>
            <strong>Neu hier?</strong> Schau dir zuerst das Fahrzeug an, dann starte das Quiz. Die App merkt sich, was du schon kannst.
          </span>
        </div>
      )}

      <nav class="kacheln" aria-label="Was möchtest du tun?">
        <a class="kachel kachel-haupt" href="#/quiz/wo">
          <Symbol name="ziel" groesse={40} />
          <span>
            <strong>Quiz: Wo liegt …?</strong>
            <small>Gerät wird genannt – du zeigst Raum und Fach</small>
          </span>
        </a>
        <a class="kachel kachel-haupt" href="#/quiz/was">
          <Symbol name="fach" groesse={40} />
          <span>
            <strong>Quiz: Was liegt hier?</strong>
            <small>Fach wird gezeigt – du ordnest die Geräte zu</small>
          </span>
        </a>
        <a class="kachel" href="#/entdecken">
          <Symbol name="entdecken" groesse={40} />
          <span>
            <strong>Fahrzeug entdecken</strong>
            <small>In Ruhe alle Räume und Fächer ansehen</small>
          </span>
        </a>
        <a class="kachel" href="#/suche">
          <Symbol name="suche" groesse={40} />
          <span>
            <strong>Wo ist …?</strong>
            <small>Gerät suchen und Fach anzeigen</small>
          </span>
        </a>
      </nav>
    </>
  );
}
