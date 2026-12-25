<script lang="ts">
import type { EntitySummary, seaOf } from "@palimpsest/schema";
import type { ComponentProps, Snippet } from "svelte";
import PeekCardPopover from "./PeekCardPopover.svelte";
import SiteFooter from "./SiteFooter.svelte";
import SiteHeader from "./SiteHeader.svelte";

/** A page that opens on a map, in the water of its year. The few told at night keep night's colours. */
interface Props {
  current: ComponentProps<typeof SiteHeader>["current"];
  water: ReturnType<typeof seaOf>;
  night?: boolean;
  /** What is already known of the people and things named here, so that a card opens at once. */
  known?: readonly EntitySummary[] | undefined;
  children: Snippet<[(slug: string) => void]>;
}

const { current, water, night = false, known = [], children }: Props = $props();

let peekSlug = $state<string | null>(null);
</script>

<div class={["page", night && "night own-night"]} style:--sea-of-year={water.sea} style:--deep-of-year={water.deep}>
  <SiteHeader {current} />
  <main>{@render children((slug) => (peekSlug = slug))}</main>
  <SiteFooter />
</div>

{#if peekSlug !== null}
  <PeekCardPopover
    slug={peekSlug}
    initialSummary={known.find((e) => e.slug === peekSlug)}
    standalone={true}
    onClose={() => (peekSlug = null)}
    onSelectEntity={(next) => (peekSlug = next)}
  />
{/if}

<style>
  /* A page takes the water of its year. The few that should not be coloured in are told at night. */
  .page {
    --sea: var(--sea-of-year);
    --deep: var(--deep-of-year);
    --door: var(--sea);
    --on-map: #121417;
    --map-ground: #fff;
    overflow-x: clip;
    background: var(--paper);
    color: var(--ink);
  }
  .night {
    --sea: #111215;
    --deep: #a3a9b2;
    --door: #4a4e56;
    --on-map: #f1f1ee;
    --map-ground: #111215;
    color-scheme: dark;
  }
  main :global(.inline-door) {
    text-decoration-color: var(--door);
    text-decoration-thickness: 2px;
  }
  main :global(.inline-door:hover) {
    text-decoration-color: currentColor;
  }
</style>
