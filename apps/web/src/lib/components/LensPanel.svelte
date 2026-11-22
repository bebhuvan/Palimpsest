<script lang="ts">
import { formatYear, LENS_META, MAP_LENSES, type MapLens, type Year } from "@atlas/schema";
import { LENS_COLOR } from "#lib/glaze.ts";
import Icon from "./Icon.svelte";

interface Props {
  lens: MapLens;
  year: Year;
  /** Stories and connections drawn for each lens in this year. */
  counts: Record<MapLens, number>;
  onSelectLens: (lens: MapLens) => void;
}

const { lens, year, counts, onSelectLens }: Props = $props();
</script>

<section class="lens-key" aria-label="Lenses">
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
          <span class="gz-medal" class:on={lens === id}><Icon name={id} size={23} /></span>
          <span class="name">{LENS_META[id].label}</span>
          <span class="count tabular">{counts[id]}</span>
        </button>
      </li>
    {/each}
  </ul>
  <dl class="legend">
    <div><dt><svg width="26" height="8" aria-hidden="true"><path d="M1 7 Q13 -2 25 7" fill="none" stroke="#22418C" stroke-width="1.4"></path></svg></dt><dd>Route, letter, embassy</dd></div>
    <div><dt><svg width="26" height="8" aria-hidden="true"><path d="M1 7 Q13 -2 25 7" fill="none" stroke="#22418C" stroke-width="1.4" stroke-dasharray="3 3"></path></svg></dt><dd>War, plague, raid</dd></div>
    <div><dt><svg width="26" height="10" aria-hidden="true"><circle cx="13" cy="5" r="4" fill="#FFFFFF" stroke="#22418C" stroke-width="1.6"></circle></svg></dt><dd>A story to open</dd></div>
  </dl>
</section>

<nav class="lens-tabs" aria-label="Lenses">
  {#each MAP_LENSES as id (id)}
    <button type="button" aria-pressed={lens === id} style:--medal-fill={LENS_COLOR[id]} onclick={() => onSelectLens(id)}>
      <span class="gz-medal" class:on={lens === id}><Icon name={id} size={16} /></span>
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
    background: radial-gradient(ellipse 120% 100% at 0% 0%, #ffffff 50%, rgba(255, 255, 255, 0.8) 64%, rgba(255, 255, 255, 0) 88%);
    padding-bottom: 72px;
    padding-right: 96px;
  }
  h2 {
    margin: 0 0 12px;
    font-family: var(--serif);
    font-size: 12px;
    font-weight: 500;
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
    font-size: 15px;
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li button {
    display: grid;
    grid-template-columns: 46px minmax(0, 1fr) 28px;
    align-items: center;
    width: 248px;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    color: var(--ink-2);
    font-size: 14.5px;
  }
  li button:hover {
    color: var(--ink);
  }
  li button[aria-pressed="true"] {
    color: var(--ink);
    font-weight: 600;
  }
  li .gz-medal {
    --medal-size: 38px;
  }
  .count {
    justify-self: end;
    font-size: 12.5px;
    font-weight: 400;
    color: var(--muted);
  }
  .legend {
    display: grid;
    gap: 4px;
    margin: 16px 0 0;
    font-size: 12.5px;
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
    .lens-tabs {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 6;
      display: flex;
      gap: 18px;
      overflow-x: auto;
      padding: 0 16px;
      background: linear-gradient(rgba(255, 255, 255, 0.96) 70%, rgba(255, 255, 255, 0));
      scrollbar-width: none;
    }
    .lens-tabs::-webkit-scrollbar {
      display: none;
    }
    .lens-tabs button {
      position: relative;
      flex: none;
      height: 48px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--muted);
      font-size: 14.5px;
      font-weight: 500;
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .lens-tabs .gz-medal {
      --medal-size: 30px;
    }
    .lens-tabs button[aria-pressed="true"] {
      color: var(--ink);
    }
  }
</style>
