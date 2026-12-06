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

<!-- Phones: every lens named in a word, keyed by its map colour under the one in use. Six
     unlabelled marks asked a newcomer to guess what a crown or a flask would show. -->
<nav class="lens-tabs" aria-label="Lenses">
  {#each MAP_LENSES as id (id)}
    <button
      type="button"
      aria-pressed={lens === id}
      title={LENS_META[id].label}
      style:--medal-fill={LENS_COLOR[id]}
      onclick={(ev) => {
        onSelectLens(id);
        (ev.currentTarget as HTMLElement).scrollIntoView({ inline: "nearest", block: "nearest" });
      }}
    >
      {LENS_META[id].shortLabel}
    </button>
  {/each}
</nav>

<style>
  .lens-key {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 6;
    padding: 28px 56px 32px 28px;
    background: radial-gradient(
      ellipse 120% 100% at 0% 0%,
      var(--paper) 52%,
      color-mix(in srgb, var(--paper) 82%, transparent) 66%,
      transparent 88%
    );
    padding-bottom: 72px;
    padding-right: 96px;
  }
  h2 {
    margin: 0 0 12px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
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
    font-size: 14px;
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
    font-size: 17px;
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
    font-size: 13px;
    font-weight: 500;
    font-style: normal;
    color: var(--muted);
  }
  .legend {
    display: grid;
    gap: 4px;
    margin: 16px 0 0;
    font-size: 13px;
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
  .lens-tabs {
    display: none;
  }
  @media (max-width: 860px) {
    .lens-key {
      display: none;
    }
    /* Six words across a phone; on the narrowest the row slides sideways rather than shrink. */
    .lens-tabs {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 6;
      display: flex;
      justify-content: space-between;
      align-items: stretch;
      gap: 10px;
      height: 46px;
      padding: 0 12px;
      overflow-x: auto;
      scrollbar-width: none;
      background: var(--paper);
      border-bottom: 1px solid var(--line);
    }
    .lens-tabs::-webkit-scrollbar {
      display: none;
    }
    .lens-tabs button {
      flex: none;
      min-width: 44px;
      padding: 0 2px;
      border: 0;
      background: none;
      color: var(--muted);
      font-family: var(--serif);
      font-size: 16px;
      white-space: nowrap;
      box-shadow: inset 0 -2px 0 color-mix(in srgb, var(--medal-fill) 30%, transparent);
      transition: color 160ms ease, box-shadow 160ms ease;
    }
    .lens-tabs button[aria-pressed="true"] {
      color: var(--ink);
      font-style: italic;
      box-shadow: inset 0 -3px 0 var(--medal-fill);
    }
  }
</style>
