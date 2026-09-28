import {
  DIMENSIONS,
  type Dimension,
  type Dossier,
  type DossierUnit,
  type Region,
} from "@palimpsest/contracts";

/** BUILD_PLAN §6.2 dimensions, as reader-facing chapter kickers. */
export const DIMENSION_LABELS = {
  power: "Power & politics",
  war: "War",
  faith: "Faith",
  philosophy: "Philosophy & ideas",
  economy: "Money & economy",
  trade: "Trade",
  literature: "Literature",
  art: "Art",
  architecture: "Architecture",
  science: "Science & discovery",
  medicine: "Medicine",
  society: "Society",
  "everyday-life": "Everyday life",
  "catastrophe-climate": "Catastrophe & climate",
  "movement-encounter": "Movement & encounter",
} satisfies Record<Dimension, string>;

export function unitHref(unit: DossierUnit): string {
  return unit.kind === "year" ? `/year/${unit.year}` : `/place/${unit.place}/${unit.band}`;
}

export function unitLabel(unit: DossierUnit): string {
  return unit.kind === "year" ? `the year ${unit.year}` : `${unit.place}, ${unit.band}`;
}

/** BUILD_PLAN §7 regions, as reader-facing labels. */
export const REGION_LABELS = {
  "sub-saharan-africa": "Africa",
  "west-asia-north-africa": "West Asia & North Africa",
  "south-asia": "South Asia",
  "east-asia": "East Asia",
  "southeast-asia-oceania": "Southeast Asia & Oceania",
  "central-asia-steppe": "Central Asia & the steppe",
  europe: "Europe",
  americas: "The Americas",
} satisfies Record<Region, string>;

type RegisterEntry = Dossier["register"][number];

/** The register grouped by dimension, in the taxonomy's order, entries in their given order. */
export function registerGroups(
  register: readonly RegisterEntry[],
): { label: string; entries: RegisterEntry[] }[] {
  return DIMENSIONS.map((dimension) => ({
    label: DIMENSION_LABELS[dimension],
    entries: register.filter((entry) => entry.dimension === dimension),
  })).filter((group) => group.entries.length > 0);
}
