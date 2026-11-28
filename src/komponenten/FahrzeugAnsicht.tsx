import type { Geraeteraum } from '../daten/typen';
import { useApp } from '../kontext';
import { FotoMitHotspots } from './FotoMitHotspots';

interface Props {
  ansichtId: string;
  onAnsicht: (id: string) => void;
  /** CSS-Klasse je Raum (z. B. Ampelfarbe oder richtig/falsch) */
  klasse?: (r: Geraeteraum) => string | undefined;
  /** Beschriftung je Raum (Standard: Kürzel) */
  label?: (r: Geraeteraum) => string;
  onRaum?: (r: Geraeteraum | undefined) => void;
  /** Tippen auf Bild ohne Treffer: Hinweis anzeigen */
  hinweis?: string;
}

/** Umschalter für die Fahrzeugseiten + Übersichtsfoto mit den Geräteräumen. */
export function FahrzeugAnsicht({ ansichtId, onAnsicht, klasse, label, onRaum, hinweis }: Props) {
  const { fahrzeug, idx, fotoUrl } = useApp();
  const ansicht = idx.ansicht.get(ansichtId) ?? fahrzeug.ansichten[0];
  if (!ansicht) return <p class="hinweis">Für dieses Fahrzeug sind noch keine Ansichten angelegt.</p>;
  const raeume = idx.raeumeJeAnsicht.get(ansicht.id) ?? [];

  return (
    <div class="fahrzeug-ansicht">
      <div class="reiter" role="tablist" aria-label="Fahrzeugseite">
        {fahrzeug.ansichten.map((a) => (
          <button key={a.id} role="tab" aria-selected={a.id === ansicht.id} class={a.id === ansicht.id ? 'aktiv' : ''} onClick={() => onAnsicht(a.id)}>
            {a.name}
          </button>
        ))}
      </div>
      <FotoMitHotspots
        foto={fotoUrl(ansicht.foto)}
        alt={`${fahrzeug.name} – ${ansicht.name}`}
        hotspots={raeume.map((r) => ({ id: r.id, bereich: r.bereich, label: label ? label(r) : r.kuerzel, klasse: klasse?.(r) }))}
        onTipp={onRaum ? (id) => onRaum(id ? idx.raum.get(id) : undefined) : undefined}
      />
      {hinweis && <p class="hinweis klein">{hinweis}</p>}
    </div>
  );
}
