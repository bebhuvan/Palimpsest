<script lang="ts">
interface Props {
  notes: readonly string[];
}

const { notes }: Props = $props();
</script>

<ol class="watch">
  {#each notes as note, i (i)}
    <li><span class="num">{i + 1}</span><span>{note}</span></li>
  {/each}
</ol>

<style>
  .watch {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 14px;
  }
  li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.6;
    color: var(--reading);
  }
  .num {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.5;
    color: var(--deep, var(--muted));
  }
</style>
