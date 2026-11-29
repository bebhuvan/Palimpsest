import { RuntimeCapabilitiesSchema } from "@palimpsest/schema";
import { handleCultureRequest } from "./culture.ts";
import { handleGroundRequest } from "./ground.ts";
import { CORS_HEADERS, errorResponse, extractSafeR2Key, jsonResponse } from "./http.ts";
import { handleNearbyWikiRequest } from "./nearby-wiki.ts";
import { handleSearchRequest } from "./search.ts";
import { handleTileRequest } from "./tiles.ts";

const DATA_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=86400";

async function runApiRoute(
  event:
    | "search_error"
    | "ground_error"
    | "culture_error"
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

function getEdgeCache(): Cache | undefined {
  if (typeof caches === "undefined") return undefined;
  return (caches as CacheStorage & { default?: Cache }).default;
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

  const edgeCache = getEdgeCache();
  const cached = edgeCache ? await edgeCache.match(request) : undefined;
  if (cached) return cached;

  const obj = await bucket.get(key);
  if (!obj) return null;
  const response = new Response(obj.body, { status: 200, headers: buildR2DataHeaders(obj) });
  if (edgeCache) {
    const putPromise = edgeCache.put(request, response.clone());
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(putPromise);
    else await putPromise;
  }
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

async function handleRuntimeRequest(
  request: Request,
  pathname: string,
  env: Env,
  ctx?: ExecutionContext,
): Promise<Response> {
  try {
    const row = await env.PALIMPSEST_DB.prepare(
      "SELECT (SELECT COUNT(*) FROM search_docs) AS docs, (SELECT COUNT(*) FROM ground_cells) AS cells",
    ).first<{ docs: number; cells: number }>();
    if (row && Number(row.docs) > 0 && Number(row.cells) > 0) {
      return jsonResponse(
        RuntimeCapabilitiesSchema.parse({
          schemaVersion: 1,
          mode: "worker-d1",
          d1Search: true,
          d1Ground: true,
          indexedDocs: Number(row.docs),
          groundCells: Number(row.cells),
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
      return handleRuntimeRequest(request, url.pathname, env, ctx);
    }

    if (url.pathname === "/api/v1/search") {
      return runApiRoute("search_error", () => handleSearchRequest(url, env.PALIMPSEST_DB));
    }

    if (url.pathname === "/api/v1/ground") {
      return runApiRoute("ground_error", () => handleGroundRequest(url, env.PALIMPSEST_DB));
    }

    if (url.pathname === "/api/v1/culture") {
      return runApiRoute("culture_error", () =>
        handleCultureRequest(url, env.PALIMPSEST_DB, request, ctx),
      );
    }

    if (url.pathname === "/api/v1/nearby-wiki") {
      return runApiRoute("nearby_wiki_error", () => handleNearbyWikiRequest(url));
    }

    if (url.pathname.startsWith("/api/v1/")) {
      return runApiRoute("data_error", () => serveApiFallback(request, url.pathname, env, ctx));
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
