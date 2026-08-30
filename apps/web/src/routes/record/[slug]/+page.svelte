<script lang="ts">
  import { onMount } from "svelte";
  import type { EntityRecord } from "@palimpsest/contracts";
  import { loadEntityRecord, RecordNotPublished } from "$lib/release";

  let { data } = $props();

  // Fail-closed like every reader page: the record renders only from
  // checksum-verified published bytes; anything else is an honest state.
  let record = $state<EntityRecord | null>(null);
  let notPublished = $state(false);
  let error = $state<string | null>(null);

  onMount(async () => {
    try {
      record = await loadEntityRecord(data.slug);
    } catch (err) {
      if (err instanceof RecordNotPublished) notPublished = true;
      else error = err instanceof Error ? err.message : String(err);
    }
  });

  const kindLabel: Record<string, string> = {
    person: "Person",
    place: "Place",
    polity: "Polity",
    conflict: "Conflict",
    work: "Work",
    structure: "Structure",
    epidemic: "Epidemic",
    event: "Event",
  };

  const pageHref = (page: string): string => `/${page}`;
</script>

<svelte:head>
  <title>{record ? `${record.name} — Palimpsest` : "Record — Palimpsest"}</title>
  <meta name="description" content={record?.summary ?? "An entity record."} />
</svelte:head>

{#if notPublished}
  <article class="record">
    <header>
      <p class="kicker">The record</p>
      <h1>{data.slug}</h1>
    </header>
    <p class="honest-gap">
      No record is published under this door yet. Every door on a published page
      resolves inward — this one simply does not exist.
    </p>
    <p><a href="/">← the map</a></p>
  </article>
{:else if error}
  <article class="record">
    <header>
      <p class="kicker">The record</p>
      <h1>{data.slug}</h1>
    </header>
    <p class="honest-gap">
      This page failed its integrity check and refused to render — that is the
      contract, not a bug.
    </p>
    <p class="fail-detail">{error}</p>
  </article>
{:else if record}
  <article class="record">
    <header>
      <p class="kicker">{kindLabel[record.kind] ?? record.kind}</p>
      <h1>{record.name}</h1>
      {#if record.when}<p class="when">{record.when}</p>{/if}
    </header>

    <p class="summary">{record.summary}</p>

    <section>
      <h2>Where you meet it</h2>
      <ul class="joins">
        {#each record.joins as join (join.page + join.note)}
          <li>
            <a class="door" href={pageHref(join.page)}>{join.page}</a>
            <span class="quiet"> — {join.note}</span>
          </li>
        {/each}
      </ul>
    </section>

    {#if record.identity}
      <section class="identity">
        <h2>Identity</h2>
        <p>
          <a href="https://www.wikidata.org/wiki/{record.identity.qid}">{record.identity.qid}</a>
          {#if record.identity.pleiadesId}
            · <a href="https://pleiades.stoa.org/places/{record.identity.pleiadesId}">Pleiades {record.identity.pleiadesId}</a>
          {/if}
        </p>
      </section>
    {/if}

    {#if record.outbound}
      <p class="outbound">
        <a href={record.outbound.url} target="_blank" rel="noreferrer">{record.outbound.label} →</a>
      </p>
    {/if}
  </article>
{:else}
  <article class="record">
    <p class="honest-gap">
      This page renders only from checksum-verified published bytes, and
      verifying them requires JavaScript.
    </p>
  </article>
{/if}

<style>
  .record {
    max-width: 44rem;
    margin: 0 auto;
    padding: 3rem 1.5rem 5rem;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.55;
    color: #1a1712;
  }
  .kicker {
    text-transform: uppercase;
    letter-spacing: 0.18em;
    font-size: 0.72rem;
    color: #8a7f6d;
    margin-bottom: 0.25rem;
  }
  h1 {
    font-size: 2.6rem;
    font-weight: normal;
    margin: 0 0 0.5rem;
  }
  h2 {
    font-weight: normal;
    font-size: 1.4rem;
    margin: 2.25rem 0 0.75rem;
    border-bottom: 1px solid #e3ddd0;
    padding-bottom: 0.35rem;
  }
  .when {
    color: #6b6255;
    font-style: italic;
    margin: 0 0 1.25rem;
  }
  .summary {
    font-size: 1.08rem;
  }
  .joins {
    list-style: none;
    padding: 0;
  }
  .joins li {
    margin: 0.4rem 0;
  }
  .quiet {
    color: #6b6255;
  }
  .outbound {
    border-top: 1px solid #d8d2c4;
    padding-top: 0.75rem;
    color: #6b6255;
    font-size: 0.9rem;
  }
  .identity {
    color: #6b6255;
    font-size: 0.9rem;
  }
  .honest-gap {
    max-width: 60ch;
    color: #6b6255;
  }
  .fail-detail {
    max-width: 60ch;
    font-family: ui-monospace, monospace;
    font-size: 0.85rem;
    color: #6b6255;
  }
</style>
