<script lang="ts">
import { formatYear, LENS_META, MAP_LENSES, type MapLens, type Year } from "@atlas/schema";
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

<section class="lens-panel" aria-label="Lenses">
  <div class="head">
    <h2>Lenses</h2>
    <p>What the globe draws in {formatYear(year)}</p>
  </div>
  {#each MAP_LENSES as id (id)}
    <button
      type="button"
      class="lens-row"
      aria-pressed={lens === id}
      title={LENS_META[id].question}
      style:--swatch={LENS_COLOR[id]}
      onclick={() => onSelectLens(id)}
    >
      <span class="swatch"></span>
      <span class="name">{LENS_META[id].label}</span>
      <span class="count tabular">{counts[id]}</span>
    </button>
  {/each}
  <div class="legend">
    <span><svg width="28" height="10" aria-hidden="true"><path d="M1 9 Q14 -3 27 9" fill="none" stroke="#2443C9" stroke-width="1.6"></path></svg>Route, letter, embassy</span>
    <span><svg width="28" height="10" aria-hidden="true"><path d="M1 9 Q14 -3 27 9" fill="none" stroke="#2443C9" stroke-width="1.6" stroke-dasharray="4 4"></path></svg>War, plague, raid</span>
    <span><span class="legend-dot"><span></span></span>Story beacon</span>
  </div>
</section>

<nav class="lens-chips" aria-label="Lenses">
  {#each MAP_LENSES as id (id)}
    <button
      type="button"
      aria-pressed={lens === id}
      style:--swatch={LENS_COLOR[id]}
      onclick={() => onSelectLens(id)}
    >
      <span class="swatch"></span>{LENS_META[id].shortLabel}
    </button>
  {/each}
</nav>

<style>
  .lens-panel {
    position: absolute;
    left: 24px;
    top: 24px;
    z-index: 6;
    width: 252px;
    padding: 16px 12px 12px;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    box-shadow: var(--shadow-float);
  }
  .head {
    padding: 0 8px 10px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
  }
  .head p {
    margin: 2px 0 0;
    font-size: 13px;
    color: var(--muted);
  }
  .lens-row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    height: 42px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    text-align: left;
    font-size: 14.5px;
    font-weight: 500;
  }
  .lens-row:hover {
    background: var(--paper-2);
  }
  .lens-row[aria-pressed="true"] {
    background: var(--select);
    font-weight: 600;
  }
  .swatch {
    flex: none;
    width: 12px;
    height: 12px;
    border-radius: 4px;
    background: var(--swatch);
  }
  .lens-row[aria-pressed="true"] .swatch {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--swatch) 20%, transparent);
  }
  .name {
    flex: 1;
  }
  .count {
    font-size: 12.5px;
    font-weight: 400;
    color: var(--muted);
  }
  .legend {
    margin: 10px 8px 0;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    display: grid;
    gap: 8px;
    font-size: 13px;
    color: var(--ink-2);
  }
  .legend > span {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .legend-dot {
    width: 28px;
    display: flex;
    justify-content: center;
  }
  .legend-dot span {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid var(--cobalt);
  }
  .lens-chips {
    display: none;
  }
  @media (max-width: 860px) {
    .lens-panel {
      display: none;
    }
    .lens-chips {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 6;
      display: flex;
      gap: 20px;
      overflow-x: auto;
      padding: 0 16px;
      background: rgba(255, 255, 255, 0.94);
      border-bottom: 1px solid var(--line);
      scrollbar-width: none;
    }
    .lens-chips::-webkit-scrollbar {
      display: none;
    }
    .lens-chips button {
      flex: none;
      height: 44px;
      padding: 0;
      border: 0;
      border-bottom: 2px solid transparent;
      border-radius: 0;
      background: none;
      color: var(--ink-2);
      font-size: 14px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 8px;
      white-space: nowrap;
    }
    .lens-chips button[aria-pressed="true"] {
      color: var(--ink);
      border-bottom-color: var(--cobalt);
    }
    .lens-chips .swatch {
      width: 10px;
      height: 10px;
      border-radius: 3px;
    }
  }
</style>
