<script lang="ts">
import {
  type Contemporary,
  formatYear,
  REGION_LABELS,
  type WorldRegion,
  type Year,
  yearsBetween,
} from "@atlas/schema";

interface Props {
  contemporaries: Contemporary[];
  focalYear: Year;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const { contemporaries, focalYear, onPeekEntity }: Props = $props();

const REGION_DOT_COLORS: Record<WorldRegion, string> = {
  "south-asia": "#a15c07",
  "east-asia": "#b83324",
  "southeast-asia-oceania": "#0f6e58",
  "west-asia-north-africa": "#1e4b7a",
  africa: "#6d28d9",
  "central-asia-steppe": "#8c4a27",
  europe: "#355c7d",
  americas: "#1d4ed8",
};

const chart = $derived.by(() => {
  if (contemporaries.length === 0) return null;
  const minYear = Math.min(...contemporaries.map((c) => c.birthYear), focalYear - 25);
  const maxYear = Math.max(...contemporaries.map((c) => c.deathYear), focalYear + 25);
  const span = Math.max(20, maxYear - minYear);
  const pct = (y: Year) => ((y - minYear) / span) * 100;
  return { minYear, maxYear, focalPct: pct(focalYear), pct };
});

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

function handlePeek(ev: MouseEvent, slug: string) {
  if (!onPeekEntity || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeekEntity(slug);
}
</script>

{#if chart}
  <div class="lifeline-box">
    <div class="lifeline-head">
      <div class="head-left">
        <span class="badge tabular">Same Sky · {formatYear(focalYear)}</span>
        <span class="sub">Global lives overlapping this exact historical moment</span>
      </div>
      <span class="axis-span tabular">
        {formatYear(chart.minYear)} — {formatYear(chart.maxYear)}
      </span>
    </div>

    <div class="bars">
      {#each contemporaries as person (person.id)}
        {@const left = chart.pct(person.birthYear)}
        {@const width = Math.max(5, chart.pct(person.deathYear) - left)}
        {@const age = yearsBetween(person.birthYear, focalYear)}
        {@const aliveAtFocal = focalYear >= person.birthYear && focalYear <= person.deathYear}
        {@const regionColor = REGION_DOT_COLORS[person.region]}
        <div class="life-entry">
          <div class="life-row">
            <div class="who">
              {#if person.portrait}
                <img
                  src={person.portrait.url}
                  alt={person.portrait.alt}
                  width={person.portrait.width}
                  height={person.portrait.height}
                  class="mini-face"
                  loading="lazy"
                />
              {:else}
                <span
                  class="mini-monogram serif"
                  style:--reg-color={regionColor}
                  aria-hidden="true"
                >
                  {initialsFor(person.name)}
                </span>
              {/if}
              <div class="who-text">
                <div class="who-name">
                  {#if person.entitySlug}
                    {@const entitySlug = person.entitySlug}
                    <a
                      href={`/entity/${entitySlug}`}
                      class="who-door"
                      onclick={(ev) => handlePeek(ev, entitySlug)}
                    >
                      {person.name}
                      <span class="peek-glyph" aria-hidden="true">✦</span>
                    </a>
                  {:else}
                    {person.name}
                  {/if}
                </div>
                <div class="who-place">
                  <span class="region-dot" style:background={regionColor} aria-hidden="true"></span>
                  <span>{person.place} · {REGION_LABELS[person.region]}</span>
                </div>
              </div>
            </div>

            <div
              class="track"
              title={`${person.name}: ${formatYear(person.birthYear)} – ${formatYear(person.deathYear)}`}
            >
              <div class="focal-line" style:left={`${chart.focalPct}%`}></div>
              <div
                class="bar"
                class:alive={aliveAtFocal}
                style:left={`${left}%`}
                style:width={`${width}%`}
                style:--reg-color={regionColor}
              >
                <span class="bar-label tabular">
                  {aliveAtFocal
                    ? `age ${age}`
                    : `${formatYear(person.birthYear)}–${formatYear(person.deathYear)}`}
                </span>
              </div>
            </div>
          </div>
          <p class="life-blurb">{person.blurb}</p>
        </div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .lifeline-box {
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--paper);
    padding: 16px 18px;
    box-shadow: var(--shadow-float);
  }
  .lifeline-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
    flex-wrap: wrap;
  }
  .head-left {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .badge {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--lens-shocks);
    background: var(--select);
    border: 1px solid rgba(184, 51, 36, 0.22);
    padding: 2px 9px;
    border-radius: 999px;
  }
  .sub {
    font-size: 12.5px;
    color: var(--muted);
  }
  .axis-span {
    font-family: var(--mono);
    font-size: 11px;
    color: var(--muted);
  }
  .bars {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .life-entry {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--paper-2);
  }
  .life-entry:last-child {
    padding-bottom: 0;
    border-bottom: none;
  }
  .life-row {
    display: grid;
    grid-template-columns: minmax(175px, 215px) 1fr;
    align-items: center;
    gap: 12px;
  }
  @media (max-width: 560px) {
    .life-row {
      grid-template-columns: 1fr;
      gap: 6px;
    }
  }
  .who {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .who-text {
    min-width: 0;
  }
  .mini-face {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid var(--line-strong);
    flex-shrink: 0;
    background: var(--paper-2);
  }
  .mini-monogram {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--reg-color);
    background: var(--paper-2);
    border: 1px solid var(--line);
  }
  .who-name {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.25;
  }
  .who-door {
    color: var(--ink);
    text-decoration: underline dotted var(--cobalt);
    text-underline-offset: 3px;
  }
  .who-door:hover {
    color: var(--cobalt);
  }
  .peek-glyph {
    font-size: 10px;
    color: var(--cobalt);
    margin-left: 3px;
    opacity: 0.8;
  }
  .who-place {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--muted);
    margin-top: 1px;
  }
  .region-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .track {
    position: relative;
    height: 24px;
    background: var(--paper);
    border-radius: 6px;
    border: 1px solid var(--line);
    overflow: hidden;
  }
  .focal-line {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1.5px;
    background: rgba(184, 51, 36, 0.72);
    pointer-events: none;
    z-index: 2;
  }
  .bar {
    position: absolute;
    top: 2px;
    bottom: 2px;
    border-radius: 4px;
    background: var(--paper-2);
    border: 1px solid var(--line-strong);
    display: flex;
    align-items: center;
    padding: 0 7px;
    overflow: hidden;
  }
  .bar.alive {
    background: color-mix(in srgb, var(--reg-color) 14%, #ffffff);
    border-color: color-mix(in srgb, var(--reg-color) 65%, transparent);
  }
  .bar-label {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    color: var(--ink);
    white-space: nowrap;
  }
  .life-blurb {
    margin: 2px 0 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--ink-2);
    max-width: 65ch;
  }
</style>
