<script lang="ts">
  import type { Dossier } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { frame, LAND_VIEWBOX, project } from "./geo";
  import Glyph from "./Glyph.svelte";
  import { RECORDS_ON_PAGE, recordHref } from "./prose";
  import { MARK_LABELS, type Mark, markOf } from "./records";

  // Where the unit's located records were, by kind. A year shows the world; a place-era frames
  // its own points. Marks are links to the record's note; the land is a cached static file.
  let { dossier }: { dossier: Dossier } = $props();
  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();

  const ORDER: Record<Mark, number> = { event: 0, work: 1, person: 2, place: 3 };
  // The glyph symbols' drawn size per kind at radius 3.4, so every shape reads the same weight.
  const SIZE: Record<Mark, number> = { person: 6.8, place: 5.5, event: 8, work: 7.8 };
  const located = $derived(
    dossier.register
      .flatMap((entry) =>
        entry.point === undefined ? [] : [{ entry, mark: markOf(entry.kind), ...project(entry.point) }],
      )
      .sort((a, b) => ORDER[a.mark] - ORDER[b.mark]),
  );
  const view = $derived(
    dossier.unit.kind === "year"
      ? { x: 0, y: 0, ...LAND_VIEWBOX }
      : frame(located.map((dot) => ({ x: dot.x, y: dot.y }))),
  );
  // Marks keep their size on screen whatever the frame's zoom.
  const scale = $derived(view.width / LAND_VIEWBOX.width);
  const missing = $derived(dossier.register.length - located.length);
</script>

<figure class="atlas">
  <svg
    viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
    role="img"
    aria-label={`Where the ${located.length} located records of ${dossier.title} were, by kind`}
  >
    <image href="/map/land-110m.svg" x="0" y="0" width={LAND_VIEWBOX.width} height={LAND_VIEWBOX.height} />
    {#each located as dot (dot.entry.record)}
      {@const size = SIZE[dot.mark] * scale}
      {@const href = recordHref(dot.entry.record, onPage)}
      <g class="pt">
        {#if href}
          <a {href} aria-label={`${dot.entry.heading}, ${MARK_LABELS[dot.mark].toLowerCase()}`}>
            <use href={`#g-${dot.mark}`} class={`m m-${dot.mark}`} x={dot.x - size / 2} y={dot.y - size / 2} width={size} height={size} />
          </a>
        {:else}
          <use href={`#g-${dot.mark}`} class={`m m-${dot.mark}`} x={dot.x - size / 2} y={dot.y - size / 2} width={size} height={size} />
        {/if}
        <title>{dot.entry.heading} · {MARK_LABELS[dot.mark]}</title>
      </g>
    {/each}
  </svg>
  <figcaption>
    <span class="legend">
      {#each ["person", "place", "event", "work"] as const as mark}<span><Glyph {mark} />{MARK_LABELS[mark]}</span>{/each}
    </span>
    <span>
      {located.length} of {dossier.register.length} records carry a location{#if missing > 0}; {missing} do not and are not drawn{/if}.
    </span>
    <span class="spacer">Land: Natural Earth.</span>
  </figcaption>
</figure>
