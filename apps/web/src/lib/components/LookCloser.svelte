<script lang="ts">
import type { Dossier, DossierFacet } from "@palimpsest/schema";
import type { Snippet } from "svelte";

type Briefing = NonNullable<NonNullable<Dossier["facetBriefings"]>[DossierFacet]>;

interface Props {
  facets: readonly (readonly [DossierFacet, Briefing])[];
  cites: Snippet<[readonly string[]]>;
}

const { facets, cites }: Props = $props();

const NAME: Record<DossierFacet, string> = {
  rulers: "Power",
  exchange: "Trade",
  conflict: "War",
  beliefs: "Belief",
  craft: "Craft",
  voices: "Voices",
  "daily-life": "Daily life",
  earth: "Land and water",
};

let open = $state(0);
const tabs: HTMLButtonElement[] = $state([]);

function onKey(ev: KeyboardEvent) {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
  if (!step) return;
  ev.preventDefault();
  open = (open + step + facets.length) % facets.length;
  tabs[open]?.focus();
}
</script>

<div class="tabs" role="tablist" aria-label="Look closer">
  {#each facets as [facet], i (facet)}
    <button
      bind:this={tabs[i]}
      type="button"
      role="tab"
      id={`tab-${facet}`}
      aria-controls={`panel-${facet}`}
      aria-selected={i === open}
      tabindex={i === open ? 0 : -1}
      onclick={() => (open = i)}
      onkeydown={onKey}>{NAME[facet]}</button
    >
  {/each}
</div>
{#each facets as [facet, brief], i (facet)}
  <div class="panel" role="tabpanel" id={`panel-${facet}`} aria-labelledby={`tab-${facet}`} hidden={i !== open}>
    <h4>{brief.headline}</h4>
    <p>{brief.summary}{@render cites(brief.citations)}</p>
  </div>
{/each}

<style>
  .tabs {
    display: flex;
    flex-wrap: wrap;
    border-bottom: 1px solid var(--line);
  }
  button {
    position: relative;
    margin-bottom: -1px;
    padding: 14px 28px 14px 0;
    border: 0;
    background: none;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    line-height: 1.4;
    color: var(--muted);
    cursor: pointer;
  }
  button:hover,
  button[aria-selected="true"] {
    color: var(--ink);
  }
  button[aria-selected="true"]::after {
    content: "";
    position: absolute;
    inset: auto 28px 0 0;
    height: 2px;
    background: var(--rubric);
  }
  .panel {
    display: grid;
    grid-template-columns: calc((100% - 8 * var(--gap)) / 3 + 2 * var(--gap)) minmax(0, 1fr);
    column-gap: var(--gap);
    min-height: 190px;
    padding-top: 26px;
  }
  .panel[hidden] {
    display: none;
  }
  @media (scripting: none) {
    .panel[hidden] {
      display: grid;
    }
  }
  h4 {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.014em;
    text-wrap: balance;
  }
  p {
    max-width: 36em;
    margin: 0;
    font-family: var(--serif);
    font-size: calc(var(--fs-text) * var(--aa));
    line-height: 1.55;
    text-wrap: pretty;
  }
  @media (max-width: 860px) {
    .panel {
      display: block;
    }
    p {
      margin-top: 12px;
    }
  }
</style>
