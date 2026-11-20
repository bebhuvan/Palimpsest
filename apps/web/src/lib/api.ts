export const SITE_URL = "https://palimpsest-beta.workers.dev";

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
