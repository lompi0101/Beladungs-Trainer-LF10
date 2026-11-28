import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../kontext';
import { Kopf } from '../komponenten/Kopf';
import { Symbol } from '../komponenten/Symbole';
import { suche } from '../logik/suche';
import { aktuelleRoute, gehe } from '../router';

export function Suche() {
  const { fahrzeug, idx } = useApp();
  const [eingabe, setEingabe] = useState(() => aktuelleRoute().query.get('q') ?? '');
  const feld = useRef<HTMLInputElement>(null);
  useEffect(() => feld.current?.focus(), []);

  // Suchbegriff in der URL merken, damit "Zurück" aus dem Fach wieder die Treffer zeigt
  useEffect(() => {
    const t = setTimeout(() => gehe(eingabe ? `/suche?q=${encodeURIComponent(eingabe)}` : '/suche', true), 300);
    return () => clearTimeout(t);
  }, [eingabe]);

  const treffer = suche(fahrzeug.geraete, eingabe);

  return (
    <>
      <Kopf titel="Wo ist …?" untertitel="Gerät eingeben – du siehst sofort, in welchem Fach es liegt." />
      <form class="suchfeld" role="search" onSubmit={(e) => {
        e.preventDefault();
        if (treffer[0]) gehe(`/fach/${treffer[0].geraet.fachId}?geraet=${treffer[0].geraet.id}`);
      }}>
        <Symbol name="suche" />
        <input
          ref={feld}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellcheck={false}
          placeholder="z. B. B-Schlauch, Standrohr …"
          aria-label="Gerät suchen"
          value={eingabe}
          onInput={(e) => setEingabe((e.target as HTMLInputElement).value)}
        />
      </form>

      {eingabe.trim() && treffer.length === 0 && (
        <p class="hinweis">
          Nichts gefunden für „{eingabe}“. Versuche einen kürzeren Begriff (z. B. nur „Schlauch“).
        </p>
      )}

      <ul class="liste">
        {treffer.map(({ geraet, begriff }) => {
          const fach = idx.fach.get(geraet.fachId);
          const raum = fach && idx.raum.get(fach.raumId);
          return (
            <li key={geraet.id}>
              <a class="zeile" href={`#/fach/${geraet.fachId}?geraet=${geraet.id}`}>
                <span class="kuerzel">{raum?.kuerzel ?? '?'}</span>
                <span class="zeile-text">
                  <strong>
                    {geraet.anzahl}× {geraet.name}
                  </strong>
                  {begriff !== geraet.name && <small>gefunden über „{begriff}“</small>}
                  <small>
                    {raum ? `${raum.kuerzel} – ${raum.name}` : '?'} · {fach?.name}
                  </small>
                </span>
                <Symbol name="weiter" />
              </a>
            </li>
          );
        })}
      </ul>

      {!eingabe.trim() && (
        <p class="hinweis klein">Die Suche kennt auch Kurzbezeichnungen, z. B. „TS“, „HSR“ oder „Aggregat“. {fahrzeug.geraete.length} Geräte sind erfasst.</p>
      )}
    </>
  );
}
