<script lang="ts">
import { formatYear, type Year } from "@palimpsest/schema";
import { peekOnClick } from "#lib/peek.ts";
import type { Life, SideBySide } from "#lib/side-by-side.ts";

interface Props {
  chart: SideBySide;
  year: Year;
  onPeek: (slug: string) => void;
}

const { chart, year, onPeek }: Props = $props();

/** Dates near the story's own year, or at the very ends, would run into other words. */
const legible = $derived(chart.ticks.filter((t) => Math.abs(t.at - chart.now) > 14 && t.at > 3 && t.at < 95));
</script>

{#snippet rows(lives: readonly Life[], kind: "held" | "alive")}
  {#if lives.length > 0}
    <ol>
      {#each lives as life, i (i)}
        <li class={kind} class:wraps={life.wraps}>
          <p
            style:left={!life.wraps && life.from === "left" ? `${life.inset}%` : undefined}
            style:right={!life.wraps && life.from === "right" ? `${life.inset}%` : undefined}
            style:margin-left={life.wraps && life.from === "left" ? `${life.inset}%` : undefined}
            style:margin-right={life.wraps && life.from === "right" ? `${life.inset}%` : undefined}
            style:text-align={life.from}
          >
            {#if life.slug}
              {@const slug = life.slug}
              <a href={`/entity/${slug}`} onclick={peekOnClick(slug, onPeek)}><b>{life.name}</b></a>
            {:else}<b>{life.name}</b>{/if}
            <small>{life.dates}{#if life.role}<span class:roomy={life.roomy}>, {life.role}</span>{/if}</small>
          </p>
          <i style:left={`${life.left}%`} style:width={`${life.width}%`}></i>
        </li>
      {/each}
    </ol>
  {/if}
{/snippet}

<div class="scale" aria-hidden="true">
  {#each legible as t (t.year)}<span style:left={`${t.at}%`}>{t.year < 0 ? `${-t.year} BCE` : t.year}</span>{/each}
  <b style:left={`${chart.now}%`}>{formatYear(year)}</b>
</div>
<div class="field">
  {#each chart.ticks as t (t.year)}<u style:left={`${t.at}%`}></u>{/each}
  <em style:left={`${chart.now}%`}></em>
  {@render rows(chart.held, "held")}
  {@render rows(chart.alive, "alive")}
</div>
{#if chart.beyond.length > 0}
  <p class="beyond">
    Earlier and later in the same line: {#each chart.beyond as b, i (i)}{#if b.slug}{@const slug = b.slug}<a href={`/entity/${slug}`} onclick={peekOnClick(slug, onPeek)}>{b.name}</a>{:else}{b.name}{/if} ({b.dates}){i < chart.beyond.length - 1 ? ", " : "."}{/each}
  </p>
{/if}

<style>
  .scale {
    position: relative;
    height: 26px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.4;
    color: var(--muted);
  }
  .scale span,
  .scale b {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .scale b {
    font-weight: 600;
    color: var(--rubric);
  }
  .field {
    position: relative;
    padding: 14px 0 18px;
    border-block: 1px solid var(--ink);
  }
  u,
  em {
    position: absolute;
    inset-block: 0;
    width: 1px;
    background: var(--line);
  }
  em {
    z-index: 1;
    width: 1.5px;
    margin-left: -0.75px;
    background: var(--rubric);
  }
  ol {
    position: relative;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  ol + ol {
    margin-top: 22px;
  }
  li {
    position: relative;
    height: 66px;
  }
  li p {
    position: absolute;
    bottom: 19px;
    margin: 0;
    white-space: nowrap;
  }
  li i {
    position: absolute;
    bottom: 5px;
    height: 9px;
    background: var(--deep);
  }
  .alive i {
    background: color-mix(in srgb, var(--deep) 38%, var(--paper));
  }
  li b {
    display: block;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 440;
    line-height: 1.2;
  }
  small {
    display: block;
    font-family: var(--sans);
    font-size: var(--fs-data);
    line-height: 1.35;
    color: var(--muted);
  }
  .wraps {
    height: auto;
    padding: 14px 0 19px;
  }
  .wraps p {
    position: static;
    white-space: normal;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  .beyond {
    max-width: 42em;
    margin: 16px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }
  @media (max-width: 1000px) {
    .roomy {
      display: none;
    }
  }
</style>
