import { useEffect, useState } from 'preact/hooks';
import type { Fahrzeug, Index } from '../../daten/typen';
import { komprimiereBild } from '../../daten/bild';
import { slug } from '../../daten/text';
import { fotoUrlFuer, fuegeEntwurfFotoHinzu } from '../../speicher/fotos';

export interface EditorProps {
  f: Fahrzeug;
  idx: Index;
  aendere: (fn: (f: Fahrzeug) => void) => void;
  ersetze: (f: Fahrzeug) => void;
}

export const fotoUrl = (name?: string) => fotoUrlFuer(name, true);

/** Textfeld, das erst beim Verlassen (oder Enter) speichert – so wird nicht bei jedem Buchstaben gespeichert. */
export function Textfeld({ label, wert, onSpeichern, hinweis, typ = 'text' }: { label: string; wert: string; onSpeichern: (v: string) => void; hinweis?: string; typ?: string }) {
  const [text, setText] = useState(wert);
  useEffect(() => setText(wert), [wert]);
  return (
    <label class="feld">
      <strong>{label}</strong>
      <input
        type={typ}
        value={text}
        onInput={(e) => setText((e.target as HTMLInputElement).value)}
        onChange={() => {
          if (text !== wert) onSpeichern(text);
        }}
      />
      {hinweis && <small>{hinweis}</small>}
    </label>
  );
}

/** Datei herunterladen (funktioniert auch auf iOS ab Version 13). */
export function speichereDatei(inhalt: Blob, name: string): void {
  const url = URL.createObjectURL(inhalt);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Foto auswählen (Kamera oder Galerie), verkleinern und im Entwurf speichern. */
export function FotoWahl({ aktuell, praefix, onFoto, label = 'Foto' }: { aktuell?: string; praefix: string; onFoto: (name: string) => void; label?: string }) {
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string>();
  return (
    <div class="feld">
      <strong>{label}</strong>
      <div class="foto-wahl">
        {aktuell ? <img src={fotoUrl(aktuell)} alt="" /> : <span class="foto-leer">kein Foto</span>}
        <label class="knopf klein-knopf">
          {laeuft ? 'Wird verkleinert …' : aktuell ? 'Foto ersetzen' : 'Foto wählen'}
          <input
            type="file"
            accept="image/*"
            hidden
            disabled={laeuft}
            onChange={async (e) => {
              const input = e.target as HTMLInputElement;
              const datei = input.files?.[0];
              input.value = '';
              if (!datei) return;
              setLaeuft(true);
              setFehler(undefined);
              try {
                const { blob, endung } = await komprimiereBild(datei, praefix.startsWith('geraet') ? 800 : 1600);
                const name = `${slug(praefix)}-${Date.now().toString(36)}.${endung}`;
                await fuegeEntwurfFotoHinzu(name, blob);
                onFoto(name);
              } catch (err) {
                setFehler(err instanceof Error ? err.message : String(err));
              } finally {
                setLaeuft(false);
              }
            }}
          />
        </label>
      </div>
      {aktuell && <small>Datei: {aktuell}</small>}
      {fehler && <small class="fehlertext">{fehler}</small>}
    </div>
  );
}
