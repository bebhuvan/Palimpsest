<script lang="ts">
  import type { Dossier, DossierUnit } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { RECORDS_ON_PAGE, recordHref } from "./prose";
  import { reignChart } from "./reign-chart";

  let { rulers, unit }: { rulers: Dossier["rulers"]; unit: DossierUnit } = $props();

  const chart = $derived(reignChart(rulers, unit));
  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
  const barCount = $derived(chart.groups.reduce((count, group) => count + group.bars.length, 0));
  // "Elsewhere" is not one of the fairness regions, so it never counts in the caption.
  const regionCount = $derived(
    chart.groups.filter((group) => group.region !== "elsewhere" && group.bars.length > 0).length,
  );
  const hasContent = $derived(
    chart.groups.some((group) => group.bars.length > 0 || group.unruled.length > 0),
  );
  const bandLabel = $derived(unit.kind === "year" ? "this year" : "these years");
  const caption = $derived(
    `${barCount} ${barCount === 1 ? "ruler" : "rulers"} in ${regionCount} ${regionCount === 1 ? "region" : "regions"}; the shaded band is ${bandLabel}.`,
  );
</script>

{#if hasContent}
  <section class="reigns" id="rulers" aria-label="Who held the ground">
    <h2>Who held the ground</h2>
    {#if barCount > 0}
      <p class="caption">{caption}</p>
      <ol class="axis">
        {#each chart.axis.ticks as tick}
          <li style="--at: {tick.at}%">{tick.label}</li>
        {/each}
      </ol>
    {/if}
    {#each chart.groups as group}
      <h3>{group.label}</h3>
      {#if group.bars.length > 0}
        <div class="group">
          <ul class="reigns-list">
            {#each group.bars as bar}
              <li class="reign" class:changed={bar.changedHands}>
                <span class="who">
                  {#if bar.rulerRecord && recordHref(bar.rulerRecord, onPage)}
                    <a href={recordHref(bar.rulerRecord, onPage)}>{bar.ruler}</a>
                  {:else}
                    {bar.ruler}
                  {/if}{#if bar.title}, {bar.title}{/if}
                  <small>{bar.polity}</small>
                </span>
                <span class="track">
                  <span
                    class="bar"
                    class:open-start={bar.openStart}
                    class:open-end={bar.openEnd}
                    style="--from: {bar.from}%; --to: {bar.to}%"
                  >
                    <span class="dates">{bar.startLabel}–{bar.endLabel}</span>
                  </span>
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
        </div>
      {/if}
      {#if group.unruled.length > 0}
        <p class="unruled">Also standing: {group.unruled.join(", ")}.</p>
      {/if}
    {/each}
  </section>
{/if}
