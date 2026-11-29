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

/**
 * Ablauf: Erst ein Tor (Geräteraum) antippen – ohne Bewertung –, dann ein Fach im Raum.
 * Erst nach der Wahl des Fachs kommt "richtig" oder "falsch". Man kann vorher jederzeit ein
 * anderes Tor wählen.
 */
type Phase =
  | { art: 'raum'; hinweis?: string }
  | { art: 'fach'; raumId: string; hinweis?: string }
  | { art: 'ergebnis'; richtig: boolean; raumId: string; fachId: string };

export function QuizWo({ raumId }: { raumId?: string }) {
  const { fahrzeug, idx, lernstand, antworte, einstellungen, fotoUrl } = useApp();
  const filterRaum = raumId ? idx.raum.get(raumId) : undefined;
  const pool = useMemo(() => (filterRaum ? geraeteImRaum(idx, filterRaum.id) : fahrzeug.geraete), [filterRaum, idx, fahrzeug]);

  const neueRunde = () => waehleGeraete(pool, lernstand, Date.now(), einstellungen.rundenlaenge, Math.random);
  const [runde, setRunde] = useState<Geraet[]>(neueRunde);
  const [index, setIndex] = useState(0);
  const [wiederholt] = useState(() => new Set<string>());
  const startPhase = (): Phase => (filterRaum ? { art: 'fach', raumId: filterRaum.id } : { art: 'raum' });
  const [phase, setPhase] = useState<Phase>(startPhase);
  const [ergebnisse, setErgebnisse] = useState<{ id: string; richtig: boolean }[]>([]);
  const [ansichtId, setAnsichtId] = useState(fahrzeug.ansichten[0]?.id ?? '');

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
            setPhase(startPhase());
          }}
        />
      </>
    );
  }

  const geraet = runde[index];

  const waehleRaum = (id: string | undefined) => {
    if (phase.art !== 'raum') return;
    if (!id) return setPhase({ art: 'raum', hinweis: 'Tippe direkt auf ein Tor (die markierten Flächen).' });
    setPhase({ art: 'fach', raumId: id });
    window.scrollTo(0, 0);
  };

  const waehleFach = (id: string | undefined) => {
    if (phase.art !== 'fach') return;
    if (!id) return setPhase({ ...phase, hinweis: 'Tippe direkt auf ein Fach (die grauen Flächen).' });
    const richtig = bewerteWo(idx, geraet, phase.raumId, id) === 'richtig';
    antworte([{ id: geraet.id, richtig }]);
    setErgebnisse((e) => [...e, { id: geraet.id, richtig }]);
    if (!richtig) vibriere();
    setPhase({ art: 'ergebnis', richtig, raumId: phase.raumId, fachId: id });
  };

  const anderesTor = () => {
    if (phase.art !== 'fach') return;
    const r = idx.raum.get(phase.raumId);
    if (r) setAnsichtId(r.ansichtId);
    setPhase({ art: 'raum' });
  };

  const weiter = () => {
    if (phase.art === 'ergebnis' && !phase.richtig) setRunde(planeWiederholung(runde, index, wiederholt));
    setIndex(index + 1);
    setPhase(startPhase());
    window.scrollTo(0, 0);
  };

  // Räume/Fächer ohne eingezeichneten Bereich als Knöpfe anbieten
  const ohneBereichRaeume = (idx.raeumeJeAnsicht.get(ansichtId) ?? []).filter((r) => r.bereich.length < 3);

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
        {/* ohne Anzahl: manche Geräte liegen an mehreren Stellen in unterschiedlicher Anzahl */}
        <strong>{geraet.name}?</strong>
        {geraet.synonyme && geraet.synonyme.length > 0 && <small>auch: {geraet.synonyme.join(', ')}</small>}
      </section>

      {phase.art === 'raum' && (
        <>
          <p class="anweisung">
            <span class="schritt">1</span> Welches <strong>Tor</strong> öffnest du?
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

      {/* als Funktionsaufruf statt <Komponente>, damit das Foto beim Neuzeichnen nicht neu geladen wird */}
      {phase.art === 'fach' && FachWahl({ raumId: phase.raumId, hinweis: phase.hinweis, onFach: waehleFach, onZurueck: filterRaum ? undefined : anderesTor })}

      {phase.art === 'ergebnis' && Ergebnis({ geraet, phase })}

      {phase.art === 'ergebnis' && (
        <button class="knopf knopf-haupt knopf-breit klebt-unten" onClick={weiter} autoFocus>
          {index + 1 < runde.length || !phase.richtig ? 'Weiter' : 'Ergebnis anzeigen'} <Symbol name="weiter" />
        </button>
      )}
    </>
  );

  function FachWahl({ raumId: rid, hinweis, onFach, onZurueck }: { raumId: string; hinweis?: string; onFach: (id: string | undefined) => void; onZurueck?: () => void }) {
    const raum = idx.raum.get(rid)!;
    const faecher = idx.faecherJeRaum.get(rid) ?? [];
    const ohneBereich = faecher.filter((x) => x.bereich.length < 3);
    return (
      <>
        <p class="anweisung">
          <span class="schritt">2</span> Du hast <strong>{raum.kuerzel}</strong> geöffnet. In welchem <strong>Fach</strong> liegt es?
        </p>
        <FotoMitHotspots
          foto={fotoUrl(raum.foto)}
          alt={`Geräteraum ${raum.kuerzel}`}
          hotspots={faecher.map((x) => ({ id: x.id, bereich: x.bereich, klasse: 'hs-grau' }))}
          onTipp={onFach}
        />
        {hinweis && <p class="hinweis klein">{hinweis}</p>}
        {ohneBereich.length > 0 && (
          <div class="knopf-reihe">
            {ohneBereich.map((x) => (
              <button key={x.id} class="knopf" onClick={() => onFach(x.id)}>
                {x.name}
              </button>
            ))}
          </div>
        )}
        {onZurueck && (
          <button class="knopf knopf-breit" onClick={onZurueck}>
            <Symbol name="zurueck" /> Anderes Tor wählen
          </button>
        )}
      </>
    );
  }

  function Ergebnis({ geraet: g, phase: e }: { geraet: Geraet; phase: { richtig: boolean; raumId: string; fachId: string } }) {
    // Richtiger Standort: im gewählten Raum (falls das Gerät dort auch liegt), sonst sein eigener
    const ziel = standortImRaum(idx, g, e.raumId) ?? g;
    const zielFach = idx.fach.get(ziel.fachId)!;
    const zielRaum = idx.raum.get(zielFach.raumId)!;
    const gewRaum = idx.raum.get(e.raumId)!;
    const gewFach = idx.fach.get(e.fachId);
    const andererRaum = zielRaum.id !== gewRaum.id;
    const zielAnsicht = idx.ansicht.get(zielRaum.ansichtId);
    const faecher = idx.faecherJeRaum.get(zielRaum.id) ?? [];
    return (
      <>
        <div class={'meldung ' + (e.richtig ? 'meldung-richtig' : 'meldung-falsch')} role="alert">
          <Symbol name={e.richtig ? 'haken' : 'kreuz'} />
          <span>
            {e.richtig ? (
              <>
                Richtig! <strong>{g.name}</strong> liegt in{' '}
                <strong>
                  {zielRaum.kuerzel} – {zielFach.name}
                </strong>
                .
              </>
            ) : (
              <>
                Leider falsch. Du hast {gewRaum.kuerzel} – {gewFach?.name} gewählt. Richtig ist{' '}
                <strong>
                  {zielRaum.kuerzel} – {zielFach.name}
                </strong>
                {andererRaum && zielAnsicht && ` (${zielAnsicht.name})`}.
              </>
            )}
          </span>
        </div>
        {andererRaum && (
          <FahrzeugAnsicht
            ansichtId={zielRaum.ansichtId}
            onAnsicht={() => undefined}
            klasse={(r) => (r.id === zielRaum.id ? 'hs-richtig' : r.id === gewRaum.id ? 'hs-falsch' : 'hs-blass')}
          />
        )}
        <FotoMitHotspots
          foto={fotoUrl(zielRaum.foto)}
          alt={`Geräteraum ${zielRaum.kuerzel}, richtiges Fach markiert`}
          hotspots={faecher.map((x) => ({
            id: x.id,
            bereich: x.bereich,
            klasse: x.id === zielFach.id ? 'hs-richtig' : x.id === e.fachId ? 'hs-falsch' : 'hs-blass',
          }))}
        />
      </>
    );
  }
}
