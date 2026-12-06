<script lang="ts">
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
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
