<script lang="ts">
import { formatYear, worldYearSlug } from "@palimpsest/schema";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

const AGES = [
  { label: "Ancient", from: -3400, to: 499 },
  { label: "Medieval", from: 500, to: 1499 },
  { label: "Early modern", from: 1500, to: 1799 },
  { label: "Modern", from: 1800, to: 2024 },
] as const;
const groups = $derived(
  AGES.map((age) => ({ ...age, years: data.years.filter((y) => y.year >= age.from && y.year <= age.to) })),
);
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Years side by side", path: "/world" },
    ]),
  ],
};
</script>

<SeoHead
  title="One year, the whole world: history side by side — Palimpsest"
  description="Choose a year and compare eight regions of the world: who ruled, who was alive, what happened and what people made, from 3000 BCE to 2000 CE."
  canonicalPath="/world"
  {jsonLd}
/>

<SiteHeader current="world" />

<main class="years">
  <header>
    <h1>One year, the whole world</h1>
    <p class="dek">Most histories follow one place through time. These pages hold time still and look around.</p>
  </header>
  {#each groups as g (g.label)}
    <section aria-labelledby={`age-${g.from}`}>
      <h2 id={`age-${g.from}`} class="label">{g.label}</h2>
      <ol>
        {#each g.years as y (y.year)}
          <li>
            <a href={`/world/${worldYearSlug(y.year)}`}>
              <span class="yr">{formatYear(y.year)}</span>
              <span class="hint">
                {#if y.ages.length > 0}
                  {y.ages.map((a) => `${a.name}, ${a.circa ? "about " : ""}${a.age}`).join(" · ")}
                {:else}
                  {y.happened.join(" · ")}
                {/if}
              </span>
            </a>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</main>

<SiteFooter />

<style>
  .years {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 72px var(--page-x) 40px;
  }
  h1 {
    margin: 0 0 var(--s-5);
    font: var(--type-display);
  }
  .dek {
    margin: 0;
    max-width: 32em;
    font: var(--type-dek);
    color: var(--ink-2);
  }
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
    gap: var(--s-4) var(--gutter);
    margin-top: var(--s-9);
    padding-top: var(--s-4);
    border-top: 1px solid var(--ink);
  }
  h2 {
    margin: 0;
    color: var(--muted);
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    border-bottom: 1px solid var(--line);
  }
  a {
    display: grid;
    grid-template-columns: 160px minmax(0, 1fr);
    gap: var(--s-5);
    align-items: baseline;
    min-height: var(--touch);
    padding: var(--s-3) 0;
  }
  .yr {
    font: var(--type-heading);
    font-variant-numeric: tabular-nums lining-nums;
  }
  .hint {
    font-size: var(--fs-ui);
    color: var(--muted);
  }
  @media (max-width: 700px) {
    .years {
      padding-top: 40px;
    }
    section {
      grid-template-columns: minmax(0, 1fr);
    }
    a {
      grid-template-columns: minmax(0, 1fr);
      gap: 2px;
    }
  }
</style>
