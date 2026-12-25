<script lang="ts" module>
/** A way on to another page. */
export interface Door {
  href: string;
  kicker: string;
  title: string;
  note: string | null;
}
</script>

<script lang="ts">
import Threes from "./Threes.svelte";

const { doors }: { doors: readonly Door[] } = $props();
</script>

<Threes>
  {#each doors as d (d.href)}
    <li><a href={d.href}><span>{d.kicker}</span><b>{d.title}</b>{#if d.note}<span>{d.note}</span>{/if}</a></li>
  {/each}
</Threes>

<style>
  a {
    color: inherit;
    text-decoration: none;
  }
  b {
    display: block;
    margin-top: 6px;
    font-family: var(--serif);
    font-size: var(--fs-next);
    font-weight: 400;
    line-height: 1.16;
    letter-spacing: -0.018em;
    text-wrap: balance;
  }
  span {
    display: block;
    margin-top: 4px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  b + span {
    margin-top: 8px;
  }
  a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
</style>
