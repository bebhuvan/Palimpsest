import {
  CULTURE_REPOSITORY_LABELS,
  type CultureMedium,
  CultureMediumSchema,
  type CultureQueryResponse,
  CultureQueryResponseSchema,
  type CultureRepository,
  type CultureWork,
  CultureWorkSchema,
  defaultCultureWindowForYear,
  emptyCultureMediumCounts,
  emptyCultureRegionCounts,
  type SourceCitation,
  type SourceKind,
  sanitizeFtsQuery,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  YearSchema,
  type YearZeitgeist,
  YearZeitgeistSchema,
} from "@palimpsest/schema";
import { errorResponse, jsonResponse, readEdgeCache, writeEdgeCache } from "./http.ts";

interface FacetRow {
  key: string;
  n: number;
}

interface CultureWorkRow {
  payload_json: string;
}

interface ZeitgeistRow {
  json: string;
}

interface ParsedCultureParams {
  year: Year;
  /** Named works (a year overview's threads cite theirs by id); when set, the rest is ignored. */
  ids?: string[];
  window: number;
  medium?: CultureMedium;
  region?: WorldRegion;
  q: string;
  limit: number;
  offset: number;
}

const DEFAULT_YEAR: Year = 1605;
const DEFAULT_LIMIT = 48;
const WORLD_REGION_SET = new Set<string>(WORLD_REGIONS);
/** A thread names at most a handful of works; a year's three threads together stay under this. */
const MAX_IDS = 24;
const WORK_ID = /^[\w.:\-/]{1,160}$/;

function repoToSource(repo: CultureRepository): SourceKind {
  if (repo === "wikimedia-commons") return "commons";
  if (
    repo === "met" ||
    repo === "cma" ||
    repo === "aic" ||
    repo === "smithsonian" ||
    repo === "nomisma"
  ) {
    return "museum-cc0";
  }
  return repo;
}

function parseIntInRange(
  raw: string | null,
  fallback: number,
  min: number,
  max: number,
): number | null {
  if (raw === null || raw.trim() === "") return fallback;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
}

function parseYearParam(rawYear: string | null): Year | null {
  if (rawYear === null || rawYear.trim() === "") return DEFAULT_YEAR;
  const res = YearSchema.safeParse(Number(rawYear));
  return res.success ? res.data : null;
}

function parseFilterParam<T>(
  raw: string | null,
  parse: (value: string) => { success: true; data: T } | { success: false },
): T | undefined | null {
  const trimmed = raw?.trim() ?? "";
  if (trimmed === "" || trimmed === "all") return undefined;
  const res = parse(trimmed);
  return res.success ? res.data : null;
}

function parseCultureParams(url: URL): ParsedCultureParams | Response {
  const params = url.searchParams;
  const year = parseYearParam(params.get("year"));
  if (year === null) return errorResponse(400, "Invalid year parameter");

  const window = parseIntInRange(params.get("window"), defaultCultureWindowForYear(year), 0, 500);
  if (window === null) return errorResponse(400, "Invalid window parameter");

  const limit = parseIntInRange(params.get("limit"), DEFAULT_LIMIT, 1, 100);
  if (limit === null) return errorResponse(400, "Invalid limit parameter");

  // Deep offsets make D1 read every skipped row; no reader pages past 1,000 works.
  const offset = parseIntInRange(params.get("offset"), 0, 0, 1_000);
  if (offset === null) return errorResponse(400, "Invalid offset parameter");

  const medium = parseFilterParam(params.get("medium"), (v) => CultureMediumSchema.safeParse(v));
  if (medium === null) return errorResponse(400, "Invalid culture medium");

  const region = parseFilterParam(params.get("region"), (v) =>
    WORLD_REGION_SET.has(v) ? { success: true, data: v as WorldRegion } : { success: false },
  );
  if (region === null) return errorResponse(400, "Invalid world region");

  const rawIds = params.get("ids");
  let ids: string[] | undefined;
  if (rawIds !== null && rawIds.trim() !== "") {
    ids = [...new Set(rawIds.split(",").map((id) => id.trim()))].filter((id) => id !== "");
    if (ids.length > MAX_IDS || !ids.every((id) => WORK_ID.test(id))) {
      return errorResponse(400, "Invalid ids parameter");
    }
  }

  return {
    year,
    window,
    ...(ids ? { ids } : {}),
    q: (params.get("q") ?? "").trim(),
    limit,
    offset,
    ...(medium !== undefined ? { medium } : {}),
    ...(region !== undefined ? { region } : {}),
  };
}

function buildFilterClause(
  params: ParsedCultureParams,
  ftsQuery: string,
  includeMedium: boolean,
  includeRegion: boolean,
): { whereSql: string; bindings: Array<string | number> } {
  const conditions = ["w.year >= ?", "w.year <= ?"];
  const bindings: Array<string | number> = [
    params.year - params.window,
    params.year + params.window,
  ];
  if (ftsQuery.length > 0) {
    conditions.push("culture_fts MATCH ?");
    bindings.push(ftsQuery);
  }
  if (includeMedium && params.medium) {
    conditions.push("w.medium = ?");
    bindings.push(params.medium);
  }
  if (includeRegion && params.region) {
    conditions.push("w.region = ?");
    bindings.push(params.region);
  }
  return { whereSql: `WHERE ${conditions.join(" AND ")}`, bindings };
}

function isMissingTableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /no such table/i.test(message);
}

async function isCultureSeeded(db: D1Database): Promise<boolean> {
  try {
    const row = await db
      .prepare("SELECT 1 AS ok FROM culture_works LIMIT 1")
      .first<{ ok: number }>();
    return row !== null;
  } catch (error) {
    if (isMissingTableError(error)) return false;
    throw error;
  }
}

function buildResponseSources(
  works: readonly CultureWork[],
  zeitgeist: YearZeitgeist | undefined,
): SourceCitation[] {
  const map = new Map<string, SourceCitation>();
  for (const work of works) {
    if (map.has(work.citationId)) continue;
    map.set(work.citationId, {
      id: work.citationId,
      source: repoToSource(work.repository),
      title: CULTURE_REPOSITORY_LABELS[work.repository],
      url: work.sourceUrl,
      license: work.license,
      pdBasis: work.pdBasis,
    });
  }
  for (const citId of zeitgeist?.citations ?? []) {
    if (map.has(citId)) continue;
    map.set(citId, {
      id: citId,
      source: "wikisource",
      title: "Primary Cultural Archive Synthesis",
      license: "CC BY-SA 4.0 / Public Domain",
      pdBasis: "cc-by-sa",
    });
  }
  return [...map.values()];
}

function parseFacetResults(
  mediaRows: readonly FacetRow[],
  regionRows: readonly FacetRow[],
  selectedMedium: CultureMedium | undefined,
): {
  media: Record<CultureMedium, number>;
  regions: Record<WorldRegion, number>;
  total: number;
} {
  const media = emptyCultureMediumCounts();
  let mediaTotal = 0;
  for (const row of mediaRows) {
    const parsed = CultureMediumSchema.safeParse(row.key);
    if (!parsed.success) continue;
    const count = Number(row.n);
    media[parsed.data] = count;
    mediaTotal += count;
  }

  const regions = emptyCultureRegionCounts();
  for (const row of regionRows) {
    if (!WORLD_REGION_SET.has(row.key)) continue;
    regions[row.key as WorldRegion] = Number(row.n);
  }

  return { media, regions, total: selectedMedium ? media[selectedMedium] : mediaTotal };
}

async function runCultureBatch(
  db: D1Database,
  parsed: ParsedCultureParams,
  ftsQuery: string,
): Promise<D1Result[] | null> {
  const fromClause =
    ftsQuery.length > 0
      ? "FROM culture_fts JOIN culture_works w ON w.rowid = culture_fts.rowid"
      : "FROM culture_works w";
  const mediaFilter = buildFilterClause(parsed, ftsQuery, false, true);
  const regionFilter = buildFilterClause(parsed, ftsQuery, true, false);
  const worksFilter = buildFilterClause(parsed, ftsQuery, true, true);
  const orderClause =
    ftsQuery.length > 0
      ? "ORDER BY bm25(culture_fts) ASC, w.importance DESC, ABS(w.year - ?) ASC, w.id ASC"
      : "ORDER BY w.importance DESC, ABS(w.year - ?) ASC, w.year ASC, w.id ASC";

  const stmts = [
    db
      .prepare(
        `SELECT w.medium AS key, COUNT(*) AS n ${fromClause} ${mediaFilter.whereSql} GROUP BY w.medium`,
      )
      .bind(...mediaFilter.bindings),
    db
      .prepare(
        `SELECT w.region AS key, COUNT(*) AS n ${fromClause} ${regionFilter.whereSql} GROUP BY w.region`,
      )
      .bind(...regionFilter.bindings),
    db
      .prepare(
        `SELECT w.payload_json ${fromClause} ${worksFilter.whereSql} ${orderClause} LIMIT ? OFFSET ?`,
      )
      .bind(...worksFilter.bindings, parsed.year, parsed.limit, parsed.offset),
    db.prepare("SELECT json FROM culture_zeitgeist WHERE year = ? LIMIT 1").bind(parsed.year),
  ];

  try {
    return await db.batch(stmts);
  } catch (error) {
    if (isMissingTableError(error)) return null;
    throw error;
  }
}

function buildEmptyCultureResponse(year: Year, window: number): CultureQueryResponse {
  return CultureQueryResponseSchema.parse({
    schemaVersion: 1,
    source: "d1",
    year,
    window,
    total: 0,
    facets: { media: emptyCultureMediumCounts(), regions: emptyCultureRegionCounts() },
    works: [],
    sources: [],
  });
}

function buildCulturePayload(
  parsed: ParsedCultureParams,
  batchResults: readonly D1Result[],
): { total: number; payload: CultureQueryResponse } {
  const [mediaRes, regionRes, worksRes, zeitRes] = batchResults;
  const facets = parseFacetResults(
    (mediaRes?.results ?? []) as FacetRow[],
    (regionRes?.results ?? []) as FacetRow[],
    parsed.medium,
  );
  const works = ((worksRes?.results ?? []) as CultureWorkRow[]).map((row) =>
    CultureWorkSchema.parse(JSON.parse(row.payload_json)),
  );
  const zeitRow = (zeitRes?.results?.[0] as ZeitgeistRow | undefined) ?? undefined;
  const zeitgeist = zeitRow ? YearZeitgeistSchema.parse(JSON.parse(zeitRow.json)) : undefined;

  return {
    total: facets.total,
    payload: CultureQueryResponseSchema.parse({
      schemaVersion: 1,
      source: "d1",
      year: parsed.year,
      window: parsed.window,
      total: facets.total,
      facets: { media: facets.media, regions: facets.regions },
      works,
      ...(zeitgeist ? { zeitgeist } : {}),
      sources: buildResponseSources(works, zeitgeist),
    }),
  };
}

/** The named works, in the order asked for; ids the index does not hold are left out. */
async function queryWorksById(
  db: D1Database,
  year: Year,
  window: number,
  ids: readonly string[],
): Promise<CultureQueryResponse> {
  const marks = ids.map(() => "?").join(",");
  const rows = await db
    .prepare(`SELECT id, payload_json FROM culture_works WHERE id IN (${marks})`)
    .bind(...ids)
    .all<{ id: string; payload_json: string }>();
  const byId = new Map(
    (rows.results ?? []).map((row) => [
      row.id,
      CultureWorkSchema.parse(JSON.parse(row.payload_json)),
    ]),
  );
  const works = ids.flatMap((id) => byId.get(id) ?? []);
  return CultureQueryResponseSchema.parse({
    ...buildEmptyCultureResponse(year, window),
    total: works.length,
    works,
    sources: buildResponseSources(works, undefined),
  });
}

/**
 * Query D1 `culture_works`, `culture_fts`, and `culture_zeitgeist` for works matching a year window,
 * optional medium/region facets, and optional FTS5 full-text query, failing over to 503 if unseeded.
 */
export async function handleCultureRequest(
  url: URL,
  db: D1Database,
  request?: Request,
  ctx?: ExecutionContext,
): Promise<Response> {
  const parsed = parseCultureParams(url);
  if (parsed instanceof Response) return parsed;

  const edgeCache = request?.method === "GET" ? readEdgeCache() : undefined;
  const cached = edgeCache && request ? await edgeCache.match(request) : undefined;
  if (cached) return cached;

  if (parsed.ids) {
    const res = jsonResponse(await queryWorksById(db, parsed.year, parsed.window, parsed.ids));
    await writeEdgeCache(edgeCache, request, res, ctx);
    return res;
  }

  const ftsQuery = sanitizeFtsQuery(parsed.q);
  if (parsed.q.length > 0 && ftsQuery === "") {
    if (!(await isCultureSeeded(db))) return errorResponse(503, "culture index unseeded");
    const res = jsonResponse(buildEmptyCultureResponse(parsed.year, parsed.window));
    await writeEdgeCache(edgeCache, request, res, ctx);
    return res;
  }

  const batchResults = await runCultureBatch(db, parsed, ftsQuery);
  if (!batchResults) return errorResponse(503, "culture index unseeded");

  const { total, payload } = buildCulturePayload(parsed, batchResults);
  if (total === 0 && !(await isCultureSeeded(db))) {
    return errorResponse(503, "culture index unseeded");
  }

  const response = jsonResponse(payload);
  await writeEdgeCache(edgeCache, request, response, ctx);
  return response;
}
