import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { erzeugeIndex, type Fahrzeug } from './daten/typen';
import { ladeVeroeffentlicht } from './daten/laden';
import { bewerte, leererLernstand, type Lernstand } from './logik/leitner';
import { Kontext, type AppKontext } from './kontext';
import { useRoute } from './router';
import { dauerhaftSpeichernAnfragen, ladeEinstellungen, ladeLernstand, loescheLernstand, speichereEinstellungen, speichereLernstand, type Einstellungen } from './speicher/lokal';
import { ladeEntwurf } from './speicher/entwurf';
import { fotoUrlFuer, ladeEntwurfFotos } from './speicher/fotos';
import { Navigation } from './komponenten/Navigation';
import { Start } from './seiten/Start';
import { Entdecken } from './seiten/Entdecken';
import { RaumSeite } from './seiten/RaumSeite';
import { FachSeite } from './seiten/FachSeite';
import { Suche } from './seiten/Suche';
import { QuizWo } from './seiten/QuizWo';
import { QuizWas } from './seiten/QuizWas';
import { FortschrittSeite } from './seiten/FortschrittSeite';
import { EinstellungenSeite } from './seiten/EinstellungenSeite';
import { Editor } from './seiten/editor/Editor';

type Ladezustand = { art: 'laedt' } | { art: 'fehler'; meldung: string } | { art: 'ok'; fahrzeug: Fahrzeug; istEntwurf: boolean };

export function App() {
  const route = useRoute();
  const [zustand, setZustand] = useState<Ladezustand>({ art: 'laedt' });
  const [lernstand, setLernstand] = useState<Lernstand>(ladeLernstand);
  const [einstellungen, setEinst] = useState<Einstellungen>(ladeEinstellungen);

  const laden = useCallback(async () => {
    try {
      if (ladeEinstellungen().entwurfVerwenden) {
        const entwurf = await ladeEntwurf();
        if (entwurf) {
          await ladeEntwurfFotos();
          setZustand({ art: 'ok', fahrzeug: entwurf, istEntwurf: true });
          return;
        }
      }
      setZustand({ art: 'ok', fahrzeug: await ladeVeroeffentlicht(), istEntwurf: false });
    } catch (e) {
      setZustand({ art: 'fehler', meldung: e instanceof Error ? e.message : String(e) });
    }
  }, []);

  useEffect(() => {
    void laden();
    dauerhaftSpeichernAnfragen();
  }, [laden]);

  useEffect(() => {
    document.documentElement.classList.toggle('grosse-schrift', einstellungen.grosseSchrift);
  }, [einstellungen.grosseSchrift]);

  // Bei jedem Seitenwechsel nach oben scrollen
  const pfad = route.teile.join('/');
  useEffect(() => window.scrollTo(0, 0), [pfad]);

  const idx = useMemo(() => (zustand.art === 'ok' ? erzeugeIndex(zustand.fahrzeug) : null), [zustand]);

  const kontext = useMemo<AppKontext | null>(() => {
    if (zustand.art !== 'ok' || !idx) return null;
    return {
      fahrzeug: zustand.fahrzeug,
      idx,
      istEntwurf: zustand.istEntwurf,
      lernstand,
      antworte: (bewertungen) =>
        setLernstand((alt) => {
          const jetzt = Date.now();
          const neu = bewertungen.reduce((ls, b) => bewerte(ls, b.id, b.richtig, jetzt), alt);
          speichereLernstand(neu);
          return neu;
        }),
      setzeLernstandZurueck: () => {
        loescheLernstand();
        setLernstand(leererLernstand());
      },
      einstellungen,
      setzeEinstellungen: (e) => {
        const neu = { ...ladeEinstellungen(), ...e };
        speichereEinstellungen(neu);
        setEinst(neu);
      },
      fotoUrl: (name) => fotoUrlFuer(name, zustand.istEntwurf),
      neuLaden: laden,
    };
  }, [zustand, idx, lernstand, einstellungen, laden]);

  if (zustand.art === 'laedt') {
    return (
      <div class="mitte-voll" role="status">
        <div class="lade-kreis" aria-hidden="true" />
        <p>Beladung wird geladen …</p>
      </div>
    );
  }
  if (zustand.art === 'fehler' || !kontext) {
    return (
      <div class="mitte-voll">
        <h1>Das hat nicht geklappt</h1>
        <p>{zustand.art === 'fehler' ? zustand.meldung : ''}</p>
        <button class="knopf knopf-haupt" onClick={() => location.reload()}>
          Erneut versuchen
        </button>
      </div>
    );
  }

  const [seite, a, b] = route.teile;
  let inhalt;
  switch (seite) {
    case undefined:
      inhalt = <Start />;
      break;
    case 'entdecken':
      inhalt = <Entdecken ansichtId={a} />;
      break;
    case 'raum':
      inhalt = <RaumSeite raumId={a} />;
      break;
    case 'fach':
      inhalt = <FachSeite fachId={a} geraetId={route.query.get('geraet') ?? undefined} />;
      break;
    case 'suche':
      inhalt = <Suche />;
      break;
    case 'quiz':
      inhalt = a === 'was' ? <QuizWas raumId={route.query.get('raum') ?? undefined} /> : <QuizWo raumId={route.query.get('raum') ?? undefined} />;
      break;
    case 'fortschritt':
      inhalt = <FortschrittSeite />;
      break;
    case 'einstellungen':
      inhalt = <EinstellungenSeite />;
      break;
    case 'editor':
      inhalt = <Editor teil={a} id={b} />;
      break;
    default:
      inhalt = <Start />;
  }

  const imEditor = seite === 'editor';
  return (
    <Kontext.Provider value={kontext}>
      {kontext.istEntwurf && !imEditor && (
        <div class="entwurf-hinweis">
          Entwurf aus dem Editor (nur auf diesem Gerät) · <a href="#/einstellungen">ändern</a>
        </div>
      )}
      <main class={imEditor ? 'inhalt inhalt-breit' : 'inhalt'}>{inhalt}</main>
      {!imEditor && <Navigation aktiv={seite ?? ''} />}
    </Kontext.Provider>
  );
}
