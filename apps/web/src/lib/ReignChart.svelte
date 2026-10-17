<script lang="ts">
  import type { Dossier, DossierUnit } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { RECORDS_ON_PAGE, recordHref } from "./prose";
  import { reignChart } from "./reign-chart";

  let { rulers, unit }: { rulers: Dossier["rulers"]; unit: DossierUnit } = $props();

  const chart = $derived(reignChart(rulers, unit));
  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
  const totalBars = $derived(chart.groups.reduce((count, group) => count + group.bars.length, 0));
  const bandLabel = $derived(unit.kind === "year" ? "this year" : "these years");
</script>

{#if rulers.length > 0}
  <section class="reigns" id="rulers" aria-label="Who held the ground">
    <h2>Who held the ground</h2>
    <p class="caption">
      {totalBars} rulers in {chart.groups.length} regions; the shaded band is {bandLabel}.
    </p>
    <ol class="axis">
      {#each chart.axis.ticks as tick}
        <li style="--at: {tick.at}%">{tick.label}</li>
      {/each}
    </ol>
    {#each chart.groups as group}
      <h3>{group.label}</h3>
      <ul class="reigns-list">
        {#each group.bars as bar}
          <li class="reign" class:changed={bar.changedHands}>
            <span class="who">
              {#if bar.rulerRecord && recordHref(bar.rulerRecord, onPage)}
                <a href={recordHref(bar.rulerRecord, onPage)}>{bar.ruler}</a>
              {:else}
                {bar.ruler}
              {/if}{#if bar.title}, {bar.title}{/if}
              <span class="polity">{bar.polity}</span>
            </span>
            <span
              class="bar"
              class:open-start={bar.openStart}
              class:open-end={bar.openEnd}
              style="--from: {bar.from}%; --to: {bar.to}%"
            >
              <span class="dates">{bar.startLabel}–{bar.endLabel}</span>
            </span>
            {#if bar.changedHands}<em>changed hands</em>{/if}
          </li>
        {/each}
      </ul>
      <div
        class="focus"
        style="--from: {chart.focus.from}%; --to: {chart.focus.to}%"
        aria-hidden="true"
      ></div>
      {#if group.unruled.length > 0}
        <p class="unruled">Also standing: {group.unruled.join(", ")}.</p>
      {/if}
    {/each}
  </section>
{/if}
