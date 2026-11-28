/** Kurzes Vibrieren bei falscher Antwort (nur Android; iOS unterstützt das nicht). */
export function vibriere(): void {
  try {
    navigator.vibrate?.(120);
  } catch {
    /* nicht unterstützt */
  }
}
