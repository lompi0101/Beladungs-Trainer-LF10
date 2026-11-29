import { useMemo, useState } from 'preact/hooks';
import { useApp } from '../kontext';
import { Kopf } from '../komponenten/Kopf';
import { FotoMitHotspots } from '../komponenten/FotoMitHotspots';
import { Rundenende } from '../komponenten/Rundenende';
import { Symbol } from '../komponenten/Symbole';
import { Zuordnung, type KartenStatus } from '../komponenten/Zuordnung';
import { vibriere } from '../komponenten/feedback';
import { bewerteZuordnung, erzeugeZuordnung, waehleFach, type Zuordnungsaufgabe, type Zuordnungsergebnis } from '../logik/quiz';

const AUFGABEN_PRO_RUNDE = 5;

export function QuizWas({ raumId }: { raumId?: string }) {
  const { fahrzeug, idx, lernstand, antworte, fotoUrl } = useApp();
  const filterRaum = raumId ? idx.raum.get(raumId) : undefined;
  const faecher = useMemo(() => (filterRaum ? idx.faecherJeRaum.get(filterRaum.id) ?? [] : fahrzeug.faecher), [filterRaum, idx, fahrzeug]);

  const neueAufgabe = (ausser?: string): Zuordnungsaufgabe | undefined => {
    const jetzt = Date.now();
    const fach = waehleFach(idx, faecher, lernstand, jetzt, Math.random, ausser);
    return fach && erzeugeZuordnung(fach, idx, fahrzeug.geraete, lernstand, jetzt, Math.random);
  };

  const [aufgabe, setAufgabe] = useState(() => neueAufgabe());
  const [nr, setNr] = useState(1);
  const [imFach, setImFach] = useState(() => new Set<string>());
  const [ergebnis, setErgebnis] = useState<Zuordnungsergebnis | undefined>();
  const [alle, setAlle] = useState<{ id: string; richtig: boolean }[]>([]);
  const [fertig, setFertig] = useState(false);

  const titel = filterRaum ? `Was liegt hier? (${filterRaum.kuerzel})` : 'Was liegt hier?';

  if (!aufgabe) {
    return (
      <>
        <Kopf zurueck="/" zurueckText="Start" titel={titel} />
        <p class="hinweis">Hier sind noch keine Fächer mit Geräten angelegt.</p>
      </>
    );
  }

  if (fertig) {
    return (
      <>
        <Kopf zurueck="/" zurueckText="Start" titel={titel} />
        <Rundenende
          richtig={alle.filter((e) => e.richtig).length}
          gesamt={alle.length}
          falsch={alle.filter((e) => !e.richtig).map((e) => e.id)}
          onNochmal={() => {
            setAlle([]);
            setNr(1);
            setFertig(false);
            setImFach(new Set());
            setErgebnis(undefined);
            setAufgabe(neueAufgabe(aufgabe.fach.id));
          }}
        />
      </>
    );
  }

  const raum = idx.raum.get(aufgabe.fach.raumId)!;
  const faecherImRaum = idx.faecherJeRaum.get(raum.id) ?? [];

  const pruefen = () => {
    const e = bewerteZuordnung(aufgabe, imFach);
    antworte(e.bewertungen);
    setAlle((a) => [...a, ...e.bewertungen]);
    setErgebnis(e);
    if (!e.allesRichtig) vibriere();
  };

  const weiter = () => {
    if (nr >= AUFGABEN_PRO_RUNDE) {
      setFertig(true);
    } else {
      setNr(nr + 1);
      setAufgabe(neueAufgabe(aufgabe.fach.id));
    }
    setImFach(new Set());
    setErgebnis(undefined);
    window.scrollTo(0, 0);
  };

  let status: Map<string, KartenStatus> | undefined;
  let zusatz: Map<string, string> | undefined;
  if (ergebnis) {
    status = new Map();
    zusatz = new Map();
    for (const id of ergebnis.richtigGewaehlt) status.set(id, 'richtig');
    for (const id of ergebnis.vergessen) {
      status.set(id, 'fehlt');
      zusatz.set(id, 'gehört auch hierher');
    }
    for (const id of ergebnis.falschGewaehlt) {
      status.set(id, 'falsch');
      const g = idx.geraet.get(id);
      const x = g && idx.fach.get(g.fachId);
      const r = x && idx.raum.get(x.raumId);
      if (x && r) zusatz.set(id, `liegt in ${r.kuerzel} – ${x.name}`);
    }
  }

  return (
    <>
      <Kopf zurueck="/" zurueckText="Beenden" titel={titel}>
        <div class="quiz-stand" aria-label={`Aufgabe ${nr} von ${AUFGABEN_PRO_RUNDE}`}>
          <span>
            Aufgabe {nr} / {AUFGABEN_PRO_RUNDE}
          </span>
          <div class="balken">
            <div style={{ width: `${((nr - 1) / AUFGABEN_PRO_RUNDE) * 100}%` }} />
          </div>
        </div>
      </Kopf>

      <section class="frage-karte">
        <small>Was liegt in {raum.kuerzel} im Fach …</small>
        <strong>{aufgabe.fach.name}?</strong>
      </section>

      <FotoMitHotspots
        foto={fotoUrl(raum.foto)}
        alt={`Geräteraum ${raum.kuerzel}, markiert: ${aufgabe.fach.name}`}
        hotspots={faecherImRaum.map((x) =>
          ergebnis
            ? { id: x.id, bereich: x.bereich, klasse: x.id === aufgabe.fach.id ? 'hs-markiert' : 'hs-blass' }
            : // vor dem Prüfen alle Fächer verdecken – sonst sieht man die Lösung auf dem Foto
              { id: x.id, bereich: x.bereich, klasse: x.id === aufgabe.fach.id ? 'hs-verdeckt-ziel' : 'hs-grau', label: x.id === aufgabe.fach.id ? '?' : undefined },
        )}
      />

      {!ergebnis && (
        <p class="anweisung">
          Wähle <strong>alle</strong> Geräte, die in diesem Fach liegen. Ziehen oder antippen.
        </p>
      )}

      {ergebnis && (
        <div class={'meldung ' + (ergebnis.allesRichtig ? 'meldung-richtig' : 'meldung-falsch')} role="alert">
          <Symbol name={ergebnis.allesRichtig ? 'haken' : 'kreuz'} />
          <span>
            {ergebnis.allesRichtig
              ? 'Alles richtig!'
              : `${ergebnis.richtigGewaehlt.length} von ${aufgabe.richtige.length} gefunden` +
                (ergebnis.falschGewaehlt.length ? `, ${ergebnis.falschGewaehlt.length} falsch zugeordnet` : '') +
                '.'}
          </span>
        </div>
      )}

      <Zuordnung
        karten={aufgabe.karten}
        imFach={imFach}
        setze={(id, rein) =>
          setImFach((alt) => {
            const neu = new Set(alt);
            if (rein) neu.add(id);
            else neu.delete(id);
            return neu;
          })
        }
        status={status}
        zusatz={zusatz}
        gesperrt={!!ergebnis}
      />

      {ergebnis ? (
        <button class="knopf knopf-haupt knopf-breit klebt-unten" onClick={weiter}>
          {nr >= AUFGABEN_PRO_RUNDE ? 'Ergebnis anzeigen' : 'Weiter'} <Symbol name="weiter" />
        </button>
      ) : (
        <button class="knopf knopf-haupt knopf-breit klebt-unten" onClick={pruefen} disabled={imFach.size === 0}>
          Prüfen
        </button>
      )}
    </>
  );
}
