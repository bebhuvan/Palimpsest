<script lang="ts">
import {
  type EntityRecordKind,
  formatYear,
  REGION_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  YearSchema,
  yearsBetween,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
type Row = PageData["records"][number];

let text = $state("");
let region = $state<WorldRegion | "all">("all");
let aliveIn = $state("");

onMount(() => {
  aliveIn = new URL(window.location.href).searchParams.get("alive") ?? "";
});

/** "1500", "500 BCE" and "-500" all name a year; anything else is ignored until it does. */
const year = $derived.by((): Year | null => {
  const m = /^\s*(-?)(\d{1,4})\s*(bce|bc|ce|ad)?\s*$/i.exec(aliveIn);
  if (!m) return null;
  const before = m[1] === "-" || /^bc/i.test(m[3] ?? "");
  const parsed = YearSchema.safeParse(Number(m[2]) * (before ? -1 : 1));
  return parsed.success ? parsed.data : null;
});

const fold = (s: string) => s.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const needle = $derived(fold(text.trim()));
const matching = $derived(
  data.records.filter(
    (r) =>
      (region === "all" || r.region === region) &&
      (!needle || fold(`${r.name} ${r.subtitle}`).includes(needle)) &&
      (year === null || (r.from <= year && r.to >= year)),
  ),
);
const people = $derived(
  matching.filter((r) => r.kind === "person").sort((a, b) => a.from - b.from || a.to - b.to),
);
const peopleTotal = $derived(data.records.filter((r) => r.kind === "person").length);

interface Age {
  label: string;
  from: number;
  /** Where the drawn scale ends: lives begun in a century run on into the next. */
  to: number;
  rows: Row[];
}
const ordinal = (n: number) =>
  `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** Lives by the century they began in (for a reign, the century it began in); before 500 BCE records are few, so those share one scale. */
const ages = $derived.by(() => {
  const out = new Map<string, Age>();
  for (const r of people) {
    const early = r.from < -500;
    const n = Math.ceil(Math.abs(r.from) / 100);
    const from = early ? -3400 : r.from < 0 ? -n * 100 : (n - 1) * 100 + 1;
    const label = early ? "Before 500 BCE" : `The ${ordinal(n)} century${r.from < 0 ? " BCE" : ""}`;
    const age = out.get(label) ?? { label, from, to: early ? -400 : from + 200, rows: [] };
    age.rows.push(r);
    out.set(label, age);
  }
  const list = [...out.values()];
  const first = list[0];
  if (first?.rows[0] && first.from === -3400) first.from = Math.floor(first.rows[0].from / 500) * 500;
  return list;
});
const pct = (y: number, age: Age) => Math.max(0, Math.min(100, ((y - age.from) / (age.to - age.from)) * 100));
const bar = (r: Row, age: Age) =>
  `left:${pct(r.from, age).toFixed(1)}%;width:${Math.max(0.8, pct(r.to, age) - pct(r.from, age)).toFixed(1)}%`;

function datesOf(r: Row): string {
  if (year === null || !r.life) return r.dates;
  return `aged ${r.dates.startsWith("c.") ? "about " : ""}${yearsBetween(r.from as Year, year)}`;
}

const OTHERS: readonly { kinds: readonly EntityRecordKind[]; label: string }[] = [
  { kinds: ["event"], label: "Events" },
  { kinds: ["work"], label: "Works" },
  { kinds: ["artifact"], label: "Objects" },
  { kinds: ["place", "polity"], label: "Places and states" },
];
const others = $derived(
  OTHERS.map((o) => ({
    label: o.label,
    rows: matching.filter((r) => o.kinds.includes(r.kind)).sort((a, b) => a.from - b.from),
  })).filter((o) => o.rows.length > 0),
);

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "People and records", path: "/entity" },
    ]),
  ],
};
</script>

<SeoHead
  title="People of world history, by lifetime — Palimpsest"
  description={`${peopleTotal} people from every region of the world set on one line of time, with the events, works and objects of their years. See who was alive in any year.`}
  canonicalPath="/entity"
  {jsonLd}
/>

<SiteHeader current="people" />

<main class="records">
  <header>
    <h1>Lives, side by side</h1>
    <p class="dek">{peopleTotal} people on one line of time, and the events, works and objects of their years.</p>
  </header>

  <form class="tools" role="search" onsubmit={(ev) => ev.preventDefault()}>
    <label>
      <span class="label">Alive in</span>
      <input type="text" inputmode="text" bind:value={aliveIn} placeholder="1500, or 300 BCE" autocomplete="off" />
    </label>
    <label>
      <span class="label">Name or calling</span>
      <input type="search" bind:value={text} placeholder="astronomer, queen, Ibn" autocomplete="off" />
    </label>
    <label>
      <span class="label">Region</span>
      <select bind:value={region}>
        <option value="all">Everywhere</option>
        {#each WORLD_REGIONS as r (r)}<option value={r}>{REGION_LABELS[r]}</option>{/each}
      </select>
    </label>
  </form>

  <p class="count" aria-live="polite">
    {#if year !== null}
      {people.length} {people.length === 1 ? "person" : "people"} in the atlas alive in {formatYear(year)}.
    {:else if aliveIn.trim()}
      Type a year from 3400 BCE to 2024.
    {:else if needle || region !== "all"}
      {people.length} {people.length === 1 ? "person" : "people"}.
    {/if}
  </p>

  {#each ages as age (age.label)}
    <section class="age" aria-label={age.label}>
      <div class="age-head">
        <h2>{age.label}</h2>
        <span class="scale" aria-hidden="true">
          <span>{formatYear(age.from as Year)}</span><span>{formatYear((age.to === 0 ? 1 : age.to) as Year)}</span>
        </span>
      </div>
      <ol>
        {#each age.rows as r (r.slug)}
          <li>
            <a href={`/entity/${r.slug}`}>
              <span class="name">{r.name}</span>
              <span class="what">{r.subtitle}</span>
              <span class="dates"
                >{datesOf(r)}</span
              >
              <span class="track" aria-hidden="true"
                ><i class:reign={!r.life} style={bar(r, age)}></i>{#if year !== null}<b style:left={`${pct(year, age)}%`}></b>{/if}</span
              >
            </a>
          </li>
        {/each}
      </ol>
    </section>
  {/each}

  {#each others as o (o.label)}
    <details class="other" open={year !== null || needle !== ""}>
      <summary><h2>{o.label}</h2><span class="dates">{o.rows.length}</span></summary>
      <ol>
        {#each o.rows as r (r.slug)}
          <li><a href={`/entity/${r.slug}`}><span class="name">{r.name}</span><span class="dates">{r.dates}</span></a></li>
        {/each}
      </ol>
    </details>
  {/each}

  {#if matching.length === 0}
    <div class="gz-empty">
      <h2>Nobody recorded yet</h2>
      <p>The atlas has no record that fits. That is a gap in the atlas, not in history.</p>
    </div>
  {/if}
</main>

<SiteFooter />

<style>
  .records {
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
  .tools {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--s-5) var(--s-8);
    margin-top: var(--s-9);
  }
  .tools .label {
    display: block;
    color: var(--muted);
  }
  .tools input,
  .tools select {
    width: 100%;
    min-height: var(--touch);
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--ink);
    border-radius: 0;
    background: var(--paper);
    font-family: var(--serif);
    font-size: var(--fs-heading);
  }
  .tools ::placeholder {
    color: var(--faint);
    font-style: italic;
  }
  .count {
    min-height: 1.5em;
    margin: var(--s-4) 0 0;
    color: var(--muted);
  }
  .age,
  .other {
    margin-top: var(--s-9);
  }
  h2 {
    margin: 0;
    font: var(--type-title);
  }
  .age-head {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: var(--s-6);
    align-items: end;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
  }
  .scale {
    display: flex;
    justify-content: space-between;
    font-size: var(--fs-data);
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    border-bottom: 1px solid var(--line);
  }
  .age a {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 3fr) minmax(0, 5fr);
    grid-template-areas: "name dates track" "what dates track";
    gap: 0 var(--s-6);
    align-items: center;
    min-height: var(--touch);
    padding: var(--s-2) 0;
  }
  .name {
    grid-area: name;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.3;
  }
  .what {
    grid-area: what;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .dates {
    grid-area: dates;
    font-size: var(--fs-data);
    font-variant-numeric: tabular-nums;
    color: var(--ink-2);
  }
  .track {
    grid-area: track;
    position: relative;
    height: 12px;
  }
  .track i {
    position: absolute;
    top: 4px;
    height: 3px;
    background: var(--ink);
  }
  /* A reign or a floruit is less than a life, so it is drawn lighter. */
  .track i.reign {
    background: var(--ghost);
  }
  .track b {
    position: absolute;
    top: -4px;
    width: 1px;
    height: 20px;
    background: var(--rubric);
  }
  .age a:hover .track i {
    background: var(--rubric);
  }
  .other + .other {
    margin-top: var(--s-4);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
    list-style: none;
    cursor: pointer;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:hover h2 {
    color: var(--rubric-ink);
  }
  .other ol {
    columns: 3;
    column-gap: var(--s-8);
  }
  .other li {
    break-inside: avoid;
  }
  .other a {
    display: flex;
    flex-direction: column;
    padding: var(--s-2) 0;
  }
  @media (max-width: 860px) {
    .records {
      padding-top: 40px;
    }
    .tools {
      grid-template-columns: minmax(0, 1fr);
      margin-top: var(--s-7);
    }
    .age-head {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--s-2);
    }
    .age a {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas: "name dates" "what what" "track track";
      gap: 0 var(--s-4);
    }
    .other ol {
      columns: 1;
    }
  }
</style>
