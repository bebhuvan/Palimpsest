<script lang="ts">
import { LENS_META, MAP_LENSES, type MapLens } from "@palimpsest/schema";
import { LENS_NAME } from "#lib/glaze.ts";
import LensIcon from "./LensIcon.svelte";

/**
 * The six lenses. `list` is the desktop year column's list (Daylight Home: an ink rule, six 34px
 * rows of icon, name and count); `line` is the phone's one line over the map that opens the six
 * with a line on what each shows.
 */
interface Props {
  variant: "list" | "line";
  lens: MapLens;
  /** What each lens holds in this very year (realms, routes, wars and so on); null until counted. */
  counts: Record<MapLens, number | null>;
  onSelectLens: (lens: MapLens) => void;
}

const { variant, lens, counts, onSelectLens }: Props = $props();

let open = $state(false);
let currentEl = $state<HTMLButtonElement>();

/** Closing the list hands focus back to the lens button, not the top of the page. */
function close() {
  open = false;
  currentEl?.focus();
}

/** What each lens shows, in a line short enough for a phone (the full question is the list's tooltip). */
const GIST: Record<MapLens, string> = {
  peoples: "Who ruled, and which languages and cities thrived",
  routes: "Spices, silver, crops and caravans",
  beliefs: "Scripts, faiths, pilgrimages and translations",
  shocks: "Wars, sieges, epidemics and climate shocks",
  craft: "Makers, astronomers, poets and builders",
  voices: "What people alive then wrote and saw",
};
</script>

<svelte:window
  onkeydown={(ev) => {
    if (ev.key === "Escape" && open) close();
  }}
/>

{#if variant === "list"}
  <section class="lens-list" aria-label="Lenses">
    <h2 class="label">Lenses</h2>
    <ul>
      {#each MAP_LENSES as id (id)}
        <li>
          <button type="button" aria-pressed={lens === id} title={LENS_META[id].question} onclick={() => onSelectLens(id)}>
            <LensIcon lens={id} />
            <span class="name">{LENS_NAME[id]}</span>
            <span class="count">{counts[id] ?? ""}</span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else}
  <div class="lens-line">
    <button
      type="button"
      class="lens-current"
      bind:this={currentEl}
      aria-expanded={open}
      aria-controls="lens-choices"
      onclick={() => (open = !open)}
    >
      <LensIcon lens={lens} />
      <span class="current-name">{LENS_NAME[lens]}</span>
      <span class="count">{counts[lens] ?? ""}</span>
      <span class="visually-hidden">, choose another lens</span>
      <svg class:up={open} width="12" height="8" viewBox="0 0 14 9" aria-hidden="true"><path d="M1 1.5l6 6 6-6" /></svg>
    </button>
    {#if open}
      <ul id="lens-choices" class="lens-choices" aria-label="Lenses">
        <li class="choices-head label" aria-hidden="true"><span>Read the map by</span><span>This year</span></li>
        {#each MAP_LENSES as id (id)}
          <li>
            <button
              type="button"
              aria-pressed={lens === id}
              onclick={() => {
                onSelectLens(id);
                close();
              }}
            >
              <LensIcon lens={id} size={20} />
              <span>
                <span class="choice-name">{LENS_NAME[id]}</span>
                <span class="choice-gist">{GIST[id]}</span>
              </span>
              <span class="choice-count">
                {#if lens === id}<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"
                    ><path d="M3 8.5l3.2 3L13 4.5" /></svg
                  >{:else}{counts[id] ?? ""}{/if}
              </span>
            </button>
          </li>
        {/each}
      </ul>
      <button type="button" class="lens-scrim" tabindex="-1" aria-label="Close lenses" onclick={close}></button>
    {/if}
  </div>
{/if}

<style>
  .label {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
  }
  .lens-list h2 {
    margin: var(--s-7) 0 0;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
    color: var(--faint);
  }
  .lens-list ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .lens-list button {
    width: 100%;
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    align-items: center;
    height: 34px;
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: none;
    color: var(--ink-2);
    font-size: var(--fs-ui);
    text-align: left;
    transition: color var(--t-quick) ease;
  }
  .lens-list button:hover {
    color: var(--ink);
  }
  /* The chosen lens: ink at weight 500, its count in ink too. */
  .lens-list button[aria-pressed="true"] {
    color: var(--ink);
    font-weight: 500;
  }
  .count {
    font: var(--type-label);
    font-size: var(--fs-micro);
    letter-spacing: 0.085em;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .lens-list button[aria-pressed="true"] .count {
    color: var(--muted);
  }

  /* Phone: one line under the header, over the map. */
  .lens-line {
    display: none;
  }
  @media (max-width: 860px) {
    .lens-line {
      display: block;
      position: absolute;
      left: 10px;
      top: 10px;
      z-index: 8;
    }
    .lens-current {
      position: relative;
      z-index: 3;
      display: flex;
      align-items: center;
      gap: 6px;
      height: var(--touch);
      padding: 0 4px;
      border: 0;
      background: none;
      color: var(--map-place);
      font-family: var(--serif);
      font-size: var(--fs-ui);
      text-shadow: var(--halo);
    }
    /* Lettered on the map like its other names, no pill; the count waits in the list. */
    .lens-current .count {
      display: none;
    }
    .lens-current svg {
      fill: none;
      stroke: var(--muted);
      stroke-width: 1.6;
      transition: transform var(--t-base) var(--ease);
    }
    .lens-current svg.up {
      transform: rotate(180deg);
    }
    /* The six, as a short index: a label over an ink rule, then each lens with its icon, its
       name in the serif, one plain line on what it shows, and its count (a tick on the one shown). */
    .lens-choices {
      position: absolute;
      left: 0;
      top: calc(100% + 8px);
      z-index: 2;
      width: min(336px, calc(100vw - 20px));
      list-style: none;
      margin: 0;
      padding: 12px 16px 6px;
      border-radius: var(--r-card);
      background: var(--paper);
      box-shadow: var(--shadow-float), var(--shadow-pop);
    }
    .choices-head {
      display: flex;
      justify-content: space-between;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--ink);
      color: var(--faint);
    }
    .lens-choices li + li:not(:nth-child(2)) {
      border-top: 1px solid var(--line);
    }
    .lens-choices button {
      width: 100%;
      display: grid;
      grid-template-columns: 30px minmax(0, 1fr) 28px;
      align-items: start;
      gap: 0;
      padding: 10px 0;
      min-height: var(--touch);
      border: 0;
      background: none;
      text-align: left;
      color: var(--ink);
    }
    .lens-choices :global(.lens-icon) {
      margin-top: 2px;
    }
    .choice-name {
      display: block;
      font-family: var(--serif);
      font-size: var(--fs-item);
      line-height: 1.2;
      letter-spacing: -0.005em;
    }
    .lens-choices button[aria-pressed="true"] .choice-name {
      color: var(--rubric-ink);
    }
    .choice-gist {
      display: block;
      margin-top: 2px;
      font-size: var(--fs-data);
      line-height: 1.4;
      color: var(--muted);
    }
    .choice-count {
      justify-self: end;
      margin-top: 4px;
      font: var(--type-label);
      font-variant-numeric: tabular-nums;
      color: var(--faint);
    }
    .choice-count svg {
      display: block;
      fill: none;
      stroke: var(--rubric);
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .lens-scrim {
      position: fixed;
      inset: 0;
      z-index: 1;
      padding: 0;
      border: 0;
      background: color-mix(in srgb, var(--ink) 14%, transparent);
    }
  }
</style>
