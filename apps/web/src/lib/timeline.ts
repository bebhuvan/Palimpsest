// Banded scrubber math for /map (P1 ⑪). Bands come from the tiles manifest's
// eras at runtime — the manifest is the single source of truth, the client never
// hardcodes partitions. The scale gives every band equal width so each era is
// scrubbable (a linear −3400..2024 axis would give the ancient world two thirds
// of the track), and position within a band is linear over no-year-zero
// ordinals: 1 BCE is the year before 1 CE, and the scale can never land on 0.

import type { ExpressionSpecification, FilterSpecification } from "maplibre-gl";

export interface TimelineBand {
  id: string;
  startYear: number;
  endYear: number;
}

export const TIMELINE_MAX = 1000;

/** Historical numbering has no year 0: 1 BCE (−1) is the ordinal before 1 CE. */
export function chronologyOrdinal(year: number): number {
  return year > 0 ? year - 1 : year;
}

export function yearFromOrdinal(ordinal: number): number {
  return ordinal >= 0 ? ordinal + 1 : ordinal;
}

/**
 * Fail-closed on a manifest whose eras are not a contiguous ascending integer
 * partition — a gap would strand years on no tileset, an overlap would make
 * band edges ambiguous, and a single-year band would divide the scale by zero.
 * (Contiguity here is naive integer succession: fine while a band spans the
 * BCE/CE boundary like ancient −3400..499; a partition SPLIT at year 0 would
 * need chronologyOrdinal-aware successors.)
 */
export function validatedBands(bands: TimelineBand[]): TimelineBand[] {
  if (bands.length === 0) throw new Error("timeline: no era bands");
  for (let index = 0; index < bands.length; index++) {
    const band = bands[index]!;
    if (
      !Number.isInteger(band.startYear) ||
      !Number.isInteger(band.endYear) ||
      band.startYear >= band.endYear
    ) {
      throw new Error(
        `timeline: band ${band.id} has invalid years ${band.startYear}..${band.endYear}`,
      );
    }
    const previous = bands[index - 1];
    if (previous && previous.endYear + 1 !== band.startYear) {
      throw new Error(`timeline: bands ${previous.id} and ${band.id} are not contiguous`);
    }
  }
  return bands;
}

export function bandForYear(bands: TimelineBand[], year: number): TimelineBand | null {
  return bands.find((band) => year >= band.startYear && year <= band.endYear) ?? null;
}

function bandIndexForYear(bands: TimelineBand[], year: number): number {
  const first = bands[0]!;
  const last = bands[bands.length - 1]!;
  if (year < first.startYear) return 0;
  if (year > last.endYear) return bands.length - 1;
  return bands.findIndex((band) => year >= band.startYear && year <= band.endYear);
}

/** Scale position 0..timelineMax; out-of-range years clamp to the ends. */
export function scaleForYear(
  bands: TimelineBand[],
  year: number,
  timelineMax: number = TIMELINE_MAX,
): number {
  if (bands.length === 0) throw new Error("timeline: no era bands");
  const index = bandIndexForYear(bands, year);
  const band = bands[index]!;
  const start = chronologyOrdinal(band.startYear);
  const end = chronologyOrdinal(band.endYear);
  const progress = (chronologyOrdinal(year) - start) / (end - start);
  return (index + Math.min(1, Math.max(0, progress))) * (timelineMax / bands.length);
}

/** Year at a scale position; clamps, and can never produce year 0. */
export function yearForScale(
  bands: TimelineBand[],
  scale: number,
  timelineMax: number = TIMELINE_MAX,
): number {
  if (bands.length === 0) throw new Error("timeline: no era bands");
  const clamped = Math.min(timelineMax, Math.max(0, scale));
  const bandSize = timelineMax / bands.length;
  const index = Math.min(bands.length - 1, Math.floor(clamped / bandSize));
  const band = bands[index]!;
  const progress = (clamped - index * bandSize) / bandSize;
  const ordinal =
    chronologyOrdinal(band.startYear) +
    progress * (chronologyOrdinal(band.endYear) - chronologyOrdinal(band.startYear));
  return yearFromOrdinal(Math.round(ordinal));
}

/** "1543 CE" / "3400 BCE" — year 0 does not exist and is refused. */
export function formatYear(year: number): string {
  if (year === 0) throw new Error("formatYear: year 0 does not exist");
  return year < 0 ? `${Math.abs(year)} BCE` : `${year} CE`;
}

/**
 * The within-era filter: a polity renders when the scrubber year falls inside
 * its validity interval (inclusive on both ends — the same overlap rule the
 * tilesets were cut with).
 */
export function yearFilter(year: number): FilterSpecification {
  return ["all", ["<=", ["get", "fromYear"], year], [">=", ["get", "toYear"], year]];
}

/**
 * The ㉕b detail filter: a city-detail feature renders only when the scrubber
 * year sits inside both its real validity span (an absent end is unknown, not
 * "forever") and the ±25-year window its bounded extract actually evidences
 * (windowFrom..windowTo) — a 1930s visitor to Constantinople sees no 1453 walls.
 */
export function detailYearFilter(year: number): ExpressionSpecification {
  return [
    "all",
    ["<=", ["get", "fromYear"], year],
    ["any", ["!", ["has", "toYear"]], [">=", ["get", "toYear"], year]],
    ["<=", ["get", "windowFrom"], year],
    [">=", ["get", "windowTo"], year],
  ];
}
