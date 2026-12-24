import {
  PERIOD_BOOST,
  readSearchTime,
  SEARCH_LIMIT_MAX,
  type SearchDocKind,
  SearchDocKindSchema,
  type SearchHit,
  SearchResponseSchema,
  type SearchTime,
  sanitizeFtsQuery,
  WORLD_REGIONS,
  type WorldRegion,
  YEAR_HALVING,
  YEAR_REACH,
  YEAR_SPAN_GAP,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { errorResponse, jsonResponse } from "./http.ts";

interface FacetRow {
  kind: string;
  n: number;
}

interface SearchDocRow {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  snippet: string | null;
  slug: string | null;
  dossier_slug: string | null;
  entity_slug: string | null;
  region: string | null;
  year_start: number | null;
  year_end: number | null;
  lon: number | null;
  lat: number | null;
  qid: string | null;
}

interface ParsedSearchParams {
  q: string;
  kind?: SearchDocKind;
  region?: WorldRegion;
  yearFrom?: Year;
  yearTo?: Year;
  limit: number;
}

const WORLD_REGION_SET = new Set<string>(WORLD_REGIONS);

function parseOptionalParam<T>(
  raw: string | null,
  parse: (value: string) => { success: true; data: T } | { success: false },
): T | undefined | null {
  if (raw === null || raw.trim() === "") return undefined;
  const result = parse(raw);
  return result.success ? result.data : null;
}

function parseSearchParams(url: URL): ParsedSearchParams | Response {
  const params = url.searchParams;
  const q = params.get("q") ?? "";

  const kind = parseOptionalParam(params.get("kind"), (v) => SearchDocKindSchema.safeParse(v));
  if (kind === null) return errorResponse(400, "Invalid search kind");

  const region = parseOptionalParam(params.get("region"), (v) =>
    WORLD_REGION_SET.has(v) ? { success: true, data: v as WorldRegion } : { success: false },
  );
  if (region === null) return errorResponse(400, "Invalid world region");

  const yearFrom = parseOptionalParam(params.get("from"), (v) => YearSchema.safeParse(Number(v)));
  if (yearFrom === null) return errorResponse(400, "Invalid 'from' year");

  const yearTo = parseOptionalParam(params.get("to"), (v) => YearSchema.safeParse(Number(v)));
  if (yearTo === null) return errorResponse(400, "Invalid 'to' year");

  const rawLimit = params.get("limit");
  const parsedLimit = rawLimit && rawLimit.trim() !== "" ? Number(rawLimit) : 20;
  const limit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(SEARCH_LIMIT_MAX, Math.trunc(parsedLimit)))
    : 20;

  return {
    q,
    limit,
    ...(kind !== undefined ? { kind } : {}),
    ...(region !== undefined ? { region } : {}),
    ...(yearFrom !== undefined ? { yearFrom } : {}),
    ...(yearTo !== undefined ? { yearTo } : {}),
  };
}

function buildWhereClause(
  ftsQuery: string,
  filters: ParsedSearchParams,
  includeKind: boolean,
  time: SearchTime | null,
): { whereSql: string; bindings: (string | number)[] } {
  const conditions: string[] = [
    "(d.slug IS NOT NULL OR d.dossier_slug IS NOT NULL OR d.entity_slug IS NOT NULL OR (d.lon IS NOT NULL AND d.lat IS NOT NULL))",
  ];
  const bindings: (string | number)[] = [];
  if (time?.exact) {
    conditions.push(
      "((d.year_start <= ? AND COALESCE(d.year_end, d.year_start) >= ?) OR ABS(d.year_start - ?) <= ?)",
    );
    bindings.push(time.to, time.from, time.focus, YEAR_REACH);
  } else if (ftsQuery.length > 0) {
    conditions.push("search_fts MATCH ?");
    bindings.push(ftsQuery);
  }
  if (includeKind && filters.kind) {
    conditions.push("d.kind = ?");
    bindings.push(filters.kind);
  }
  if (filters.region) {
    conditions.push("d.region = ?");
    bindings.push(filters.region);
  }
  if (filters.yearFrom !== undefined) {
    conditions.push("COALESCE(d.year_end, d.year_start) >= ?");
    bindings.push(filters.yearFrom);
  }
  if (filters.yearTo !== undefined) {
    conditions.push("d.year_start <= ?");
    bindings.push(filters.yearTo);
  }
  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    bindings,
  };
}

function setNonEmpty<K extends keyof SearchHit>(
  hit: SearchHit,
  key: K,
  value: string | null,
): void {
  if (value && value.length > 0) {
    hit[key] = value as SearchHit[K];
  }
}

function rowToSearchHit(row: SearchDocRow): SearchHit {
  const hit: SearchHit = {
    id: row.id,
    kind: row.kind as SearchDocKind,
    title: row.title,
    subtitle: row.subtitle,
  };
  setNonEmpty(hit, "snippet", row.snippet);
  setNonEmpty(hit, "slug", row.slug);
  setNonEmpty(hit, "dossierSlug", row.dossier_slug);
  setNonEmpty(hit, "entitySlug", row.entity_slug);
  setNonEmpty(hit, "region", row.region);
  setNonEmpty(hit, "qid", row.qid);
  if (row.year_start !== null) hit.year = row.year_start as Year;
  if (row.year_end !== null) hit.yearEnd = row.year_end as Year;
  if (row.lon !== null && row.lat !== null) hit.coords = [row.lon, row.lat];
  return hit;
}

/**
 * A date lists records by how near they are to it. Words rank by text, lifted when the title is or
 * opens with the query, or when the record belongs to the period named. bm25 is negative: lower is better.
 */
function buildOrderClause(
  q: string,
  hasText: boolean,
  time: SearchTime | null,
): { sql: string; bindings: (string | number)[] } {
  if (time?.exact) {
    return {
      sql: `ORDER BY d.weight / (1.0 + MIN(ABS(d.year_start - ?), CASE WHEN d.year_start <= ? AND COALESCE(d.year_end, d.year_start) >= ? THEN ${YEAR_SPAN_GAP} ELSE 99999 END) / ${YEAR_HALVING}.0) DESC, d.title ASC`,
      bindings: [time.focus, time.to, time.from],
    };
  }
  if (!hasText) return { sql: "ORDER BY d.weight DESC, d.title ASC", bindings: [] };
  const title = q.trim().toLowerCase();
  const bindings: (string | number)[] = [title, title];
  let period = "";
  if (time) {
    period = ` * CASE WHEN d.year_start BETWEEN ? AND ?${time.region ? " AND d.region = ?" : ""} THEN ${PERIOD_BOOST} ELSE 1 END`;
    bindings.push(time.from, time.to, ...(time.region ? [time.region] : []));
  }
  return {
    sql: `ORDER BY (bm25(search_fts, 8.0, 3.0, 1.0) * d.weight * CASE WHEN lower(d.title) = ? THEN 3 WHEN instr(lower(d.title), ?) = 1 THEN 1.6 ELSE 1 END${period}) ASC, d.weight DESC, d.title ASC`,
    bindings,
  };
}

export async function handleSearchRequest(url: URL, db: D1Database): Promise<Response> {
  const parsed = parseSearchParams(url);
  if (parsed instanceof Response) return parsed;

  const time = readSearchTime(parsed.q);
  // A date is answered from the years themselves, so its digits are not also matched as text.
  const ftsQuery = time?.exact ? "" : sanitizeFtsQuery(parsed.q);
  if (!time?.exact && parsed.q.trim().length > 0 && ftsQuery === "") {
    return jsonResponse(
      SearchResponseSchema.parse({
        schemaVersion: 1,
        query: parsed.q,
        source: "d1-fts5",
        total: 0,
        facets: {},
        hits: [],
      }),
    );
  }

  const facetWhere = buildWhereClause(ftsQuery, parsed, false, time);
  const hitWhere = buildWhereClause(ftsQuery, parsed, true, time);
  const fromClause =
    ftsQuery.length > 0
      ? "FROM search_fts JOIN search_docs d ON d.rowid = search_fts.rowid"
      : "FROM search_docs d";
  const snippetCol =
    ftsQuery.length > 0 ? "snippet(search_fts, 2, '', '', '…', 18) AS snippet" : "NULL AS snippet";
  const order = buildOrderClause(parsed.q, ftsQuery.length > 0, time);

  const facetStmt = db
    .prepare(
      `SELECT d.kind AS kind, COUNT(*) AS n ${fromClause} ${facetWhere.whereSql} GROUP BY d.kind`,
    )
    .bind(...facetWhere.bindings);
  const hitStmt = db
    .prepare(
      `SELECT d.id, d.kind, d.title, d.subtitle, ${snippetCol}, d.slug, d.dossier_slug, d.entity_slug, d.region, d.year_start, d.year_end, d.lon, d.lat, d.qid ${fromClause} ${hitWhere.whereSql} ${order.sql} LIMIT ?`,
    )
    .bind(...hitWhere.bindings, ...order.bindings, parsed.limit);

  const [facetRes, hitRes] = await db.batch([facetStmt, hitStmt]);
  const facetRows = (facetRes?.results ?? []) as FacetRow[];
  const hitRows = (hitRes?.results ?? []) as SearchDocRow[];

  const facets: Partial<Record<SearchDocKind, number>> = {};
  let totalAll = 0;
  for (const row of facetRows) {
    const kindRes = SearchDocKindSchema.safeParse(row.kind);
    if (!kindRes.success) continue;
    const count = Number(row.n);
    facets[kindRes.data] = count;
    totalAll += count;
  }

  const total = parsed.kind ? (facets[parsed.kind] ?? 0) : totalAll;
  const payload = SearchResponseSchema.parse({
    schemaVersion: 1,
    query: parsed.q,
    source: "d1-fts5",
    total,
    facets,
    hits: hitRows.map(rowToSearchHit),
  });
  return jsonResponse(payload);
}
