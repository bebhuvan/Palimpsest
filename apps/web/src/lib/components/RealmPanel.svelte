<script lang="ts">
import type { MapLens, PolityBrief, PolityIndexEntry, RealmSheet, Year } from "@palimpsest/schema";
import { washOfTone } from "@palimpsest/schema";
import type { Reign } from "#lib/atlas-side.ts";
import { polityHref } from "#lib/polity-href.ts";
import { yearLabel } from "#lib/time-bar.ts";
import Happenings from "./Happenings.svelte";
import LifeSpan from "./LifeSpan.svelte";
import RealmShape from "./RealmShape.svelte";
import SideFaces from "./SideFaces.svelte";
import SideHead from "./SideHead.svelte";
import SidePart from "./SidePart.svelte";

/** A realm pressed on the map, in short: the whole of it has a page of its own. */
interface Props {
  /** What the map knows of it at once; the brief follows, for realms that have one. */
  entry: PolityIndexEntry | null;
  brief: PolityBrief | null;
  sheet: RealmSheet | null;
  /** The map's own colour for it. */
  tone: number;
  loading: boolean;
  year: Year;
  reigns: readonly Reign[];
  back: string;
  onBack: () => void;
  onPeekEntity: (slug: string) => void;
  onJumpYear: (year: Year) => void;
}

const { entry, brief, sheet, tone, loading, year, reigns, back, onBack, onPeekEntity, onJumpYear }: Props = $props();

const realm = $derived(brief ?? entry);
/** Its outline as it stood nearest to the year being read. */
const shape = $derived(sheet?.shapes.toSorted((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))[0]);
const FACTS = [
  ["Capital", "Capital"],
  ["Religion", "Faith"],
  ["Languages", "Language"],
  ["Government", "Ruled as"],
] as const;
const facts = $derived(
  FACTS.flatMap(([label, says]) => {
    const value = brief?.facts.find((f) => f.label === label)?.value;
    return value ? [{ says, value }] : [];
  }),
);

const bare = (name: string) => name.toLowerCase().replace(/ \(.*/, "");
const rulers = $derived(
  (brief?.almanac?.rulerProfiles ?? []).map((r) => {
    const known = reigns.find((k) => k.slug === r.entitySlug || bare(k.name) === bare(r.name));
    return { name: r.name, about: r.reignLabel.replace(/^r\. /, ""), slug: r.entitySlug ?? known?.slug, picture: known?.picture };
  }),
);
const faces = $derived(rulers.flatMap((r) => (r.slug && r.picture ? [{ ...r, slug: r.slug }] : [])).slice(0, 6));
const others = $derived(rulers.filter((r) => !faces.some((f) => f.name === r.name)).slice(0, 6));

const KIND: readonly [RegExp, MapLens][] = [
  [/war|battle|conquer|siege|invad|defeat|sack/i, "shocks"],
  [/trade|port|sea|fleet/i, "routes"],
  [/church|faith|temple|islam|buddh|christian/i, "beliefs"],
];
const turns = $derived(
  (brief?.turningPoints ?? []).flatMap((t) =>
    t.year === undefined ? [] : [{ year: t.year, name: t.title, lens: KIND.find(([words]) => words.test(t.title))?.[1] ?? ("peoples" as const) }],
  ),
);
</script>

<article aria-busy={loading}>
  {#if realm}
    {@const href = realm.slug ? polityHref(realm.slug) : undefined}
    <SideHead {back} {onBack} title={realm.name} {href} when={`${yearLabel(realm.from)} to ${yearLabel(realm.to)}`} />
    <LifeSpan from={realm.from} to={realm.to} {year} color={washOfTone(tone).strong} />
    {#if shape}<div class="shape"><RealmShape d={shape.d} {tone} /></div>{/if}
    {#if brief}
      <p class="lead">{brief.headline}</p>
      {#if facts.length > 0}
        <dl>{#each facts as f (f.says)}<dt>{f.says}</dt><dd>{f.value}</dd>{/each}</dl>
      {/if}
      <p class="go"><a {href}>Everything about it</a></p>
      {#if rulers.length > 0}
        <SidePart name="Who ruled it">
          {#if faces.length > 0}<SideFaces people={faces} {onPeekEntity} />{/if}
          {#if others.length > 0}
            <ul class:after={faces.length > 0}>{#each others as r (r.name)}<li><b>{r.name}</b><span>{r.about}</span></li>{/each}</ul>
          {/if}
        </SidePart>
      {/if}
      {#if turns.length > 0}
        <SidePart name="Turning points" note="Press one to see the map of that year.">
          <Happenings items={turns} onChoose={(t) => onJumpYear(t.year)} />
        </SidePart>
      {/if}
    {:else if loading}
      <p class="lead waiting">Opening its record.</p>
    {:else}
      <p class="lead">{entry?.summary ?? "We hold its borders and its dates, and no page about it yet."}</p>
    {/if}
  {:else}
    <SideHead {back} {onBack} title={loading ? "Opening its record" : "We hold no record of it"} />
  {/if}
</article>

<style>
  .shape {
    height: 210px;
    margin: 26px 0 6px;
  }
  .lead {
    margin: 18px 0 0;
    font: var(--type-heading);
    letter-spacing: -0.008em;
    text-wrap: pretty;
  }
  .waiting {
    color: var(--muted);
  }
  dl {
    display: grid;
    grid-template-columns: 5.5em minmax(0, 1fr);
    gap: 5px 10px;
    margin: 20px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.45;
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .go {
    margin: 22px 0 0;
  }
  .go a {
    font: 500 var(--fs-ui) / 1.4 var(--sans);
    color: var(--ink);
    text-decoration: underline 1px var(--muted);
    text-underline-offset: 6px;
  }
  .go a:hover {
    text-decoration-color: currentColor;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .after {
    margin-top: 20px;
  }
  li {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 7px 0;
    border-top: 1px solid var(--line);
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 420;
    line-height: 1.3;
  }
  li span {
    max-width: 55%;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    text-align: right;
    color: var(--muted);
  }
</style>
