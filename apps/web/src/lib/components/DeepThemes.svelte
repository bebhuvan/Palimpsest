<script lang="ts">
import { REGION_LABELS, THEMATIC_INSIGHT_META, THEMATIC_INSIGHT_THEMES, type ThematicInsightEntry, type ThematicInsightTheme } from "@palimpsest/schema";
import { onMount } from "svelte";
import { findNextCrossThemeHop, type InsightTrailHop, loadThematicInsightShard, recordInsightTrailHop } from "#lib/insights-client.ts";
import { polityHref } from "#lib/polity-href.ts";
import { eraBounds, SEARCH_ERAS, type SearchEraId } from "#lib/runtime-client.ts";
import { type Place, sifter } from "#lib/sift.ts";
import Acts from "./Acts.svelte";
import Band from "./Band.svelte";
import Choices from "./Choices.svelte";
import Sift from "./Sift.svelte";
import Threes from "./Threes.svelte";

/** Eleven subjects followed across the world, and a thread that can be pulled from one to the next. */
const FIRST = 24;

let theme = $state<ThematicInsightTheme | null>(null);
let entries = $state.raw<readonly ThematicInsightEntry[]>([]);
let words = $state("");
let place = $state<Place>("all");
let era = $state<SearchEraId>("all");
let all = $state(false);
/** The one being read from the thread, and every one before it. */
let held = $state.raw<InsightTrailHop | null>(null);
let thread = $state.raw<InsightTrailHop[]>([]);
let busy = $state(false);
let trouble = $state("");
let heldEl: HTMLElement | undefined = $state();

const kept = $derived.by(() => {
  const keeps = sifter(words, place);
  const { yearFrom = Number.NEGATIVE_INFINITY, yearTo = Number.POSITIVE_INFINITY } = eraBounds(era);
  return entries.filter(
    (e) =>
      e.year >= yearFrom &&
      e.year <= yearTo &&
      keeps(e.region, `${e.angle} ${e.title} ${e.insight} ${e.primaryHook ?? ""}`),
  );
});

onMount(() => {
  const asked = new URL(window.location.href).searchParams.get("theme");
  const known = THEMATIC_INSIGHT_THEMES.find((t) => t === asked);
  if (known) void open(known);
});

/** Everything here waits on a file; one thing is done at a time, and a failure is said aloud. */
async function attempt(what: string, act: () => Promise<void>) {
  if (busy) return;
  busy = true;
  trouble = "";
  try {
    await act();
  } catch (err) {
    console.error(what, err);
    trouble = `${what} did not work just now. Try again in a moment.`;
  } finally {
    busy = false;
  }
}

function show(next: ThematicInsightTheme, list: readonly ThematicInsightEntry[]) {
  theme = next;
  entries = list;
  words = "";
  place = "all";
  era = "all";
  all = false;
}

const open = (next: ThematicInsightTheme) =>
  attempt("Opening this subject", async () => {
    show(next, (await loadThematicInsightShard(next)).entries);
  });

const surprise = () =>
  attempt("Finding one", async () => {
    const at = Math.floor(Math.random() * THEMATIC_INSIGHT_THEMES.length);
    const next = THEMATIC_INSIGHT_THEMES[at] ?? THEMATIC_INSIGHT_THEMES[0];
    const { entries: list } = await loadThematicInsightShard(next);
    const seen = new Set(thread.map((h) => h.entry.id));
    const fresh = list.filter((e) => !seen.has(e.id));
    const pool = fresh.length > 0 ? fresh : list;
    const entry = pool[Math.floor(Math.random() * pool.length)];
    if (!entry) throw new Error(`Nothing is held under ${next}`);
    hold({ theme: next, entry, reason: "By chance" }, thread);
    show(next, list);
  });

const pull = (from: ThematicInsightTheme, entry: ThematicInsightEntry) =>
  attempt("Following the thread", async () => {
    const trail = thread.some((h) => h.entry.id === entry.id)
      ? thread
      : recordInsightTrailHop(thread, { theme: from, entry });
    const match = await findNextCrossThemeHop({ currentTheme: from, currentEntry: entry, trail });
    if (!match) {
      trouble = "The thread ends here: nothing else in these pages joins on to it.";
      return;
    }
    hold({ theme: match.theme, entry: match.entry, reason: match.reason }, trail);
    show(match.theme, match.shard.entries);
    heldEl?.scrollIntoView({ block: "center" });
  });

function hold(hop: InsightTrailHop, trail: InsightTrailHop[]) {
  held = hop;
  thread = recordInsightTrailHop(trail, hop);
}

const back = (hop: InsightTrailHop) =>
  attempt("Going back", async () => {
    held = hop;
    show(hop.theme, (await loadThematicInsightShard(hop.theme)).entries);
  });

const eras = SEARCH_ERAS.map((e) => ({ id: e.id, label: e.id === "all" ? "Any time" : e.shortLabel }));

function doorOf(e: ThematicInsightEntry): { href: string; label: string } {
  if (e.dossierSlug) return { href: `/dossier/${e.dossierSlug}`, label: "Read its story" };
  if (e.entitySlug) return { href: `/entity/${e.entitySlug}`, label: "See the record" };
  if (e.politySlug) return { href: polityHref(e.politySlug), label: "See the realm" };
  return { href: `/explore?q=${encodeURIComponent(e.title)}`, label: "Search for it" };
}
</script>

{#snippet telling(e: ThematicInsightEntry, from: ThematicInsightTheme)}
  {@const door = doorOf(e)}
  <p class="when">{e.dateLabel}, {REGION_LABELS[e.region]}</p>
  <h3>{e.angle}</h3>
  <p class="text">{e.insight}</p>
  {#if e.primaryHook}<p class="hook">{e.primaryHook}</p>{/if}
  <p class="about">{e.title}</p>
  <Acts>
    <a class="act" href={door.href}>{door.label}</a>
    <a class="act" href={`/atlas?year=${e.year}`}>See it on the globe</a>
    <button type="button" class="act" disabled={busy} onclick={() => pull(from, e)}>Pull the thread</button>
  </Acts>
{/snippet}

<Band name="Eleven subjects">
  <Threes>
    {#each THEMATIC_INSIGHT_THEMES as t (t)}
      <li>
        <button type="button" class="subject" aria-pressed={theme === t} onclick={() => open(t)}><b>{THEMATIC_INSIGHT_META[t].label}</b><span>{THEMATIC_INSIGHT_META[t].subtitle}</span></button>
      </li>
    {/each}
    <li><button type="button" class="subject" onclick={surprise}><b>Any of them</b><span>One thing by chance, and a thread from it to the next.</span></button></li>
  </Threes>
  {#if trouble}<p class="trouble" role="status">{trouble}</p>{/if}
</Band>

{#if held}
  <Band name={held.reason ?? THEMATIC_INSIGHT_META[held.theme].label}>
    <div class="held" bind:this={heldEl}>{@render telling(held.entry, held.theme)}</div>
    {#if thread.length > 1}
      <ol class="thread" aria-label="The thread so far">
        {#each thread as hop (hop.entry.id)}
          <li><button type="button" aria-current={hop.entry.id === held.entry.id ? "step" : undefined} onclick={() => back(hop)}>{hop.entry.title}<span>{hop.entry.dateLabel}</span></button></li>
        {/each}
      </ol>
    {/if}
  </Band>
{/if}

{#if theme}
  {@const open = theme}
  <Sift what="something in it" bind:words bind:place found={`${kept.length} found`}>
    {#snippet more()}<Choices label="Time" options={eras} bind:value={era} />{/snippet}
  </Sift>
  <Band name={THEMATIC_INSIGHT_META[open].label}>
    <ol class="entries">
      {#each all ? kept : kept.slice(0, FIRST) as e (e.id)}
        <li>{@render telling(e, open)}</li>
      {:else}
        <li><p class="text">Nothing here fits.</p></li>
      {/each}
    </ol>
    {#if !all && kept.length > FIRST}<Acts><button type="button" class="act" onclick={() => (all = true)}>All {kept.length}</button></Acts>{/if}
  </Band>
{/if}

<style>
  .subject {
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    color: var(--ink);
    cursor: pointer;
  }
  .subject b {
    display: block;
    font-family: var(--serif);
    font-size: var(--fs-next);
    font-weight: 400;
    line-height: 1.16;
    letter-spacing: -0.018em;
    text-decoration: underline 1.5px transparent;
    text-underline-offset: 6px;
    text-wrap: balance;
  }
  .subject:hover b {
    text-decoration-color: currentColor;
  }
  .subject[aria-pressed="true"] b {
    text-decoration-color: var(--rubric);
  }
  .subject span {
    display: block;
    margin-top: 8px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  .trouble {
    margin: 28px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
  }
  .entries {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 56px calc(var(--gap) * 2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .held {
    max-width: 44em;
  }
  .when,
  .about {
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  h3 {
    margin: 6px 0 10px;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.22;
    letter-spacing: -0.014em;
    text-wrap: balance;
  }
  .text,
  .hook {
    margin: 0 0 10px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    text-wrap: pretty;
  }
  .hook {
    font-style: italic;
  }
  .thread {
    display: flex;
    flex-wrap: wrap;
    gap: 0 28px;
    margin: 28px 0 0;
    padding: 0;
    list-style: none;
  }
  .thread button {
    min-height: var(--touch);
    padding: 0;
    border: 0;
    background: none;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--muted);
    cursor: pointer;
  }
  .thread button:hover,
  .thread [aria-current] {
    color: var(--ink);
  }
  .thread span {
    margin-left: 0.5em;
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  @media (max-width: 860px) {
    .entries {
      grid-template-columns: minmax(0, 1fr);
      gap: 44px;
    }
  }
</style>
