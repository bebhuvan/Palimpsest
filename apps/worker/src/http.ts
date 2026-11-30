export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range",
  "Access-Control-Expose-Headers": "Content-Range, Content-Length, Accept-Ranges, ETag",
};

export function jsonResponse(
  payload: unknown,
  status = 200,
  cacheControl = "public, max-age=300, stale-while-revalidate=86400",
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheControl,
    },
  });
}

export function errorResponse(status: number, error: string): Response {
  return jsonResponse({ error }, status, "no-store");
}

export function readEdgeCache(): Cache | undefined {
  if (typeof caches === "undefined") return undefined;
  return (caches as CacheStorage & { default?: Cache }).default;
}

export async function writeEdgeCache(
  cache: Cache | undefined,
  request: Request | undefined,
  response: Response,
  ctx: ExecutionContext | undefined,
): Promise<void> {
  if (!cache || request?.method !== "GET" || !response.ok) return;
  const putPromise = cache.put(request, response.clone());
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(putPromise);
  else await putPromise;
}

/**
 * Build the edge-cache key from only the query parameters a route reads, in a fixed order, so
 * junk parameters (`?x=1`, `?x=2`, ...) cannot force cache misses that spend the D1 read quota.
 * `transform` can normalise a value (for example rounding coordinates); empty values are dropped.
 */
export function canonicalCacheRequest(
  request: Request,
  url: URL,
  params: readonly string[],
  transform: (name: string, value: string) => string = (_name, value) => value,
): Request {
  if (request.method !== "GET") return request;
  const key = new URL(url.pathname, url.origin);
  for (const name of params) {
    const value = url.searchParams.get(name)?.trim();
    if (value) key.searchParams.set(name, transform(name, value));
  }
  return new Request(key.href);
}

export async function withEdgeCache(
  request: Request,
  ctx: ExecutionContext | undefined,
  compute: () => Promise<Response>,
): Promise<Response> {
  const cache = request.method === "GET" ? readEdgeCache() : undefined;
  if (cache) {
    const cached = await cache.match(request);
    if (cached) return cached;
  }
  const response = await compute();
  await writeEdgeCache(cache, request, response, ctx);
  return response;
}

/** Extract and validate a relative R2 object key under `prefix`, rejecting path traversal. */
export function extractSafeR2Key(pathname: string, prefix: string): string | null {
  if (!pathname.startsWith(prefix)) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname.slice(prefix.length));
  } catch {
    return null;
  }
  if (decoded.length === 0 || decoded.startsWith("/")) return null;
  const segments = decoded.split("/");
  if (segments.some((seg) => seg === "" || seg === "." || seg === "..")) return null;
  return decoded;
}
