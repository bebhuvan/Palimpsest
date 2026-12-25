<script lang="ts">
import { TEMPER_SEA, type Temper } from "@palimpsest/schema";

/** A page's last word, on a flat band of its own sea just before the foot: where to go from here. */
export interface WhereNextItem {
  href: string;
  title: string;
  /** What it is, in a word or two: a region, a kind, an everyday thing. */
  kicker?: string;
  /** A date or a span. */
  meta?: string;
  note?: string;
}

interface Props {
  items: readonly WhereNextItem[];
  /** The sea the page opened on. */
  temper?: Temper;
  heading?: string;
  /** One more door in words after the list, such as the globe in this year. */
  action?: { href: string; label: string } | null;
}

const { items, temper = "trade", heading = "Where next", action = null }: Props = $props();
</script>

<section class={["where-next", temper === "night" ? "dark own-night" : "own-day"]} style:--sea={TEMPER_SEA[temper]} aria-label={heading}>
  <h2>{heading}</h2>
  <ol>
    {#each items as item (item.href)}
      <li>
        <a href={item.href}>
          <span class="title">{item.title}</span>
          <span class="about">
            {#if item.kicker}<span>{item.kicker}</span>{/if}
            {#if item.meta}<span>{item.meta}</span>{/if}
            {#if item.note}<span>{item.note}</span>{/if}
          </span>
        </a>
      </li>
    {/each}
  </ol>
  {#if action}<a class="act" href={action.href}>{action.label}</a>{/if}
</section>

<style>
  .where-next {
    margin-top: var(--s-11);
    padding: var(--s-10) var(--page-x) var(--s-9);
    background: var(--sea);
    color: var(--ink);
    color-scheme: light;
  }
  .dark {
    color-scheme: dark;
  }
  h2 {
    margin: 0 0 var(--s-7);
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 450;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
    border-bottom: 1px solid var(--ink);
  }
  li {
    border-top: 1px solid var(--ink);
  }
  li a {
    display: grid;
    grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr);
    gap: 4px var(--s-8);
    align-items: baseline;
    padding: 0.7rem 0 0.95rem;
    color: var(--ink);
  }
  .title {
    font-family: var(--serif);
    font-size: var(--fs-title);
    font-weight: 340;
    line-height: 1.08;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }
  li a:hover .title {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.16em;
  }
  .about {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: var(--fs-ui);
    line-height: 1.45;
  }
  .act {
    margin-top: var(--s-5);
    font-size: var(--fs-ui);
  }
  @media (max-width: 760px) {
    li a {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
