/**
 * Which store, if any, answers a request: the deciding half of the service worker, kept free of
 * browser APIs so it can be tested.
 */
export type Route = "shell" | "page" | "fresh-page" | "data" | "image" | null;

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
  shellAssets: ReadonlySet<string>;
}

/** Tiles, byte ranges, media, writes and Cloudflare's own paths are never the worker's business. */
function passesThrough(req: RequestFacts, sameOrigin: boolean): boolean {
  if (req.method !== "GET" || req.hasRange) return true;
  if (req.destination === "audio" || req.destination === "video") return true;
  const path = req.url.pathname;
  return sameOrigin && (path.startsWith("/tiles/") || path.startsWith("/cdn-cgi/"));
}

function isData(url: URL, site: SiteFacts, sameOrigin: boolean): boolean {
  const ours = sameOrigin || (site.dataOrigin !== "" && url.origin === site.dataOrigin);
  return ours && (url.pathname.startsWith("/api/") || url.pathname.endsWith("/__data.json"));
}

export function decide(req: RequestFacts, site: SiteFacts): Route {
  const { url } = req;
  const sameOrigin = url.origin === site.origin;
  if (passesThrough(req, sameOrigin)) return null;
  if (sameOrigin && url.search === "" && site.shellAssets.has(url.pathname)) return "shell";
  // An address with a query may be one the server answers itself (old `/polity?slug=` links
  // redirect to the realm), so it goes to the network first and the saved page is only for offline.
  if (sameOrigin && req.mode === "navigate") return url.search === "" ? "page" : "fresh-page";
  if (isData(url, site, sameOrigin)) return "data";
  if (req.destination === "image" && (sameOrigin || url.protocol === "https:")) return "image";
  return null;
}
