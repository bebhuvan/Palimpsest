<script lang="ts">
import { seaOf, type Year } from "@palimpsest/schema";
import { plainYear } from "#lib/dossier-view.ts";

/** A year, with a tick in the colour of its sea. */
const { year }: { year: Year } = $props();
</script>

<span><i style:background={seaOf(year).deep}></i>{plainYear(year)}</span>

<style>
  span {
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.4;
    color: var(--muted);
    white-space: nowrap;
  }
  i {
    display: inline-block;
    width: 3px;
    height: 1.3em;
    margin-right: 12px;
    vertical-align: -0.28em;
  }
</style>
