import { CORS_HEADERS, extractSafeR2Key } from "./http.ts";

interface ByteRange {
  start: number;
  end: number;
}

type RawRange =
  | { kind: "suffix"; suffix: number }
  | { kind: "explicit"; start: number; end: number | undefined };

const TILE_CACHE_CONTROL = "public, max-age=31536000, immutable, no-transform";

function parseRawRange(header: string): RawRange | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match) return null;
  const rawStart = match[1] ?? "";
  const rawEnd = match[2] ?? "";
  if (rawStart === "" && rawEnd === "") return null;

  if (rawStart === "") {
    const suffix = Number(rawEnd);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null;
    return { kind: "suffix", suffix };
  }

  const start = Number(rawStart);
  const end = rawEnd === "" ? undefined : Number(rawEnd);
  if (!Number.isSafeInteger(start) || start < 0) return null;
  if (end !== undefined && (!Number.isSafeInteger(end) || end < start)) return null;
  return { kind: "explicit", start, end };
}

function resolveByteRange(raw: RawRange, total: number): ByteRange | null {
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  if (raw.kind === "suffix") {
    return { start: Math.max(0, total - raw.suffix), end: total - 1 };
  }
  if (raw.start >= total) return null;
  const end = raw.end === undefined ? total - 1 : Math.min(total - 1, raw.end);
  return end >= raw.start ? { start: raw.start, end } : null;
}

function buildTileHeaders(
  contentLength: number | null,
  etag: string | null,
  contentRange?: string,
): Headers {
  const headers = new Headers(CORS_HEADERS);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Type", "application/octet-stream");
  headers.set("Cache-Control", TILE_CACHE_CONTROL);
  if (contentLength !== null) headers.set("Content-Length", String(contentLength));
  if (etag) headers.set("ETag", etag);
  if (contentRange) headers.set("Content-Range", contentRange);
  return headers;
}

function unsatisfiableRangeResponse(total: number, etag: string | null): Response {
  return new Response(null, {
    status: 416,
    headers: buildTileHeaders(0, etag, `bytes */${total}`),
  });
}

function parseContentLength(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

function sliceReadableStream(
  source: ReadableStream<Uint8Array>,
  start: number,
  end: number,
): ReadableStream<Uint8Array> {
  const reader = source.getReader();
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        const chunkStart = offset;
        const chunkEnd = offset + value.byteLength - 1;
        offset += value.byteLength;
        if (chunkEnd < start) continue;
        if (chunkStart > end) {
          await reader.cancel();
          controller.close();
          return;
        }
        const sliceStart = Math.max(0, start - chunkStart);
        const sliceEnd = Math.min(value.byteLength, end - chunkStart + 1);
        controller.enqueue(value.subarray(sliceStart, sliceEnd));
        if (chunkEnd >= end) {
          await reader.cancel();
          controller.close();
          return;
        }
        return;
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}

async function serveHeadFromR2(
  bucket: R2Bucket,
  key: string,
  rangeHeader: string | null,
): Promise<Response | null> {
  const head = await bucket.head(key);
  if (!head) return null;
  const etag = head.httpEtag || head.etag;
  if (!rangeHeader) {
    return new Response(null, { status: 200, headers: buildTileHeaders(head.size, etag) });
  }
  const raw = parseRawRange(rangeHeader);
  const resolved = raw ? resolveByteRange(raw, head.size) : null;
  if (!resolved) return unsatisfiableRangeResponse(head.size, etag);
  const length = resolved.end - resolved.start + 1;
  return new Response(null, {
    status: 206,
    headers: buildTileHeaders(length, etag, `bytes ${resolved.start}-${resolved.end}/${head.size}`),
  });
}

async function serveSuffixRangeFromR2(
  bucket: R2Bucket,
  key: string,
  raw: Extract<RawRange, { kind: "suffix" }>,
): Promise<Response | null> {
  const head = await bucket.head(key);
  if (!head) return null;
  const etag = head.httpEtag || head.etag;
  const resolved = resolveByteRange(raw, head.size);
  if (!resolved) return unsatisfiableRangeResponse(head.size, etag);
  const length = resolved.end - resolved.start + 1;
  const obj = await bucket.get(key, { range: { offset: resolved.start, length } });
  if (!obj) return null;
  return new Response(obj.body, {
    status: 206,
    headers: buildTileHeaders(
      length,
      obj.httpEtag || obj.etag,
      `bytes ${resolved.start}-${resolved.end}/${head.size}`,
    ),
  });
}

async function serveExplicitRangeFromR2(
  bucket: R2Bucket,
  key: string,
  raw: Extract<RawRange, { kind: "explicit" }>,
): Promise<Response | null> {
  const r2Range: R2Range =
    raw.end === undefined
      ? { offset: raw.start }
      : { offset: raw.start, length: raw.end - raw.start + 1 };
  let obj: R2ObjectBody | null;
  try {
    obj = await bucket.get(key, { range: r2Range });
  } catch {
    const head = await bucket.head(key);
    if (!head) return null;
    return unsatisfiableRangeResponse(head.size, head.httpEtag || head.etag);
  }
  if (!obj) return null;
  const etag = obj.httpEtag || obj.etag;
  if (raw.start >= obj.size || obj.size === 0) {
    await obj.body.cancel();
    return unsatisfiableRangeResponse(obj.size, etag);
  }
  const end = raw.end === undefined ? obj.size - 1 : Math.min(obj.size - 1, raw.end);
  const length = end - raw.start + 1;
  return new Response(obj.body, {
    status: 206,
    headers: buildTileHeaders(length, etag, `bytes ${raw.start}-${end}/${obj.size}`),
  });
}

async function serveTileFromR2(
  request: Request,
  key: string,
  bucket: R2Bucket,
): Promise<Response | null> {
  const rangeHeader = request.headers.get("Range");
  if (request.method === "HEAD") {
    return serveHeadFromR2(bucket, key, rangeHeader);
  }
  if (!rangeHeader) {
    const obj = await bucket.get(key);
    if (!obj) return null;
    return new Response(obj.body, {
      status: 200,
      headers: buildTileHeaders(obj.size, obj.httpEtag || obj.etag),
    });
  }
  const raw = parseRawRange(rangeHeader);
  if (!raw) {
    const head = await bucket.head(key);
    if (!head) return null;
    return unsatisfiableRangeResponse(head.size, head.httpEtag || head.etag);
  }
  if (raw.kind === "suffix") {
    return serveSuffixRangeFromR2(bucket, key, raw);
  }
  return serveExplicitRangeFromR2(bucket, key, raw);
}

function mergePassthroughTileHeaders(source: Headers): Headers {
  const headers = new Headers(source);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Type", "application/octet-stream");
  headers.set("Cache-Control", TILE_CACHE_CONTROL);
  return headers;
}

function handleNonOkAsset(assetRes: Response): Response {
  if (assetRes.status !== 416) return assetRes;
  const headers = new Headers(assetRes.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  headers.set("Accept-Ranges", "bytes");
  return new Response(null, { status: 416, headers });
}

function concatChunks(chunks: readonly Uint8Array[], totalBytes: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(totalBytes);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return out;
}

async function countStreamBytes(source: ReadableStream<Uint8Array>): Promise<number> {
  const reader = source.getReader();
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return total;
    total += value.byteLength;
  }
}

async function collectExplicitRangeFromStream(
  source: ReadableStream<Uint8Array>,
  start: number,
  end: number | undefined,
): Promise<{ total: number; bytes: Uint8Array<ArrayBuffer> }> {
  const reader = source.getReader();
  const maxEnd = end ?? Number.POSITIVE_INFINITY;
  const kept: Uint8Array[] = [];
  let keptBytes = 0;
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunkStart = total;
    const chunkEnd = total + value.byteLength - 1;
    total += value.byteLength;
    if (chunkEnd < start || chunkStart > maxEnd) continue;
    const sliceStart = Math.max(0, start - chunkStart);
    const sliceEnd = Math.min(value.byteLength, maxEnd - chunkStart + 1);
    const part = value.slice(sliceStart, sliceEnd);
    kept.push(part);
    keptBytes += part.byteLength;
  }

  return { total, bytes: concatChunks(kept, keptBytes) };
}

async function collectSuffixRangeFromStream(
  source: ReadableStream<Uint8Array>,
  suffix: number,
): Promise<{ total: number; bytes: Uint8Array<ArrayBuffer> }> {
  const reader = source.getReader();
  const tailChunks: Uint8Array[] = [];
  let tailBytes = 0;
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    tailChunks.push(value);
    tailBytes += value.byteLength;
    while (tailChunks[0] && tailBytes - tailChunks[0].byteLength >= suffix) {
      const dropped = tailChunks.shift();
      if (dropped) tailBytes -= dropped.byteLength;
    }
  }

  const combined = concatChunks(tailChunks, tailBytes);
  const offset = Math.max(0, combined.byteLength - suffix);
  return { total, bytes: combined.slice(offset) };
}

async function handleUnknownLengthHeadRange(
  request: Request,
  assets: Fetcher,
  rangeHeader: string,
  etag: string | null,
): Promise<Response> {
  const getRes = await assets.fetch(
    new Request(request.url, {
      method: "GET",
      headers: new Headers({ "Accept-Encoding": "identity" }),
    }),
  );
  if (!getRes.ok) return getRes;

  const getTotal = parseContentLength(getRes.headers.get("Content-Length"));
  let total: number;
  if (getTotal !== null) {
    await getRes.body?.cancel();
    total = getTotal;
  } else {
    total = getRes.body ? await countStreamBytes(getRes.body) : 0;
  }

  const raw = parseRawRange(rangeHeader);
  const resolved = raw ? resolveByteRange(raw, total) : null;
  if (!resolved) return unsatisfiableRangeResponse(total, etag);
  const length = resolved.end - resolved.start + 1;
  return new Response(null, {
    status: 206,
    headers: buildTileHeaders(length, etag, `bytes ${resolved.start}-${resolved.end}/${total}`),
  });
}

async function handleUnknownLengthAssetRange(
  request: Request,
  assets: Fetcher,
  assetRes: Response,
  rangeHeader: string,
  isHead: boolean,
): Promise<Response> {
  const etag = assetRes.headers.get("ETag");
  if (isHead) {
    await assetRes.body?.cancel();
    return handleUnknownLengthHeadRange(request, assets, rangeHeader, etag);
  }
  if (!assetRes.body) {
    return new Response(null, { status: 500, headers: CORS_HEADERS });
  }

  const raw = parseRawRange(rangeHeader);
  if (!raw) {
    const total = await countStreamBytes(assetRes.body);
    return unsatisfiableRangeResponse(total, etag);
  }

  const { total, bytes } =
    raw.kind === "suffix"
      ? await collectSuffixRangeFromStream(assetRes.body, raw.suffix)
      : await collectExplicitRangeFromStream(assetRes.body, raw.start, raw.end);
  const resolved = resolveByteRange(raw, total);
  if (!resolved) return unsatisfiableRangeResponse(total, etag);

  return new Response(bytes, {
    status: 206,
    headers: buildTileHeaders(
      bytes.byteLength,
      etag,
      `bytes ${resolved.start}-${resolved.end}/${total}`,
    ),
  });
}

async function handleAsset200Range(
  assetRes: Response,
  rangeHeader: string,
  total: number,
  isHead: boolean,
): Promise<Response> {
  const etag = assetRes.headers.get("ETag");
  const raw = parseRawRange(rangeHeader);
  const resolved = raw ? resolveByteRange(raw, total) : null;
  if (!resolved) {
    await assetRes.body?.cancel();
    return unsatisfiableRangeResponse(total, etag);
  }

  const length = resolved.end - resolved.start + 1;
  const headers = buildTileHeaders(
    length,
    etag,
    `bytes ${resolved.start}-${resolved.end}/${total}`,
  );
  if (isHead) {
    await assetRes.body?.cancel();
    return new Response(null, { status: 206, headers });
  }
  if (!assetRes.body) {
    return new Response(null, { status: 500, headers: CORS_HEADERS });
  }
  return new Response(sliceReadableStream(assetRes.body, resolved.start, resolved.end), {
    status: 206,
    headers,
  });
}

async function serveTileFromAssets(request: Request, assets: Fetcher): Promise<Response> {
  const isHead = request.method === "HEAD";
  const rangeHeader = request.headers.get("Range");
  const upstreamHeaders = new Headers({ "Accept-Encoding": "identity" });
  if (rangeHeader) upstreamHeaders.set("Range", rangeHeader);

  let assetRes = await assets.fetch(
    new Request(request.url, { method: isHead ? "HEAD" : "GET", headers: upstreamHeaders }),
  );
  if (isHead && assetRes.status === 405) {
    assetRes = await assets.fetch(
      new Request(request.url, { method: "GET", headers: upstreamHeaders }),
    );
  }

  if (assetRes.status === 206) {
    return new Response(isHead ? null : assetRes.body, {
      status: 206,
      headers: mergePassthroughTileHeaders(assetRes.headers),
    });
  }
  if (!assetRes.ok) return handleNonOkAsset(assetRes);

  const total = parseContentLength(assetRes.headers.get("Content-Length"));
  if (!rangeHeader) {
    return new Response(isHead ? null : assetRes.body, {
      status: 200,
      headers: buildTileHeaders(total, assetRes.headers.get("ETag")),
    });
  }
  if (total === null) {
    return handleUnknownLengthAssetRange(request, assets, assetRes, rangeHeader, isHead);
  }
  return handleAsset200Range(assetRes, rangeHeader, total, isHead);
}

/**
 * Serve `.pmtiles` archives with zero-copy R2 native Range reads when `PALIMPSEST_TILES` is bound,
 * or streaming chunk-by-chunk Range slicing over Workers Static Assets without buffering into RAM.
 */
export async function handleTileRequest(
  request: Request,
  assets: Fetcher,
  tilesBucket?: R2Bucket,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, {
      status: 405,
      headers: { ...CORS_HEADERS, Allow: "GET, HEAD, OPTIONS" },
    });
  }

  const key = extractSafeR2Key(new URL(request.url).pathname, "/tiles/");
  if (!key) {
    return new Response(null, { status: 400, headers: CORS_HEADERS });
  }

  if (tilesBucket) {
    const r2Res = await serveTileFromR2(request, key, tilesBucket);
    if (r2Res) return r2Res;
  }

  return serveTileFromAssets(request, assets);
}
