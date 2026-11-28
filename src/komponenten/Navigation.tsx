import { Symbol } from './Symbole';

const EINTRAEGE = [
  { seite: '', href: '#/', text: 'Start', symbol: 'start' },
  { seite: 'entdecken', href: '#/entdecken', text: 'Fahrzeug', symbol: 'entdecken' },
  { seite: 'suche', href: '#/suche', text: 'Wo ist …?', symbol: 'suche' },
  { seite: 'fortschritt', href: '#/fortschritt', text: 'Fortschritt', symbol: 'fortschritt' },
];

/** Feste Leiste am unteren Bildschirmrand – mit dem Daumen gut erreichbar. */
export function Navigation({ aktiv }: { aktiv: string }) {
  const zuordnung: Record<string, string> = { raum: 'entdecken', fach: 'entdecken', quiz: '' };
  const markiert = zuordnung[aktiv] ?? aktiv;
  return (
    <nav class="unten-nav" aria-label="Hauptmenü">
      {EINTRAEGE.map((e) => (
        <a key={e.seite} href={e.href} class={markiert === e.seite ? 'aktiv' : ''} aria-current={markiert === e.seite ? 'page' : undefined}>
          <Symbol name={e.symbol} groesse={26} />
          <span>{e.text}</span>
        </a>
      ))}
    </nav>
  );
}
