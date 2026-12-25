<script lang="ts">
// The two faces every first screen sets are fetched with the page rather than after the CSS is read:
// the title is usually the largest paint. They are files the font sheet names, so each loads once.
import monaUrl from "#lib/fonts/mona-sans-latin-wght-normal.woff2?url";
import serifUrl from "#lib/fonts/source-serif-4-latin-opsz-normal.woff2?url";
import "#lib/fonts/fonts.css";
import "../app.css";
import { onNavigate } from "$app/navigation";
import AppNotices from "#lib/components/AppNotices.svelte";
import type { Snippet } from "svelte";

interface Props {
  children: Snippet;
}

const { children }: Props = $props();

// Moving to another page cross-fades, as an installed app does. Not when only the address's year or
// query changes (scrubbing the globe rewrites it constantly), and not for readers who ask for less
// motion; browsers without view transitions simply swap the page.
onNavigate((navigation) => {
  if (!document.startViewTransition) return;
  if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  return new Promise((resolve) => {
    document.startViewTransition(async () => {
      resolve();
      await navigation.complete;
    });
  });
});
</script>

<svelte:head>
  <link rel="preload" href={serifUrl} as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href={monaUrl} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{@render children()}
<AppNotices />
