import type { HistoricalCity, PolityIndexEntry, Year } from "@palimpsest/schema";
import type { CliopatriaBorder } from "../../sources/index.ts";

/** What every map is planned from. */
export interface World {
  realms: ReadonlyMap<string, PolityIndexEntry>;
  slugOf: ReadonlyMap<string, string>;
  cities: readonly HistoricalCity[];
  borders: readonly CliopatriaBorder[];
}

export const inYear = (borders: readonly CliopatriaBorder[], year: Year) =>
  borders.filter((b) => b.from <= year && b.to >= year);
