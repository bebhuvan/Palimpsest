<script lang="ts" generics="T extends string">
/** A row of words, one of them chosen. */
interface Props {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
}

let { label, options, value = $bindable() }: Props = $props();
</script>

<div role="group" aria-label={label}>
  {#each options as o (o.id)}
    <button type="button" aria-pressed={value === o.id} onclick={() => (value = o.id)}>{o.label}</button>
  {/each}
</div>

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 0 22px;
  }
  button {
    min-height: 36px;
    padding: 0;
    border: 0;
    background: none;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    line-height: 1.4;
    color: var(--muted);
    text-decoration: underline 1.5px transparent;
    text-underline-offset: 6px;
    cursor: pointer;
  }
  button:hover {
    color: var(--ink);
  }
  button[aria-pressed="true"] {
    color: var(--ink);
    text-decoration-color: var(--rubric);
  }
  @media (max-width: 860px) {
    div {
      flex-wrap: nowrap;
      margin-inline: calc(-1 * var(--page-x));
      padding-inline: var(--page-x);
      overflow-x: auto;
      scrollbar-width: none;
      white-space: nowrap;
    }
    button {
      flex: none;
      min-height: var(--touch);
    }
  }
</style>
