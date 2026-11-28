import { veroeffentlichteFotoUrl } from '../daten/laden';
import { alleFotoNamen, ladeFoto, speichereFoto } from './entwurf';

/** Object-URLs der im Editor geladenen Fotos (aus IndexedDB). */
const urls = new Map<string, string>();
let geladen: Promise<void> | undefined;

export function ladeEntwurfFotos(): Promise<void> {
  if (!geladen) {
    geladen = (async () => {
      for (const name of await alleFotoNamen()) {
        if (urls.has(name)) continue;
        const blob = await ladeFoto(name);
        if (blob) urls.set(name, URL.createObjectURL(blob));
      }
    })().catch(() => undefined);
  }
  return geladen;
}

/** Neues Foto aus dem Editor speichern und sofort anzeigbar machen. */
export async function fuegeEntwurfFotoHinzu(name: string, blob: Blob): Promise<void> {
  await speichereFoto(name, blob);
  const alt = urls.get(name);
  if (alt) URL.revokeObjectURL(alt);
  urls.set(name, URL.createObjectURL(blob));
}

export function vergissEntwurfFotos(): void {
  for (const u of urls.values()) URL.revokeObjectURL(u);
  urls.clear();
  geladen = undefined;
}

export function hatEntwurfFoto(name: string): boolean {
  return urls.has(name);
}

/** Foto-URL: zuerst Entwurf (falls erlaubt), sonst veröffentlichtes Foto. */
export function fotoUrlFuer(name: string | undefined, mitEntwurf: boolean): string | undefined {
  if (!name) return undefined;
  if (mitEntwurf) {
    const u = urls.get(name);
    if (u) return u;
  }
  return veroeffentlichteFotoUrl(name);
}
