/**
 * The Daylight time bar's arithmetic, kept apart from the component so it can be tested: the ages
 * (the era bar and the time bar's caption), the window of years in view, and the per-year density
 * of what the atlas holds (the grey bars and the overview strip's silhouette).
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

/** How far through its age a year lies, 0 to 1. */
export function ageProgress(year: number): number {
  const age = ageFor(year);
  return Math.max(0, Math.min(1, (year - age.from) / (age.to - age.from)));
}

/** "1543", "44 BCE": the years on scales and captions. */
export function yearLabel(year: number): string {
  return year < 0 ? `${-year} BCE` : String(year);
}

/**
 * The window of years the bars show around `year`: about 110 years on a wide desktop bar (one
 * bar a year, as on the board), wider in deep time where the record is thin, narrower on a phone.
 * It is clamped to history, so the window slides rather than running past the ends.
 */
export function windowAround(year: number, widthPx: number): { from: number; to: number } {
  const perYear = year < -1000 ? 1 / 12 : year < 500 ? 1 / 4 : year < 1450 ? 1 / 2 : 1;
  const span = Math.max(24, Math.round(widthPx / 10 / perYear));
  let from = Math.round(year - span / 2);
  from = Math.max(FIRST_YEAR, Math.min(LAST_YEAR - span, from));
  return { from, to: from + span };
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

/** The largest yearly count in each bin of `step` years from `from` (exclusive of `to`). */
export function binMax(counts: Int32Array, from: number, to: number, step: number): number[] {
  const bins: number[] = [];
  for (let y = from; y < to; y += step) {
    let m = 0;
    for (let k = y; k < Math.min(to, y + step); k += 1) {
      const v = counts[k - FIRST_YEAR] ?? 0;
      if (v > m) m = v;
    }
    bins.push(m);
  }
  return bins;
}

/**
 * A counter of how many realms stand in a year, from their [from, to] spans: two sorted lists and
 * two binary searches a call, so the year can be scrubbed without recounting the whole index.
 */
export function realmCounter(
  spans: readonly { from: number; to: number }[],
): (year: number) => number {
  const starts = spans.map((s) => s.from).sort((a, b) => a - b);
  const ends = spans.map((s) => s.to).sort((a, b) => a - b);
  const countBelow = (sorted: number[], y: number, inclusive: boolean): number => {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const v = sorted[mid] ?? 0;
      if (v < y || (inclusive && v === y)) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  return (year) => countBelow(starts, year, true) - countBelow(ends, year, false);
}
