// Palimpsest Worker: serves the static app shell via Cloudflare assets; /data/* is read
// from the R2 DATA bucket (immutable cache keys). Fail-closed on missing objects (I6).
// PMTiles archives under tiles/ are read with HTTP Range requests (P1 ⑩) — a single
// exact range answers 206; anything else falls back to the full object.

interface Env {
  DATA: R2Bucket;
  ASSETS: Fetcher;
}

export interface ByteRange {
  offset: number;
  length: number;
}

/**
 * Parse one exact `bytes=<start>-<end>` or suffix `bytes=-<n>` Range header against
 * a known object size. Returns null for anything not servable exactly (multi-range,
 * garbage, inverted, out-of-bounds) — the caller answers a plain 200 with the whole
 * object.
 */
export function parseByteRange(header: string, size: number): ByteRange | null {
  if (size <= 0) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match) return null;
  const startRaw = match[1];
  const endRaw = match[2];
  if (startRaw === "" && endRaw === "") return null;
  // Suffix form `bytes=-<n>`: the final n bytes.
  if (startRaw === "") {
    const n = Number(endRaw);
    if (!Number.isSafeInteger(n) || n === 0) return null;
    const length = Math.min(n, size);
    return { offset: size - length, length };
  }
  const offset = Number(startRaw);
  if (!Number.isSafeInteger(offset) || offset >= size) return null;
  let length: number;
  if (endRaw === "") {
    length = size - offset;
  } else {
    const end = Number(endRaw);
    if (!Number.isSafeInteger(end) || end < offset) return null;
    length = Math.min(end, size - 1) - offset + 1;
  }
  if (length <= 0) return null;
  return { offset, length };
}

/**
 * Cache-control split (I6): content-addressed artifacts (builds/<id>/, tiles/*.pmtiles)
 * are immutable; pointers (latest.json, tiles/manifest.json) must revalidate.
 */
export function cacheControlFor(key: string): string {
  if (key.startsWith("builds/") || (key.startsWith("tiles/") && key.endsWith(".pmtiles"))) {
    return "public, max-age=31536000, immutable";
  }
  return "no-cache";
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // /record/<slug> (P1 ⑭), /place/<slug>/<year> (ship pass) and
    // /dossier/<slug>/<year> (SP4) are one client-rendered shell: the SPA
    // fallback the adapter emits. The slug resolves against the release in the
    // browser.
    if (
      url.pathname === "/record" ||
      url.pathname.startsWith("/record/") ||
      url.pathname === "/place" ||
      url.pathname.startsWith("/place/") ||
      url.pathname === "/dossier" ||
      url.pathname.startsWith("/dossier/")
    ) {
      return env.ASSETS.fetch(new Request(new URL("/record.html", url)));
    }

    if (url.pathname.startsWith("/data/")) {
      let key: string;
      try {
        key = decodeURIComponent(url.pathname.slice("/data/".length));
      } catch {
        return new Response(JSON.stringify({ error: "bad key" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (key === "" || key.includes("..")) {
        return new Response(JSON.stringify({ error: "bad key" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      const rangeHeader = request.headers.get("range");
      if (rangeHeader !== null) {
        const head = await env.DATA.head(key);
        if (head === null) {
          return new Response(JSON.stringify({ error: "not found", key }), {
            status: 404,
            headers: { "content-type": "application/json" },
          });
        }
        const range = parseByteRange(rangeHeader, head.size);
        if (range !== null) {
          const object = await env.DATA.get(key, { range });
          if (object === null) {
            return new Response(JSON.stringify({ error: "not found", key }), {
              status: 404,
              headers: { "content-type": "application/json" },
            });
          }
          const headers = new Headers();
          object.writeHttpMetadata(headers);
          headers.set("etag", object.httpEtag);
          headers.set("cache-control", cacheControlFor(key));
          headers.set("accept-ranges", "bytes");
          headers.set(
            "content-range",
            `bytes ${range.offset}-${range.offset + range.length - 1}/${head.size}`,
          );
          return new Response(object.body, { status: 206, headers });
        }
        // Unservable range: fall through to a full 200 rather than a wrong answer.
      }

      const object = await env.DATA.get(key);
      if (object === null) {
        return new Response(JSON.stringify({ error: "not found", key }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("etag", object.httpEtag);
      headers.set("cache-control", cacheControlFor(key));
      headers.set("accept-ranges", "bytes");
      return new Response(object.body, { headers });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
