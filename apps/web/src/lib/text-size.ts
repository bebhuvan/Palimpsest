/**
 * The reader's text size (the Aa control on the reading panel and the dossier page): four steps,
 * kept in this browser only, never sent anywhere. Reading text is set at `calc(var(--fs-text) *
 * var(--aa))`, so one number scales every reading size together.
 */
const STEPS = [1, 1.1, 1.2, 0.9] as const;
const KEY = "palimpsest-aa";

/** The saved step, or 1 when nothing (or something unexpected) is saved. */
export function savedTextSize(): number {
  let saved = 1;
  try {
    saved = Number(localStorage.getItem(KEY));
  } catch {
    // Storage blocked (cookies off): the default size, and the page still opens.
  }
  return STEPS.find((s) => s === saved) ?? 1;
}

/** The step after `current`, saved for next time. */
export function nextTextSize(current: number): number {
  const next = STEPS[(STEPS.indexOf(current as (typeof STEPS)[number]) + 1) % STEPS.length] ?? 1;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    // Storage blocked: the size still changes, it just isn't remembered.
  }
  return next;
}
