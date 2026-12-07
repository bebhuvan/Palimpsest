<script lang="ts">
// Newsreader with its optical-size axis (roman: the year and titles need the display cut), its
// italic at the plain weight axis (italics are only ever set at reading sizes), and Geist.
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/geist/wght.css";
import "../app.css";
import AppNotices from "#lib/components/AppNotices.svelte";
import type { Snippet } from "svelte";

interface Props {
  children: Snippet;
}

const { children }: Props = $props();
</script>

{@render children()}
<AppNotices />
