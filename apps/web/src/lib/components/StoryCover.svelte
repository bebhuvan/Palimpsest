<script lang="ts">
import { type Dossier, formatYear } from "@palimpsest/schema";
import type { Cover, CoverFrame, FrameName } from "#lib/cover.ts";
import { titleParts } from "#lib/dossier-view.ts";
import { TEMPER_SEA, type Temper } from "#lib/tempers.ts";

/** A story's cover: its own sea, the ways across it, the year, the name. */
interface Props {
  dossier: Pick<Dossier, "slug" | "title" | "focalYear">;
  cover: Cover;
  temper: Temper;
}

const { dossier, cover, temper }: Props = $props();

const title = $derived(titleParts(dossier.title));
const year = $derived(String(Math.abs(dossier.focalYear)));
const marks = $derived(cover.wide.routes.flatMap((r) => ("marks" in r ? [r.marks.length] : []))[0]);
</script>

{#snippet sheet(name: FrameName, frame: CoverFrame)}
  <svg class={name} viewBox={`0 0 ${frame.w} ${frame.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {#each frame.routes as route, i (i)}
      {#if "d" in route}
        <path class="route" pathLength="1" d={route.d} style:--i={i} />
      {:else}
        {#each route.marks as [x, y], n (n)}
          <circle class="mark" cx={x} cy={y} r={name === "wide" ? 2.3 : 0.95} style:--i={n} />
        {/each}
      {/if}
    {/each}
    {#each frame.places as p (`${p.x},${p.y}`)}
      <circle class="place" class:focal={p.focal} cx={p.x} cy={p.y} r={(p.focal ? 7 : 4.5) * (name === "wide" ? 1 : 0.75)} />
      {#if p.text}
        <text font-size={frame.letter} x={p.text.x} y={p.text.y} text-anchor={p.text.anchor}>{p.text.name}</text>
      {/if}
    {/each}
  </svg>
{/snippet}

<header class="cover-sea own-day" class:night={temper === "night"} style:--sea={TEMPER_SEA[temper]}>
  <picture>
    <source media="(max-width: 760px)" srcset={`/dossier/${dossier.slug}/land-tall.svg`} />
    <img class="land" src={`/dossier/${dossier.slug}/land-wide.svg`} alt="" fetchpriority="high" />
  </picture>
  {@render sheet("wide", cover.wide)}
  {@render sheet("tall", cover.tall)}
  <p class="sea-year" class:short={year.length < 4} aria-hidden="true">
    {year}{#if dossier.focalYear < 0}<span class="sea-era">BCE</span>{/if}
  </p>
  <div class="name">
    <h1 class:long={title.place.length > 24}>{title.place}</h1>
    {#if title.theme}<p class="theme">{title.theme}</p>{/if}
    <p class="visually-hidden">{formatYear(dossier.focalYear)}</p>
  </div>
</header>
{#if marks}
  <p class="told">
    The crossing is drawn with {marks} marks, one for each person killed. They show how many, not where.
  </p>
{/if}

<style>
  /* One flat sea under white land; ink on a bright one, white on a dark one, whatever the reader's
     theme, because the colour is the story's own. */
  .cover-sea {
    position: relative;
    height: 100vh;
    height: 100svh;
    min-height: 600px;
    overflow: hidden;
    background: var(--sea);
    color: var(--ink);
    color-scheme: light;
  }
  .night {
    color-scheme: dark;
  }
  .land,
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .land {
    object-fit: cover;
  }
  .tall {
    display: none;
  }
  text {
    font-family: var(--serif);
    font-weight: 500;
    fill: var(--ink);
  }
  .route {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-dasharray: 1;
    animation: sail 2.4s cubic-bezier(0.4, 0, 0.2, 1) calc(0.3s + var(--i) * 0.5s) backwards;
  }
  .place {
    fill: #fff;
    stroke: var(--ink);
    stroke-width: 1.6;
  }
  .night .place {
    fill: var(--sea);
  }
  .place.focal,
  .night .place.focal {
    fill: var(--rubric);
  }
  .mark {
    fill: #fff;
    animation: appear 0.5s linear calc(0.8s + var(--i) * 90ms) backwards;
  }
  @keyframes sail {
    from {
      stroke-dashoffset: 1;
    }
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  .cover-sea :global(.sea-year) {
    bottom: 0.02em;
  }
  .name {
    position: absolute;
    right: var(--page-x);
    bottom: calc(var(--page-x) * 0.72);
    width: min(27vw, 430px);
  }
  h1 {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-covername);
    font-weight: 400;
    line-height: 1;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }
  h1.long {
    font-size: var(--fs-covernamelong);
    line-height: 1.06;
    letter-spacing: -0.022em;
  }
  .theme {
    margin: 12px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-dek);
    line-height: 1.35;
    text-wrap: balance;
  }
  .told {
    max-width: var(--frame);
    margin: 0 auto;
    padding: var(--s-6) var(--page-x);
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--ink-2);
  }
  @media (max-width: 760px) {
    .wide {
      display: none;
    }
    .tall {
      display: block;
    }
    .name {
      left: var(--page-x);
      right: var(--page-x);
      bottom: max(28px, env(safe-area-inset-bottom));
      width: auto;
      min-height: 112px;
    }
    .cover-sea :global(.sea-year) {
      bottom: calc(172px + env(safe-area-inset-bottom));
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .route,
    .mark {
      animation: none;
    }
  }
</style>
