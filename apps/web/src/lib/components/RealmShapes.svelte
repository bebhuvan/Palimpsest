<script lang="ts">
import { plainYear } from "#lib/dossier-view.ts";
import { formatYear, type RealmSheet, washOf } from "@palimpsest/schema";

/** One realm's outline at a few moments of its life, side by side and to one scale. */
const { sheet, name }: { sheet: RealmSheet; name: string } = $props();
const wash = $derived(washOf(sheet.wash));
</script>

<ol style:--n={sheet.shapes.length} style:--fill={wash.rich} style:--edge={wash.strong}>
  {#each sheet.shapes as s (s.year)}
    <li>
      <svg viewBox="0 0 480 400" role="img" aria-label={`${name} in ${formatYear(s.year)}`}><path d={s.d} /></svg>
      <span>{plainYear(s.year)}</span>
    </li>
  {/each}
</ol>

<style>
  ol {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 24px var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  path {
    fill: var(--fill);
    fill-rule: evenodd;
    stroke: var(--edge);
    stroke-width: 1px;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }
  span {
    display: block;
    margin-top: 12px;
    font-family: var(--serif);
    font-size: var(--fs-lead);
    font-weight: 340;
    letter-spacing: -0.02em;
  }
  @media (max-width: 860px) {
    ol {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
