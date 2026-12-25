<script lang="ts">
/** Things and what each of them does, set side by side. */
interface Term {
  name: string;
  text: string;
  href?: string;
  /** Said small under the name. */
  note?: string;
}

const { terms }: { terms: readonly Term[] } = $props();
</script>

<dl>
  {#each terms as t (t.name)}
    <div>
      <dt>
        {#if t.href}<a href={t.href} target="_blank" rel="noopener noreferrer">{t.name}</a>{:else}{t.name}{/if}
        {#if t.note}<small>{t.note}</small>{/if}
      </dt>
      <dd>{t.text}</dd>
    </div>
  {/each}
</dl>

<style>
  dl {
    margin: 0;
  }
  :global(.prose) + dl {
    margin-top: 28px;
  }
  div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
    column-gap: var(--gap);
    padding: 16px 0 22px;
    border-top: 1px solid var(--line);
  }
  dt {
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.24;
    letter-spacing: -0.012em;
    text-wrap: balance;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  small {
    display: block;
    margin-top: 5px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 400;
    letter-spacing: 0;
    color: var(--muted);
  }
  dd {
    max-width: 38em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.55;
    text-wrap: pretty;
  }
  @media (max-width: 860px) {
    div {
      display: block;
    }
    dd {
      margin-top: 8px;
    }
  }
</style>
