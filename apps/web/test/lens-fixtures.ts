import type { HistoricalConflict } from "@palimpsest/schema";
import type { ReadingData } from "../src/lib/lens-reading.ts";

export const shock = (over: Partial<HistoricalConflict>): HistoricalConflict => ({
  id: "conflict:x",
  slug: "x",
  name: "X",
  kind: "war",
  year: 1500,
  yearSpan: [1500, 1510],
  coords: [40, 30],
  region: "west-asia-north-africa",
  blurb: "b",
  belligerents: "A vs. B",
  outcome: "Peace",
  ...over,
});
export const readingData = (over: Partial<ReadingData>): ReadingData => ({
  arcs: [],
  trails: [],
  conflicts: [],
  beliefs: [],
  voices: [],
  letters: [],
  discoveries: [],
  realms: [],
  cities: [],
  ...over,
});
