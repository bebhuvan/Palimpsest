<script lang="ts">
  import type { Dossier } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { REGION_LABELS } from "./display";
  import Glyph from "./Glyph.svelte";
  import { DOORS, type Doors, NO_DOORS } from "./prose";
  import { datedLine, firstSentence, MARK_LABELS, markOf } from "./records";
  import { registerByChapter } from "./register-groups";

  // The register's index on the dossier page: every admitted record as a card that opens its note.
  let { dossier }: { dossier: Dossier } = $props();
  const doors: Doors = getContext(DOORS) ?? NO_DOORS;
</script>

<section class="section" id="register">
  <div class="grid section-head">
    <div class="rail">The register</div>
    <h2 class="main">{dossier.register.length} people, places, events and works</h2>
    <div class="side">Each card opens the record's note. Grouped by chapter, then by kind.</div>
  </div>
  <div class="grid">
    <div class="full">
      {#each registerByChapter(dossier) as group}
        <div class="reg-group">
          <h3>{group.label}<small>{group.entries.length}</small></h3>
          <div class="cards">
            {#each group.entries as entry}
              {@const mark = markOf(entry.kind)}
              <a class="card" href={doors.href(entry.record)}>
                <span class="k"
                  ><Glyph {mark} />{MARK_LABELS[mark]} · {entry.region === undefined
                    ? "No region"
                    : REGION_LABELS[entry.region]}</span
                >
                <h4>{entry.heading}</h4>
                {#if entry.date}<span class="d">{datedLine(entry)}</span>{/if}
                <p>{firstSentence(entry.notes[0]?.text ?? "", 125)}</p>
                {#if entry.image}
                  <img class:person={mark === "person"} src={entry.image.thumbUrl} alt="" loading="lazy" />
                {/if}
              </a>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </div>
</section>
