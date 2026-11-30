import { PRODUCTION_TILE_ORIGIN } from "./tile-origin.ts";

export const SITE_URL = "https://palimpsest.world";
const DATA_ORIGIN = (import.meta.env.PUBLIC_DATA_ORIGIN ?? "").trim().replace(/\/+$/, "");
// Dev servers read tiles from their own origin; production builds read them from R2.
const TILE_ORIGIN = DATA_ORIGIN || (import.meta.env.PROD ? PRODUCTION_TILE_ORIGIN : "");

/** Prefix static `/api/v1/...` reads with `PUBLIC_DATA_ORIGIN` when serving JSONs from R2 CDN. */
export function dataUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return DATA_ORIGIN ? `${DATA_ORIGIN}${normalized}` : normalized;
}

/** Resolve PMTiles base origin (`PUBLIC_DATA_ORIGIN`, else R2 in production, else the page origin). */
export function tileOrigin(fallbackOrigin: string): string {
  return TILE_ORIGIN || fallbackOrigin;
}

/** Resolve either a same-origin relative path or future R2 CDN absolute URL for PMTiles. */
export function resolveTilePmtilesUrl(filePath: string, origin: string): string {
  const resolved = /^https?:\/\//.test(filePath)
    ? filePath
    : new URL(filePath.replace(/^\//, ""), `${origin}/`).href;
  return `pmtiles://${resolved}`;
}

export function breadcrumbLd(
  items: readonly { name: string; path: string }[],
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: new URL(item.path, SITE_URL).href,
    })),
  };
}
