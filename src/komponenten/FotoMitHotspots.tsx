import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Bereich, Punkt } from '../daten/typen';
import { mittelpunkt, trefferTest } from '../daten/geometrie';

export interface Hotspot {
  id: string;
  bereich: Bereich;
  /** Beschriftung (z. B. "G3"), wird mittig angezeigt */
  label?: string;
  /** Zusätzliche CSS-Klasse, z. B. "hs-richtig", "hs-falsch", "hs-ampel-gruen", "hs-blass" */
  klasse?: string;
}

interface Props {
  foto?: string;
  alt: string;
  hotspots: Hotspot[];
  /** Wird beim Antippen aufgerufen – mit dem getroffenen Hotspot (oder undefined) */
  onTipp?: (id: string | undefined, p: Punkt) => void;
  /** Klickbare Hotspots hervorheben (Hover/Cursor) */
  klickbar?: boolean;
  children?: ComponentChildren;
}

const punkte = (b: Bereich) => b.map(([x, y]) => `${x * 100},${y * 100}`).join(' ');

/**
 * Foto mit eingezeichneten Bereichen.
 * Die Bereiche liegen als SVG über dem Bild (relative Koordinaten 0..1).
 * Beschriftungen sind HTML-Elemente, damit sie nicht verzerrt werden.
 */
export function FotoMitHotspots({ foto, alt, hotspots, onTipp, klickbar = !!onTipp, children }: Props) {
  const [verhaeltnis, setVerhaeltnis] = useState<number | undefined>();
  const [fehler, setFehler] = useState(false);
  const [geladenFuer, setGeladenFuer] = useState(foto);
  if (geladenFuer !== foto) {
    // anderes Foto → Zustand zurücksetzen
    setGeladenFuer(foto);
    setFehler(false);
    setVerhaeltnis(undefined);
  }

  const tipp = (e: MouseEvent) => {
    if (!onTipp) return;
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const p: Punkt = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    onTipp(trefferTest(p, hotspots)?.id, p);
  };

  const ohneFoto = !foto || fehler;
  return (
    <div class={'foto-box' + (klickbar ? ' foto-klickbar' : '')} style={{ aspectRatio: String(verhaeltnis ?? (ohneFoto ? 4 / 3 : 4 / 3)) }}>
      {!ohneFoto && (
        <img
          src={foto}
          alt={alt}
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget as HTMLImageElement;
            if (img.naturalWidth) setVerhaeltnis(img.naturalWidth / img.naturalHeight);
          }}
          onError={() => setFehler(true)}
        />
      )}
      {ohneFoto && (
        <div class="foto-fehlt" aria-hidden="true">
          <span>📷</span>
          <span>{alt}</span>
          <small>Noch kein Foto</small>
        </div>
      )}
      <svg class="hotspots" viewBox="0 0 100 100" preserveAspectRatio="none" onClick={tipp} role={onTipp ? 'presentation' : undefined}>
        {hotspots
          .filter((h) => h.bereich.length >= 3)
          .map((h) => (
            <g key={h.id} class={'hs ' + (h.klasse ?? '')}>
              <polygon class="hs-rand" points={punkte(h.bereich)} vector-effect="non-scaling-stroke" />
              <polygon class="hs-linie" points={punkte(h.bereich)} vector-effect="non-scaling-stroke" />
            </g>
          ))}
      </svg>
      {hotspots
        .filter((h) => h.label && h.bereich.length >= 3)
        .map((h) => {
          const [x, y] = mittelpunkt(h.bereich);
          return (
            <span key={h.id} class={'hs-label ' + (h.klasse ?? '')} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} aria-hidden="true">
              {h.label}
            </span>
          );
        })}
      {children}
    </div>
  );
}
