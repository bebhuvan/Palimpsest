<script lang="ts">
import type { TextSegment } from "@palimpsest/schema";
import DoorText from "./DoorText.svelte";
import Part from "./Part.svelte";
import Prose from "./Prose.svelte";

/** A named stretch of a longer telling. */
interface Props {
  id?: string;
  name: string;
  years?: string;
  paragraphs: readonly (readonly TextSegment[])[];
  onPeek?: ((slug: string) => void) | undefined;
}

const { id, name, years, paragraphs, onPeek }: Props = $props();
</script>

<Part {...id ? { id } : {}}>
  <h3>{name}{#if years}<span>{years}</span>{/if}</h3>
  <Prose>
    {#each paragraphs as segments, i (i)}<p><DoorText {segments} {onPeek} /></p>{/each}
  </Prose>
</Part>

<style>
  h3 {
    max-width: 24em;
    margin: 0 0 20px;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.014em;
  }
  span {
    margin-left: 0.7em;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 400;
    letter-spacing: 0;
    white-space: nowrap;
    color: var(--muted);
  }
</style>
