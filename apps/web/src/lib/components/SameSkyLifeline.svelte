<script lang="ts">
import { type Contemporary, formatYear, REGION_LABELS, type Year, yearsBetween } from "@atlas/schema";

interface Props {
  contemporaries: Contemporary[];
  focalYear: Year;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const { contemporaries, focalYear, onPeekEntity }: Props = $props();

const chart = $derived.by(() => {
  if (contemporaries.length === 0) return null;
  const minYear = Math.min(...contemporaries.map((c) => c.birthYear), focalYear - 25);
  const maxYear = Math.max(...contemporaries.map((c) => c.deathYear), focalYear + 25);
  const span = Math.max(20, maxYear - minYear);
  const pct = (y: Year) => ((y - minYear) / span) * 100;
  return { minYear, maxYear, focalPct: pct(focalYear), pct };
});
</script>

{#if chart}
  <div class="lifeline-box">
    <div class="lifeline-head">
      <span class="badge">Same Sky at {formatYear(focalYear)}</span>
      <span class="sub">Global lives overlapping this exact moment</span>
    </div>

    <div class="bars">
      {#each contemporaries as person (person.id)}
        {@const left = chart.pct(person.birthYear)}
        {@const width = Math.max(4, chart.pct(person.deathYear) - left)}
        {@const age = yearsBetween(person.birthYear, focalYear)}
        {@const aliveAtFocal = focalYear >= person.birthYear && focalYear <= person.deathYear}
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
            {/if}
            <div>
              <div class="who-name">
                {#if person.entitySlug}
                  {@const entitySlug = person.entitySlug}
                  <a
                    href={`/entity/${entitySlug}`}
                    class="who-door"
                    onclick={(ev) => {
                      if (!onPeekEntity || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) {
                        return;
                      }
                      ev.preventDefault();
                      onPeekEntity(entitySlug);
                    }}
                  >
                    {person.name}
                  </a>
                {:else}
                  {person.name}
                {/if}
              </div>
              <div class="who-place">{person.place} · {REGION_LABELS[person.region]}</div>
            </div>
          </div>

          <div class="track">
            <div class="focal-line" style:left={`${chart.focalPct}%`}></div>
            <div class="bar" style:left={`${left}%`} style:width={`${width}%`}>
              <span class="bar-label tabular">
                {aliveAtFocal ? `age ${age}` : `${formatYear(person.birthYear)}–${formatYear(person.deathYear)}`}
              </span>
            </div>
          </div>
        </div>
        <p class="life-blurb">{person.blurb}</p>
      {/each}
    </div>
  </div>
{/if}

<style>
  .lifeline-box {
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--bg-surface);
    padding: 12px 14px;
  }
  .lifeline-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }
  .badge {
    font-size: 11.5px;
    font-weight: 700;
    color: var(--accent-shocks);
    background: #fdf2f0;
    padding: 2px 8px;
    border-radius: 999px;
  }
  .sub {
    font-size: 12px;
    color: var(--ink-muted);
  }
  .bars {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .life-row {
    display: grid;
    grid-template-columns: 175px 1fr;
    align-items: center;
    gap: 10px;
  }
  .who {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .mini-face {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid var(--border);
    flex-shrink: 0;
  }
  .who-name {
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.2;
  }
  .who-door {
    color: var(--ink);
    text-decoration: underline dotted var(--accent-peoples);
    text-underline-offset: 3px;
  }
  .who-door:hover {
    color: var(--accent-peoples);
  }
  .who-place {
    font-size: 11px;
    color: var(--ink-muted);
  }
  .track {
    position: relative;
    height: 22px;
    background: var(--bg-canvas);
    border-radius: 5px;
    border: 1px solid var(--border);
    overflow: hidden;
  }
  .focal-line {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1.5px;
    background: rgba(200, 62, 43, 0.55);
    pointer-events: none;
    z-index: 2;
  }
  .bar {
    position: absolute;
    top: 2px;
    bottom: 2px;
    border-radius: 4px;
    background: rgba(38, 84, 124, 0.16);
    border: 1px solid var(--accent-peoples);
    display: flex;
    align-items: center;
    padding: 0 6px;
    overflow: hidden;
  }
  .bar-label {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--ink);
    white-space: nowrap;
  }
  .life-blurb {
    margin: -2px 0 6px 0;
    font-size: 12px;
    color: var(--ink-secondary);
  }
</style>
