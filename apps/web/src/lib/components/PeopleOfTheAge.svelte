<script lang="ts">
import {
  type PeopleEraFile,
  PeopleEraFileSchema,
  peopleErasAround,
  type PersonSummary,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import { dataUrl } from "#lib/api.ts";
import { REGION_TONE } from "#lib/glaze.ts";
import { yearLabel } from "#lib/time-bar.ts";

/**
 * People of the Age (BUILD_PLAN §14): who was alive in the year on the map. Set like the stories
 * list above it: the life in the margin, the name, and what they were in the region's pigment.
 * The first rows take one person from each part of the world in turn, so the list reads as the
 * world, not as the best-documented corner of it. Era lists load only when a year needs them.
 */
interface Props {
  year: Year;
}
const { year }: Props = $props();

const SHOWN = 8;
const MORE = 40;
const cache = new Map<string, Promise<PeopleEraFile | null>>();
let alive = $state<PersonSummary[]>([]);
let expanded = $state(false);

function loadEra(era: string): Promise<PeopleEraFile | null> {
  let hit = cache.get(era);
  if (!hit) {
    hit = fetch(dataUrl(`/api/v1/people/eras/${era}.json`))
      .then(async (r) => (r.ok ? PeopleEraFileSchema.parse(await r.json()) : null))
      .catch(() => null);
    cache.set(era, hit);
  }
  return hit;
}

/** Round-robin across regions, each region's people in order of how widely they are documented. */
function worldOrder(people: readonly PersonSummary[]): PersonSummary[] {
  const byRegion = new Map<WorldRegion, PersonSummary[]>();
  for (const p of [...people].sort((a, b) => b.weight - a.weight)) {
    const list = byRegion.get(p.region) ?? [];
    list.push(p);
    byRegion.set(p.region, list);
  }
  const queues = [...byRegion.values()].sort((a, b) => (b[0]?.weight ?? 0) - (a[0]?.weight ?? 0));
  const out: PersonSummary[] = [];
  for (let i = 0; out.length < people.length; i += 1) {
    for (const q of queues) {
      const p = q[i];
      if (p) out.push(p);
    }
  }
  return out;
}

$effect(() => {
  const y = year;
  let stale = false;
  void Promise.all(peopleErasAround(y).map(loadEra)).then((files) => {
    if (stale) return;
    const seen = new Set<string>();
    const living: PersonSummary[] = [];
    for (const f of files) {
      for (const p of f?.people ?? []) {
        if (p.born <= y && y <= p.died && !seen.has(p.slug)) {
          seen.add(p.slug);
          living.push(p);
        }
      }
    }
    alive = worldOrder(living);
    expanded = false;
  });
  return () => {
    stale = true;
  };
});

const shown = $derived(alive.slice(0, expanded ? MORE : SHOWN));

/** "1304–1369", "544–496 BCE", "40 BCE–20 CE": short enough for the margin. */
function lifeSpan(p: PersonSummary): string {
  if (p.dateLabel.startsWith("fl.")) return `fl. ${yearLabel(p.focalYear)}`;
  if (p.born < 0 && p.died < 0) return `${-p.born}–${-p.died} BCE`;
  if (p.born < 0) return `${-p.born} BCE–${p.died}`;
  return `${p.born}–${p.died}`;
}

function age(p: PersonSummary): string {
  const a = year - p.born - (p.born < 0 && year > 0 ? 1 : 0);
  return a > 0 ? `aged about ${a}` : "";
}
</script>

{#if alive.length > 0}
  <section class="people" aria-label={`People alive in ${yearLabel(year)}`}>
    <div class="list-head">
      <h2 class="label">Alive in {yearLabel(year)}</h2>
      <span class="order">Across the world</span>
    </div>
    <ol>
      {#each shown as p (p.slug)}
        <li>
          <a href={`/entity/${p.slug}`}>
            <span class="when">
              <span class="life">{lifeSpan(p)}</span>
              <span class="age">{age(p)}</span>
            </span>
            <span class="what">
              <span class="name">{p.name}</span>
              <span class="role" style:color={REGION_TONE[p.region].deep}>{p.role}</span>
            </span>
          </a>
        </li>
      {/each}
    </ol>
    {#if alive.length > SHOWN}
      <button type="button" class="more" onclick={() => (expanded = !expanded)}>
        {expanded ? "Fewer" : `${Math.min(alive.length, MORE) - SHOWN} more people of this time`} →
      </button>
    {/if}
  </section>
{/if}

<style>
  .people {
    margin-top: var(--s-7);
  }
  .list-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
  }
  .label {
    margin: 0;
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
  }
  .order {
    font-size: var(--fs-data);
    color: var(--muted);
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr);
    column-gap: var(--s-4);
    padding: var(--s-3) 0;
    color: var(--ink);
    text-decoration: none;
  }
  li + li a {
    border-top: 1px solid var(--line);
  }
  a:hover .name {
    color: var(--rubric-ink);
  }
  .when,
  .what {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .life {
    font-family: var(--serif);
    font-size: var(--fs-data);
    line-height: 1.3;
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--ink-2);
  }
  .age {
    margin-top: 2px;
    font-family: var(--serif);
    font-size: var(--fs-data);
    font-style: italic;
    line-height: 1.3;
    color: var(--faint);
  }
  .name {
    font: var(--type-item);
    letter-spacing: -0.008em;
    text-wrap: balance;
    transition: color var(--t-quick) var(--ease);
  }
  .role {
    margin-top: 4px;
    font-size: var(--fs-data);
    line-height: 1.35;
  }
  .more {
    margin-top: var(--s-3);
    padding: 0;
    border: 0;
    background: none;
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--muted);
    cursor: pointer;
  }
  .more:hover {
    color: var(--rubric-ink);
  }
</style>
