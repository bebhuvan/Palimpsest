// Wikipedia source fetcher (BUILD_PLAN §4 sources/; P0b ⑦). Fetchers are the
// input boundary: the pin's committed checksum is the trust anchor, fetched
// bytes are verified against it BEFORE any cache write (I6 — drift dies), and
// the fetch target is derived from the pin's own URL, allowlisted to
// en.wikipedia.org so tampered metadata cannot aim the fetcher elsewhere.
// No secrets, no user input, build-time only.
import type { CacheEntry, SnapshotCache } from "../cache";

export interface RevisionPin {
  sourceId: string;
  recordId: string;
  title: string;
  url: string;
  version: string;
  checksumSha256: string;
}

const USER_AGENT = "palimpsest-pipeline/0.1 (build-time snapshot fetcher; static history atlas)";
const MAX_BYTES = 20 * 1024 * 1024;
const TIMEOUT_MS = 30_000;

export type FetchLike = (
  input: string,
  init?: { headers?: Record<string, string>; signal?: AbortSignal; redirect?: "error" },
) => Promise<Response>;

/** The raw-revision URL for a pin — wikitext of exactly that revision. */
export function rawRevisionUrl(url: string, version: string): string {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "en.wikipedia.org") {
    throw new Error(`refusing fetch outside en.wikipedia.org: ${url}`);
  }
  const title = decodeURIComponent(parsed.pathname.replace(/^\/wiki\//, ""));
  if (!title || title.includes("/") || title.includes("?")) {
    throw new Error(`not a wiki page URL: ${url}`);
  }
  const params = new URLSearchParams({ title, oldid: version, action: "raw" });
  return `https://en.wikipedia.org/w/index.php?${params}`;
}

export async function pinRevision(
  pin: RevisionPin,
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
): Promise<CacheEntry> {
  const url = rawRevisionUrl(pin.url, pin.version);
  const response = await fetchImpl(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`fetch ${url}: HTTP ${response.status}`);
  const declaredLength = response.headers.get("content-length");
  if (declaredLength != null && Number(declaredLength) > MAX_BYTES) {
    throw new Error(`fetch ${url}: content-length ${declaredLength} exceeds the ${MAX_BYTES} cap`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) {
    throw new Error(`fetch ${url}: ${bytes.length} bytes exceeds the ${MAX_BYTES} cap`);
  }
  const digest = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
  if (digest !== pin.checksumSha256) {
    throw new Error(
      `pinned source drifted for ${pin.sourceId}:${pin.recordId} rev ${pin.version}: ` +
        `expected ${pin.checksumSha256}, fetched ${digest} — refusing to cache (I6)`,
    );
  }
  return cache.put(
    {
      sourceId: pin.sourceId,
      recordId: pin.recordId,
      title: pin.title,
      url: pin.url,
      version: pin.version,
      retrievedAt: new Date().toISOString(),
    },
    bytes,
  );
}
