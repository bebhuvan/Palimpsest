<script lang="ts">
  import { onMount } from "svelte";
  import type { DossierProse, PlaceMomentSidebar } from "@palimpsest/contracts";
  import { DOSSIER_CHAPTER_QUESTIONS } from "@palimpsest/contracts";
  import MomentSidebar from "$lib/MomentSidebar.svelte";
  import { BriefingNotPublished, loadPlaceSidebar } from "$lib/release";

  let { data } = $props();

  // Fail-closed like every reader page: both surfaces render only from the
  // checksum-verified published briefing; absence is its own honest state.
  let sidebar = $state<PlaceMomentSidebar | null>(null);
  let notPublished = $state(false);
  let error = $state<string | null>(null);

  onMount(async () => {
    try {
      sidebar = await loadPlaceSidebar(data.slug, Number(data.year));
    } catch (err) {
      if (err instanceof BriefingNotPublished) notPublished = true;
      else error = err instanceof Error ? err.message : String(err);
    }
  });

  /** Segment a prose field at its link offsets. The offsets were verified
   * where the bytes were built and gated (`places compile`, `fixtures check`,
   * `verifyBuild`); the reader renders the checksum-verified artifact. */
  function segments(field: DossierProse) {
    const out: Array<{ text: string; door?: string }> = [];
    let cursor = 0;
    for (const link of field.links) {
      if (link.offset > cursor) out.push({ text: field.text.slice(cursor, link.offset) });
      out.push({ text: link.text, door: link.door });
      cursor = link.offset + link.text.length;
    }
    if (cursor < field.text.length) out.push({ text: field.text.slice(cursor) });
    return out;
  }
</script>

<svelte:head>
  <title>{data.slug}, {data.year} — dossier — Palimpsest</title>
</svelte:head>

{#if sidebar?.dossier}
  <div class="compare">
    <article class="dossier">
      <h1>In depth</h1>
      <p class="provenance">
        Model-written from this place's pinned evidence; every sentence gated, the run audited
        ({sidebar.dossier.fusedPer100}/100 fused). Unsupported chapters are absent, not padded.
      </p>
      {#each sidebar.dossier.chapters as chapter (chapter.id)}
        <section>
          <h2>{DOSSIER_CHAPTER_QUESTIONS[chapter.id]}</h2>
          {#each [chapter.cell.overview, chapter.cell.shortAnswer, ...chapter.cell.paragraphs] as field, index}
            <p class={index === 0 ? "overview" : index === 1 ? "shortanswer" : ""}>
              {#each segments(field) as segment}
                {#if segment.door}<a class="door" href={`/record/${segment.door}`}>{segment.text}</a
                  >{:else}{segment.text}{/if}
              {/each}
            </p>
          {/each}
        </section>
      {/each}
    </article>
    <aside class="briefing">
      <MomentSidebar {sidebar} />
    </aside>
  </div>
{:else if sidebar}
  <p class="honest">
    No narrative dossier is published for this place yet. The <a
      href={`/place/${data.slug}/${data.year}`}>briefing stands on its own</a
    >.
  </p>
{:else if notPublished}
  <p class="honest">
    No briefing is published for this place at this year. The gap is the product being honest, not
    the page being broken.
  </p>
{:else}
  <p class="honest">{error ?? "Loading the briefing…"}</p>
{/if}

<style>
  .compare {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2.5rem;
    max-width: 92rem;
    margin: 0 auto;
    padding: 3rem 1.5rem 5rem;
  }
  @media (min-width: 1100px) {
    .compare {
      grid-template-columns: minmax(0, 46rem) minmax(0, 44rem);
      align-items: start;
    }
  }
  .dossier {
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.6;
    color: #1a1712;
  }
  h1 {
    font-size: 2.4rem;
    font-weight: normal;
    margin: 0 0 0.5rem;
  }
  .provenance {
    color: #6d655a;
    font-size: 0.88rem;
    font-style: italic;
    margin: 0 0 2rem;
  }
  h2 {
    font-size: 1.35rem;
    font-weight: normal;
    margin: 2.2rem 0 0.5rem;
    border-top: 1px solid #e2dccd;
    padding-top: 1.1rem;
  }
  .dossier p {
    margin: 0 0 0.85rem;
  }
  .overview {
    font-size: 1.06rem;
  }
  .shortanswer {
    color: #4a4438;
  }
  .door {
    color: #274c43;
    text-decoration: underline;
    text-decoration-color: #9db8b0;
    text-underline-offset: 3px;
  }
  .door:hover {
    text-decoration-color: #274c43;
  }
  .briefing :global(.sidebar) {
    padding: 0 0 2rem;
    max-width: none;
    border-top: 1px solid #e2dccd;
  }
  .honest {
    max-width: 44rem;
    margin: 4rem auto;
    padding: 0 1.5rem;
    font-family: Georgia, "Times New Roman", serif;
  }
</style>
