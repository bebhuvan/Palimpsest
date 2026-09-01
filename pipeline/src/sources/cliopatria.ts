// Cliopatria source fetcher (BUILD_PLAN §4 sources/, P1 ⑩). Polity geometry:
// Seshat Global History Databank's Cliopatria dataset, pinned to an immutable
// release tag. The pin's committed checksum is the trust anchor; fetched bytes
// are verified against it BEFORE any cache write (I6 — drift dies, never
// drifts). CC BY 4.0 — attribution ships in every tileset.
import type { CacheEntry, SnapshotCache } from "../cache";

export interface PinnedSource {
  sourceId: string;
  recordId: string;
  title: string;
  url: string;
  version: string;
  checksumSha256: string;
}

/** v0.2.0 (2026-05-16), the current release; zip = 44,231,317 bytes, sha256 verified at download.
 *  The URL is the final raw.githubusercontent.com location — no redirects, one pinned host. */
export const CLIOPATRIA_PIN: PinnedSource = {
  sourceId: "cliopatria",
  recordId: "polities",
  title: "Cliopatria historical polity boundaries",
  url: "https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v0.2.0/cliopatria.geojson.zip",
  version: "v0.2.0",
  checksumSha256: "d01ae3a20d358cc5d54f69d9d725d390767d9c8759ac89ad6f90c58d106f3370",
};

/** The zip member that carries the polity GeoJSON. */
export const CLIOPATRIA_MEMBER = "cliopatria_polities_only.geojson";

const USER_AGENT = "palimpsest-pipeline/0.1 (build-time snapshot fetcher; static history atlas)";
const MAX_BYTES = 64 * 1024 * 1024;
const TIMEOUT_MS = 120_000;

export type FetchLike = (
  input: string,
  init?: { headers?: Record<string, string>; signal?: AbortSignal; redirect?: "error" },
) => Promise<Response>;

/** The pinned hosts this fetcher may aim at (the pin's URL must live on one). */
const ALLOWED_HOSTS = new Set(["github.com", "raw.githubusercontent.com"]);

function pinUrl(pin: PinnedSource, allowedHosts: ReadonlySet<string>): string {
  const parsed = new URL(pin.url);
  if (parsed.protocol !== "https:" || !allowedHosts.has(parsed.hostname)) {
    throw new Error(`refusing fetch outside ${[...allowedHosts].join("/")}: ${pin.url}`);
  }
  return pin.url;
}

/** Shared fetch-verify-pin discipline with the wikipedia fetcher (I6 input boundary). */
export async function fetchPinnedSource(
  pin: PinnedSource,
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
  opts: { maxBytes?: number; allowedHosts?: ReadonlySet<string> } = {},
): Promise<CacheEntry & { bytes: Uint8Array }> {
  const maxBytes = opts.maxBytes ?? MAX_BYTES;
  const url = pinUrl(pin, opts.allowedHosts ?? ALLOWED_HOSTS);
  const response = await fetchImpl(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`fetch ${url}: HTTP ${response.status}`);
  const declaredLength = response.headers.get("content-length");
  if (declaredLength != null && Number(declaredLength) > maxBytes) {
    throw new Error(`fetch ${url}: content-length ${declaredLength} exceeds the ${maxBytes} cap`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > maxBytes) {
    throw new Error(`fetch ${url}: ${bytes.length} bytes exceeds the ${maxBytes} cap`);
  }
  const digest = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
  if (digest !== pin.checksumSha256) {
    throw new Error(
      `pinned source drifted for ${pin.sourceId}:${pin.recordId} rev ${pin.version}: ` +
        `expected ${pin.checksumSha256}, fetched ${digest} — refusing to cache (I6)`,
    );
  }
  const entry = await cache.put(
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
  return { ...entry, bytes };
}

export function fetchCliopatria(
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
  pin: PinnedSource = CLIOPATRIA_PIN,
): Promise<CacheEntry & { bytes: Uint8Array }> {
  return fetchPinnedSource(pin, cache, fetchImpl);
}
