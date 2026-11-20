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
