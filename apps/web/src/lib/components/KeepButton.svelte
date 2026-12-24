<script lang="ts">
/** "Keep" on any page of the atlas: puts it, with its sources, in the reader's notebook. */
import { onMount } from "svelte";
import { changeNotebook, type KeepablePage, today, watchNotebook } from "#lib/notebook.ts";

const { page }: { page: KeepablePage } = $props();

let paths = $state<ReadonlySet<string>>(new Set());
let blocked = $state(false);
const kept = $derived(paths.has(page.path));

onMount(() => watchNotebook((pages) => (paths = new Set(pages.map((p) => p.path)))));

function keep() {
  const entry = { ...$state.snapshot(page), note: "", kept: today() };
  blocked = !changeNotebook((pages) => [...pages.filter((p) => p.path !== entry.path), entry]);
}
</script>

{#if kept}
  <a class="act" href="/notebook">In your notebook</a>
{:else}
  <button type="button" class="act" onclick={keep}>{blocked ? "This browser blocks saving" : "Keep"}</button>
{/if}
