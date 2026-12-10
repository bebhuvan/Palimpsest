<script lang="ts">
interface Props {
  points?: readonly string[] | undefined;
}

const { points }: Props = $props();
</script>

{#if points && points.length > 0}
  <details class="look-closely">
    <summary>Look closely</summary>
    <ul>
      {#each points as point (point)}
        <li>{point}</li>
      {/each}
    </ul>
  </details>
{/if}

<style>
  .look-closely {
    margin-top: var(--s-2);
    padding-top: var(--s-2);
    border-top: 1px solid var(--line);
  }
  .look-closely summary {
    cursor: pointer;
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--rubric-ink);
    list-style: none;
  }
  .look-closely summary::-webkit-details-marker {
    display: none;
  }
  .look-closely ul {
    margin: var(--s-2) 0 0;
    padding-left: 16px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--reading);
  }
  .look-closely li + li {
    margin-top: var(--s-1);
  }
</style>
