import { useApp } from '../kontext';
import { Symbol } from './Symbole';

interface Props {
  richtig: number;
  gesamt: number;
  /** Geräte-IDs, die falsch waren */
  falsch: string[];
  onNochmal: () => void;
}

/** Zusammenfassung am Ende einer Übungsrunde. */
export function Rundenende({ richtig, gesamt, falsch, onNochmal }: Props) {
  const { idx } = useApp();
  const quote = gesamt ? richtig / gesamt : 0;
  const lob = quote === 1 ? 'Perfekt!' : quote >= 0.8 ? 'Sehr gut!' : quote >= 0.5 ? 'Gut gemacht!' : 'Dranbleiben – das wird!';
  const ids = [...new Set(falsch)];
  return (
    <section class="karte rundenende" aria-live="polite">
      <h2>{lob}</h2>
      <p class="gross">
        <strong>{richtig}</strong> von {gesamt} richtig
      </p>
      {ids.length > 0 && (
        <>
          <p>Diese Geräte kommen bald noch einmal dran:</p>
          <ul class="liste kompakt">
            {ids.map((id) => {
              const g = idx.geraet.get(id);
              const fach = g && idx.fach.get(g.fachId);
              const raum = fach && idx.raum.get(fach.raumId);
              if (!g) return null;
              return (
                <li key={id}>
                  <a class="zeile" href={`#/fach/${g.fachId}?geraet=${g.id}`}>
                    <span class="kuerzel">{raum?.kuerzel}</span>
                    <span class="zeile-text">
                      <strong>{g.name}</strong>
                      <small>{fach?.name}</small>
                    </span>
                    <Symbol name="weiter" />
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div class="knopf-reihe">
        <button class="knopf knopf-haupt" onClick={onNochmal}>
          Noch eine Runde
        </button>
        <a class="knopf" href="#/">
          Zur Startseite
        </a>
      </div>
    </section>
  );
}
