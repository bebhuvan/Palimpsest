/**
 * The atlas's arithmetic of time, kept apart from the components so it can be tested: the ages, how
 * much the atlas holds in each year, and where a year stands on the line.
 */

/** The ages the era bar names. Year 0 does not exist: 1 BCE is -1 and 1 CE is 1 throughout. */
export const AGES = [
  { id: "ancient", name: "The ancient world", short: "Ancient", from: -3400, to: 500 },
  { id: "medieval", name: "The medieval world", short: "Medieval", from: 500, to: 1450 },
  { id: "early-modern", name: "The early modern age", short: "Early modern", from: 1450, to: 1800 },
  { id: "modern", name: "The modern age", short: "Modern", from: 1800, to: 2024 },
] as const;

export type Age = (typeof AGES)[number];

export const FIRST_YEAR = -3400;
export const LAST_YEAR = 2024;

/** The age a year falls in; a boundary year belongs to the age it opens. */
export function ageFor(year: number): Age {
  for (let i = AGES.length - 1; i >= 0; i -= 1) {
    const age = AGES[i];
    if (age && year >= age.from) return age;
  }
  return AGES[0];
}

/** "1543", "44 BCE": the years on scales and captions. */
export function yearLabel(year: number): string {
  return year < 0 ? `${-year} BCE` : String(year);
}

/**
 * How many entries are "alive" in each year of history: every span adds one to each year from
 * its start to its end (both included). One pass with a difference array, so the whole of history
 * costs the same however long the spans are. Index 0 is FIRST_YEAR.
 */
export function coverage(spans: Iterable<readonly [number, number]>): Int32Array {
  const n = LAST_YEAR - FIRST_YEAR + 1;
  const diff = new Int32Array(n + 1);
  for (const [a, b] of spans) {
    const lo = Math.max(FIRST_YEAR, Math.min(a, b));
    const hi = Math.min(LAST_YEAR, Math.max(a, b));
    if (lo > hi) continue;
    diff[lo - FIRST_YEAR] = (diff[lo - FIRST_YEAR] ?? 0) + 1;
    diff[hi - FIRST_YEAR + 1] = (diff[hi - FIRST_YEAR + 1] ?? 0) - 1;
  }
  const out = new Int32Array(n);
  let run = 0;
  for (let i = 0; i < n; i += 1) {
    run += diff[i] ?? 0;
    out[i] = run;
  }
  return out;
}

/** The line of all time. Later centuries hold more of the stories, so they get more of the line. */
const LINE: readonly (readonly [year: number, at: number])[] = [
  [FIRST_YEAR, 0],
  [-1000, 0.1],
  [1, 0.22],
  [1000, 0.42],
  [1500, 0.62],
  [1800, 0.82],
  [LAST_YEAR, 1],
];

/** Where a year stands on the line, from 0 to 1. */
export function placeOnLine(year: number): number {
  const i = LINE.findIndex(([y]) => year <= y);
  const [y1, t1] = LINE[i < 0 ? LINE.length - 1 : i] ?? [0, 1];
  const [y0, t0] = LINE[i < 0 ? LINE.length - 1 : Math.max(0, i - 1)] ?? [0, 1];
  return y1 === y0 ? t1 : t0 + ((year - y0) / (y1 - y0)) * (t1 - t0);
}

/** The year at a place on the line; there was no year 0. */
export function yearOnLine(at: number): number {
  const i = Math.max(
    1,
    LINE.findIndex(([, t]) => at <= t),
  );
  const [y1, t1] = LINE[i] ?? [LAST_YEAR, 1];
  const [y0, t0] = LINE[i - 1] ?? [FIRST_YEAR, 0];
  const share = Math.max(0, Math.min(1, (at - t0) / (t1 - t0)));
  return Math.round(y0 + share * (y1 - y0)) || 1;
}
