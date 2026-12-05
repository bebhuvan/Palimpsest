import {
  type CultureDatePrecision,
  type CultureMedium,
  type CultureWork,
  CultureWorkSchema,
  classifyRegionFromCoords,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import {
  computeLifespanWorkYear,
  formatCultureDateLabel,
  isBannedTierDWork,
  parseDateYearWithPrecision,
  parseSparqlPoint,
  type WikisourceWorkLang,
  type WikisourceWorkRow,
  WORK_TYPES,
} from "../sources/index.ts";

/**
 * Deciding only: Wikidata rows for Wikisource works → Culture works. One work may sit on several
 * Wikisources (the Analects in Chinese and English); it becomes one record, read in its own
 * language when that Wikisource has it, otherwise in English, otherwise wherever it is.
 */

export type WikisourceRejection = "undated" | "unplaced" | "banned-tier-d" | "invalid";

/** Languages whose Wikisource places a work even when Wikidata gives it no coordinates. */
const LANG_REGION: Partial<Record<WikisourceWorkLang, WorldRegion>> = {
  zh: "east-asia",
  ja: "east-asia",
  ko: "east-asia",
  ar: "west-asia-north-africa",
  fa: "west-asia-north-africa",
  he: "west-asia-north-africa",
  tr: "west-asia-north-africa",
  bn: "south-asia",
  hi: "south-asia",
  sa: "south-asia",
  ta: "south-asia",
  te: "south-asia",
  kn: "south-asia",
  ml: "south-asia",
  mr: "south-asia",
  gu: "south-asia",
  pa: "south-asia",
  or: "south-asia",
  vi: "southeast-asia-oceania",
};

function datedYear(
  row: WikisourceWorkRow,
): { year: Year; precision: CultureDatePrecision } | undefined {
  const own = parseDateYearWithPrecision(row.date);
  if (own !== undefined) return own;
  const born = parseDateYearWithPrecision(row.authorBorn)?.year;
  const died = parseDateYearWithPrecision(row.authorDied)?.year;
  return computeLifespanWorkYear(born, died);
}

function placeOf(row: WikisourceWorkRow): { region?: WorldRegion; coords?: [number, number] } {
  for (const raw of row.coords) {
    const coords = parseSparqlPoint(raw);
    if (coords !== undefined) return { region: classifyRegionFromCoords(coords), coords };
  }
  const region = LANG_REGION[row.lang];
  return region !== undefined ? { region } : {};
}

/** Fame from the number of Wikipedia articles about the work: 0 → 30, 8 → 62, 60 → 89. */
function importanceOf(sitelinks: number): number {
  return Math.min(100, Math.round(30 + 10 * Math.log2(1 + sitelinks)));
}

/** One row → a Culture work, or the reason it is left out. */
function decideWikisourceRow(
  row: WikisourceWorkRow,
): CultureWork | { rejected: WikisourceRejection } {
  const dated = datedYear(row);
  if (dated === undefined) return { rejected: "undated" };
  const place = placeOf(row);
  if (place.region === undefined) return { rejected: "unplaced" };
  const title = (
    row.labelEn ??
    row.labelNative ??
    decodeURIComponent(row.pageUrl.split("/wiki/")[1] ?? "")
  )
    .replace(/_/g, " ")
    .trim();
  const creator = row.authorEn ?? row.authorNative ?? "Anonymous";
  if (isBannedTierDWork(title, creator)) return { rejected: "banned-tier-d" };
  const type = WORK_TYPES[row.type];
  const original =
    row.labelNative !== undefined && row.labelNative !== title ? row.labelNative : undefined;
  const parsed = CultureWorkSchema.safeParse({
    id: `wsw:${row.qid}`,
    title: title.slice(0, 300),
    creator: creator.slice(0, 160),
    year: dated.year,
    dateLabel:
      row.date === undefined
        ? `${formatCultureDateLabel(dated.year, "circa")}, in the author's lifetime`
        : formatCultureDateLabel(dated.year, dated.precision),
    datePrecision: dated.precision,
    medium: type.medium satisfies CultureMedium,
    form: type.form,
    region: place.region,
    lang: row.lang,
    repository: "wikisource",
    pdBasis: "cc-by-sa",
    license: "CC-BY-SA-4.0",
    sourceUrl: row.pageUrl,
    ...(original !== undefined ? { description: `Original title: ${original}`.slice(0, 400) } : {}),
    ...(place.coords !== undefined ? { coords: place.coords } : {}),
    qid: row.qid,
    importance: importanceOf(row.sitelinks),
    citationId: "wikisource",
  });
  return parsed.success ? parsed.data : { rejected: "invalid" };
}

/**
 * Prefer the edition on a Wikisource of the work's own part of the world (the Analects in Chinese),
 * then English, then any other.
 */
function editionRank(row: WikisourceWorkRow): number {
  const home = LANG_REGION[row.lang];
  if (home !== undefined && home === placeOf(row).region) return 0;
  return row.lang === "en" ? 1 : 2;
}

/** All rows from all languages → one Culture work per Wikidata work, with counts of what was left out. */
export function compileWikisourceWorks(rows: readonly WikisourceWorkRow[]): {
  works: CultureWork[];
  rejected: Partial<Record<WikisourceRejection, number>>;
} {
  const best = new Map<string, WikisourceWorkRow>();
  for (const row of rows) {
    const current = best.get(row.qid);
    if (current === undefined || editionRank(row) < editionRank(current)) best.set(row.qid, row);
  }
  const works: CultureWork[] = [];
  const rejected: Partial<Record<WikisourceRejection, number>> = {};
  for (const row of best.values()) {
    const decision = decideWikisourceRow(row);
    if ("rejected" in decision)
      rejected[decision.rejected] = (rejected[decision.rejected] ?? 0) + 1;
    else works.push(decision);
  }
  return { works, rejected };
}
