import { useRef, useState } from 'preact/hooks';
import type { Geraet } from '../daten/typen';
import { Symbol } from './Symbole';

export type KartenStatus = 'richtig' | 'falsch' | 'fehlt';

interface Props {
  karten: Geraet[];
  imFach: Set<string>;
  setze: (id: string, imFach: boolean) => void;
  /** nach dem Prüfen: Status je Karte */
  status?: Map<string, KartenStatus>;
  /** nach dem Prüfen: Zusatztext je Karte (z. B. "liegt in G5") */
  zusatz?: Map<string, string>;
  gesperrt?: boolean;
}

type Zone = 'fach' | 'auswahl';

interface Ziehen {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  breite: number;
  aktiv: boolean;
  x: number;
  y: number;
  ueber?: Zone;
}

/**
 * Zuordnen per Drag & Drop ODER Antippen.
 * Eigene Umsetzung mit Pointer Events, weil HTML5-Drag&Drop auf iPhones mit dem Finger nicht funktioniert.
 */
export function Zuordnung({ karten, imFach, setze, status, zusatz, gesperrt }: Props) {
  const [ziehen, setZiehen] = useState<Ziehen | null>(null);
  const klickIgnorieren = useRef(false);

  const zoneUnter = (x: number, y: number): Zone | undefined => {
    const el = document.elementFromPoint(x, y)?.closest('[data-zone]');
    return (el?.getAttribute('data-zone') as Zone | null) ?? undefined;
  };

  const runter = (e: PointerEvent, id: string) => {
    if (gesperrt || e.button > 0) return;
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    el.setPointerCapture(e.pointerId);
    setZiehen({ id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, breite: r.width, aktiv: false, x: e.clientX, y: e.clientY });
  };

  const bewegen = (e: PointerEvent) => {
    if (!ziehen || e.pointerId !== ziehen.pointerId) return;
    const aktiv = ziehen.aktiv || Math.hypot(e.clientX - ziehen.startX, e.clientY - ziehen.startY) > 8;
    setZiehen({ ...ziehen, aktiv, x: e.clientX, y: e.clientY, ueber: aktiv ? zoneUnter(e.clientX, e.clientY) : undefined });
  };

  const hoch = (e: PointerEvent) => {
    if (!ziehen || e.pointerId !== ziehen.pointerId) return;
    if (ziehen.aktiv) {
      klickIgnorieren.current = true;
      const zone = zoneUnter(e.clientX, e.clientY);
      if (zone) setze(ziehen.id, zone === 'fach');
    }
    setZiehen(null);
  };

  const klick = (id: string) => {
    if (klickIgnorieren.current) {
      klickIgnorieren.current = false;
      return;
    }
    if (!gesperrt) setze(id, !imFach.has(id));
  };

  const karte = (g: Geraet) => {
    const st = status?.get(g.id);
    const wirdGezogen = ziehen?.aktiv && ziehen.id === g.id;
    return (
      <li key={g.id}>
        <button
          type="button"
          class={`chip ${st ? 'chip-' + st : ''} ${wirdGezogen ? 'chip-platzhalter' : ''}`}
          aria-pressed={imFach.has(g.id)}
          disabled={gesperrt && !st}
          onPointerDown={(e) => runter(e, g.id)}
          onPointerMove={bewegen}
          onPointerUp={hoch}
          onPointerCancel={() => setZiehen(null)}
          onClick={() => klick(g.id)}
        >
          {st === 'richtig' && <Symbol name="haken" groesse={20} />}
          {st === 'falsch' && <Symbol name="kreuz" groesse={20} />}
          {st === 'fehlt' && <Symbol name="frage" groesse={20} />}
          <span>
            {g.name}
            {zusatz?.get(g.id) && <small>{zusatz.get(g.id)}</small>}
          </span>
        </button>
      </li>
    );
  };

  const inFach = karten.filter((g) => imFach.has(g.id));
  const inAuswahl = karten.filter((g) => !imFach.has(g.id));
  const gezogen = ziehen?.aktiv ? karten.find((g) => g.id === ziehen.id) : undefined;

  return (
    <div class="zuordnung">
      <section class={'zone zone-fach' + (ziehen?.ueber === 'fach' ? ' zone-ueber' : '')} data-zone="fach" aria-label="Liegt in diesem Fach">
        <h3>Liegt in diesem Fach:</h3>
        {inFach.length === 0 ? <p class="zone-leer">Geräte hierher ziehen – oder einfach antippen.</p> : <ul class="chips">{inFach.map(karte)}</ul>}
      </section>
      <section class={'zone zone-auswahl' + (ziehen?.ueber === 'auswahl' ? ' zone-ueber' : '')} data-zone="auswahl" aria-label="Auswahl">
        <h3>{status ? 'Nicht ausgewählt:' : 'Auswahl:'}</h3>
        {inAuswahl.length === 0 ? <p class="zone-leer">Alle Geräte zugeordnet.</p> : <ul class="chips">{inAuswahl.map(karte)}</ul>}
      </section>
      {gezogen && ziehen && (
        <div class="chip chip-geist" style={{ left: `${ziehen.x - ziehen.dx}px`, top: `${ziehen.y - ziehen.dy}px`, width: `${ziehen.breite}px` }} aria-hidden="true">
          <span>{gezogen.name}</span>
        </div>
      )}
    </div>
  );
}
