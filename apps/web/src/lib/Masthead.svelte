<script lang="ts">
  import { bandById, type Dossier } from "@palimpsest/contracts";
  import { DIMENSION_LABELS } from "./display";

  // The unit's name set large, its facts in one line, and the chapters as the contents.
  let { dossier }: { dossier: Dossier } = $props();
  const unit = $derived(dossier.unit);
  const ruled = $derived(dossier.rulers.length);
  const yearLabel = (year: number) => (year < 0 ? `${-year} BCE` : String(year));
</script>

{#snippet contents()}
  <ol class="contents" aria-label="Chapters">
    {#each dossier.chapters as chapter, index}
      <li>
        <a href={`#ch-${index + 1}`}><span>{chapter.title}<small>{DIMENSION_LABELS[chapter.dimension]}</small></span></a>
      </li>
    {/each}
  </ol>
{/snippet}

{#if unit.kind === "year"}
  <header class="mast">
    <div>
      <p class="label kicker">The year</p>
      <h1 class="year">{yearLabel(unit.year)}</h1>
      <p class="meta facts">
        {dossier.chapters.length} chapters · {dossier.register.length} records{#if ruled > 0} · {ruled} polities standing{/if}
      </p>
    </div>
    {@render contents()}
  </header>
{:else}
  {@const band = bandById(unit.band)}
  <header class="place-mast">
    <div>
      <p class="label kicker">A place across {band.end - band.start + 1} years</p>
      <h1 class="place-name">{dossier.title}</h1>
      <p class="place-band">{yearLabel(band.start)}–{yearLabel(band.end)}</p>
      <p class="meta facts">
        {dossier.chapters.length} chapters · {dossier.register.length} records{#if ruled > 0} · {ruled} rulers{/if}
      </p>
    </div>
    {@render contents()}
  </header>
{/if}
