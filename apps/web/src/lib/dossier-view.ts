/** Pure reading logic for dossier pages: no DOM, no fetching. */
import {
  type BridgeCard,
  type Dossier,
  formatYear,
  type SourceCitation,
  type Year,
  YearSchema,
} from "@palimpsest/schema";

/** Superscript numbers follow the order of `sources`, so the list at the foot matches. */
export function citationNumbers(
  ids: readonly string[],
  sources: readonly SourceCitation[],
): number[] {
  const nums = ids.map((id) => sources.findIndex((s) => s.id === id) + 1).filter((n) => n > 0);
  return [...new Set(nums)].sort((a, b) => a - b);
}

/** Age in a given year, counting across the missing year zero. */
export function ageIn(year: Year, birthYear: Year): number {
  const span = year - birthYear;
  return birthYear < 0 && year > 0 ? span - 1 : span;
}

function yearGap(a: Year, b: Year): number {
  const gap = Math.abs(a - b);
  return a < 0 !== b < 0 ? gap - 1 : gap;
}

export function dossierKindLabel(dossier: Pick<Dossier, "kind">): string {
  return dossier.kind === "year" ? "Year dossier" : "Place dossier";
}

/** Handoff §9.2: rhymes never show template `whyRelated`; they show the gap in years instead. */
export function bridgeNote(card: BridgeCard, focalYear: Year): string | null {
  if (card.bridgeKind === "unexpected-rhyme") {
    return `${yearGap(card.focalYear, focalYear).toLocaleString()} years apart`;
  }
  if (card.bridgeKind === "same-sky") return null;
  return card.whyRelated;
}

/** Glaze labels are sentence case: "Food & Daily Life" reads as "Food & daily life". */
export function sentenceCase(label: string): string {
  return label.charAt(0).toLocaleUpperCase() + label.slice(1).toLowerCase();
}

const ROMAN = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
  "XIII",
  "XIV",
  "XV",
];

/** Section numerals, 1-based: roman(1) is "I". */
export function roman(n: number): string {
  return ROMAN[n - 1] ?? String(n);
}

const WORDS = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];

/** Small counts read as words in running text: "three stops". */
export function countWord(n: number): string {
  return WORDS[n] ?? n.toLocaleString("en");
}

/** A place name as a map letters it: "Fez / Tangier (Morocco)" becomes "Fez / Tangier". */
export const mapName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim();

/** Compact city population label (`1.25M`, `42k`, `850`). */
export function formatCompactPop(pop: number): string {
  if (pop >= 1_000_000) return `${(pop / 1_000_000).toFixed(2)}M`;
  if (pop >= 1_000) return `${Math.round(pop / 1_000).toLocaleString("en-US")}k`;
  return pop.toLocaleString("en-US");
}

/** Parse a primary source `yearLabel` (e.g. `"44 BCE"`, `"c. 1605 CE"`) into a valid `Year`, or `fallbackYear`. */
export function parseNoteYear(yearLabel: string, fallbackYear: Year): Year {
  const hasBceMarker = /\b(?:BCE|BC)\b/i.test(yearLabel);
  const numMatch = /(?<![\d-])(-?\d{1,4})(?!\d|\s*(?:st|nd|rd|th)\b)/i.exec(yearLabel);
  if (numMatch?.[1]) {
    const raw = Number.parseInt(numMatch[1], 10);
    const signed = hasBceMarker && raw > 0 ? -raw : raw;
    const parsed = YearSchema.safeParse(signed);
    if (parsed.success) return parsed.data;
  }
  return fallbackYear;
}

/** A year as people write it. The era is said only where the figures alone could mislead. */
export function plainYear(year: Year): string {
  return year < 1000 ? formatYear(year) : String(year);
}

/** The chapters every long page ends on. */
export const LAST_CHAPTERS = [
  { id: "evidence", name: "How sure we are", show: true },
  { id: "literature", name: "Read further", show: true },
  { id: "next", name: "Read next", show: true },
];
