<script lang="ts">
import { SITE_URL } from "#lib/api.ts";

interface Props {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: "website" | "article" | undefined;
  imageUrl?: string | undefined;
  imageAlt?: string | undefined;
  jsonLd: Record<string, unknown>;
}

const {
  title,
  description,
  canonicalPath,
  ogType = "website",
  imageUrl,
  imageAlt,
  jsonLd,
}: Props = $props();

const canonicalUrl = $derived(new URL(canonicalPath, SITE_URL).href);
const resolvedImageUrl = $derived(imageUrl ? new URL(imageUrl, SITE_URL).href : undefined);
const ldScript = $derived.by(() => {
  const escaped = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
  return `${"<"}script type="application/ld+json">${escaped}${"</"}script>`;
});
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonicalUrl} />

  <meta property="og:site_name" content="Palimpsest" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:type" content={ogType} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonicalUrl} />
  {#if resolvedImageUrl}
    <meta property="og:image" content={resolvedImageUrl} />
    {#if imageAlt}
      <meta property="og:image:alt" content={imageAlt} />
    {/if}
  {/if}

  <meta name="twitter:card" content={resolvedImageUrl ? "summary_large_image" : "summary"} />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  {#if resolvedImageUrl}
    <meta name="twitter:image" content={resolvedImageUrl} />
    {#if imageAlt}
      <meta name="twitter:image:alt" content={imageAlt} />
    {/if}
  {/if}

  {@html ldScript}
</svelte:head>
