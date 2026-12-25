<script lang="ts">
/** Names run on like a sentence, each with a small note above its shoulder. */
interface Props {
  items: readonly { name: string; href: string | null; note: string }[];
}

const { items }: Props = $props();
</script>

<p>
  {#each items as item, i (i)}<span>{#if item.href}<a href={item.href}>{item.name}</a>{:else}{item.name}{/if}<sup>{item.note}</sup></span>{" "}{/each}
</p>

<style>
  p {
    max-width: 26em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-run);
    font-weight: 330;
    line-height: 1.32;
    letter-spacing: -0.024em;
  }
  span {
    margin-right: 0.3em;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 6px;
  }
  sup {
    position: relative;
    top: -1.1em;
    margin-left: 0.5em;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0;
    vertical-align: baseline;
    white-space: nowrap;
    color: var(--muted);
  }
</style>
