import { useMemo, useState } from 'preact/hooks';
import type { Geraet } from '../daten/typen';
import { useApp } from '../kontext';
import { Kopf } from '../komponenten/Kopf';
import { FahrzeugAnsicht } from '../komponenten/FahrzeugAnsicht';
import { FotoMitHotspots } from '../komponenten/FotoMitHotspots';
import { Rundenende } from '../komponenten/Rundenende';
import { Symbol } from '../komponenten/Symbole';
import { bewerteWo, planeWiederholung, standortImRaum, waehleGeraete } from '../logik/quiz';
import { geraeteImRaum } from '../logik/fortschritt';
import { vibriere } from '../komponenten/feedback';

type Phase =
  | { art: 'raum'; hinweis?: string }
  | { art: 'raumFalsch'; gewaehlt: string }
  | { art: 'fach'; hinweis?: string }
  | { art: 'ergebnis'; richtig: boolean; gewaehltesFach?: string };

export function QuizWo({ raumId }: { raumId?: string }) {
  const { fahrzeug, idx, lernstand, antworte, einstellungen, fotoUrl } = useApp();
  const filterRaum = raumId ? idx.raum.get(raumId) : undefined;
  const pool = useMemo(() => (filterRaum ? geraeteImRaum(idx, filterRaum.id) : fahrzeug.geraete), [filterRaum, idx, fahrzeug]);

  const neueRunde = () => waehleGeraete(pool, lernstand, Date.now(), einstellungen.rundenlaenge, Math.random);
  const [runde, setRunde] = useState<Geraet[]>(neueRunde);
  const [index, setIndex] = useState(0);
  const [wiederholt] = useState(() => new Set<string>());
  const startPhase = (): Phase => (filterRaum ? { art: 'fach' } : { art: 'raum' });
  const [phase, setPhase] = useState<Phase>(startPhase);
  const [fehlerInFrage, setFehlerInFrage] = useState(false);
  const [ergebnisse, setErgebnisse] = useState<{ id: string; richtig: boolean }[]>([]);
  const [ansichtId, setAnsichtId] = useState(fahrzeug.ansichten[0]?.id ?? '');
  const [raumWahl, setRaumWahl] = useState<string | undefined>();

  const titel = filterRaum ? `Wo liegt …? (${filterRaum.kuerzel})` : 'Wo liegt …?';
  if (pool.length === 0) {
    return (
      <>
        <Kopf zurueck="/" zurueckText="Start" titel={titel} />
        <p class="hinweis">Hier sind noch keine Geräte eingetragen.</p>
      </>
    );
  }

  if (index >= runde.length) {
    return (
      <>
        <Kopf zurueck="/" zurueckText="Start" titel={titel} />
        <Rundenende
          richtig={ergebnisse.filter((e) => e.richtig).length}
          gesamt={ergebnisse.length}
          falsch={ergebnisse.filter((e) => !e.richtig).map((e) => e.id)}
          onNochmal={() => {
            setRunde(neueRunde());
            setIndex(0);
            wiederholt.clear();
            setErgebnisse([]);
            setFehlerInFrage(false);
            setPhase(startPhase());
          }}
        />
      </>
    );
  }

  const geraet = runde[index];
  // Liegt das Gerät mehrfach im Fahrzeug, gilt der Standort im gewählten Raum
  const ziel = (raumWahl && standortImRaum(idx, geraet, raumWahl)) || geraet;
  const fach = idx.fach.get(ziel.fachId)!;
  const raum = idx.raum.get(fach.raumId)!;
  const faecher = idx.faecherJeRaum.get(raum.id) ?? [];

  const abschliessen = (richtig: boolean, gewaehltesFach?: string) => {
    antworte([{ id: geraet.id, richtig }]);
    setErgebnisse((e) => [...e, { id: geraet.id, richtig }]);
    if (!richtig) vibriere();
    setPhase({ art: 'ergebnis', richtig, gewaehltesFach });
  };

  const waehleRaum = (id: string | undefined) => {
    if (phase.art !== 'raum') return;
    if (!id) return setPhase({ art: 'raum', hinweis: 'Tippe direkt auf einen Geräteraum (die markierten Flächen).' });
    if (bewerteWo(idx, geraet, id) === 'richtig') {
      setRaumWahl(id);
      setPhase({ art: 'fach' });
    }
    else {
      setFehlerInFrage(true);
      vibriere();
      setAnsichtId(raum.ansichtId);
      setPhase({ art: 'raumFalsch', gewaehlt: id });
    }
  };

  const waehleFach = (id: string | undefined) => {
    if (phase.art !== 'fach') return;
    if (!id) return setPhase({ art: 'fach', hinweis: 'Tippe direkt auf ein Fach (die markierten Flächen).' });
    const ok = bewerteWo(idx, geraet, raum.id, id) === 'richtig' && !fehlerInFrage;
    abschliessen(ok, id);
  };

  const weiter = () => {
    let neueRunde = runde;
    if (phase.art === 'ergebnis' && !phase.richtig) {
      neueRunde = planeWiederholung(runde, index, wiederholt);
      setRunde(neueRunde);
    }
    setIndex(index + 1);
    setFehlerInFrage(false);
    setRaumWahl(undefined);
    setPhase(startPhase());
    window.scrollTo(0, 0);
  };

  // Räume/Fächer ohne eingezeichneten Bereich als Knöpfe anbieten
  const ohneBereichRaeume = (idx.raeumeJeAnsicht.get(ansichtId) ?? []).filter((r) => r.bereich.length < 3);
  const ohneBereichFaecher = faecher.filter((x) => x.bereich.length < 3);

  return (
    <>
      <Kopf zurueck="/" zurueckText="Beenden" titel={titel}>
        <div class="quiz-stand" aria-label={`Frage ${index + 1} von ${runde.length}`}>
          <span>
            Frage {index + 1} / {runde.length}
          </span>
          <div class="balken">
            <div style={{ width: `${(index / runde.length) * 100}%` }} />
          </div>
        </div>
      </Kopf>

      <section class="frage-karte" aria-live="polite">
        <small>Wo liegt …</small>
        <strong>
          {geraet.anzahl > 1 && `${geraet.anzahl}× `}
          {geraet.name}?
        </strong>
        {geraet.synonyme && geraet.synonyme.length > 0 && <small>auch: {geraet.synonyme.join(', ')}</small>}
      </section>

      {phase.art === 'raum' && (
        <>
          <p class="anweisung">
            <span class="schritt">1</span> Tippe auf den richtigen <strong>Geräteraum</strong>.
          </p>
          <FahrzeugAnsicht ansichtId={ansichtId} onAnsicht={setAnsichtId} onRaum={(r) => waehleRaum(r?.id)} hinweis={phase.hinweis} />
          {ohneBereichRaeume.length > 0 && (
            <div class="knopf-reihe">
              {ohneBereichRaeume.map((r) => (
                <button key={r.id} class="knopf" onClick={() => waehleRaum(r.id)}>
                  {r.kuerzel}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {phase.art === 'raumFalsch' && (
        <>
          <div class="meldung meldung-falsch" role="alert">
            <Symbol name="kreuz" />
            <span>
              Leider falsch. Richtig ist <strong>{raum.kuerzel} – {raum.name}</strong>
              {idx.ansicht.get(raum.ansichtId) && ` (${idx.ansicht.get(raum.ansichtId)!.name})`}.
            </span>
          </div>
          <FahrzeugAnsicht
            ansichtId={ansichtId}
            onAnsicht={setAnsichtId}
            klasse={(r) => (r.id === raum.id ? 'hs-richtig' : r.id === phase.gewaehlt ? 'hs-falsch' : 'hs-blass')}
          />
          <button class="knopf knopf-haupt knopf-breit" onClick={() => abschliessen(false)}>
            Richtiges Fach zeigen <Symbol name="weiter" />
          </button>
        </>
      )}

      {phase.art === 'fach' && (
        <>
          <p class="anweisung">
            <span class="schritt">2</span> Richtig, <strong>{raum.kuerzel}</strong>! Und in welchem <strong>Fach</strong>?
          </p>
          <FotoMitHotspots foto={fotoUrl(raum.foto)} alt={`Geräteraum ${raum.kuerzel}`} hotspots={faecher.map((x) => ({ id: x.id, bereich: x.bereich }))} onTipp={waehleFach} />
          {phase.hinweis && <p class="hinweis klein">{phase.hinweis}</p>}
          {ohneBereichFaecher.length > 0 && (
            <div class="knopf-reihe">
              {ohneBereichFaecher.map((x) => (
                <button key={x.id} class="knopf" onClick={() => waehleFach(x.id)}>
                  {x.name}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {phase.art === 'ergebnis' && (
        <>
          <div class={'meldung ' + (phase.richtig ? 'meldung-richtig' : 'meldung-falsch')} role="alert">
            <Symbol name={phase.richtig ? 'haken' : 'kreuz'} />
            <span>
              {phase.richtig ? 'Richtig! ' : phase.gewaehltesFach ? 'Leider falsches Fach. ' : 'So wäre es richtig: '}
              <strong>
                {geraet.name}
              </strong>{' '}
              liegt in <strong>{raum.kuerzel} – {fach.name}</strong>.
            </span>
          </div>
          <FotoMitHotspots
            foto={fotoUrl(raum.foto)}
            alt={`Geräteraum ${raum.kuerzel}, richtiges Fach markiert`}
            hotspots={faecher.map((x) => ({
              id: x.id,
              bereich: x.bereich,
              klasse: x.id === fach.id ? 'hs-richtig' : x.id === phase.gewaehltesFach ? 'hs-falsch' : 'hs-blass',
            }))}
          />
          <button class="knopf knopf-haupt knopf-breit klebt-unten" onClick={weiter} autoFocus>
            {index + 1 < runde.length || !phase.richtig ? 'Weiter' : 'Ergebnis anzeigen'} <Symbol name="weiter" />
          </button>
        </>
      )}
    </>
  );
}
