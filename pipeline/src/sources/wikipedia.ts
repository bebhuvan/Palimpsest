// Wikipedia source fetcher (BUILD_PLAN §4 sources/; P0b ⑦, P2 ⑰). Fetchers are
// the input boundary: for a committed pin the checksum is the trust anchor and
// drift dies BEFORE any cache write (I6); for a fresh lead fetch the resolved
// revision id is the pin — the run file records it and the cached bytes are
// digest-verified on every read. Fetch targets are allowlisted to
// en.wikipedia.org so tampered metadata cannot aim the fetcher elsewhere.
// No secrets, no user input, build-time only.
import type { CacheEntry, SnapshotCache } from "../cache";
import { type FetchLike, fetchPinnedSource } from "./cliopatria";

export type { FetchLike };

export interface RevisionPin {
  sourceId: string;
  recordId: string;
  title: string;
  url: string;
  version: string;
  checksumSha256: string;
}

const WIKI_HOSTS = new Set(["en.wikipedia.org"]);
const USER_AGENT = "palimpsest-pipeline/0.1 (build-time snapshot fetcher; static history atlas)";
const MAX_BYTES = 20 * 1024 * 1024;
const TIMEOUT_MS = 30_000;

/** Wikimedia rate-limit politeness: honor Retry-After, fall back to backoff, cap the wait. */
const RETRY_AFTER_CAP_MS = 30_000;

async function fetchPolite(url: string, fetchImpl: FetchLike, attempts = 4): Promise<Response> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "error",
    });
    if (response.status !== 429) return response;
    if (attempt === attempts) return response;
    // Number(null) is 0 — an absent header must take the backoff, never a zero
    // wait. A present zero is the server's own "retry now" and is honored.
    const raw = response.headers.get("Retry-After");
    const seconds = raw === null ? Number.NaN : Number(raw);
    const wait =
      Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : 1000 * 2 ** (attempt - 1);
    await new Promise((resolve) => setTimeout(resolve, Math.min(wait, RETRY_AFTER_CAP_MS)));
  }
  throw new Error("unreachable");
}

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
  return fetchPinnedSource(
    { ...pin, url: rawRevisionUrl(pin.url, pin.version) },
    cache,
    fetchImpl,
    {
      maxBytes: MAX_BYTES,
      allowedHosts: WIKI_HOSTS,
    },
  );
}

/** Characters MediaWiki forbids in page titles — rejected before any fetch. */
const FORBIDDEN_TITLE = /[#<>[\]|{}]/;

function wikiPageUrl(title: string): string {
  const trimmed = title.trim();
  if (!trimmed || FORBIDDEN_TITLE.test(trimmed)) {
    throw new Error(`not a usable wiki title: ${JSON.stringify(title)}`);
  }
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(trimmed.replace(/ /g, "_"))}`;
}

/** One page's current revision, resolved live and pinned at fetch time (⑰ blurb lane). */
export interface LeadRevision {
  version: string;
  entry: CacheEntry;
  bytes: Uint8Array;
}

/**
 * Fresh-pin a page's lead source: resolve the current revid through the
 * MediaWiki API (reply parsed defensively — it is an untrusted boundary),
 * fetch exactly that revision's wikitext, cache it. The caller records the
 * returned version + entry checksum as the run's provenance (I6).
 */
export async function fetchLeadRevision(
  title: string,
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
): Promise<LeadRevision> {
  const pageUrl = wikiPageUrl(title);
  const apiParams = new URLSearchParams({
    action: "query",
    prop: "revisions",
    titles: title.trim(),
    rvprop: "ids",
    format: "json",
    formatversion: "2",
  });
  const apiUrl = `https://en.wikipedia.org/w/api.php?${apiParams}`;
  const apiResponse = await fetchPolite(apiUrl, fetchImpl);
  if (!apiResponse.ok) throw new Error(`fetch ${apiUrl}: HTTP ${apiResponse.status}`);
  const body: unknown = await apiResponse.json();
  const page = (body as { query?: { pages?: unknown[] } })?.query?.pages?.[0] as
    | { pageid?: unknown; missing?: unknown; revisions?: Array<{ revid?: unknown }> }
    | undefined;
  if (!page || page.missing || !Number.isInteger(page.pageid)) {
    throw new Error(`lead source: page missing or unparseable for "${title}"`);
  }
  const revid = page.revisions?.[0]?.revid;
  if (!Number.isInteger(revid)) {
    throw new Error(`lead source: malformed revid for "${title}" — refusing to derive a fetch URL`);
  }
  // A rerun re-pins nothing: the live revision already cached is reused,
  // digest-verified on read (I6) — and Wikipedia is spared the second fetch.
  const pinned = await cache.get("wikipedia", String(page.pageid));
  if (pinned?.entry.version === String(revid)) {
    return { version: String(revid), entry: pinned.entry, bytes: pinned.bytes };
  }
  const rawUrl = rawRevisionUrl(pageUrl, String(revid));
  const response = await fetchPolite(rawUrl, fetchImpl);
  if (!response.ok) throw new Error(`fetch ${rawUrl}: HTTP ${response.status}`);
  const declaredLength = response.headers.get("content-length");
  if (declaredLength != null && Number(declaredLength) > MAX_BYTES) {
    throw new Error(`fetch ${rawUrl}: content-length ${declaredLength} exceeds the cap`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) {
    throw new Error(`fetch ${rawUrl}: ${bytes.length} bytes exceeds the cap`);
  }
  const entry = await cache.put(
    {
      sourceId: "wikipedia",
      recordId: String(page.pageid),
      title: `Wikipedia: ${title.trim()}`,
      url: pageUrl,
      version: String(revid),
      retrievedAt: new Date().toISOString(),
    },
    bytes,
  );
  return { version: String(revid), entry, bytes };
}
