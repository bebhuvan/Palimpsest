import type { HistoricalDiscovery, WorldRegion, Year } from "@palimpsest/schema";

export interface DiscoveryCatalogEntry {
  slug: string;
  name: string;
  kind: HistoricalDiscovery["kind"];
  year: Year;
  yearSpan: [Year, Year];
  coords: [number, number];
  region: WorldRegion;
  wikiTitle: string;
  fallbackCreator: string;
  fallbackBreakthrough: string;
}
