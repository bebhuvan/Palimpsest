<script lang="ts">
import { formatYear, type ShortHistorySummary } from "@palimpsest/schema";
import DoorList from "./DoorList.svelte";
import Part from "./Part.svelte";

/** The two-minute reads that belong with a page. */
const { items }: { items: readonly ShortHistorySummary[] } = $props();
</script>

{#if items.length > 0}
  <Part name="Short histories">
    <DoorList doors={items.map((s) => ({ href: `/story/${s.slug}`, kicker: `${formatYear(s.year)}, ${s.readingMinutes} min`, title: s.title, note: s.dek }))} />
  </Part>
{/if}
