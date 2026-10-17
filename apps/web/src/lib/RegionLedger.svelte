<script lang="ts">
  import type { Dossier } from "@palimpsest/contracts";
  import { regionLedger } from "./calendar";
  import { REGION_LABELS } from "./display";

  // The register by region as a ledger of fine bars on one shared scale; empty regions keep
  // their row and show zero, so silence is visible.
  let { register }: { register: Dossier["register"] } = $props();

  const ledger = $derived(regionLedger(register));
</script>

<figure class="regions">
  <figcaption>
    <span class="label">Where the register comes from</span>
    <span
      >{register.length} records by region, one scale. {ledger.uncounted} carry no region and
      are not counted here. The fairness gate balances what is written; this shows what the
      sources hold.</span
    >
  </figcaption>
  <ol>
    {#each ledger.rows as row (row.region)}
      <li class:zero={row.count === 0}>
        <span class="rb-name">{REGION_LABELS[row.region]}</span>
        <span class="rb-track">
          {#if row.count === 0 || ledger.max === 0}
            <span class="rb-zero"></span>
          {:else}
            <span
              class="rb-bar"
              style={`width:${((100 * row.count) / ledger.max).toFixed(1)}%`}
            ></span>
          {/if}
        </span>
        <span class="rb-n">{row.count}</span>
      </li>
    {/each}
  </ol>
</figure>
