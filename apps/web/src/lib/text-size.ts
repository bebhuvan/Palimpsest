/**
 * The reader's text size (the Aa control on the reading panel and the dossier page): four steps,
 * kept in this browser only, never sent anywhere. Reading text is set at `calc(var(--fs-text) *
 * var(--aa))`, so one number scales every reading size together.
 */
const STEPS = [1, 1.1, 1.2, 0.9] as const;
const KEY = "palimpsest-aa";

/** The saved step, or 1 when nothing (or something unexpected) is saved. */
export function savedTextSize(): number {
  const saved = Number(localStorage.getItem(KEY));
  return STEPS.find((s) => s === saved) ?? 1;
}

/** The step after `current`, saved for next time. */
export function nextTextSize(current: number): number {
  const next = STEPS[(STEPS.findIndex((s) => s === current) + 1) % STEPS.length] ?? 1;
  localStorage.setItem(KEY, String(next));
  return next;
}
