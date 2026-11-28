import type { Fahrzeug } from '../daten/typen';
import { leseFahrzeug } from '../daten/validieren';
import { idb } from './idb';

/**
 * Entwurf aus dem Editor. Liegt nur auf diesem Gerät (IndexedDB), bis er als
 * ZIP/JSON exportiert und ins Repository übernommen wird.
 */
const KEY = 'entwurf';

export async function ladeEntwurf(): Promise<Fahrzeug | undefined> {
  try {
    const roh = await idb.lies<unknown>('kv', KEY);
    return roh ? leseFahrzeug(roh) : undefined;
  } catch {
    return undefined;
  }
}

export async function speichereEntwurf(f: Fahrzeug): Promise<void> {
  await idb.schreib('kv', KEY, f);
}

export async function verwirfEntwurf(): Promise<void> {
  await idb.loesch('kv', KEY);
  await idb.leeren('fotos');
}

export async function speichereFoto(name: string, blob: Blob): Promise<void> {
  await idb.schreib('fotos', name, blob);
}

export async function ladeFoto(name: string): Promise<Blob | undefined> {
  return idb.lies<Blob>('fotos', name);
}

export async function alleFotoNamen(): Promise<string[]> {
  try {
    return (await idb.schluessel('fotos')).map(String);
  } catch {
    return [];
  }
}
