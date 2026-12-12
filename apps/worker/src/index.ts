import { RuntimeCapabilitiesSchema, roundCoordToGrid } from "@palimpsest/schema";
import { handleCultureRequest } from "./culture.ts";
import { handleGroundRequest } from "./ground.ts";
import {
  CORS_HEADERS,
  canonicalCacheRequest,
  errorResponse,
  extractSafeR2Key,
  jsonResponse,
  readEdgeCache,
  withEdgeCache,
  writeEdgeCache,
} from "./http.ts";
import { handleLibraryRequest } from "./library.ts";
import { handleNearbyWikiRequest } from "./nearby-wiki.ts";
import { handleSearchRequest } from "./search.ts";
import { handleTileRequest } from "./tiles.ts";

const DATA_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=86400";

// The query parameters each D1 route reads; anything else is left out of its cache key.
const SEARCH_PARAMS = ["q", "kind", "region", "from", "to", "limit"] as const;
const GROUND_PARAMS = ["lat", "lon", "year"] as const;
const CULTURE_PARAMS = [
  "year",
  "window",
  "ids",
  "q",
  "limit",
  "offset",
  "medium",
  "region",
] as const;
const NEARBY_WIKI_PARAMS = ["lat", "lon"] as const;
const LIBRARY_PARAMS = ["year", "window", "axis", "region", "limit", "offset"] as const;

/** Snap lat/lon to the 0.05-degree grid so nearby clicks share one cached answer. */
function roundCoordParam(name: string, value: string): string {
  if (name !== "lat" && name !== "lon") return value;
  const n = Number(value);
  return Number.isFinite(n) ? String(roundCoordToGrid(n)) : value;
}

async function runApiRoute(
  event:
    | "search_error"
    | "ground_error"
    | "culture_error"
    | "library_error"
    | "tile_error"
    | "data_error"
    | "nearby_wiki_error",
  handler: () => Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(JSON.stringify({ event, message }));
    return errorResponse(500, "Internal worker error");
  }
}

function buildR2DataHeaders(obj: R2Object): Headers {
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json; charset=utf-8");
  }
  if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", DATA_CACHE_CONTROL);
  }
  headers.set("Content-Length", String(obj.size));
  const etag = obj.httpEtag || obj.etag;
  if (etag) headers.set("ETag", etag);
  return headers;
}

async function serveDataFromR2(
  request: Request,
  pathname: string,
  bucket: R2Bucket,
  ctx?: ExecutionContext,
): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const key = extractSafeR2Key(pathname, "/api/v1/");
  if (!key) return errorResponse(400, "Invalid API data path");

  if (request.method === "HEAD") {
    const head = await bucket.head(key);
    return head ? new Response(null, { status: 200, headers: buildR2DataHeaders(head) }) : null;
  }

  const edgeCache = readEdgeCache();
  const cached = edgeCache ? await edgeCache.match(request) : undefined;
  if (cached) return cached;

  const obj = await bucket.get(key);
  if (!obj) return null;
  const response = new Response(obj.body, { status: 200, headers: buildR2DataHeaders(obj) });
  await writeEdgeCache(edgeCache, request, response, ctx);
  return response;
}

async function serveApiFallback(
  request: Request,
  pathname: string,
  env: Env,
  ctx?: ExecutionContext,
): Promise<Response> {
  if (env.PALIMPSEST_DATA) {
    const r2Res = await serveDataFromR2(request, pathname, env.PALIMPSEST_DATA, ctx);
    if (r2Res) return r2Res;
  }
  return env.ASSETS.fetch(request);
}

const SLUG = /^[a-z0-9-]+$/;

/** Realms used to live at /polity?slug=…; each now has its own page, so old links move for good. */
function legacyPolityRedirect(url: URL): Response | null {
  const slug = url.searchParams.get("slug")?.trim() ?? "";
  if (!SLUG.test(slug)) return null;
  return Response.redirect(`${url.origin}/polity/${slug}`, 301);
}

async function handleRuntimeRequest(
  request: Request,
  pathname: string,
  env: Env,
  ctx?: ExecutionContext,
): Promise<Response> {
  try {
    // EXISTS stops at the first row, so this costs ~2 D1 rows read instead of a full COUNT(*)
    // scan; the exact counts already sit in the build's static runtime.json.
    const row = await env.PALIMPSEST_DB.prepare(
      "SELECT EXISTS(SELECT 1 FROM search_docs) AS docs, EXISTS(SELECT 1 FROM ground_cells) AS cells",
    ).first<{ docs: number; cells: number }>();
    if (row && Number(row.docs) === 1 && Number(row.cells) === 1) {
      const staticRes = await serveApiFallback(request, pathname, env, ctx);
      const counts = RuntimeCapabilitiesSchema.parse(await staticRes.json());
      return jsonResponse(
        RuntimeCapabilitiesSchema.parse({
          ...counts,
          mode: "worker-d1",
          d1Search: true,
          d1Ground: true,
        }),
      );
    }
  } catch {
    // Unseeded or unmigrated D1 seamlessly serves static/R2 runtime.json
  }
  return serveApiFallback(request, pathname, env, ctx);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (
      request.method === "OPTIONS" &&
      (url.pathname.startsWith("/api/v1/") || url.pathname.startsWith("/tiles/"))
    ) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname.startsWith("/tiles/")) {
      return runApiRoute("tile_error", () =>
        handleTileRequest(request, env.ASSETS, env.PALIMPSEST_TILES),
      );
    }

    if (url.pathname === "/api/v1/runtime.json") {
      const key = canonicalCacheRequest(request, url, []);
      return withEdgeCache(key, ctx, () => handleRuntimeRequest(key, url.pathname, env, ctx));
    }

    if (url.pathname === "/api/v1/search") {
      const key = canonicalCacheRequest(request, url, SEARCH_PARAMS);
      return withEdgeCache(key, ctx, () =>
        runApiRoute("search_error", () => handleSearchRequest(new URL(key.url), env.PALIMPSEST_DB)),
      );
    }

    if (url.pathname === "/api/v1/ground") {
      const key = canonicalCacheRequest(request, url, GROUND_PARAMS, roundCoordParam);
      return withEdgeCache(key, ctx, () =>
        runApiRoute("ground_error", () => handleGroundRequest(new URL(key.url), env.PALIMPSEST_DB)),
      );
    }

    if (url.pathname === "/api/v1/culture") {
      const key = canonicalCacheRequest(request, url, CULTURE_PARAMS);
      return runApiRoute("culture_error", () =>
        handleCultureRequest(new URL(key.url), env.PALIMPSEST_DB, key, ctx),
      );
    }

    if (url.pathname === "/api/v1/library") {
      // A non-GET request keeps its method, so the handler refuses it rather than computing uncached.
      const key = canonicalCacheRequest(request, url, LIBRARY_PARAMS);
      return withEdgeCache(key, ctx, () =>
        runApiRoute("library_error", () => handleLibraryRequest(key, env.LIBRARY_DB)),
      );
    }

    if (url.pathname === "/api/v1/nearby-wiki") {
      const key = canonicalCacheRequest(request, url, NEARBY_WIKI_PARAMS, roundCoordParam);
      return withEdgeCache(key, ctx, () =>
        runApiRoute("nearby_wiki_error", () => handleNearbyWikiRequest(new URL(key.url))),
      );
    }

    if (url.pathname.startsWith("/api/v1/")) {
      return runApiRoute("data_error", () => serveApiFallback(request, url.pathname, env, ctx));
    }

    if (url.pathname === "/polity") {
      const redirect = legacyPolityRedirect(url);
      if (redirect) return redirect;
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
