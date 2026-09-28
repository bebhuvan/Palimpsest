import type { Dimension, DossierUnit } from "@palimpsest/contracts";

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
