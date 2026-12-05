import {
  defaultCultureWindowForYear,
  emptyCultureRegionCounts,
  type LibraryAxis,
  LibraryAxisSchema,
  LibraryBookSchema,
  LibraryQueryResponseSchema,
  sanitizeFtsQuery,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { errorResponse, jsonResponse } from "./http.ts";

interface LibraryParams {
  year: Year;
  window: number;
  axis: LibraryAxis;
  region?: WorldRegion;
  q: string;
  limit: number;
  offset: number;
}

const WORLD_REGION_SET = new Set<string>(WORLD_REGIONS);

function intParam(raw: string | null, fallback: number, min: number, max: number): number | null {
  if (raw === null || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function parseLibraryParams(url: URL): LibraryParams | Response {
  const p = url.searchParams;
  const year = YearSchema.safeParse(Number(p.get("year") ?? "1605"));
  if (!year.success) return errorResponse(400, "Invalid year parameter");
  const window = intParam(p.get("window"), defaultCultureWindowForYear(year.data), 0, 500);
  const limit = intParam(p.get("limit"), 24, 1, 60);
  // Deep offsets make D1 read every skipped row; no reader pages past 600 books.
  const offset = intParam(p.get("offset"), 0, 0, 600);
  if (window === null || limit === null || offset === null) {
    return errorResponse(400, "Invalid window, limit or offset");
  }
  const axis = LibraryAxisSchema.safeParse(p.get("axis") ?? "printed");
  if (!axis.success) return errorResponse(400, "Invalid axis");
  const region = p.get("region")?.trim() ?? "";
  if (region !== "" && region !== "all" && !WORLD_REGION_SET.has(region)) {
    return errorResponse(400, "Invalid world region");
  }
  return {
    year: year.data,
    window,
    axis: axis.data,
    q: (p.get("q") ?? "").trim(),
    limit,
    offset,
    ...(WORLD_REGION_SET.has(region) ? { region: region as WorldRegion } : {}),
  };
}

function whereClause(
  params: LibraryParams,
  fts: string,
  withRegion: boolean,
): { sql: string; bindings: Array<string | number> } {
  const lo = params.year - params.window;
  const hi = params.year + params.window;
  const conditions =
    params.axis === "printed"
      ? ["b.printed_uncertain = 0", "b.printed_year BETWEEN ? AND ?"]
      : ["b.about_from <= ?", "b.about_to >= ?"];
  const bindings: Array<string | number> = params.axis === "printed" ? [lo, hi] : [hi, lo];
  if (fts !== "") {
    conditions.push("library_fts MATCH ?");
    bindings.push(fts);
  }
  if (withRegion && params.region !== undefined) {
    conditions.push("b.region = ?");
    bindings.push(params.region);
  }
  return { sql: `WHERE ${conditions.join(" AND ")}`, bindings };
}

/** Per-region counts for the shelf, and the total for the chosen region (or all books). */
function countRegions(
  rows: readonly unknown[],
  chosen: WorldRegion | undefined,
): { regions: Record<WorldRegion, number>; total: number } {
  const regions = emptyCultureRegionCounts();
  let total = 0;
  for (const row of rows as Array<{ key: string | null; n: number }>) {
    const n = Number(row.n);
    if (chosen === undefined || row.key === chosen) total += n;
    if (row.key !== null && WORLD_REGION_SET.has(row.key)) regions[row.key as WorldRegion] = n;
  }
  return { regions, total };
}

/**
 * Books from the scanning libraries for a year: printed within the window (`axis=printed`), or
 * about a period overlapping it (`axis=about`), most-read first, with per-region counts.
 */
export async function handleLibraryRequest(
  url: URL,
  db: D1Database | undefined,
): Promise<Response> {
  if (db === undefined) return errorResponse(503, "library index not configured");
  const params = parseLibraryParams(url);
  if (params instanceof Response) return params;
  const fts = sanitizeFtsQuery(params.q);
  const from =
    fts !== ""
      ? "FROM library_fts JOIN library_books b ON b.rowid = library_fts.rowid"
      : "FROM library_books b";
  const all = whereClause(params, fts, false);
  const filtered = whereClause(params, fts, true);
  let results: D1Result[];
  try {
    results = await db.batch([
      db
        .prepare(`SELECT b.region AS key, COUNT(*) AS n ${from} ${all.sql} GROUP BY b.region`)
        .bind(...all.bindings),
      db
        .prepare(
          `SELECT b.payload_json ${from} ${filtered.sql} ORDER BY b.importance DESC, b.id ASC LIMIT ? OFFSET ?`,
        )
        .bind(...filtered.bindings, params.limit, params.offset),
    ]);
  } catch (error) {
    if (/no such table/i.test(error instanceof Error ? error.message : String(error))) {
      return errorResponse(503, "library index unseeded");
    }
    throw error;
  }
  const { regions, total } = countRegions(results[0]?.results ?? [], params.region);
  const books = ((results[1]?.results ?? []) as Array<{ payload_json: string }>).map((row) =>
    LibraryBookSchema.parse(JSON.parse(row.payload_json)),
  );
  return jsonResponse(
    LibraryQueryResponseSchema.parse({
      schemaVersion: 1,
      year: params.year,
      window: params.window,
      axis: params.axis,
      total,
      regions,
      books,
    }),
  );
}
