<script lang="ts">
  import {
    type LensId,
    type LensMapSnapshot,
    type MapEventKind,
    WASH_DEPTHS,
    type WashDepth,
  } from "@palimpsest/contracts";

  let { snapshot }: { snapshot: LensMapSnapshot } = $props();

  const doorHref = (door: string) => `/record/${door}`;

  const LENS_LABELS: Record<LensId, string> = {
    "power-conflict": "Power & conflict",
    "belief-meaning": "Belief & meaning",
    "knowledge-ideas": "Knowledge & ideas",
    "society-culture": "Society & culture",
    "exchange-movement": "Exchange & movement",
    "crisis-catastrophe": "Crisis & catastrophe",
  };

  const KIND_LABELS: Record<MapEventKind, string> = {
    epidemic: "Epidemic",
    famine: "Famine",
    earthquake: "Earthquake",
    eruption: "Eruption",
    flood: "Flood",
    panic: "Plague panic",
  };

  // Must match static/map/land-110m.svg: equirectangular, lon −180..180 / lat −56..88.
  const W = 1000;
  const H = 400;
  const K = W / 360;
  const LAT_TOP = 88;
  const X = (lon: number) => (lon + 180) * K;
  const Y = (lat: number) => (LAT_TOP - lat) * K;

  // Ring points are the schema-derived tuple type (see YearDossier years() note).
  const ringToPath = (ring: LensMapSnapshot["washes"][number]["ring"]) =>
    ring
      .map(
        (p, i) => `${i === 0 ? "M" : "L"}${X(p[0] as number).toFixed(1)},${Y(p[1] as number).toFixed(1)}`,
      )
      .join("") + "Z";

  // The density rule: depth = duration under the catastrophe, never a death rate.
  const DEPTH_OPACITY: Record<WashDepth, number> = { 1: 0.25, 2: 0.4, 3: 0.55 };
  const depthPhase = (d: WashDepth) => snapshot.washes.find((w) => w.depth === d)?.phase ?? "";

  const MERIDIANS = Array.from({ length: 17 }, (_, i) => -160 + i * 20);
  const PARALLELS = [-40, -20, 0, 20, 40, 60, 80];

  const usedKinds = [...new Set(snapshot.events.map((e) => e.kind))];
  const lensLabel = LENS_LABELS[snapshot.lens];
</script>

{#snippet glyph(kind: MapEventKind)}
  {#if kind === "epidemic"}
    <circle r="8" class="g-ring" />
    <circle r="2.2" class="g-dot" />
    <circle cx="4.9" cy="-3.2" r="1.7" class="g-dot" />
    <circle cx="-4.2" cy="3.4" r="1.6" class="g-dot" />
  {:else if kind === "earthquake"}
    <polyline points="-7,2.5 -2.5,-4.5 0.5,1.5 3.5,-5.5 7,2" class="g-fault" />
  {:else if kind === "panic"}
    <path d="M-5,-4 L5,-4 L0,5 Z" class="g-panic" />
  {:else}
    <circle r="2.5" class="g-dot" />
  {/if}
{/snippet}

<article class="lens">
  <header>
    <p class="kicker">The {lensLabel} lens · a static snapshot</p>
    <h1>{snapshot.year}</h1>
    <p class="lede">{snapshot.lede.text}</p>
    <p class="subjects">
      {#each snapshot.lede.subjects as s, i}
        {#if i > 0}<span class="sep"> · </span>{/if}<a class="door" href={doorHref(s.door)}>{s.name}</a>
      {/each}
    </p>
  </header>

  <figure class="map">
    <div class="stack">
      <img src="/map/land-110m.svg" alt="" aria-hidden="true" />
      <svg
        viewBox="0 0 {W} {H}"
        role="img"
        aria-label="The world in {snapshot.year} through the {lensLabel} lens: washes mark catastrophe extents, glyphs mark the year's events"
      >
        <g class="graticule">
          {#each MERIDIANS as m}
            <line x1={X(m)} y1="0" x2={X(m)} y2={H} />
          {/each}
          {#each PARALLELS as p}
            <line x1="0" y1={Y(p)} x2={W} y2={Y(p)} />
          {/each}
        </g>
        <g class="washes">
          {#each snapshot.washes as w}
            <path d={ringToPath(w.ring)} style:fill-opacity={DEPTH_OPACITY[w.depth]}>
              <title>{w.name} — {w.phase}</title>
            </path>
          {/each}
        </g>
        {#each snapshot.events as e}
          <g class="event" transform="translate({X(e.lon).toFixed(1)},{Y(e.lat).toFixed(1)})">
            <title>{e.name} — {e.when}</title>
            {@render glyph(e.kind)}
          </g>
          <text
            class="maplabel"
            x={X(e.lon) + (e.labelSide === "right" ? 11 : -11)}
            y={Y(e.lat) + 3.5}
            text-anchor={e.labelSide === "right" ? "start" : "end"}
          >
            {e.name}
          </text>
        {/each}
      </svg>
    </div>
    <figcaption class="legend">
      <div class="legendcol">
        <p class="legendtitle">Washes — depth is duration</p>
        <ul>
          {#each WASH_DEPTHS as d}
            <li>
              <span class="swatch" style:opacity={DEPTH_OPACITY[d]}></span>
              <span>{depthPhase(d)}</span>
            </li>
          {/each}
        </ul>
        <p class="legnote">{snapshot.legend.washes}</p>
      </div>
      <div class="legendcol">
        <p class="legendtitle">Glyphs — the year's events</p>
        <ul>
          {#each usedKinds as k}
            <li>
              <svg class="chip" viewBox="-9.5 -9.5 19 19" aria-hidden="true">
                {@render glyph(k)}
              </svg>
              <span>{KIND_LABELS[k]}</span>
            </li>
          {/each}
        </ul>
        <p class="legnote">{snapshot.legend.glyphs}</p>
      </div>
    </figcaption>
  </figure>

  <section aria-label="What the washes say">
    <h2>What the washes say</h2>
    <ul class="entries">
      {#each snapshot.washes as w}
        <li>
          <p class="washentry">
            <span class="swatch mini" style:opacity={DEPTH_OPACITY[w.depth]}></span>
            <strong>{w.name}</strong>
            <span class="phase">{w.phase}</span>
          </p>
          <p class="blurb">{w.text}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-label="The year's catastrophes">
    <h2>The year's catastrophes</h2>
    <ul class="entries">
      {#each snapshot.events as e}
        <li>
          <p class="evententry">
            <svg class="chip" viewBox="-9.5 -9.5 19 19" aria-hidden="true">
              {@render glyph(e.kind)}
            </svg>
            {#if e.door}
              <a class="door" href={doorHref(e.door)}>{e.name}</a>
            {:else}
              <strong>{e.name}</strong>
            {/if}
            <span class="when">{e.when}</span>
          </p>
          <p class="blurb">{e.text}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-label="What this lens refuses to show">
    <h2>What this lens refuses to show</h2>
    <ul class="gaps">
      {#each snapshot.gaps as g}
        <li>{g}</li>
      {/each}
    </ul>
  </section>

  <p class="provenance">{snapshot.provenance}</p>
</article>

<style>
  .lens {
    max-width: 58rem;
    margin: 0 auto;
    padding: 3rem 1.5rem 5rem;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.55;
    color: #1a1712;
  }
  .kicker {
    text-transform: uppercase;
    letter-spacing: 0.18em;
    font-size: 0.72rem;
    color: #8a7f6d;
    margin-bottom: 0.25rem;
  }
  h1 {
    font-size: 3rem;
    font-weight: normal;
    margin: 0 0 0.75rem;
  }
  h2 {
    font-weight: normal;
    font-size: 1.5rem;
    margin: 2.75rem 0 0.75rem;
    border-bottom: 1px solid #e3ddd0;
    padding-bottom: 0.35rem;
  }
  .lede {
    font-size: 1.15rem;
    margin: 0 0 0.75rem;
  }
  .subjects {
    margin: 0;
  }
  .sep {
    color: #b3a992;
  }
  .map {
    margin: 1.75rem 0 0;
  }
  .stack {
    position: relative;
    border: 1px solid #e3ddd0;
  }
  .stack img {
    display: block;
    width: 100%;
  }
  .stack svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .graticule line {
    stroke: #d8d6c9;
    stroke-width: 0.5;
    opacity: 0.55;
  }
  .washes path {
    fill: #6d2f78;
    stroke: #6d2f78;
    stroke-width: 1.5;
    stroke-linejoin: round;
  }
  .maplabel {
    fill: #4a2150;
    font-size: 10.5px;
    font-style: italic;
    stroke: #f4f2ea;
    stroke-width: 2.6px;
    paint-order: stroke;
    pointer-events: none;
  }
  .g-ring {
    fill: none;
    stroke: #4a2150;
    stroke-width: 1;
    stroke-dasharray: 2.4 2.2;
  }
  .g-dot {
    fill: #4a2150;
  }
  .g-fault {
    fill: none;
    stroke: #4a2150;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .g-panic {
    fill: none;
    stroke: #4a2150;
    stroke-width: 1.5;
    stroke-linejoin: round;
  }
  .event {
    cursor: help;
  }
  .legend {
    display: flex;
    gap: 2.5rem;
    margin: 0.9rem 0 0;
    flex-wrap: wrap;
  }
  .legendcol {
    flex: 1 1 20rem;
  }
  .legendtitle {
    text-transform: uppercase;
    letter-spacing: 0.14em;
    font-size: 0.72rem;
    color: #8a7f6d;
    margin: 0 0 0.4rem;
  }
  .legend ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .legend li {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    margin-bottom: 0.3rem;
    font-size: 0.95rem;
  }
  .swatch {
    display: inline-block;
    width: 2.2rem;
    height: 0.8rem;
    background: #6d2f78;
    border-radius: 2px;
    flex: none;
  }
  .swatch.mini {
    width: 1.4rem;
    height: 0.65rem;
  }
  .chip {
    width: 1.15rem;
    height: 1.15rem;
    flex: none;
  }
  .legnote {
    color: #8a7f6d;
    font-size: 0.85rem;
    font-style: italic;
    margin: 0.5rem 0 0;
  }
  ul.entries {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  ul.entries li {
    margin-bottom: 1rem;
  }
  .washentry,
  .evententry {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 0.55rem;
    flex-wrap: wrap;
  }
  .phase {
    color: #8a7f6d;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }
  .when {
    color: #8a7f6d;
    font-size: 0.85rem;
    font-style: italic;
  }
  .blurb {
    margin: 0.15rem 0 0 2rem;
    color: #6d655a;
    font-size: 0.95rem;
  }
  ul.gaps {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  ul.gaps li {
    margin-bottom: 0.6rem;
    color: #6d655a;
  }
  ul.gaps li::before {
    content: "— ";
    color: #b3a992;
  }
  .provenance {
    font-style: italic;
    color: #8a7f6d;
    font-size: 0.85rem;
    margin: 2.5rem 0 0;
  }
  .door {
    color: #274c43;
    text-decoration: underline;
    text-decoration-color: #9db8b0;
    text-underline-offset: 3px;
  }
  .door:hover {
    text-decoration-color: #274c43;
  }
</style>
