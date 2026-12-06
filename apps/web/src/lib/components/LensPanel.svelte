<script lang="ts">
import { formatYear, LENS_META, MAP_LENSES, type MapLens, type Year } from "@palimpsest/schema";
import { LENS_COLOR } from "#lib/glaze.ts";

interface Props {
  lens: MapLens;
  year: Year;
  /** Stories and connections drawn for each lens in this year. */
  counts: Record<MapLens, number>;
  onSelectLens: (lens: MapLens) => void;
}

const { lens, year, counts, onSelectLens }: Props = $props();

let open = $state(false);
let currentEl = $state<HTMLButtonElement>();

/** Closing the list hands focus back to the lens button, not the top of the page. */
function close() {
  open = false;
  currentEl?.focus();
}

/** What each lens shows, in a line short enough for a phone's lens list (the full question is the desktop key's tooltip). */
const GIST: Record<MapLens, string> = {
  peoples: "Who ruled, and which languages and cities thrived",
  routes: "Spices, silver, crops and caravans",
  beliefs: "Scripts, faiths, pilgrimages and translations",
  shocks: "Wars, sieges, epidemics and climate shocks",
  craft: "Makers, astronomers, poets and builders",
  voices: "What people alive then wrote and saw",
};
</script>

<section class="lens-key" aria-label="Lenses" data-map-cover>
  <h2>Lenses <span>in {formatYear(year)}</span></h2>
  <ul>
    {#each MAP_LENSES as id (id)}
      <li>
        <button
          type="button"
          aria-pressed={lens === id}
          title={LENS_META[id].question}
          style:--medal-fill={LENS_COLOR[id]}
          onclick={() => onSelectLens(id)}
        >
          <span class="swatch" aria-hidden="true"></span>
          <span class="name">{LENS_META[id].label}</span>
          <span class="count tabular">{counts[id]}</span>
        </button>
      </li>
    {/each}
  </ul>
  <dl class="legend">
    <div><dt><svg width="26" height="8" aria-hidden="true"><path d="M1 7 Q13 -2 25 7" fill="none" stroke="var(--lapis)" stroke-width="1.5"></path></svg></dt><dd>Route, letter, embassy</dd></div>
    <div><dt><svg width="26" height="8" aria-hidden="true"><path d="M1 7 Q13 -2 25 7" fill="none" stroke="var(--lapis)" stroke-width="1.5" stroke-dasharray="3 3"></path></svg></dt><dd>War, plague, raid</dd></div>
    <div><dt><svg width="26" height="12" aria-hidden="true"><path d="M13 1.5 17.5 6 13 10.5 8.5 6z" fill="var(--lapis)" stroke="var(--paper)" stroke-width="1"></path></svg></dt><dd>A story to open</dd></div>
    <div><dt><svg width="26" height="12" aria-hidden="true"><path d="M13 1.5 17.5 6 13 10.5 8.5 6z" fill="var(--rubric)" stroke="var(--paper)" stroke-width="1"></path></svg></dt><dd>The story you have open</dd></div>
  </dl>
</section>

<!-- Phones: one legend line, the lens in use keyed by its map colour, that opens the six with a
     line on what each shows. A row of tabs read as an app, not an atlas, and cut the last word
     off on narrow phones. -->
<svelte:window onkeydown={(ev) => { if (ev.key === "Escape" && open) close(); }} />
<div class="lens-line">
  <button
    type="button"
    class="lens-current"
    bind:this={currentEl}
    aria-expanded={open}
    aria-controls="lens-choices"
    aria-label={`Lens: ${LENS_META[lens].label}. Choose another lens`}
    style:--medal-fill={LENS_COLOR[lens]}
    onclick={() => (open = !open)}
  >
    <span class="key" aria-hidden="true"></span>
    <span class="current-name">{LENS_META[lens].label}</span>
    <svg class:up={open} width="14" height="9" viewBox="0 0 14 9" aria-hidden="true"><path d="M1 1.5l6 6 6-6" /></svg>
  </button>
  {#if open}
    <ul id="lens-choices" class="lens-choices">
      {#each MAP_LENSES as id (id)}
        <li>
          <button
            type="button"
            aria-pressed={lens === id}
            style:--medal-fill={LENS_COLOR[id]}
            onclick={() => {
              onSelectLens(id);
              close();
            }}
          >
            <span class="key" aria-hidden="true"></span>
            <span>
              <span class="choice-name">{LENS_META[id].label}</span>
              <span class="choice-question">{GIST[id]}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
    <button type="button" class="lens-scrim" tabindex="-1" aria-label="Close lenses" onclick={close}></button>
  {/if}
</div>

<style>
  .lens-key {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 6;
    padding: 28px 56px 32px 28px;
    /* It sits on the night stage beside the globe, so its tokens take their night values. */
    color-scheme: dark;
    background: radial-gradient(
      ellipse 120% 100% at 0% 0%,
      var(--night) 52%,
      color-mix(in srgb, var(--night) 82%, transparent) 66%,
      transparent 88%
    );
    padding-bottom: 72px;
    padding-right: 96px;
  }
  h2 {
    font: var(--type-label);
    margin: 0 0 12px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--ink);
  }
  h2 span {
    margin-left: 6px;
    font-style: italic;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li button {
    position: relative;
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) 28px;
    align-items: center;
    width: 248px;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    color: var(--ink-2);
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    transition: color 180ms ease;
  }
  li button:hover {
    color: var(--ink);
  }
  li button[aria-pressed="true"] {
    color: var(--ink);
    font-style: italic;
  }
  /* Each lens is keyed by its own map colour, as a printed atlas keys its layers: a sample stroke,
     faint until the lens is chosen. */
  .swatch {
    justify-self: start;
    width: 24px;
    height: 2px;
    background: var(--medal-fill);
    opacity: 0.4;
    transition: opacity 180ms ease, height 180ms ease;
  }
  li button:hover .swatch {
    opacity: 0.8;
  }
  li button[aria-pressed="true"] .swatch {
    height: 3px;
    opacity: 1;
  }
  .count {
    justify-self: end;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    font-style: normal;
    color: var(--muted);
  }
  .legend {
    display: grid;
    gap: 4px;
    margin: 16px 0 0;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .legend div {
    display: grid;
    grid-template-columns: 46px minmax(0, 1fr);
    align-items: center;
  }
  .legend dt,
  .legend dd {
    margin: 0;
  }
  .lens-line {
    display: none;
  }
  @media (max-width: 860px) {
    .lens-key {
      display: none;
    }
    .lens-line {
      display: block;
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 6;
    }
    .lens-current {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      height: 46px;
      padding: 0 16px;
      border: 0;
      border-bottom: 1px solid var(--line);
      background: var(--paper);
      color: var(--ink);
      font-family: var(--serif);
      font-size: var(--fs-text);
      letter-spacing: -0.005em;
      text-align: left;
    }
    .current-name {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .lens-current svg {
      flex: none;
      margin-left: auto;
      fill: none;
      stroke: var(--ink-2);
      stroke-width: 1.3;
      transition: transform 160ms ease;
    }
    .lens-current svg.up {
      transform: rotate(180deg);
    }
    /* The lens's colour key, as in a printed legend. */
    .key {
      flex: none;
      width: 22px;
      height: 4px;
      background: var(--medal-fill);
    }
    .lens-choices {
      position: relative;
      z-index: 1;
      margin: 0;
      padding: 2px 16px 6px;
      list-style: none;
      background: var(--paper);
      border-bottom: 1px solid var(--ink);
      /* Never under the year dock or the story sheet: what is left of the map, scrolling if short. */
      max-height: calc(100dvh - 60px - 46px - var(--dock-h, 0px) - var(--sheet-h, 0px));
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .lens-choices li + li {
      border-top: 1px solid var(--line);
    }
    .lens-choices button {
      display: grid;
      grid-template-columns: 34px minmax(0, 1fr);
      align-items: baseline;
      width: 100%;
      padding: 9px 0;
      border: 0;
      background: none;
      color: var(--ink);
      font-family: var(--serif);
      text-align: left;
    }
    .lens-choices .key {
      transform: translateY(-4px);
    }
    .choice-name {
      display: block;
      font-size: var(--fs-text);
    }
    .lens-choices button[aria-pressed="true"] .choice-name {
      font-style: italic;
    }
    .choice-question {
      display: block;
      margin-top: 1px;
      font-size: var(--fs-small);
      font-style: italic;
      line-height: 1.3;
      color: var(--ink-2);
    }
    /* Tapping the map beneath the open list closes it rather than moving the globe. */
    .lens-scrim {
      position: fixed;
      inset: 0;
      z-index: 0;
      padding: 0;
      border: 0;
      background: color-mix(in srgb, var(--paper) 35%, transparent);
    }
  }
  /* A phone on its side has no story sheet under the map (it moves to a side column). */
  @media (max-width: 860px) and (orientation: landscape) and (max-height: 500px) {
    .lens-choices {
      max-height: calc(100dvh - 60px - 46px - var(--dock-h, 0px));
    }
  }
</style>
