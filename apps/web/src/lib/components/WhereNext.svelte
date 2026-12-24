<script lang="ts">
/** A record's last word, on night just before the foot: where the reader can go from here. */
export interface WhereNextItem {
  href: string;
  title: string;
  /** A short label line above the title: a region, a kind, an everyday thing. */
  kicker?: string;
  /** Region tone for the kicker; the rubric when absent. */
  tone?: string;
  /** Italic line under the title: a date or span. */
  meta?: string;
  note?: string;
}

interface Props {
  items: readonly WhereNextItem[];
  heading?: string;
  /** One more door in words after the list, such as the globe in this year. */
  action?: { href: string; label: string } | null;
  /** On night by default, running into the foot; a page with its own night foot sets it on white. */
  night?: boolean;
}

const { items, heading = "Where next", action = null, night = true }: Props = $props();
/** Columns on a wide screen, chosen so the last row is not one stranded entry where it can be helped. */
const cols = $derived(items.length <= 4 ? Math.max(items.length, 3) : items.length % 4 === 0 ? 4 : 3);
</script>

<section class="where-next" class:night class:night-end={night} aria-label={heading}>
  <div class="inner">
    <h2>{heading}</h2>
    <ol style:--cols={cols}>
      {#each items as item (item.href)}
        <li>
          <a href={item.href}>
            {#if item.kicker}<span class="kicker" style:color={item.tone}>{item.kicker}</span>{/if}
            <span class="title">{item.title}</span>
            {#if item.meta}<span class="meta">{item.meta}</span>{/if}
            {#if item.note}<span class="note">{item.note}</span>{/if}
          </a>
        </li>
      {/each}
    </ol>
    {#if action}<a class="act primary" href={action.href}>{action.label}</a>{/if}
  </div>
</section>

<style>
  .where-next {
    margin-top: 56px;
  }
  .inner {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 56px var(--page-x) 40px;
  }
  h2 {
    font: var(--type-title);
    margin: 0 0 24px;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    column-gap: 40px;
  }
  @media (min-width: 1100px) {
    ol {
      grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    }
  }
  li {
    border-top: 1px solid var(--line);
  }
  a:not(.act) {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 44px;
    padding: 16px 0 22px;
    color: var(--ink);
  }
  .kicker {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--rubric-ink);
  }
  .title {
    font: var(--type-heading);
  }
  a:not(.act):hover .title {
    text-decoration: underline 1px var(--rubric);
    text-underline-offset: 5px;
  }
  .meta {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .note {
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--ink-2);
  }
  @media (max-width: 900px) {
    .inner {
      padding: 40px 20px 32px;
    }
    h2 {
      font: var(--type-title);
      margin-bottom: 16px;
    }
  }
</style>
