import { useEffect, useState } from 'preact/hooks';

/**
 * Sehr einfacher Hash-Router: #/raum/g3?x=1
 * Hash-URLs funktionieren auf GitHub Pages ohne Server-Konfiguration und offline.
 */
export interface Route {
  teile: string[];
  query: URLSearchParams;
}

export function aktuelleRoute(): Route {
  const hash = location.hash.replace(/^#\/?/, '');
  const [pfad, q = ''] = hash.split('?');
  return { teile: pfad.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q) };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(aktuelleRoute);
  useEffect(() => {
    const f = () => setRoute(aktuelleRoute());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return route;
}

/** Zu einer Seite wechseln, z. B. gehe('/raum/g3'). */
export function gehe(pfad: string, ersetzen = false): void {
  const ziel = '#' + pfad;
  if (ersetzen) {
    history.replaceState(null, '', ziel);
    dispatchEvent(new HashChangeEvent('hashchange'));
  } else location.hash = ziel;
}
