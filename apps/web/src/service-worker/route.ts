/**
 * Which store, if any, answers a request: the deciding half of the service worker, kept free of
 * browser APIs so it can be tested.
 */
export type Route = "shell" | "page" | "fresh-page" | "data" | "image" | "tile" | null;

export interface RequestFacts {
  method: string;
  hasRange: boolean;
  destination: string;
  mode: string;
  url: URL;
}

export interface SiteFacts {
  origin: string;
  dataOrigin: string;
  /** Where the map archives are served from (R2 in production; the site itself in development). */
  tileOrigin: string;
  shellAssets: ReadonlySet<string>;
}

/** Pieces of map kept as the reader looks at them. */
export const TILE_CACHE = "tiles";
/** Whole map archives the reader chose to save from the menu (see lib/offline-atlas.ts). */
export const ATLAS_CACHE = "atlas";

const TILE_PATH = /^\/tiles\/[\w.-]+\.pmtiles$/;

/** A `Range: bytes=a-b` header as numbers; anything else (open-ended, several ranges) is null. */
export function parseByteRange(header: string | null): { start: number; end: number } | null {
  const m = /^bytes=(\d+)-(\d+)$/.exec(header?.trim() ?? "");
  if (!m) return null;
  const start = Number(m[1]);
  const end = Number(m[2]);
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end
    ? { start, end }
    : null;
}

/** The key one stored piece of map is kept under: its archive's address and the bytes it holds. */
export function pieceKey(url: URL, start: number, end: number): string {
  return `${url.origin}${url.pathname}?bytes=${start}-${end}`;
}

/** Other byte ranges, media, writes and Cloudflare's own paths are never the worker's business. */
function passesThrough(req: RequestFacts, sameOrigin: boolean): boolean {
  if (req.method !== "GET" || req.hasRange) return true;
  if (req.destination === "audio" || req.destination === "video") return true;
  const path = req.url.pathname;
  // How an open page learns of a new edition: an answer from the device would always be "none".
  if (sameOrigin && path === "/_app/version.json") return true;
  return sameOrigin && (path.startsWith("/tiles/") || path.startsWith("/cdn-cgi/"));
}

function isData(url: URL, site: SiteFacts, sameOrigin: boolean): boolean {
  const ours = sameOrigin || (site.dataOrigin !== "" && url.origin === site.dataOrigin);
  return ours && (url.pathname.startsWith("/api/") || url.pathname.endsWith(".json"));
}

export function decide(req: RequestFacts, site: SiteFacts): Route {
  const { url } = req;
  const sameOrigin = url.origin === site.origin;
  // A map archive is read in byte ranges; its name changes whenever its content does, so a kept
  // piece never goes stale and can answer before the network.
  const tileHost = sameOrigin || url.origin === site.tileOrigin;
  if (req.method === "GET" && req.hasRange && tileHost && TILE_PATH.test(url.pathname))
    return "tile";
  if (passesThrough(req, sameOrigin)) return null;
  if (sameOrigin && url.search === "" && site.shellAssets.has(url.pathname)) return "shell";
  // An address with a query may be one the server answers itself (old `/polity?slug=` links
  // redirect to the realm), so it goes to the network first and the saved page is only for offline.
  if (sameOrigin && req.mode === "navigate") return url.search === "" ? "page" : "fresh-page";
  if (isData(url, site, sameOrigin)) return "data";
  if (req.destination === "image" && (sameOrigin || url.protocol === "https:")) return "image";
  return null;
}
