<script lang="ts">
import { worldYearSlug } from "@palimpsest/schema";
import Band from "#lib/components/Band.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import YearTick from "#lib/components/YearTick.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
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
<main>
  <ListHead title="One year, the whole world">
    Most histories follow one place through time. These pages hold time still and look around.
  </ListHead>
  {#each groups as g (g.label)}
    <Band name={g.label}>
      <ol>
        {#each g.years as y (y.year)}
          <li>
            <a href={`/world/${worldYearSlug(y.year)}`}>
              <YearTick year={y.year} />
              <span class="hint">{y.ages.length > 0 ? y.ages.map((a) => `${a.name}, ${a.circa ? "about " : ""}${a.age}`).join(". ") : y.happened.join(". ")}</span>
            </a>
          </li>
        {/each}
      </ol>
    </Band>
  {/each}
</main>
<SiteFooter />

<style>
  ol {
    margin: -8px 0 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: grid;
    grid-template-columns: 9em minmax(0, 1fr);
    column-gap: var(--gap);
    align-items: baseline;
    padding: 8px 0;
    color: inherit;
    text-decoration: none;
  }
  a :global(span:first-child) {
    font-family: var(--serif);
    font-size: var(--fs-next);
    letter-spacing: -0.018em;
    color: var(--ink);
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  .hint {
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.45;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    a {
      display: block;
    }
    .hint {
      display: block;
      padding-left: 15px;
    }
  }
</style>
