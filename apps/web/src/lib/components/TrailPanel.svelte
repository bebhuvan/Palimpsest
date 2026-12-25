<script lang="ts">
import type { OriginTrail } from "@palimpsest/schema";
import { mapName } from "#lib/dossier-view.ts";
import { yearLabel } from "#lib/time-bar.ts";
import SideHead from "./SideHead.svelte";

/** A thing followed around the world, one stop at a time, while the map keeps up. */
interface Props {
  trail: OriginTrail;
  at: number;
  back: string;
  onBack: () => void;
  onStep: (index: number) => void;
  onSelectDossier: (slug: string) => void;
  onPeekEntity: (slug: string) => void;
}

const { trail, at, back, onBack, onStep, onSelectDossier, onPeekEntity }: Props = $props();
const last = $derived(trail.stops.length - 1);
</script>

<article>
  <SideHead {back} {onBack} title={trail.title} href={`/trail/${trail.slug}`} when={`${trail.everydayItem}, ${trail.stops.length} stops`} />
  <ol>
    {#each trail.stops as stop, i (stop.step)}
      {@const story = stop.dossierSlug}
      {@const record = stop.entitySlug}
      <li class:here={i === at} aria-current={i === at ? "step" : undefined}>
        <button type="button" class="stop" onclick={() => onStep(i)}>
          <small>{yearLabel(stop.year)}, {mapName(stop.placeName)}</small><b>{stop.headline}</b>
        </button>
        {#if i === at}
          <p>{stop.detail}</p>
          {#if story || record}
            <p class="doors">
              {#if story}<button type="button" onclick={() => onSelectDossier(story)}>Its story</button>{/if}
              {#if record}<button type="button" onclick={() => onPeekEntity(record)}>Who or what it was</button>{/if}
            </p>
          {/if}
        {/if}
      </li>
    {/each}
  </ol>
  <nav aria-label="Stops">
    <button type="button" disabled={at === 0} onclick={() => onStep(at - 1)}>Previous stop</button>
    <button type="button" disabled={at >= last} onclick={() => onStep(at + 1)}>Next stop</button>
  </nav>
</article>

<style>
  ol {
    position: relative;
    margin: 28px 0 0;
    padding: 0;
    list-style: none;
  }
  ol::before {
    content: "";
    position: absolute;
    inset: 8px auto 40px 5px;
    width: 1px;
    background: var(--line);
  }
  li {
    position: relative;
    padding: 0 0 20px 30px;
  }
  li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 5px;
    width: 11px;
    height: 11px;
    border: 1.3px solid var(--ink);
    border-radius: 50%;
    background: var(--paper);
  }
  .here::before {
    border-color: var(--rubric);
    background: var(--rubric);
  }
  button {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
  }
  .stop {
    display: block;
    width: 100%;
  }
  small,
  b {
    display: block;
  }
  small {
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.5;
    color: var(--muted);
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 420;
    line-height: 1.28;
    text-wrap: balance;
  }
  .here b {
    font-size: var(--fs-heading);
  }
  .stop:hover b,
  .doors button:hover,
  nav button:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  p {
    margin: 10px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.55;
    text-wrap: pretty;
  }
  .doors,
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0 24px;
  }
  .doors button,
  nav button {
    min-height: var(--touch);
    font: 500 var(--fs-ui) / 1.4 var(--sans);
  }
  /* The way on stays in reach however long the list of stops is. */
  nav {
    position: sticky;
    bottom: calc(-1 * var(--under));
    justify-content: space-between;
    padding: 6px 0;
    border-top: 1px solid var(--line);
    background: var(--paper);
  }
  nav button:disabled {
    color: var(--ghost);
    text-decoration: none;
    cursor: default;
  }
</style>
