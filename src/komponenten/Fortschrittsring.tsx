interface Props {
  prozent: number;
  groesse?: number;
  beschriftung?: string;
}

/** Kreis mit Prozentzahl in der Mitte. */
export function Fortschrittsring({ prozent, groesse = 120, beschriftung }: Props) {
  const r = 42;
  const umfang = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, prozent));
  return (
    <div class="ring" style={{ width: `${groesse}px`, height: `${groesse}px` }} role="img" aria-label={`${p} Prozent ${beschriftung ?? ''}`}>
      <svg viewBox="0 0 100 100" width={groesse} height={groesse} aria-hidden="true">
        <circle cx="50" cy="50" r={r} class="ring-hinten" />
        {p > 0 && <circle cx="50" cy="50" r={r} class="ring-vorne" stroke-dasharray={`${(p / 100) * umfang} ${umfang}`} transform="rotate(-90 50 50)" />}
      </svg>
      <div class="ring-text" aria-hidden="true">
        <strong>{p}%</strong>
        {beschriftung && <small>{beschriftung}</small>}
      </div>
    </div>
  );
}

export function Balken({ anteil, klasse = '' }: { anteil: number; klasse?: string }) {
  return (
    <div class={'balken ' + klasse} aria-hidden="true">
      <div style={{ width: `${Math.round(Math.max(0, Math.min(1, anteil)) * 100)}%` }} />
    </div>
  );
}
