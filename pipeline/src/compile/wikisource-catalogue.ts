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
  // Russian and Ukrainian letters are overwhelmingly written west of the Urals; without this the
  // Russian Empire's centre point (in Siberia) would move them to Central Asia.
  ru: "europe",
  uk: "europe",
};

/** The work's own date, else a year in its author's life (`fromLifetime`, labelled as such). */
function datedYear(
  row: WikisourceWorkRow,
): { year: Year; precision: CultureDatePrecision; fromLifetime: boolean } | undefined {
  const own = parseDateYearWithPrecision(row.date);
  if (own !== undefined) return { ...own, fromLifetime: false };
  const born = parseDateYearWithPrecision(row.authorBorn)?.year;
  const died = parseDateYearWithPrecision(row.authorDied)?.year;
  const life = computeLifespanWorkYear(born, died);
  return life === undefined ? undefined : { ...life, fromLifetime: true };
}

/** A page name from its URL; a malformed escape yields undefined instead of stopping the build. */
function pageName(pageUrl: string): string | undefined {
  try {
    return decodeURIComponent(pageUrl.split("/wiki/")[1] ?? "");
  } catch {
    return undefined;
  }
}

function regionOf(
  raw: readonly string[],
): { region: WorldRegion; coords: [number, number] } | undefined {
  for (const point of raw) {
    const coords = parseSparqlPoint(point);
    if (coords !== undefined) return { region: classifyRegionFromCoords(coords), coords };
  }
  return undefined;
}

interface Place {
  region?: WorldRegion;
  coords?: [number, number];
}

/**
 * Where a work belongs, decided once from all its editions: a precise point first; then its
 * country, unless that country's centre falls in Central Asia (the Russian Empire, Tang or Qing
 * China) while the work's Wikisource languages agree on another region; then those languages.
 */
function placeOfWork(rows: readonly WikisourceWorkRow[]): Place {
  const precise = rows.map((r) => regionOf(r.coords)).find((p) => p !== undefined);
  if (precise !== undefined) return precise;
  const langRegions = new Set(rows.flatMap((r) => LANG_REGION[r.lang] ?? []));
  const lang = langRegions.size === 1 ? [...langRegions][0] : undefined;
  const country = rows.map((r) => regionOf(r.countryCoords)?.region).find((g) => g !== undefined);
  if (country !== undefined && (country !== "central-asia-steppe" || lang === undefined)) {
    return { region: country };
  }
  return lang !== undefined ? { region: lang } : {};
}

/** Fame from the number of Wikipedia articles about the work: 0 → 30, 8 → 62, 60 → 89. */
function importanceOf(sitelinks: number): number {
  return Math.min(100, Math.round(30 + 10 * Math.log2(1 + sitelinks)));
}

/** One edition of a placed work → a Culture work, or the reason it is left out. */
function decideWikisourceRow(
  row: WikisourceWorkRow,
  place: Place,
): CultureWork | { rejected: WikisourceRejection } {
  const dated = datedYear(row);
  if (dated === undefined) return { rejected: "undated" };
  if (place.region === undefined) return { rejected: "unplaced" };
  const title = (row.labelEn ?? row.labelNative ?? pageName(row.pageUrl) ?? "")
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
    dateLabel: dated.fromLifetime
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
function editionRank(row: WikisourceWorkRow, region: WorldRegion | undefined): number {
  if (region !== undefined && LANG_REGION[row.lang] === region) return 0;
  return row.lang === "en" ? 1 : 2;
}

/** All rows from all languages → one Culture work per Wikidata work, with counts of what was left out. */
export function compileWikisourceWorks(rows: readonly WikisourceWorkRow[]): {
  works: CultureWork[];
  rejected: Partial<Record<WikisourceRejection, number>>;
} {
  const editions = new Map<string, WikisourceWorkRow[]>();
  for (const row of rows) {
    const group = editions.get(row.qid);
    if (group === undefined) editions.set(row.qid, [row]);
    else group.push(row);
  }
  const works: CultureWork[] = [];
  const rejected: Partial<Record<WikisourceRejection, number>> = {};
  for (const group of editions.values()) {
    const place = placeOfWork(group);
    const ranked = group.toSorted(
      (a, b) => editionRank(a, place.region) - editionRank(b, place.region),
    );
    const decision = decideWikisourceRow(ranked[0] as WikisourceWorkRow, place);
    if ("rejected" in decision)
      rejected[decision.rejected] = (rejected[decision.rejected] ?? 0) + 1;
    else works.push(decision);
  }
  return { works, rejected };
}
