<script lang="ts">
  import { getContext } from "svelte";
  import { RECORDS_ON_PAGE, recordHref } from "./prose";

  let { record, text }: { record: string; text: string } = $props();
  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
  const href = $derived(recordHref(record, onPage));
</script>

{#if href}<a {href}>{text}</a>{:else}{text}{/if}
