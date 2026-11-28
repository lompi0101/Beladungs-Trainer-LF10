import type { Fahrzeug } from './typen';
import { leseFahrzeug } from './validieren';

/** Veröffentlichte Beladung (public/daten/fahrzeug.json) laden. */
export async function ladeVeroeffentlicht(): Promise<Fahrzeug> {
  const res = await fetch(`${import.meta.env.BASE_URL}daten/fahrzeug.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Die Beladungsdatei konnte nicht geladen werden (HTTP ${res.status}).`);
  return leseFahrzeug(await res.json());
}

export function veroeffentlichteFotoUrl(name: string): string {
  return `${import.meta.env.BASE_URL}fotos/${encodeURIComponent(name)}`;
}
