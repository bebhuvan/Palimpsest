<script lang="ts">
import { SLIDER_MAX, washFor, washOf, type Year, yearToWarpedSlider } from "@palimpsest/schema";
import { goto } from "$app/navigation";
import { plainYear } from "#lib/dossier-view.ts";
import { polityHref } from "#lib/polity-href.ts";

/**
 * Every realm of one part of the world as a stroke as long as it lasted, packed so that none touch.
 * The strokes are for the eye and the pointer; the list of names below them is for everyone.
 */
interface Realm {
  slug: string;
  name: string;
  from: Year;
  to: Year;
}
const { realms, picked }: { realms: readonly Realm[]; picked: readonly string[] } = $props();

const ROW = 7;
const across = (year: Year) => (yearToWarpedSlider(year) / SLIDER_MAX) * 1000;
/** Each of those picked out in a tint of its own. */
const inks = $derived.by(() => {
  const taken = new Set<number>();
  return new Map(
    picked.map((name) => {
      const wash = washFor(name, 1300 as Year, taken);
      taken.add(wash);
      return [name, washOf(wash).mid] as const;
    }),
  );
});
const inkOf = (name: string) => inks.get(name) ?? "var(--ink)";

const strokes = $derived.by(() => {
  const ends: number[] = [];
  return realms
    .toSorted((a, b) => a.from - b.from)
    .map((realm) => {
      const x = across(realm.from);
      const end = Math.max(x + 2.2, across(realm.to));
      const free = ends.findIndex((e) => e + 2.5 < x);
      const row = free < 0 ? ends.length : free;
      ends[row] = end;
      return { ...realm, x, w: end - x, row };
    });
});
const high = $derived((Math.max(0, ...strokes.map((s) => s.row)) + 1) * ROW);
const lit = $derived(
  picked.flatMap((name) => strokes.find((s) => s.name === name) ?? []),
);
const bar = (s: (typeof strokes)[number], h: number) =>
  `M${s.x.toFixed(1)} ${s.row * ROW + 2}h${s.w.toFixed(1)}v${h}h${(-s.w).toFixed(1)}z`;

let under = $state<{ stroke: (typeof strokes)[number]; x: number; y: number } | null>(null);

function find(e: MouseEvent & { currentTarget: Element }) {
  const box = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - box.left) / box.width) * 1000;
  const row = Math.floor((e.clientY - box.top) / ROW);
  const stroke = strokes.find((s) => s.row === row && x >= s.x - 2 && x <= s.x + s.w + 2);
  under = stroke ? { stroke, x: e.clientX, y: e.clientY } : null;
}
</script>

<p>
  {#each lit as s (s.slug)}<a href={polityHref(s.slug)}><i style:background={inkOf(s.name)}></i>{s.name}</a>{/each}
</p>
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<svg
  viewBox={`0 0 1000 ${high}`}
  height={high}
  preserveAspectRatio="none"
  aria-hidden="true"
  class:found={under}
  onpointermove={find}
  onpointerleave={() => (under = null)}
  onclick={() => under && void goto(polityHref(under.stroke.slug))}
>
  <path class="all" d={strokes.map((s) => bar(s, 2.5)).join("")} />
  {#each lit as s (s.slug)}<path class="lit" d={bar(s, 4)} fill={inkOf(s.name)} />{/each}
  {#if under}<path d={bar(under.stroke, 4)} fill={inkOf(under.stroke.name)} />{/if}
</svg>
{#if under}
  <span class="tip" style:left={`${under.x}px`} style:top={`${under.y}px`}>{under.stroke.name}, {plainYear(under.stroke.from)} to {plainYear(under.stroke.to)}</span>
{/if}

<style>
  p {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 22px;
    margin: 0 0 18px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.6;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  i {
    display: inline-block;
    width: 16px;
    height: 4px;
    margin-right: 8px;
    vertical-align: 0.22em;
  }
  svg {
    display: block;
    width: 100%;
  }
  .found {
    cursor: pointer;
  }
  .all {
    fill: var(--line);
  }
  .tip {
    position: fixed;
    z-index: 9;
    max-width: 260px;
    padding: 5px 9px;
    transform: translate(min(14px, calc(100vw - 100% - 14px)), 18px);
    background: var(--ink);
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 500;
    line-height: 1.35;
    color: var(--paper);
    pointer-events: none;
  }
</style>
