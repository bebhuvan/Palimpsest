import { DISCOVERY_HUMANITIES_CATALOG } from "./discovery-catalog-humanities.ts";
import { DISCOVERY_STEM_CATALOG } from "./discovery-catalog-stem.ts";
import type { DiscoveryCatalogEntry } from "./discovery-catalog-types.ts";

/**
 * 208 global breakthroughs across mathematics, science, medicine, invention, art, literature,
 * philosophy, and heterodox mavericks (26 per world region: 13 STEM + 13 humanities).
 */
export const DISCOVERY_CATALOG: readonly DiscoveryCatalogEntry[] = [
  ...DISCOVERY_STEM_CATALOG,
  ...DISCOVERY_HUMANITIES_CATALOG,
];
