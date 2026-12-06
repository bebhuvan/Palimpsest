import {
  defaultCultureWindowForYear,
  emptyCultureRegionCounts,
  LIBRARY_MAX_OFFSET,
  LIBRARY_MAX_WINDOW,
  type LibraryAxis,
  LibraryAxisSchema,
  LibraryBookSchema,
  LibraryQueryResponseSchema,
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
  const window = intParam(
    p.get("window"),
    defaultCultureWindowForYear(year.data),
    0,
    LIBRARY_MAX_WINDOW,
  );
  const limit = intParam(p.get("limit"), 24, 1, 60);
  const offset = intParam(p.get("offset"), 0, 0, LIBRARY_MAX_OFFSET);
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
    limit,
    offset,
    ...(WORLD_REGION_SET.has(region) ? { region: region as WorldRegion } : {}),
  };
}

interface Query {
  sql: string;
  bindings: Array<string | number>;
}

/**
 * Most-read books printed in the window. Each year's top `offset + limit` rows hold the window's
 * top rows, so the query seeks each year in the rank index (an IN list of validated integers, not
 * a range, so SQLite seeks per year) instead of reading every book printed in those years.
 */
function printedBooks(params: LibraryParams): Query {
  const years: number[] = [];
  for (let y = params.year - params.window; y <= params.year + params.window; y += 1) years.push(y);
  const yearList = years.join(",");
  const enough = params.offset + params.limit;
  const filter =
    params.region === undefined
      ? { sql: `printed_year IN (${yearList}) AND year_rank <= ?`, bindings: [enough] }
      : {
          sql: `region = ? AND printed_year IN (${yearList}) AND year_region_rank <= ?`,
          bindings: [params.region, enough],
        };
  return {
    sql: `SELECT payload_json FROM library_books WHERE ${filter.sql} ORDER BY importance DESC, id ASC LIMIT ? OFFSET ?`,
    bindings: [...filter.bindings, params.limit, params.offset],
  };
}

/** Books whose subject period overlaps the window; under 100k books have a period at all. */
function aboutBooks(params: LibraryParams): Query {
  const regionSql = params.region === undefined ? "" : " AND region = ?";
  return {
    sql: `SELECT payload_json FROM library_books WHERE about_from <= ? AND about_to >= ?${regionSql} ORDER BY importance DESC, id ASC LIMIT ? OFFSET ?`,
    bindings: [
      params.year + params.window,
      params.year - params.window,
      ...(params.region === undefined ? [] : [params.region]),
      params.limit,
      params.offset,
    ],
  };
}

function regionCounts(params: LibraryParams): Query {
  const lo = params.year - params.window;
  const hi = params.year + params.window;
  return params.axis === "printed"
    ? {
        sql: "SELECT region AS key, SUM(n) AS n FROM library_year_counts WHERE printed_year BETWEEN ? AND ? GROUP BY region",
        bindings: [lo, hi],
      }
    : {
        sql: "SELECT region AS key, SUM(n) AS n FROM library_period_counts WHERE about_from <= ? AND about_to >= ? GROUP BY region",
        bindings: [hi, lo],
      };
}

/** Per-region counts for the shelf, and the total for the chosen region (or all books). */
function countRegions(
  rows: readonly unknown[],
  chosen: WorldRegion | undefined,
): { regions: Record<WorldRegion, number>; total: number } {
  const regions = emptyCultureRegionCounts();
  let total = 0;
  for (const row of rows as Array<{ key: string; n: number }>) {
    const n = Number(row.n);
    if (chosen === undefined || row.key === chosen) total += n;
    if (WORLD_REGION_SET.has(row.key)) regions[row.key as WorldRegion] = n;
  }
  return { regions, total };
}

/**
 * Books from the scanning libraries for a year: printed within the window (`axis=printed`), or
 * about a period overlapping it (`axis=about`), most-read first, with per-region counts.
 */
export async function handleLibraryRequest(
  request: Request,
  db: D1Database | undefined,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return errorResponse(405, "Method not allowed");
  }
  if (db === undefined) return errorResponse(503, "library index not configured");
  const params = parseLibraryParams(new URL(request.url));
  if (params instanceof Response) return params;
  const counts = regionCounts(params);
  const list = params.axis === "printed" ? printedBooks(params) : aboutBooks(params);
  let results: D1Result[];
  try {
    results = await db.batch([
      db.prepare(counts.sql).bind(...counts.bindings),
      db.prepare(list.sql).bind(...list.bindings),
    ]);
  } catch (error) {
    if (/no such (?:table|column)/i.test(error instanceof Error ? error.message : String(error))) {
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
