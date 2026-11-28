import { useEffect, useRef, useState } from 'preact/hooks';
import type { Fahrzeug } from '../../daten/typen';
import { erzeugeIndex } from '../../daten/typen';
import { ladeVeroeffentlicht } from '../../daten/laden';
import { useApp } from '../../kontext';
import { Kopf } from '../../komponenten/Kopf';
import { ladeEntwurf, speichereEntwurf } from '../../speicher/entwurf';
import { ladeEinstellungen } from '../../speicher/lokal';
import { ladeEntwurfFotos } from '../../speicher/fotos';
import { EditorStart } from './EditorStart';
import { EditorAnsicht } from './EditorAnsicht';
import { EditorRaum } from './EditorRaum';
import { EditorFach } from './EditorFach';
import type { EditorProps } from './gemeinsam';

const FREIGABE = 'beladungstrainer.editor.freigabe';

/** Editor – erreichbar über #/editor oder 5× Tippen auf die Versionszeile in den Einstellungen. */
export function Editor({ teil, id }: { teil?: string; id?: string }) {
  const app = useApp();
  const pin = app.fahrzeug.editorPin ?? '';
  const [frei, setFrei] = useState(() => !pin || sessionStorage.getItem(FREIGABE) === '1');
  if (!frei) return <PinAbfrage pin={pin} onOk={() => (sessionStorage.setItem(FREIGABE, '1'), setFrei(true))} />;
  return <EditorInhalt teil={teil} id={id} />;
}

function PinAbfrage({ pin, onOk }: { pin: string; onOk: () => void }) {
  const [eingabe, setEingabe] = useState('');
  const [falsch, setFalsch] = useState(false);
  return (
    <>
      <Kopf zurueck="/" zurueckText="Zur App" titel="Editor" untertitel="Nur für die Pflege der Beladung." />
      <form
        class="karte pin-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (eingabe.trim() === pin) onOk();
          else setFalsch(true);
        }}
      >
        <label class="feld">
          <strong>PIN</strong>
          <input type="password" inputMode="numeric" autoComplete="off" value={eingabe} onInput={(e) => (setEingabe((e.target as HTMLInputElement).value), setFalsch(false))} autoFocus />
        </label>
        {falsch && <p class="fehlertext">Falsche PIN.</p>}
        <button class="knopf knopf-haupt knopf-breit" type="submit">
          Öffnen
        </button>
      </form>
    </>
  );
}

function EditorInhalt({ teil, id }: { teil?: string; id?: string }) {
  const app = useApp();
  const [f, setF] = useState<Fahrzeug | null>(null);
  const [status, setStatus] = useState<'gespeichert' | 'speichert' | 'fehler'>('gespeichert');
  const [fehler, setFehler] = useState<string>();
  const timer = useRef<number>();
  const ausstehend = useRef<Fahrzeug | null>(null);

  useEffect(() => {
    (async () => {
      try {
        await ladeEntwurfFotos();
        const entwurf = await ladeEntwurf();
        setF(entwurf ?? (app.istEntwurf ? await ladeVeroeffentlicht() : structuredClone(app.fahrzeug)));
      } catch (e) {
        setFehler(e instanceof Error ? e.message : String(e));
      }
    })();
    // Beim Verlassen: ausstehende Änderungen speichern und App-Daten aktualisieren
    return () => {
      clearTimeout(timer.current);
      const gespeichert = ausstehend.current ? speichereEntwurf(ausstehend.current) : Promise.resolve();
      // Einstellung frisch lesen – sie kann im Editor umgeschaltet worden sein
      if (ladeEinstellungen().entwurfVerwenden || app.istEntwurf) void gespeichert.then(() => app.neuLaden());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speichern = (neu: Fahrzeug) => {
    ausstehend.current = neu;
    setStatus('speichert');
    clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      try {
        await speichereEntwurf(neu);
        ausstehend.current = null;
        setStatus('gespeichert');
      } catch {
        setStatus('fehler');
      }
    }, 400);
  };

  if (fehler) return <p class="fehlertext">Editor konnte nicht geladen werden: {fehler}</p>;
  if (!f) return <p role="status">Editor wird geladen …</p>;

  const props: EditorProps = {
    f,
    idx: erzeugeIndex(f),
    /** Änderung: Kopie wird an die Funktion übergeben und darf direkt verändert werden */
    aendere: (fn) => {
      setF((alt) => {
        if (!alt) return alt;
        const kopie = structuredClone(alt);
        fn(kopie);
        speichern(kopie);
        return kopie;
      });
    },
    ersetze: (neu) => {
      setF(neu);
      speichern(neu);
    },
  };

  let inhalt;
  if (teil === 'ansicht' && id) inhalt = <EditorAnsicht {...props} id={id} />;
  else if (teil === 'raum' && id) inhalt = <EditorRaum {...props} id={id} />;
  else if (teil === 'fach' && id) inhalt = <EditorFach {...props} id={id} />;
  else inhalt = <EditorStart {...props} />;

  return (
    <div class="editor">
      <div class={'speicherstatus speicherstatus-' + status} role="status">
        {status === 'gespeichert' ? '✓ Entwurf gespeichert (nur auf diesem Gerät)' : status === 'speichert' ? 'Speichert …' : '⚠ Speichern fehlgeschlagen'}
      </div>
      {inhalt}
    </div>
  );
}
