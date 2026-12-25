<script lang="ts">
import { type LiteratureWork, REGION_LABELS } from "@palimpsest/schema";
import { LITERATURE_REPO_LABELS, loadLiteratureArchives } from "#lib/literature-client.ts";
import { PLACES, type Place } from "#lib/sift.ts";
import Acts from "./Acts.svelte";
import Band from "./Band.svelte";
import Choices from "./Choices.svelte";

/** Whole works kept in open archives, listed when somebody asks for them: the list is a large file. */
const FIRST = 40;
type Kind = LiteratureWork["kind"];
type Repository = LiteratureWork["repository"];

let works = $state.raw<readonly LiteratureWork[] | null>(null);
let list = $state<"unasked" | "waiting" | "failed">("unasked");
let place = $state<Place>("all");
let repository = $state<Repository | "all">("all");
let kind = $state<Kind | "all">("all");
let shown = $state(FIRST);

async function open() {
  list = "waiting";
  try {
    works = (await loadLiteratureArchives()).works;
  } catch (err) {
    console.error("The list of whole works could not be read", err);
    list = "failed";
  }
}

const kept = $derived(
  (works ?? []).filter(
    (w) =>
      (place === "all" || w.region === place) &&
      (repository === "all" || w.repository === repository) &&
      (kind === "all" || w.kind === kind),
  ),
);
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const kinds = $derived([
  { id: "all" as const, label: "Every kind" },
  ...[...new Set(works?.map((w) => w.kind))].toSorted().map((id) => ({ id, label: sentence(id) })),
]);
const repositories = $derived([
  { id: "all" as const, label: "Every archive" },
  ...[...new Set(works?.map((w) => w.repository))].map((id) => ({ id, label: LITERATURE_REPO_LABELS[id] })),
]);
</script>

<div id="read">
  <Band name="Read in full">
    <p class="intro">Chronicles, poems, treatises, letters and account books from every year, whole, in the open archives that keep them.</p>
    {#if works}
      <Choices label="Part of the world" options={PLACES} bind:value={place} />
      <Choices label="Kind" options={kinds} bind:value={kind} />
      <Choices label="Archive" options={repositories} bind:value={repository} />
      <ol>
        {#each kept.slice(0, shown) as w (w.id)}
          <li>
            <a href={w.url} target="_blank" rel="noopener noreferrer"><b>{w.title}</b></a>
            <p class="who">{w.author}, {w.dateLabel}. {REGION_LABELS[w.region]}, {LITERATURE_REPO_LABELS[w.repository]}</p>
            <p>{w.excerpt}</p>
          </li>
        {:else}
          <li><p>Nothing here fits.</p></li>
        {/each}
      </ol>
      {#if kept.length > shown}<Acts><button type="button" class="act" onclick={() => (shown += FIRST)}>More, of {kept.length}</button></Acts>{/if}
    {:else}
      <Acts><button type="button" class="act" disabled={list === "waiting"} onclick={open}>{list === "waiting" ? "Opening the list" : "Open the list"}</button></Acts>
      {#if list === "failed"}<p class="intro" role="status">The list could not be reached. Try again in a moment.</p>{/if}
    {/if}
  </Band>
</div>

<style>
  .intro {
    max-width: 40em;
    margin: 0 0 14px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--muted);
  }
  ol {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 40px calc(var(--gap) * 2);
    margin: 30px 0 18px;
    padding: 0;
    list-style: none;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.014em;
  }
  a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  li p {
    margin: 8px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  .who {
    margin-top: 5px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  @media (max-width: 860px) {
    ol {
      grid-template-columns: minmax(0, 1fr);
      gap: 32px;
    }
  }
</style>
