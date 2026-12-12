<script lang="ts">
// Newsreader with its optical-size axis (roman: the year and titles need the display cut), its
// italic at the plain weight axis (italics are only ever set at reading sizes), and Geist.
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/geist/wght.css";
// The two faces every first screen sets (the year and titles, the interface) are fetched with the
// page rather than after the CSS is read: the big year is usually the largest paint. Same files
// the CSS above names, so the browser downloads each once.
import geistUrl from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url";
import newsreaderUrl from "@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2?url";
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
  <link rel="preload" href={newsreaderUrl} as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href={geistUrl} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{@render children()}
<AppNotices />
