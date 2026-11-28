import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../kontext';
import { Kopf } from '../komponenten/Kopf';
import { gehe } from '../router';
import { ladeEntwurf } from '../speicher/entwurf';

export function EinstellungenSeite() {
  const { fahrzeug, einstellungen, setzeEinstellungen, setzeLernstandZurueck, istEntwurf, neuLaden } = useApp();
  const [entwurfVorhanden, setEntwurfVorhanden] = useState(false);
  const tipps = useRef<number[]>([]);

  useEffect(() => {
    void ladeEntwurf().then((e) => setEntwurfVorhanden(!!e));
  }, []);

  // Versteckter Zugang zum Editor: 5× schnell auf die Versionszeile tippen
  const versionTipp = () => {
    const jetzt = Date.now();
    tipps.current = [...tipps.current.filter((t) => jetzt - t < 2000), jetzt];
    if (tipps.current.length >= 5) gehe('/editor');
  };

  return (
    <>
      <Kopf zurueck="/" zurueckText="Start" titel="Einstellungen" />

      <label class="schalter">
        <input type="checkbox" checked={einstellungen.grosseSchrift} onChange={(e) => setzeEinstellungen({ grosseSchrift: (e.target as HTMLInputElement).checked })} />
        <span>
          <strong>Große Schrift</strong>
          <small>Alles etwas größer – besser lesbar draußen und ohne Brille.</small>
        </span>
      </label>

      <label class="feld">
        <strong>Fragen pro Runde (Quiz „Wo liegt …?“)</strong>
        <select value={String(einstellungen.rundenlaenge)} onChange={(e) => setzeEinstellungen({ rundenlaenge: Number((e.target as HTMLSelectElement).value) })}>
          {[5, 10, 15, 20].map((n) => (
            <option key={n} value={n}>
              {n} Fragen
            </option>
          ))}
        </select>
      </label>

      {(entwurfVorhanden || istEntwurf) && (
        <label class="schalter">
          <input
            type="checkbox"
            checked={einstellungen.entwurfVerwenden}
            onChange={(e) => {
              setzeEinstellungen({ entwurfVerwenden: (e.target as HTMLInputElement).checked });
              void neuLaden();
            }}
          />
          <span>
            <strong>Entwurf aus dem Editor verwenden</strong>
            <small>Nur auf diesem Gerät. Zum Testen von Änderungen vor dem Veröffentlichen.</small>
          </span>
        </label>
      )}

      <button
        class="knopf knopf-gefahr knopf-breit"
        onClick={() => {
          if (confirm('Wirklich den gesamten Lernfortschritt auf diesem Gerät löschen?')) setzeLernstandZurueck();
        }}
      >
        Fortschritt zurücksetzen
      </button>

      <h2 class="abschnitt">Über diese App</h2>
      <p class="klein">
        Dein Lernfortschritt wird nur auf diesem Gerät gespeichert – es gibt kein Konto und keine Übertragung. Die App funktioniert auch ohne Internet, sobald sie einmal geladen wurde. Tipp: Über
        „Zum Home-Bildschirm hinzufügen“ im Browser-Menü kannst du sie wie eine normale App starten.
      </p>
      <p class="klein versionszeile" onClick={versionTipp}>
        {fahrzeug.name} · {fahrzeug.geraeteraeume.length} Geräteräume · {fahrzeug.geraete.length} Geräte · Version {__APP_VERSION__}
      </p>
    </>
  );
}
