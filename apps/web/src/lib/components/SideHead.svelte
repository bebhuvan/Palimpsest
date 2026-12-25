<script lang="ts">
/** The head of whatever is open beside the map: the way back, its name, and when it was. */
interface Props {
  back: string;
  onBack: () => void;
  title: string;
  /** Its own page. */
  href?: string | undefined;
  when?: string | undefined;
}

const { back, onBack, title, href, when }: Props = $props();
</script>

<button type="button" onclick={onBack}>Back to {back}</button>
<h2>{#if href}<a {href}>{title}</a>{:else}{title}{/if}</h2>
{#if when}<p>{when}</p>{/if}

<style>
  button {
    min-height: var(--touch);
    margin: -12px 0 6px;
    padding: 0;
    border: 0;
    background: none;
    font: 500 var(--fs-ui) / 1.4 var(--sans);
    color: var(--ink);
    cursor: pointer;
  }
  button:hover,
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  h2 {
    margin: 0;
    font: var(--type-side);
    letter-spacing: -0.026em;
    text-wrap: balance;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  p {
    margin: 10px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.45;
    color: var(--muted);
  }
</style>
