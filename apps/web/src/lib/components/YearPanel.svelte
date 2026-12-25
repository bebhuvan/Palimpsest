<script lang="ts">
import type { MapLens, PolityIndexEntry, Year } from "@palimpsest/schema";
import { washOfTone } from "@palimpsest/schema";
import { aroundThen, type AtlasSide, largestDrawn, onThrone } from "#lib/atlas-side.ts";
import { polityHref } from "#lib/polity-href.ts";
import { yearLabel } from "#lib/time-bar.ts";
import Happenings from "./Happenings.svelte";
import LifeSpan from "./LifeSpan.svelte";
import RealmShape from "./RealmShape.svelte";
import SideFaces from "./SideFaces.svelte";
import SidePart from "./SidePart.svelte";
import SideRow from "./SideRow.svelte";

/** A year at a glance: its largest realms in outline, who sat on the thrones, and what was going on. */
interface Props {
  year: Year;
  lead: string;
  realms: readonly PolityIndexEntry[];
  side: AtlasSide | null;
  tones: ReadonlyMap<string, number>;
  onOpenRealm: (slug: string) => void;
  onPeekEntity: (slug: string) => void;
  onGoTo: (year: Year, lens: MapLens) => void;
}

const { year, lead, realms, side, tones, onOpenRealm, onPeekEntity, onGoTo }: Props = $props();

const largest = $derived(largestDrawn(realms, side, year));
const rulers = $derived(onThrone(side?.reigns ?? [], year).map((r) => ({ slug: r.slug, name: r.name, about: r.label, picture: r.picture })));
const around = $derived(aroundThen(side?.happenings ?? [], year));
</script>

<h1>The world in {yearLabel(year)}</h1>
<p class="lead">{lead}</p>

{#if largest.length > 0}
  <SidePart name="Largest realms">
    <ol>
      {#each largest as r (r.slug)}
        <SideRow title={r.name} note={`${yearLabel(r.from)} to ${yearLabel(r.to)}`} href={polityHref(r.slug)} onOpen={() => onOpenRealm(r.slug)}>
          {#snippet look()}{#if r.shape}<RealmShape d={r.shape} tone={tones.get(r.name) ?? 0} />{/if}{/snippet}
          {#snippet below()}<LifeSpan from={r.from} to={r.to} {year} color={washOfTone(tones.get(r.name) ?? 0).strong} />{/snippet}
        </SideRow>
      {/each}
    </ol>
  </SidePart>
{/if}
{#if rulers.length > 0}
  <SidePart name="On the throne"><SideFaces people={rulers} {onPeekEntity} /></SidePart>
{/if}
{#if around.length > 0}
  <SidePart name="Around then"><Happenings items={around} onChoose={(h) => onGoTo(h.year, h.lens)} /></SidePart>
{/if}

<style>
  h1 {
    margin: 0;
    font: var(--type-side);
    letter-spacing: -0.026em;
  }
  .lead {
    margin: 14px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.52;
    text-wrap: pretty;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
