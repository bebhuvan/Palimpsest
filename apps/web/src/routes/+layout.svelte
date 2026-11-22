<script lang="ts">
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import newsreaderItalic from "@fontsource-variable/newsreader/files/newsreader-latin-opsz-italic.woff2?url";
import newsreaderRoman from "@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2?url";
import "../app.css";
import type { Snippet } from "svelte";

interface Props {
  children: Snippet;
}

const { children }: Props = $props();
</script>

<!-- Every page opens with Newsreader in roman and italic; fetch both before the CSS asks. -->
<svelte:head>
  <link rel="preload" href={newsreaderRoman} as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href={newsreaderItalic} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{@render children()}
