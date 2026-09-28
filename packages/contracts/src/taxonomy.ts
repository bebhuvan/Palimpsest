import { z } from "zod";
import { HISTORY_END, HISTORY_START, type Year } from "./time";

/** The fairness grid's regions (BUILD_PLAN §7). North Africa belongs with West Asia. */
export const REGIONS = [
  "sub-saharan-africa",
  "west-asia-north-africa",
  "south-asia",
  "east-asia",
  "southeast-asia-oceania",
  "central-asia-steppe",
  "europe",
  "americas",
] as const;
export const RegionSchema = z.enum(REGIONS);
export type Region = z.infer<typeof RegionSchema>;

export interface YearRange {
  readonly start: Year;
  readonly end: Year;
}

/** The fairness grid's eras. Boundaries follow the traditional century convention. */
export const ERAS = [
  { id: "before-500-bce", start: HISTORY_START, end: -501 },
  { id: "classical", start: -500, end: 500 },
  { id: "early-medieval", start: 501, end: 1000 },
  { id: "late-medieval", start: 1001, end: 1500 },
  { id: "early-modern", start: 1501, end: 1800 },
  { id: "modern", start: 1801, end: HISTORY_END },
] as const satisfies readonly (YearRange & { id: string })[];
export const EraSchema = z.enum(ERAS.map((era) => era.id) as [EraId, ...EraId[]]);
export type EraId = (typeof ERAS)[number]["id"];

export function eraOf(year: Year): EraId {
  const era = ERAS.find((candidate) => year >= candidate.start && year <= candidate.end);
  if (era === undefined) throw new Error(`year ${year} is outside every era`);
  return era.id;
}

/**
 * Place-era dossier bands: 250 years before 500 BCE, centuries to 1000, half-centuries to
 * 1800, quarter-centuries after. Bands tile the history span exactly, with no year zero.
 */
const BAND_STEPS = [
  { from: HISTORY_START, to: -501, width: 250 },
  { from: -500, to: -1, width: 100 },
  { from: 1, to: 1000, width: 100 },
  { from: 1001, to: 1800, width: 50 },
  { from: 1801, to: HISTORY_END, width: 25 },
] as const;

export interface Band extends YearRange {
  readonly id: string;
}

export const BANDS: readonly Band[] = BAND_STEPS.flatMap(({ from, to, width }) => {
  const bands: Band[] = [];
  for (let start = from; start <= to; start += width) {
    const end = start + width - 1;
    bands.push({ id: bandId(start, end), start, end });
  }
  return bands;
});

/** URL-safe band id: "1451-1500", "500-401-bce". */
function bandId(start: number, end: number): string {
  return start < 0 ? `${-start}-${-end}-bce` : `${start}-${end}`;
}

const BAND_IDS = new Set(BANDS.map((band) => band.id));
export const BandIdSchema = z.string().refine((id) => BAND_IDS.has(id), "unknown band id");

export function bandOf(year: Year): Band {
  const band = BANDS.find((candidate) => year >= candidate.start && year <= candidate.end);
  if (band === undefined) throw new Error(`year ${year} is outside every band`);
  return band;
}

export function bandById(id: string): Band {
  const band = BANDS.find((candidate) => candidate.id === id);
  if (band === undefined) throw new Error(`unknown band id ${id}`);
  return band;
}

/**
 * Reader-facing band label: en dash between magnitudes. A band never straddles the
 * 1 BCE / 1 CE boundary, so one sign decides the era for the whole label and there is
 * no mixed case; years are magnitudes because a year zero does not exist to print.
 */
export function formatBand(band: Band): string {
  return band.start < 0 ? `${-band.start}–${-band.end} BCE` : `${band.start}–${band.end}`;
}

/** Map lenses (BUILD_PLAN §6.1): each one a question the map can answer. */
export const LENSES = [
  "rulers",
  "peoples",
  "war",
  "cities",
  "movement",
  "earth",
  "ideas-makers",
] as const;
export const LensSchema = z.enum(LENSES);
export type Lens = z.infer<typeof LensSchema>;

/** Dossier chapter dimensions (BUILD_PLAN §6.2). */
export const DIMENSIONS = [
  "power",
  "war",
  "faith",
  "philosophy",
  "economy",
  "trade",
  "literature",
  "art",
  "architecture",
  "science",
  "medicine",
  "society",
  "everyday-life",
  "catastrophe-climate",
  "movement-encounter",
] as const;
export const DimensionSchema = z.enum(DIMENSIONS);
export type Dimension = z.infer<typeof DimensionSchema>;

/** The chapter a lens opens a dossier at. */
export const LENS_DIMENSION: Readonly<Record<Lens, readonly Dimension[]>> = {
  rulers: ["power"],
  peoples: ["society", "everyday-life", "movement-encounter"],
  war: ["war"],
  cities: ["society", "economy", "architecture"],
  movement: ["trade", "movement-encounter", "faith"],
  earth: ["catastrophe-climate", "medicine"],
  "ideas-makers": ["philosophy", "literature", "art", "architecture", "science", "medicine"],
};
