<script lang="ts">
import { SITE_URL } from "#lib/api.ts";
import { searchDescription, searchTitle } from "#lib/seo-text.ts";

interface Props {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: "website" | "article" | undefined;
  /** The page's card under /og/ (built by `npm run og`), without the extension; defaults to the site card. */
  ogCard?: string | undefined;
  jsonLd: Record<string, unknown>;
}

const {
  title,
  description,
  canonicalPath,
  ogType = "website",
  ogCard = "site",
  jsonLd,
}: Props = $props();

const canonicalUrl = $derived(new URL(canonicalPath, SITE_URL).href);
const imageUrl = $derived(new URL(`/og/${ogCard}.png`, SITE_URL).href);
const ldScript = $derived.by(() => {
  const escaped = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
  return `${"<"}script type="application/ld+json">${escaped}${"</"}script>`;
});
</script>

<svelte:head>
  <title>{searchTitle(title)}</title>
  <meta name="description" content={searchDescription(description)} />
  <link rel="canonical" href={canonicalUrl} />

  <meta property="og:site_name" content="Palimpsest" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:type" content={ogType} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:image" content={imageUrl} />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={title} />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={imageUrl} />
  <meta name="twitter:image:alt" content={title} />

  {@html ldScript}
</svelte:head>
