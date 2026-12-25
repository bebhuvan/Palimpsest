import { z } from "zod";
import type { ArchivesIndex } from "./archives.ts";
import type {
  AtlasIndex,
  EntitySummary,
  HistoricalCity,
  LanguagePoint,
  OriginTrail,
  OriginTrailSummary,
} from "./atlas.ts";
import { CoordsSchema } from "./geo.ts";
import type { PolityIndexEntry } from "./ground.ts";
import { LENS_META, REGION_LABELS, type WorldRegion, WorldRegionSchema } from "./lenses.ts";
import { MUSEUM_PROVIDER_LABELS, QidSchema } from "./provenance.ts";
import { formatYear, formatYearSpan, HISTORY_END, type Year, YearSchema } from "./time.ts";

export const SEARCH_DOC_KINDS = [
  "dossier",
  "entity",
  "trail",
  "polity",
  "city",
  "language",
  "letter",
  "volume",
  "book",
  "table",
  "artifact",
] as const;
export const SearchDocKindSchema = z.enum(SEARCH_DOC_KINDS);
export type SearchDocKind = z.infer<typeof SearchDocKindSchema>;

export const SEARCH_KIND_LABELS: Record<SearchDocKind, string> = {
  dossier: "Stories",
  entity: "People and things",
  trail: "Trails",
  polity: "Realms",
  city: "Cities",
  language: "Languages",
  letter: "Letters",
  volume: "Volumes of letters",
  book: "Books",
  table: "Tables",
  artifact: "Objects",
};

export const SearchHitSchema = z.object({
  id: z.string().min(1),
  kind: SearchDocKindSchema,
  title: z.string().min(1),
  subtitle: z.string().min(1),
  snippet: z.string().optional(),
  slug: z.string().min(1).optional(),
  dossierSlug: z.string().min(1).optional(),
  entitySlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  region: WorldRegionSchema.optional(),
  year: YearSchema.optional(),
  yearEnd: YearSchema.optional(),
  coords: CoordsSchema.optional(),
  qid: QidSchema.optional(),
});
export type SearchHit = z.infer<typeof SearchHitSchema>;

export const SearchResponseSchema = z.object({
  schemaVersion: z.literal(1),
  query: z.string(),
  source: z.enum(["d1-fts5", "static"]),
  total: z.number().int().nonnegative(),
  facets: z.partialRecord(SearchDocKindSchema, z.number().int().nonnegative()),
  hits: z.array(SearchHitSchema),
});
export type SearchResponse = z.infer<typeof SearchResponseSchema>;

export const RuntimeCapabilitiesSchema = z.object({
  schemaVersion: z.literal(1),
  mode: z.enum(["static", "worker-d1"]),
  d1Search: z.boolean(),
  d1Ground: z.boolean(),
  indexedDocs: z.number().int().nonnegative(),
  groundCells: z.number().int().nonnegative(),
});
export type RuntimeCapabilities = z.infer<typeof RuntimeCapabilitiesSchema>;

export interface StaticSearchDoc extends SearchHit {
  body: string;
  weight: number;
}

/** The stretch of time a search is about. `exact` means the whole query was a date. */
export interface SearchTime {
  label: string;
  from: Year;
  to: Year;
  focus: Year;
  exact: boolean;
  region?: WorldRegion;
}

/** The most results one request may ask for. */
export const SEARCH_LIMIT_MAX = 100;

/** Shared by the browser's ranking and the Worker's SQL, so both order a year's records alike. */
export const YEAR_REACH = 50;
export const YEAR_SPAN_GAP = 40;
export const YEAR_HALVING = 25;
export const PERIOD_BOOST = 2.2;

/** Period names people type, with their conventional dates and, where the name is regional, a region. */
const PERIODS: readonly [RegExp, string, Year, Year, WorldRegion?][] = [
  [/^(the )?bronze age$/, "the Bronze Age", -3000, -1200],
  [/^(the )?axial age$/, "the Axial Age", -800, -200],
  [/^late antiquity$/, "late antiquity", 250, 750],
  [/^(the )?(middle ages|medieval( europe)?)$/, "the Middle Ages", 500, 1500, "europe"],
  [/^(the )?islamic golden age$/, "the Islamic Golden Age", 750, 1258, "west-asia-north-africa"],
  [/^(the )?mongol(s| empire)$/, "the Mongol Empire", 1206, 1368],
  [/^(the )?black death$/, "the Black Death", 1346, 1353],
  [/^(the )?renaissance$/, "the Renaissance", 1400, 1600, "europe"],
  [/^(the )?age of (discovery|exploration)$/, "the Age of Discovery", 1415, 1600],
  [/^(the )?scientific revolution$/, "the Scientific Revolution", 1543, 1687, "europe"],
  [/^(the )?(age of )?enlightenment$/, "the Enlightenment", 1685, 1815, "europe"],
  [/^(the )?industrial revolution$/, "the Industrial Revolution", 1760, 1840],
  [/^(the )?french revolution$/, "the French Revolution", 1789, 1799, "europe"],
  [/^(the )?meiji( era| restoration)?$/, "the Meiji era", 1868, 1912, "east-asia"],
  [/^(the )?(first world war|world war (i|1|one))$/, "the First World War", 1914, 1918],
  [/^(the )?(second world war|world war (ii|2|two))$/, "the Second World War", 1939, 1945],
  [/^(the )?cold war$/, "the Cold War", 1947, 1991],
];

function searchSpan(from: number, to: number): SearchTime | null {
  const [a, b] = [YearSchema.safeParse(from), YearSchema.safeParse(to)];
  if (!a.success || !b.success) return null;
  const mid = Math.round((from + to) / 2) || 1;
  const label = from === to ? formatYear(a.data) : formatYearSpan(a.data, b.data);
  return { label, from: a.data, to: b.data, focus: mid, exact: true };
}

type SpanReader = (m: RegExpExecArray) => SearchTime | null;

/** Dates as people type them, each with how its match becomes a span of years. */
const DATE_FORMS: readonly [RegExp, SpanReader][] = [
  [
    /^(?:(?:c|ca|circa|around|in|year|the year) ?)?(\d{1,4}) ?(bce?|ce|ad)?$/,
    ([, digits, era]) => {
      const n = Number(digits);
      // "12" alone is more likely part of a name than a year; "12 CE" is a year.
      if (!era && n < 100) return null;
      const y = era?.startsWith("b") ? -n : n;
      return searchSpan(y, y);
    },
  ],
  [
    /^(?:the )?(\d{2,3}0)s$/,
    ([, digits]) => {
      const n = Number(digits);
      return searchSpan(n, n + (n % 100 === 0 ? 99 : 9));
    },
  ],
  [
    /^(?:the )?(\d{1,2})(?:st|nd|rd|th) century ?(bce?|ce|ad)?$/,
    ([, digits, era]) => {
      const c = Number(digits);
      return era?.startsWith("b")
        ? searchSpan(-c * 100, -(c - 1) * 100 - 1)
        : searchSpan((c - 1) * 100 + 1, Math.min(c * 100, HISTORY_END));
    },
  ],
];

/** Read "1500", "300 BCE", "1920s", "16th century" or "Renaissance" as a time, or null for other text. */
export function readSearchTime(raw: string): SearchTime | null {
  const q = normalizeForMatch(raw).replace(/\./g, "").replace(/\s+/g, " ").trim();
  for (const [pattern, read] of DATE_FORMS) {
    const match = pattern.exec(q);
    if (match) return read(match);
  }
  const period = PERIODS.find(([pattern]) => pattern.test(q));
  if (!period) return null;
  const [, label, from, to, region] = period;
  const focus = Math.round((from + to) / 2);
  return { label, from, to, focus, exact: false, ...(region ? { region } : {}) };
}

const FTS_RESERVED = new Set(["AND", "OR", "NOT", "NEAR"]);

/** Normalize user search text into safe quoted prefix FTS5 tokens (`"tok"*`). */
export function sanitizeFtsQuery(raw: string): string {
  const cleaned = raw.replace(/[^\p{L}\p{N}\s]+/gu, " ").trim();
  if (!cleaned) return "";
  const tokens = cleaned
    .split(/\s+/)
    .filter((tok) => tok.length > 0 && !FTS_RESERVED.has(tok.toUpperCase()));
  if (tokens.length === 0) return "";
  return tokens
    .slice(0, 8)
    .map((tok) => `"${tok}"*`)
    .join(" ");
}

function normalizeForMatch(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function isFullOriginTrail(trail: OriginTrail | OriginTrailSummary): trail is OriginTrail {
  return "stops" in trail;
}

function trailToSearchDoc(t: OriginTrail | OriginTrailSummary): StaticSearchDoc {
  const full = isFullOriginTrail(t);
  const stopCount = full ? t.stops.length : t.stopCount;
  const firstCoords = full ? t.stops[0]?.coords : undefined;
  const extraBody = full
    ? ` ${t.summary} ${t.stops.map((s) => `${s.placeName} ${s.headline}`).join(" ")}`
    : "";
  return {
    id: `trail:${t.slug}`,
    kind: "trail",
    title: `${t.everydayItem} — ${t.title}`,
    subtitle: `${stopCount} stops · ${formatYearSpan(t.yearSpan[0], t.yearSpan[1])}`,
    slug: t.slug,
    year: t.yearSpan[0],
    yearEnd: t.yearSpan[1],
    ...(firstCoords ? { coords: firstCoords } : {}),
    body: `${t.hook}${extraBody}`,
    weight: 3.4,
  };
}

function pushCoreDocs(
  docs: StaticSearchDoc[],
  index: AtlasIndex,
  trails: readonly (OriginTrail | OriginTrailSummary)[],
  entities: readonly EntitySummary[],
): void {
  for (const t of trails) docs.push(trailToSearchDoc(t));
  for (const d of index.dossiers) {
    docs.push({
      id: `dossier:${d.slug}`,
      kind: "dossier",
      title: d.title,
      subtitle: `${REGION_LABELS[d.region]} · ${d.eraLabel} (${formatYear(d.focalYear)})`,
      slug: d.slug,
      dossierSlug: d.slug,
      region: d.region,
      year: d.focalYear,
      yearEnd: d.yearSpan[1],
      coords: d.coords,
      body: `${d.subtitle} ${d.lenses.map((l) => LENS_META[l].label).join(" ")}`,
      weight: 3.2,
    });
  }
  for (const e of entities) {
    docs.push({
      id: `entity:${e.slug}`,
      kind: "entity",
      title: e.name,
      subtitle: `${e.kind} · ${e.subtitle} (${e.dateLabel})`,
      slug: e.slug,
      entitySlug: e.slug,
      dossierSlug: e.primaryDossierSlug,
      region: e.region,
      year: e.focalYear,
      ...(e.coords ? { coords: e.coords } : {}),
      ...(e.qid ? { qid: e.qid } : {}),
      body: `${e.nativeLabel ?? ""} ${e.shortBlurb} ${(e.aliases ?? []).join(" ")}`,
      weight: 2.9,
    });
  }
}

function pushPolityDocs(docs: StaticSearchDoc[], polities: readonly PolityIndexEntry[]): void {
  for (const p of polities) {
    docs.push({
      id: `polity:${p.id}`,
      kind: "polity",
      title: p.name,
      subtitle: `Polity · ${formatYearSpan(p.from, p.to)}${p.qid ? ` · ${p.qid}` : ""}`,
      ...(p.slug ? { slug: p.slug } : {}),
      ...(p.dossierSlug ? { dossierSlug: p.dossierSlug } : {}),
      ...(p.entitySlug ? { entitySlug: p.entitySlug } : {}),
      year: p.from,
      yearEnd: p.to,
      coords: p.coords,
      ...(p.qid ? { qid: p.qid } : {}),
      body: `${p.nativeLabel ?? ""} ${p.summary ?? ""} peak ${formatYear(p.peakYear)}`,
      weight: 2.4,
    });
  }
}

function pushCityDocs(docs: StaticSearchDoc[], cities: readonly HistoricalCity[]): void {
  for (const c of cities) {
    const peak = [...c.samples].sort((a, b) => b[1] - a[1])[0] ?? c.samples[0];
    const first = c.samples[0];
    const last = c.samples[c.samples.length - 1];
    const yearEnd = c.endedYear ?? last?.[0];
    docs.push({
      id: `city:${c.name}:${c.country}`,
      kind: "city",
      title: `${c.name}, ${c.country}`,
      subtitle: peak ? `City · Peak ${peak[1].toLocaleString()} (${formatYear(peak[0])})` : "City",
      ...(c.dossierSlug ? { dossierSlug: c.dossierSlug } : {}),
      ...(c.entitySlug ? { entitySlug: c.entitySlug } : {}),
      ...(first ? { year: first[0] } : {}),
      ...(yearEnd !== undefined ? { yearEnd } : {}),
      coords: c.coords,
      body: `${c.name} ${c.country} urban chronology`,
      weight: 1.7,
    });
  }
}

function pushLanguageDocs(docs: StaticSearchDoc[], languages: readonly LanguagePoint[]): void {
  for (const l of languages) {
    docs.push({
      id: `lang:${l.id}`,
      kind: "language",
      title: l.name,
      subtitle: `${l.isFamilyHomeland ? "Family Homeland" : "Language"} · ${l.family} · ${l.macroarea}`,
      ...(l.activeFrom ? { year: l.activeFrom } : {}),
      ...(l.activeTo ? { yearEnd: l.activeTo } : {}),
      coords: l.coords,
      body: `${l.family} ${l.macroarea} ${l.id}`,
      weight: 1.3,
    });
  }
}

function pushMuseumAndBookDocs(docs: StaticSearchDoc[], archives: ArchivesIndex): void {
  for (const a of archives.museumArtifacts) {
    const provider = MUSEUM_PROVIDER_LABELS[a.provider];
    docs.push({
      id: `artifact:${a.id}`,
      kind: "artifact",
      title: a.title,
      subtitle: `${provider} · ${a.dateLabel} · ${a.origin.name}`,
      ...(a.dossierSlug ? { dossierSlug: a.dossierSlug } : {}),
      ...(a.entitySlug ? { entitySlug: a.entitySlug } : {}),
      region: a.region,
      year: a.focalYear,
      yearEnd: a.yearSpan[1],
      coords: a.origin.coords,
      ...(a.qid ? { qid: a.qid } : {}),
      body: `${a.creatorOrCulture} ${a.medium} ${a.repository} ${a.description}`,
      weight: 2.3,
    });
  }
  for (const b of archives.aksharaBooks) {
    docs.push({
      id: `book:${b.bookId}`,
      kind: "book",
      title: b.title,
      subtitle: `${b.authors[0] ?? "Project Akshara"} (${b.publicationYear}) · ${b.tablesCount} tables`,
      ...(b.linkedDossierSlug ? { dossierSlug: b.linkedDossierSlug } : {}),
      region: b.region,
      year: b.focalYear,
      coords: b.coords,
      body: `${b.subtitle ?? ""} ${b.sampleTableCaptions.join(" ")}`,
      weight: 2.1,
    });
  }
}

function pushEpistolaryDocs(docs: StaticSearchDoc[], archives: ArchivesIndex): void {
  for (const d of archives.postmarkDispatches) {
    const parties = d.recipient ? `${d.sender} → ${d.recipient}` : d.sender;
    docs.push({
      id: `letter:${d.id}`,
      kind: "letter",
      title: parties,
      subtitle: `${d.dateline} · ${d.origin.name} · ${d.volumeTitle}`,
      ...(d.dossierSlug ? { dossierSlug: d.dossierSlug } : {}),
      year: d.year,
      coords: d.origin.coords,
      body: `${d.origin.name} ${d.destination?.name ?? ""} ${d.incipit}`,
      weight: 2.1,
    });
  }
  for (const v of archives.paperLanternsVolumes) {
    docs.push({
      id: `volume:${v.bookId}`,
      kind: "volume",
      title: v.title,
      subtitle: `${v.authorOrEditor} · ${v.letterCount.toLocaleString()} letters (${v.publicationYear})`,
      ...(v.linkedDossierSlug ? { dossierSlug: v.linkedDossierSlug } : {}),
      region: v.region,
      ...(v.yearSpan ? { year: v.yearSpan[0], yearEnd: v.yearSpan[1] } : {}),
      body: `${v.sampleSenders.join(" ")} ${v.collection}`,
      weight: 2.0,
    });
  }
}

/** Build the unified client-side search index across all loaded static API v1 datasets. */
export function buildStaticSearchCorpus(input: {
  index: AtlasIndex;
  trails: readonly (OriginTrail | OriginTrailSummary)[];
  entities: readonly EntitySummary[];
  polities: readonly PolityIndexEntry[];
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  archives: ArchivesIndex | null;
}): StaticSearchDoc[] {
  const docs: StaticSearchDoc[] = [];
  pushCoreDocs(docs, input.index, input.trails, input.entities);
  pushPolityDocs(docs, input.polities);
  pushCityDocs(docs, input.cities);
  pushLanguageDocs(docs, input.languages);
  if (input.archives) {
    pushMuseumAndBookDocs(docs, input.archives);
    pushEpistolaryDocs(docs, input.archives);
  }
  return docs;
}

function matchesFilters(
  doc: StaticSearchDoc,
  region?: WorldRegion,
  yearFrom?: Year,
  yearTo?: Year,
): boolean {
  if (region && doc.region !== region) return false;
  if (yearFrom !== undefined) {
    const docEnd = doc.yearEnd ?? doc.year;
    if (docEnd === undefined || docEnd < yearFrom) return false;
  }
  if (yearTo !== undefined) {
    if (doc.year === undefined || doc.year > yearTo) return false;
  }
  return true;
}

/** Whole word 1, start of a word 0.65, absent 0. Letters inside a word never count: "art" is not in "party". */
function wordMatch(text: string, token: string): number {
  // Scripts written without spaces have no word starts to look for.
  if (/[\u0900-\uffff]/.test(token)) return text.includes(token) ? 1 : 0;
  let best = 0;
  for (let at = text.indexOf(token); at !== -1; at = text.indexOf(token, at + 1)) {
    if (at > 0 && /[\p{L}\p{N}]/u.test(text.charAt(at - 1))) continue;
    if (!/[\p{L}\p{N}]/u.test(text.charAt(at + token.length))) return 1;
    best = 0.65;
  }
  return best;
}

function scoreDocTokens(
  doc: StaticSearchDoc,
  tokens: readonly string[],
  rawNorm: string,
  time: SearchTime | null,
): number {
  if (tokens.length === 0) return doc.weight;
  const titleNorm = normalizeForMatch(doc.title);
  const fields = [
    { text: titleNorm, points: 12 },
    { text: normalizeForMatch(doc.subtitle), points: 6 },
    { text: normalizeForMatch(doc.body), points: 3 },
  ];

  let score = 0;
  for (const tok of tokens) {
    const best = Math.max(...fields.map((f) => wordMatch(f.text, tok) * f.points));
    if (best === 0) return 0;
    score += best;
  }
  if (titleNorm === rawNorm) score += 25;
  else if (wordMatch(titleNorm, rawNorm) === 1) score += titleNorm.startsWith(rawNorm) ? 10 : 5;
  const inPeriod =
    time !== null &&
    doc.year !== undefined &&
    doc.year >= time.from &&
    doc.year <= time.to &&
    (!time.region || doc.region === time.region);
  return score * doc.weight * (inPeriod ? PERIOD_BOOST : 1);
}

/** How close a record is to the years asked for, weighted by kind; 0 when it lies outside them. */
function scoreDocYear(doc: StaticSearchDoc, time: SearchTime): number {
  if (doc.year === undefined) return 0;
  const contains = doc.year <= time.to && (doc.yearEnd ?? doc.year) >= time.from;
  const gap = Math.abs(doc.year - time.focus);
  if (!contains && gap > YEAR_REACH) return 0;
  return doc.weight / (1 + (contains ? Math.min(gap, YEAR_SPAN_GAP) : gap) / YEAR_HALVING);
}

/** Filter, rank, and compute per-kind facet counts over the static search corpus. */
export function rankStaticSearch(
  docs: readonly StaticSearchDoc[],
  opts: {
    query: string;
    kind?: SearchDocKind | undefined;
    region?: WorldRegion | undefined;
    yearFrom?: Year | undefined;
    yearTo?: Year | undefined;
    limit?: number | undefined;
  },
): SearchResponse {
  const rawNorm = normalizeForMatch(opts.query.trim());
  const tokens = rawNorm
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const limit = Math.max(1, Math.min(SEARCH_LIMIT_MAX, opts.limit ?? 20));
  const time = readSearchTime(opts.query);
  const facets: Partial<Record<SearchDocKind, number>> = {};
  const matched: { doc: StaticSearchDoc; score: number }[] = [];

  for (const doc of docs) {
    if (!matchesFilters(doc, opts.region, opts.yearFrom, opts.yearTo)) continue;
    const score = time?.exact
      ? scoreDocYear(doc, time)
      : scoreDocTokens(doc, tokens, rawNorm, time);
    if (score <= 0) continue;
    facets[doc.kind] = (facets[doc.kind] ?? 0) + 1;
    if (opts.kind && doc.kind !== opts.kind) continue;
    matched.push({ doc, score });
  }

  matched.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title));
  const hits = matched.slice(0, limit).map(({ doc }) => {
    const { body: _body, weight: _weight, ...hit } = doc;
    return hit;
  });
  return {
    schemaVersion: 1,
    query: opts.query,
    source: "static",
    total: matched.length,
    facets,
    hits,
  };
}
