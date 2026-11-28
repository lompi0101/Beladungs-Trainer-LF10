import type { ComponentChildren } from 'preact';
import { Symbol } from './Symbole';

interface Props {
  titel: string;
  untertitel?: string;
  /** Ziel des Zurück-Knopfs (Hash-Pfad, z. B. "/entdecken") */
  zurueck?: string;
  zurueckText?: string;
  children?: ComponentChildren;
}

/** Seitenkopf mit großem, eindeutigem Zurück-Knopf. */
export function Kopf({ titel, untertitel, zurueck, zurueckText = 'Zurück', children }: Props) {
  return (
    <header class="kopf">
      {zurueck !== undefined && (
        <a class="zurueck" href={'#' + zurueck}>
          <Symbol name="zurueck" /> {zurueckText}
        </a>
      )}
      <h1>{titel}</h1>
      {untertitel && <p class="untertitel">{untertitel}</p>}
      {children}
    </header>
  );
}
