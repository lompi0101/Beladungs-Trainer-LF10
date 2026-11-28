/**
 * Foto im Browser verkleinern und komprimieren (für den Editor).
 * Ergebnis: WebP – oder JPEG, falls der Browser kein WebP erzeugen kann (ältere iPhones).
 */
export async function komprimiereBild(datei: Blob, maxKante = 1600, qualitaet = 0.8): Promise<{ blob: Blob; endung: 'webp' | 'jpg' }> {
  const url = URL.createObjectURL(datei);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode().catch(
      () =>
        new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Das Bild kann nicht gelesen werden. Bitte JPG oder PNG verwenden.'));
        }),
    );
    const faktor = Math.min(1, maxKante / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * faktor));
    const h = Math.max(1, Math.round(img.naturalHeight * faktor));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Bildbearbeitung wird von diesem Browser nicht unterstützt.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h); // Browser berücksichtigen die EXIF-Drehung automatisch
    const alsBlob = (typ: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, typ, qualitaet));
    const webp = await alsBlob('image/webp');
    if (webp && webp.type === 'image/webp') return { blob: webp, endung: 'webp' };
    const jpg = await alsBlob('image/jpeg');
    if (!jpg) throw new Error('Das Bild konnte nicht umgewandelt werden.');
    return { blob: jpg, endung: 'jpg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}
