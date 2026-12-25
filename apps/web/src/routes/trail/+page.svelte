<script lang="ts">
import { type TrailWays, TrailWaysSchema } from "@palimpsest/schema";
import { onMount } from "svelte";
import { dataUrl, SITE_URL } from "#lib/api.ts";
import ListHead from "#lib/components/ListHead.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import StoryMap from "#lib/components/StoryMap.svelte";
import { plainYear } from "#lib/dossier-view.ts";
import type { PageData } from "./$types";

/** The map stays quiet and draws one trail at a time: the one being read. */
const { data }: { data: PageData } = $props();

const all = $derived(data.themes.flatMap((t) => t.trails));
let slug = $state<string | null>(null);
let ways = $state.raw<TrailWays>({});
let wide = $state<boolean | null>(null);
/** The pointer has chosen, so the page's own movement should not. */
let held = false;
let listEl: HTMLElement | undefined = $state();

const read = $derived(all.find((t) => t.slug === slug) ?? all[0]);
const sheet = $derived({
  w: data.ground.w,
  h: data.ground.h,
  files: [{ src: data.ground.src, width: data.ground.w }],
  ...((read && ways[read.slug]) ?? { routes: [], marks: [] }),
});

function choose(next: string) {
  held = true;
  slug = next;
}

function nearest() {
  if (held || !wide) return;
  const line = innerHeight * 0.42;
  let best = Number.POSITIVE_INFINITY;
  for (const a of listEl?.querySelectorAll<HTMLElement>("[data-trail]") ?? []) {
    const { top, height } = a.getBoundingClientRect();
    const away = Math.abs(top + height / 2 - line);
    if (away >= best) continue;
    best = away;
    slug = a.dataset.trail ?? null;
  }
}

onMount(() => {
  const media = matchMedia("(min-width: 861px)");
  let waiting = 0;
  let fetched = false;
  const onScroll = () => {
    held = false;
    waiting ||= requestAnimationFrame(() => {
      waiting = 0;
      nearest();
    });
  };
  const settle = async () => {
    wide = media.matches;
    if (!wide || fetched) return;
    fetched = true;
    const res = await fetch(dataUrl("/api/v1/trail-ways.json"));
    if (!res.ok) throw new Error(`Failed to load trail-ways.json (${res.status})`);
    ways = TrailWaysSchema.parse(await res.json());
    nearest();
  };
  void settle();
  media.addEventListener("change", settle);
  addEventListener("scroll", onScroll, { passive: true });
  return () => {
    media.removeEventListener("change", settle);
    removeEventListener("scroll", onScroll);
    cancelAnimationFrame(waiting);
  };
});

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Trails — Palimpsest",
  url: `${SITE_URL}/trail`,
};
</script>

<SeoHead
  title="Where your things come from — Palimpsest"
  description={`${data.count} everyday things, from black pepper to the calendar, each followed back through every place it passed on the way to you.`}
  canonicalPath="/trail"
  {jsonLd}
/>

<SiteHeader current="trails" />
<main>
  <ListHead title="Where your things come from">
    {data.count} everyday things, each followed back through every place it passed on the way to you.
  </ListHead>

  <div class="trails">
    <div class="list" bind:this={listEl}>
      {#each data.themes as theme (theme.name)}
        <section>
          <h2>{theme.name}</h2>
          <div class="own" style:aspect-ratio={theme.tall.w / theme.tall.h}>
            {#if wide === false}
              <StoryMap sheets={{ wide: theme.tall, tall: theme.tall }} phone="strip" later label={`The way of ${theme.trails[0]?.item}`} />
            {/if}
          </div>
          <ol>
            {#each theme.trails as t (t.slug)}
              <li>
                <a href={`/trail/${t.slug}`} data-trail={t.slug} class:is-read={wide && t.slug === read?.slug} onpointerenter={(e) => e.pointerType === "mouse" && choose(t.slug)} onfocus={() => choose(t.slug)}><b>{t.item}</b><span>{plainYear(t.from)}</span></a>
              </li>
            {/each}
          </ol>
        </section>
      {/each}
    </div>
    {#if read}
      <div class="shown">
        <div class="pin">
          <div class="ground" style:aspect-ratio={data.ground.w / data.ground.h}>
            {#if wide}{#key read.slug}<StoryMap sheets={{ wide: sheet, tall: sheet }} phone="strip" label={`The way ${read.item} travelled`} />{/key}{/if}
          </div>
          <div class="note">
            <h3>{read.title}</h3>
            <p>{read.hook}</p>
          </div>
        </div>
      </div>
    {/if}
  </div>
</main>
<SiteFooter />

<style>
  .trails {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: 0 var(--page-x);
  }
  .list {
    grid-column: 1 / 5;
  }
  .shown {
    grid-column: 5 / 13;
  }
  .pin {
    position: sticky;
    top: 28px;
  }
  .ground {
    background: var(--sea);
  }
  .ground :global(.map),
  .own :global(.map) {
    --high: 100%;
  }
  .ground :global(.map .sheet),
  .own :global(.map .sheet) {
    width: 100%;
  }
  .note {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 5fr);
    column-gap: var(--gap);
    margin-top: 22px;
  }
  section + section {
    margin-top: clamp(44px, 4vw, 72px);
  }
  h2,
  h3 {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.014em;
  }
  h2 {
    margin-bottom: 14px;
  }
  h3 {
    text-wrap: balance;
  }
  p {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--muted);
    text-wrap: pretty;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 7px 0;
    color: var(--muted);
    text-decoration: none;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-lead);
    font-weight: 400;
    line-height: 1.25;
    letter-spacing: -0.012em;
  }
  .is-read b,
  a:hover b {
    color: var(--ink);
  }
  a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  span {
    font-family: var(--sans);
    font-size: var(--fs-label);
    white-space: nowrap;
  }
  .own {
    display: none;
  }
  @media (max-width: 860px) {
    .trails {
      display: block;
    }
    .shown {
      display: none;
    }
    .own {
      display: block;
      margin: 0 calc(-1 * var(--page-x)) 14px;
      background: var(--sea);
    }
    b {
      color: var(--ink);
    }
  }
</style>
