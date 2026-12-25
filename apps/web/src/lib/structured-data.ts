import { isoYear, type MediaAsset, type SourceCitation, type Year } from "@palimpsest/schema";
import { SITE_URL } from "./api.ts";

// Prose on the site is CC BY-SA 4.0 because much of it is drawn from Wikipedia (see LICENSE).
export const CONTENT_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";

export const PUBLISHER = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "Palimpsest",
  url: `${SITE_URL}/`,
} as const;

export const WEBSITE = {
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: "Palimpsest",
  url: `${SITE_URL}/`,
} as const;

function isoTemporalCoverage(from: Year, to: Year): string {
  return `${isoYear(from)}/${isoYear(to)}`;
}

/** Pinned revision links make good citations but poor identifiers; sameAs wants the article itself. */
export function wikipediaArticleUrl(url: string): string {
  const u = new URL(url);
  const title = u.searchParams.get("title");
  return title ? `${u.origin}/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}` : url;
}

type LinkedSource = Pick<SourceCitation, "title" | "url">;

/** Sources as linked CreativeWorks, so engines can follow a claim back to where it came from. */
function citationLd(sources: readonly LinkedSource[]): Record<string, unknown>[] {
  return sources.map((s) => ({
    "@type": "CreativeWork",
    name: s.title,
    ...(s.url ? { url: s.url } : {}),
  }));
}

function imageLd(media: MediaAsset): Record<string, unknown> {
  return {
    "@type": "ImageObject",
    url: media.url,
    contentUrl: media.url,
    caption: media.alt,
    creditText: media.credit,
    ...(media.sourceUrl ? { acquireLicensePage: media.sourceUrl } : {}),
    ...(media.width ? { width: media.width } : {}),
    ...(media.height ? { height: media.height } : {}),
  };
}

export function articleLd(input: {
  headline: string;
  description: string;
  path: string;
  from: Year;
  to: Year;
  sources: readonly LinkedSource[];
  media?: MediaAsset | undefined;
  extra?: Record<string, unknown>;
}): Record<string, unknown> {
  const url = new URL(input.path, SITE_URL).href;
  // The build draws a 1200×630 card at /og/{page path}.png for every article page.
  const card = {
    "@type": "ImageObject",
    url: `${SITE_URL}/og${input.path}.png`,
    width: 1200,
    height: 630,
  };
  return {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: input.headline,
    description: input.description,
    url,
    mainEntityOfPage: url,
    inLanguage: "en",
    isAccessibleForFree: true,
    license: CONTENT_LICENSE,
    author: PUBLISHER,
    publisher: PUBLISHER,
    isPartOf: WEBSITE,
    temporalCoverage: isoTemporalCoverage(input.from, input.to),
    image: input.media ? [card, imageLd(input.media)] : [card],
    ...input.extra,
    citation: citationLd(input.sources),
  };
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
