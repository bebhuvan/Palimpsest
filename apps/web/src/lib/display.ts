import type { Dimension, DossierUnit, Region } from "@palimpsest/contracts";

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

/** BUILD_PLAN §7 regions, worded as the approved design writes them. */
export const REGION_LABELS = {
  "sub-saharan-africa": "Sub-Saharan Africa",
  "west-asia-north-africa": "West Asia and North Africa",
  "south-asia": "South Asia",
  "east-asia": "East Asia",
  "southeast-asia-oceania": "Southeast Asia and Oceania",
  "central-asia-steppe": "Central Asia and the steppe",
  europe: "Europe",
  americas: "The Americas",
} satisfies Record<Region, string>;

/** A unit's register page, where every register note lives (the dossier keeps the index). */
export function registerPath(unit: DossierUnit): string {
  return unit.kind === "year"
    ? `/year/${unit.year}/register`
    : `/place/${unit.place}/${unit.band}/register`;
}

/** The unit's own dossier page. */
export function unitPath(unit: DossierUnit): string {
  return unit.kind === "year" ? `/year/${unit.year}` : `/place/${unit.place}/${unit.band}`;
}
