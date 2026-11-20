import { CORS_HEADERS } from "./http.ts";

interface ByteRange {
  start: number;
  end: number;
}

function parseByteRange(header: string, total: number): ByteRange | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match) return null;
  const rawStart = match[1] ?? "";
  const rawEnd = match[2] ?? "";
  if (rawStart === "" && rawEnd === "") return null;

  if (rawStart === "") {
    const suffix = Number(rawEnd);
    if (!Number.isInteger(suffix) || suffix <= 0 || total === 0) return null;
    const start = Math.max(0, total - suffix);
    return { start, end: total - 1 };
  }

  const start = Number(rawStart);
  const end = rawEnd === "" ? total - 1 : Math.min(total - 1, Number(rawEnd));
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    start >= total ||
    end < start
  ) {
    return null;
  }
  return { start, end };
}

function buildTileHeaders(assetRes: Response, contentLength: number): Headers {
  const headers = new Headers(CORS_HEADERS);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Type", "application/octet-stream");
  headers.set("Cache-Control", "public, max-age=31536000, immutable, no-transform");
  headers.set("Content-Length", String(contentLength));
  const etag = assetRes.headers.get("ETag");
  if (etag) headers.set("ETag", etag);
  return headers;
}

/**
 * Serve `.pmtiles` archives with explicit HTTP `206 Partial Content` and `416` byte-range framing,
 * bypassing Workers Static Assets' `200 OK` full-body Range behavior.
 */
export async function handleTileRequest(request: Request, assets: Fetcher): Promise<Response> {
  const assetRes = await assets.fetch(
    new Request(request.url, { method: "GET", headers: { "Accept-Encoding": "identity" } }),
  );
  if (!assetRes.ok) return assetRes;

  const bytes = new Uint8Array(await assetRes.arrayBuffer());
  const total = bytes.byteLength;
  const isHead = request.method === "HEAD";
  const rangeHeader = request.headers.get("Range");

  if (!rangeHeader) {
    return new Response(isHead ? null : bytes, {
      status: 200,
      headers: buildTileHeaders(assetRes, total),
    });
  }

  const parsed = parseByteRange(rangeHeader, total);
  if (!parsed) {
    const headers = buildTileHeaders(assetRes, 0);
    headers.set("Content-Range", `bytes */${total}`);
    return new Response(null, { status: 416, headers });
  }

  const slice = bytes.subarray(parsed.start, parsed.end + 1);
  const headers = buildTileHeaders(assetRes, slice.byteLength);
  headers.set("Content-Range", `bytes ${parsed.start}-${parsed.end}/${total}`);
  return new Response(isHead ? null : slice, { status: 206, headers });
}
