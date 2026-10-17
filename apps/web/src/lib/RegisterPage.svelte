<script lang="ts">
  import type { Dossier } from "@palimpsest/contracts";
  import { setContext } from "svelte";
  import Credit from "./Credit.svelte";
  import Disclosure from "./Disclosure.svelte";
  import { REGION_LABELS, unitPath } from "./display";
  import Glyph from "./Glyph.svelte";
  import Paragraph from "./Paragraph.svelte";
  import { DOORS, registerDoors } from "./prose";
  import { datedLine, MARK_LABELS, markOf } from "./records";
  import { registerByChapter } from "./register-groups";
  import Topbar from "./Topbar.svelte";

  // Every register note of one unit, grouped as the dossier's index groups them; a name in a
  // note opens another note on this same page.
  let { dossier }: { dossier: Dossier } = $props();
  setContext(
    DOORS,
    registerDoors(
      dossier.register.map((entry) => entry.record),
      "",
    ),
  );
</script>

<svelte:head>
  <title>The register of {dossier.title} · Atlas of When</title>
  <meta name="description" content={`Every person, place, event and work in ${dossier.title}`} />
</svelte:head>

<div class="page">
  <Topbar previous={{ href: unitPath(dossier.unit), label: dossier.title }} />
  <section class="section" id="register">
    <div class="grid section-head">
      <div class="rail">The register</div>
      <h2 class="main">{dossier.register.length} people, places, events and works</h2>
      <div class="side"><a class="door" href={unitPath(dossier.unit)}>Back to {dossier.title}</a></div>
    </div>
    {#each registerByChapter(dossier) as group}
      <div class="grid"><div class="full reg-group"><h3>{group.label}<small>{group.entries.length}</small></h3></div></div>
      {#each group.entries as entry}
        {@const mark = markOf(entry.kind)}
        <div class="grid">
          <article class="full register-entry" id={entry.record}>
            <span class="label"
              ><Glyph {mark} /> {MARK_LABELS[mark]}{#if entry.region}
                · {REGION_LABELS[entry.region]}{/if}{#if entry.date} · {datedLine(entry)}{/if}</span
            >
            <h3>{entry.heading}</h3>
            {#each entry.notes as paragraph}<Paragraph {paragraph} />{/each}
            {#if entry.image}
              <figure class="register-image">
                <img src={entry.image.thumbUrl} alt={entry.image.alt} loading="lazy" />
                <figcaption><Credit image={entry.image} /></figcaption>
              </figure>
            {/if}
          </article>
        </div>
      {/each}
    {/each}
  </section>
</div>

<Disclosure disclosure={dossier.disclosure} sources={dossier.sources} />
