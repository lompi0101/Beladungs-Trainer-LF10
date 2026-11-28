/** Text für Vergleiche vereinheitlichen: klein, Umlaute ausgeschrieben, nur Buchstaben/Ziffern. */
export function normalisiere(s: string): string {
  return s
    .replace(/\u00ad/g, '') // weiche Trennstriche (z. B. aus Word kopiert)
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Aus einem Namen eine gut lesbare ID machen, z. B. "B-Druckschlauch 20 m" → "b-druckschlauch-20-m". */
export function slug(s: string): string {
  return normalisiere(s).replace(/ /g, '-') || 'eintrag';
}

/** Eine ID erzeugen, die in `vorhanden` noch nicht vorkommt. */
export function eindeutigeId(basis: string, vorhanden: Set<string>): string {
  let id = slug(basis);
  if (!vorhanden.has(id)) {
    vorhanden.add(id);
    return id;
  }
  let i = 2;
  while (vorhanden.has(`${id}-${i}`)) i++;
  id = `${id}-${i}`;
  vorhanden.add(id);
  return id;
}
