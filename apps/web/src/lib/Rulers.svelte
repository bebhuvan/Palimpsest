<script lang="ts">
  import type { Dossier } from "@palimpsest/contracts";
  import { formatHistoricalDate } from "@palimpsest/contracts";
  import { REGION_LABELS } from "./display";

  let { rulers }: { rulers: Dossier["rulers"] } = $props();
  const ruled = $derived(rulers.filter((row) => row.ruler !== undefined));
</script>

{#if ruled.length > 0}
  <section class="rulers" id="rulers" aria-label="Who held the ground">
    <h2>Who held the ground</h2>
    <ul>
      {#each ruled as row}
        <li>
          <span class="polity">{row.polity.name}</span>
          <span class="ruler">{row.ruler?.name}{#if row.title}, {row.title}{/if}</span>
          {#if row.reign}
            <span class="reign">
              {row.reign.start ? formatHistoricalDate(row.reign.start) : "?"}–{row.reign.end
                ? formatHistoricalDate(row.reign.end)
                : ""}
            </span>
          {/if}
          {#if row.region}<span class="region">{REGION_LABELS[row.region]}</span>{/if}
          {#if row.changedHands}<em class="ch">changed hands this year</em>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
