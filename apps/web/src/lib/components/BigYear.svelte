<script lang="ts">
import type { Year } from "@palimpsest/schema";

/** A year set as large as a title. The era is said only where the figures alone could mislead. */
const { year }: { year: Year } = $props();
</script>

{Math.abs(year)}{#if year < 1000}<small>{year < 0 ? "BCE" : "CE"}</small>{/if}

<style>
  small {
    margin-left: 0.4em;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    letter-spacing: 0;
  }
</style>
