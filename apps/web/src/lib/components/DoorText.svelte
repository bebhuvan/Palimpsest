<script lang="ts">
import type { TextSegment } from "@palimpsest/schema";

interface Props {
  segments: readonly TextSegment[];
  /** Opens the peek card instead of navigating, when the page offers one. */
  onPeek?: ((slug: string) => void) | undefined;
}

const { segments, onPeek }: Props = $props();

function open(ev: MouseEvent, slug: string) {
  if (!onPeek || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeek(slug);
}
</script>

{#each segments as seg, j (j)}{#if seg.kind === "door"}{@const slug = seg.slug}<a href={`/entity/${slug}`} class="inline-door" onclick={(ev) => open(ev, slug)}>{seg.text}</a>{:else if seg.kind === "wiki"}<a href={seg.url} target="_blank" rel="noopener noreferrer" class="inline-door">{seg.text}</a>{:else}{seg.text}{/if}{/each}
