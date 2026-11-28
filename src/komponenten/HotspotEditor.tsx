import { useRef, useState } from 'preact/hooks';
import type { Bereich, Punkt } from '../daten/typen';
import { begrenze, mittelpunkt, punktImPolygon, rechteck, runde, trefferTest, verschiebe } from '../daten/geometrie';

export interface EditorBereich {
  id: string;
  label: string;
  bereich: Bereich;
}

interface Props {
  foto?: string;
  alt: string;
  bereiche: EditorBereich[];
  aktivId?: string;
  onAktiv: (id: string) => void;
  onChange: (id: string, bereich: Bereich) => void;
}

type Modus = 'normal' | 'rechteck' | 'vieleck';

type Aktion =
  | { art: 'rechteck'; start: Punkt }
  | { art: 'punkt'; index: number }
  | { art: 'verschieben'; start: Punkt; ursprung: Bereich };

const pkt = (b: Bereich) => b.map(([x, y]) => `${x * 100},${y * 100}`).join(' ');

/**
 * Bereiche auf einem Foto einzeichnen und bearbeiten – mit Finger oder Maus.
 *  - Rechteck: auf das Foto tippen und ziehen
 *  - Vieleck: Punkt für Punkt antippen, dann "Fertig"
 *  - Eckpunkte ziehen = Form ändern; kleine Punkte auf den Kanten ziehen = neuer Eckpunkt
 *  - In den Bereich tippen und ziehen = ganzen Bereich verschieben
 */
export function HotspotEditor({ foto, alt, bereiche, aktivId, onAktiv, onChange }: Props) {
  const flaeche = useRef<HTMLDivElement>(null);
  const [modus, setModus] = useState<Modus>('normal');
  const [aktion, setAktion] = useState<Aktion | null>(null);
  const [vorschau, setVorschau] = useState<Bereich | null>(null);
  const [vieleck, setVieleck] = useState<Bereich>([]);
  const [gewaehlterPunkt, setGewaehlterPunkt] = useState<number | null>(null);
  const [verhaeltnis, setVerhaeltnis] = useState(4 / 3);
  const [fotoFehlt, setFotoFehlt] = useState(false);

  const aktiv = bereiche.find((b) => b.id === aktivId);
  const aktuell = vorschau ?? aktiv?.bereich ?? [];
  // "leer" bezieht sich auf den gespeicherten Bereich – nicht auf die Vorschau beim Ziehen,
  // sonst wechselt mitten im Aufziehen der Modus (und der Hilfetext springt).
  const leer = (aktiv?.bereich.length ?? 0) < 3;
  const effektiverModus: Modus = modus === 'normal' && aktiv && leer ? 'rechteck' : modus;
  const zeigeGriffe = effektiverModus === 'normal' && aktuell.length >= 3 && aktion?.art !== 'rechteck';

  const position = (e: PointerEvent): Punkt => {
    const r = flaeche.current!.getBoundingClientRect();
    return [runde(begrenze((e.clientX - r.left) / r.width)), runde(begrenze((e.clientY - r.top) / r.height))];
  };

  const runter = (e: PointerEvent) => {
    if (!aktiv && effektiverModus === 'normal') {
      const p = position(e);
      const t = trefferTest(p, bereiche, 0.01);
      if (t) onAktiv(t.id);
      return;
    }
    if (!aktiv) return;
    const p = position(e);
    const ziel = e.target as HTMLElement;
    flaeche.current!.setPointerCapture(e.pointerId);

    if (ziel.dataset.punkt !== undefined) {
      const i = Number(ziel.dataset.punkt);
      setGewaehlterPunkt(i);
      setAktion({ art: 'punkt', index: i });
      setVorschau(aktuell);
      return;
    }
    if (ziel.dataset.mitte !== undefined) {
      const i = Number(ziel.dataset.mitte) + 1;
      const neu = [...aktuell];
      neu.splice(i, 0, p);
      setGewaehlterPunkt(i);
      setAktion({ art: 'punkt', index: i });
      setVorschau(neu);
      return;
    }
    if (effektiverModus === 'vieleck') {
      setVieleck((v) => [...v, p]);
      return;
    }
    if (effektiverModus === 'rechteck') {
      setAktion({ art: 'rechteck', start: p });
      setVorschau(rechteck(p, p));
      return;
    }
    if (aktuell.length >= 3 && punktImPolygon(p, aktuell)) {
      setAktion({ art: 'verschieben', start: p, ursprung: aktuell });
      setVorschau(aktuell);
      return;
    }
    // Anderen Bereich antippen → diesen auswählen
    const t = trefferTest(p, bereiche, 0.01);
    if (t && t.id !== aktiv.id) {
      setGewaehlterPunkt(null);
      onAktiv(t.id);
    }
  };

  const bewegen = (e: PointerEvent) => {
    if (!aktion) return;
    const p = position(e);
    if (aktion.art === 'rechteck') setVorschau(rechteck(aktion.start, p));
    else if (aktion.art === 'punkt') setVorschau((v) => (v ? v.map((q, i) => (i === aktion.index ? p : q)) : v));
    else setVorschau(verschiebe(aktion.ursprung, p[0] - aktion.start[0], p[1] - aktion.start[1]));
  };

  const hoch = () => {
    if (!aktion || !aktiv) return;
    if (vorschau) {
      const xs = vorschau.map((p) => p[0]);
      const ys = vorschau.map((p) => p[1]);
      const zuKlein = aktion.art === 'rechteck' && (Math.max(...xs) - Math.min(...xs) < 0.02 || Math.max(...ys) - Math.min(...ys) < 0.02);
      if (!zuKlein) onChange(aktiv.id, vorschau);
    }
    if (aktion.art === 'rechteck') setModus('normal');
    setAktion(null);
    setVorschau(null);
  };

  const vieleckFertig = () => {
    if (aktiv && vieleck.length >= 3) onChange(aktiv.id, vieleck);
    setVieleck([]);
    setModus('normal');
  };

  const punktLoeschen = () => {
    if (!aktiv || gewaehlterPunkt === null || aktuell.length <= 3) return;
    onChange(
      aktiv.id,
      aktuell.filter((_, i) => i !== gewaehlterPunkt),
    );
    setGewaehlterPunkt(null);
  };

  return (
    <div class="hs-editor">
      <div class="werkzeuge">
        {modus === 'vieleck' ? (
          <>
            <span class="klein">Punkte antippen ({vieleck.length})</span>
            <button class="knopf klein-knopf" disabled={vieleck.length === 0} onClick={() => setVieleck((v) => v.slice(0, -1))}>
              Letzten Punkt weg
            </button>
            <button class="knopf klein-knopf knopf-haupt" disabled={vieleck.length < 3} onClick={vieleckFertig}>
              Fertig
            </button>
            <button
              class="knopf klein-knopf"
              onClick={() => {
                setVieleck([]);
                setModus('normal');
              }}
            >
              Abbrechen
            </button>
          </>
        ) : (
          <>
            <button class={'knopf klein-knopf' + (effektiverModus === 'rechteck' ? ' knopf-haupt' : '')} disabled={!aktiv} onClick={() => setModus(modus === 'rechteck' ? 'normal' : 'rechteck')}>
              ▭ Rechteck neu
            </button>
            <button class="knopf klein-knopf" disabled={!aktiv} onClick={() => setModus('vieleck')}>
              ⬠ Vieleck neu
            </button>
            <button class="knopf klein-knopf" disabled={!aktiv || gewaehlterPunkt === null || aktuell.length <= 3} onClick={punktLoeschen}>
              Punkt löschen
            </button>
            <button
              class="knopf klein-knopf knopf-gefahr"
              disabled={!aktiv || leer}
              onClick={() => {
                if (aktiv && confirm(`Bereich von „${aktiv.label}“ löschen?`)) onChange(aktiv.id, []);
              }}
            >
              Bereich löschen
            </button>
          </>
        )}
      </div>
      <p class="klein hinweis-editor">
        {!aktiv
          ? 'Wähle unten aus, welchen Bereich du bearbeiten willst – oder tippe einen vorhandenen Bereich an.'
          : effektiverModus === 'rechteck'
            ? `„${aktiv.label}“: Auf das Foto tippen und ein Rechteck aufziehen.`
            : effektiverModus === 'vieleck'
              ? `„${aktiv.label}“: Eckpunkte nacheinander antippen, dann „Fertig“.`
              : `„${aktiv.label}“: Eckpunkte ziehen, kleine Kantenpunkte ziehen für neue Ecken, Fläche ziehen zum Verschieben.`}
      </p>

      <div class="foto-box editor-flaeche" style={{ aspectRatio: String(verhaeltnis) }}>
        {foto && !fotoFehlt ? (
          <img
            src={foto}
            alt={alt}
            draggable={false}
            onLoad={(e) => {
              const i = e.currentTarget as HTMLImageElement;
              if (i.naturalWidth) setVerhaeltnis(i.naturalWidth / i.naturalHeight);
            }}
            onError={() => setFotoFehlt(true)}
          />
        ) : (
          <div class="foto-fehlt">
            <span>📷</span>
            <small>Noch kein Foto – Bereiche können trotzdem grob eingezeichnet werden.</small>
          </div>
        )}
        <svg class="hotspots" viewBox="0 0 100 100" preserveAspectRatio="none">
          {bereiche
            .filter((b) => b.id !== aktivId && b.bereich.length >= 3)
            .map((b) => (
              <g key={b.id} class="hs hs-andere">
                <polygon class="hs-rand" points={pkt(b.bereich)} vector-effect="non-scaling-stroke" />
                <polygon class="hs-linie" points={pkt(b.bereich)} vector-effect="non-scaling-stroke" />
              </g>
            ))}
          {aktuell.length >= 2 && (
            <g class="hs hs-bearbeiten">
              <polygon class="hs-rand" points={pkt(aktuell)} vector-effect="non-scaling-stroke" />
              <polygon class="hs-linie" points={pkt(aktuell)} vector-effect="non-scaling-stroke" />
            </g>
          )}
          {vieleck.length > 0 && <polyline class="hs-vieleck" points={pkt(vieleck)} vector-effect="non-scaling-stroke" />}
        </svg>
        {bereiche
          .filter((b) => b.id !== aktivId && b.bereich.length >= 3)
          .map((b) => {
            const [x, y] = mittelpunkt(b.bereich);
            return (
              <span key={b.id} class="hs-label hs-label-klein" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
                {b.label}
              </span>
            );
          })}
        <div class="editor-eingabe" ref={flaeche} onPointerDown={runter} onPointerMove={bewegen} onPointerUp={hoch} onPointerCancel={hoch}>
          {zeigeGriffe &&
            aktuell.flatMap(([x, y], i) => {
              const [nx, ny] = aktuell[(i + 1) % aktuell.length];
              return [
                <span key={'m' + i} class="griff griff-mitte" data-mitte={i} style={{ left: `${((x + nx) / 2) * 100}%`, top: `${((y + ny) / 2) * 100}%` }} />,
                <span key={'p' + i} class={'griff' + (gewaehlterPunkt === i ? ' griff-gewaehlt' : '')} data-punkt={i} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />,
              ];
            })}
          {vieleck.map(([x, y], i) => (
            <span key={'v' + i} class="griff" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />
          ))}
        </div>
      </div>

      <div class="chips auswahl-bereiche" role="list">
        {bereiche.map((b) => (
          <button
            key={b.id}
            role="listitem"
            class={'chip' + (b.id === aktivId ? ' chip-aktiv' : '') + (b.bereich.length < 3 ? ' chip-offen' : '')}
            onClick={() => {
              setGewaehlterPunkt(null);
              setModus('normal');
              setVieleck([]);
              onAktiv(b.id);
            }}
          >
            {b.bereich.length < 3 ? '○ ' : '● '}
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}
