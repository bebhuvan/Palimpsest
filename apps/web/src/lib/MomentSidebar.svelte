<script lang="ts">
  import type { PlaceMomentSidebar } from "@palimpsest/contracts";
  import { formatYear } from "$lib/timeline";

  let { sidebar }: { sidebar: PlaceMomentSidebar } = $props();

  const doorHref = (door: string) => `/record/${door}`;

  const W = 640;
  const PAD = 6;
  const ROW_H = 30;
  const BAR_Y = 15;
  const BAR_H = 8;
  const winMin = sidebar.moment.year - 160;
  const winMax = sidebar.moment.year + 35;
  const X = (year: number) =>
    PAD + ((Math.min(Math.max(year, winMin), winMax) - winMin) / (winMax - winMin)) * (W - PAD * 2);
  const stripRows = sidebar.polityArc.length + sidebar.rulers.length;
  const stripH = 8 + stripRows * ROW_H + 8;

  const CONN_COL = W / Math.max(sidebar.constellation.domains.length, 1);
  const columns = sidebar.constellation.domains.map((d) => ({
    domain: d,
    people: sidebar.constellation.people.filter((p) => p.domain === d),
  }));
  const perCol = Math.max(...columns.map((c) => c.people.length), 1);
  const NODE_GAP = 74;
  const connH = perCol * NODE_GAP + 44;
  const connY = (j: number) => 40 + j * NODE_GAP;
  const posOf = new Map<string, { x: number; y: number }>();
  for (const col of columns) {
    col.people.forEach((p, j) => {
      posOf.set(p.door, { x: (columns.indexOf(col) + 0.5) * CONN_COL, y: connY(j) });
    });
  }
  const links = sidebar.constellation.links
    .map((l) => {
      const a = posOf.get(l.between[0]);
      const b = posOf.get(l.between[1]);
      return a && b ? { ...l, a, b } : null;
    })
    .filter((l): l is NonNullable<typeof l> => l !== null);

  // Same BC convention as the artifact's assembled lines (formatRepoYear),
  // so a line saying "450 BC" never sits under a chip saying "450 BCE".
  const yearChip = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
</script>

<article class="sidebar">
  <header>
    <p class="kicker">At a moment</p>
    <h1>{sidebar.place.name}</h1>
    <p class="moment">{sidebar.moment.label}</p>
    <p class="lede">{sidebar.lede.text}</p>
    <p class="subjects">
      {#each sidebar.lede.subjects as s, i}
        {#if i > 0}<span class="sep"> · </span>{/if}<a class="door" href={doorHref(s.door)}>{s.name}</a>
      {/each}
    </p>
  </header>

  <section aria-label="This place, right now">
    <h2>This place, right now</h2>
    <svg viewBox="0 0 {W} {stripH}" role="img" aria-label="polity arcs and ruler reign bars around the selected moment">
      <line x1={X(sidebar.moment.year)} y1="2" x2={X(sidebar.moment.year)} y2={stripH - 2} class="momentline" />
      <text x={X(sidebar.moment.year) + 4} y="10" class="momentlabel">{formatYear(sidebar.moment.year)}</text>
      {#each sidebar.polityArc as arc, i}
        {@const rowTop = 8 + i * ROW_H}
        <text x="0" y={rowTop + 8} class="rowlabel">{arc.name}</text>
        <rect
          x={X(arc.span[0])}
          y={rowTop + BAR_Y}
          width={Math.max((arc.span[1] === null ? W - PAD : X(arc.span[1])) - X(arc.span[0]), 2)}
          height={BAR_H}
          rx="2"
          class="arc"
        />
        {#if arc.span[1] === sidebar.moment.year}
          <rect x={X(arc.span[1]) - 2.5} y={rowTop + BAR_Y - 1.5} width="5" height={BAR_H + 3} class="endcap" />
        {/if}
      {/each}
      {#each sidebar.rulers as r, i}
        {@const rowTop = 8 + (sidebar.polityArc.length + i) * ROW_H}
        <text x="0" y={rowTop + 8} class="rowlabel">{r.name}</text>
        <rect
          x={X(r.reign[0])}
          y={rowTop + BAR_Y}
          width={Math.max(X(r.reign[1]) - X(r.reign[0]), 2)}
          height={BAR_H}
          rx="3"
          class="reign"
        />
      {/each}
    </svg>
    <ul class="arcs">
      {#each sidebar.polityArc as arc}
        <li>
          <a class="door" href={doorHref(arc.door)}>{arc.name}</a>
          <span class="quiet">
            {arc.span[0]}{arc.span[1] === null ? " — still standing" : `–${arc.span[1]}`} — {arc.note}.
          </span>
        </li>
      {/each}
      {#each sidebar.rulers as r}
        <li>
          <a class="door" href={doorHref(r.door)}>{r.name}</a>
          <span class="quiet">
            {r.title},{#if !r.title.includes(r.realm)} {r.realm},{/if} r.
            {r.reign[0]}–{r.reign[1]} — {r.note}.
          </span>
        </li>
      {/each}
    </ul>
    {#if sidebar.wars.length > 0}
      <h3>Wars in progress</h3>
      <ul class="arcs">
        {#each sidebar.wars as w}
          <li>
            <a class="door" href={doorHref(w.door)}>{w.name}</a>
            <span class="quiet"> — {w.parties}. {w.status}.</span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section aria-label="What changed">
    <h2>What changed since {formatYear(sidebar.delta.since)}</h2>
    <ul class="delta">
      {#each sidebar.delta.entries as e}
        <li>
          <span class="dyear">{e.year}</span>
          <span class="dkind">{e.kind}</span>
          <span class="dtext">
            {e.text}{#if e.door}&ensp;<a class="door small" href={doorHref(e.door)}>door →</a>{/if}
          </span>
        </li>
      {/each}
    </ul>
    <p class="mocknote">{sidebar.delta.note}</p>
  </section>

  <section aria-label="Who is here">
    <h2>Who is here</h2>
    <svg viewBox="0 0 {W} {connH}" role="img" aria-label="people present at this moment, grouped by domain">
      {#each columns as col, i}
        <text x={(i + 0.5) * CONN_COL} y="16" text-anchor="middle" class="domaintitle">{col.domain}</text>
        {#each col.people as p, j}
          {#if j < col.people.length - 1}
            <line
              x1={(i + 0.5) * CONN_COL}
              y1={connY(j) + 22}
              x2={(i + 0.5) * CONN_COL}
              y2={connY(j + 1) - 22}
              class="spoke"
            />
          {/if}
        {/each}
      {/each}
      {#each links as l}
        <line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} class="edge">
          <title>{l.note}</title>
        </line>
      {/each}
      {#each columns as col, i}
        {#each col.people as p, j}
          <circle cx={(i + 0.5) * CONN_COL} cy={connY(j)} r="20" class="node" />
          <text x={(i + 0.5) * CONN_COL} y={connY(j) + 4} text-anchor="middle" class="initials">{p.initials}</text>
          <text x={(i + 0.5) * CONN_COL} y={connY(j) + 34} text-anchor="middle" class="nodelabel">{p.name}</text>
        {/each}
      {/each}
    </svg>
    <ul class="edgenotes">
      {#each sidebar.constellation.links as l}
        <li>{l.note}.</li>
      {/each}
    </ul>
    {#each columns as col}
      <h3>{col.domain}</h3>
      <ul class="people">
        {#each col.people as p}
          <li>
            <p class="entry">
              <a class="door" href={doorHref(p.door)}>{p.name}</a>
              <span class="presence">{p.presence.join(" · ")}</span>
            </p>
            <p class="blurb">{p.blurb}.</p>
          </li>
        {/each}
      </ul>
    {/each}
  </section>

  <section aria-label="Nearby, in time and space">
    <h2>Nearby, in time and space</h2>
    <ul class="cross">
      {#each sidebar.nearby.items as item}
        <li>
          <p class="entry">
            {#if item.place.door}<a class="door" href={doorHref(item.place.door)}>{item.place.name}</a>{:else}<span>{item.place.name}</span>{/if}
            <span class="presence">{yearChip(item.year)}</span>
          </p>
          <p class="blurb">{item.text}{#if item.door}&ensp;<a class="door small" href={doorHref(item.door)}>door →</a>{/if}</p>
        </li>
      {/each}
    </ul>
    {#if sidebar.nearby.items.length === 0}
      <p class="absencenote">the pinned joins carry nothing else near here in this window yet</p>
    {/if}
    <p class="mocknote">{sidebar.nearby.note}</p>
  </section>

  <section aria-label="Elsewhere at this moment">
    <h2>Elsewhere at this moment</h2>
    <ul class="cross">
      {#each sidebar.elsewhere.items as item}
        <li>
          <p class="entry">
            {#if item.place.door}<a class="door" href={doorHref(item.place.door)}>{item.place.name}</a>{:else}<span>{item.place.name}</span>{/if}
            <span class="presence">{yearChip(item.year)}</span>
          </p>
          <p class="blurb">{item.text}{#if item.door}&ensp;<a class="door small" href={doorHref(item.door)}>door →</a>{/if}</p>
        </li>
      {/each}
    </ul>
    {#if sidebar.elsewhere.items.length === 0}
      <p class="absencenote">the pinned joins carry nothing this far away at this moment yet</p>
    {/if}
    <p class="mocknote">{sidebar.elsewhere.note}</p>
  </section>
</article>

<style>
  .sidebar {
    max-width: 44rem;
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
    margin: 0 0 0.25rem;
  }
  h2 {
    font-weight: normal;
    font-size: 1.5rem;
    margin: 2.75rem 0 0.75rem;
    border-bottom: 1px solid #e3ddd0;
    padding-bottom: 0.35rem;
  }
  h3 {
    font-weight: normal;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: #8a7f6d;
    margin: 1.5rem 0 0.5rem;
  }
  .moment {
    font-style: italic;
    color: #8a4a3f;
    margin: 0 0 1.25rem;
  }
  .lede {
    font-size: 1.15rem;
    margin: 0 0 0.75rem;
  }
  .subjects {
    margin: 0;
  }
  svg {
    width: 100%;
    height: auto;
    margin: 0.5rem 0 0.75rem;
  }
  .momentline {
    stroke: #a04434;
    stroke-width: 1;
    stroke-dasharray: 4 3;
  }
  .momentlabel {
    fill: #a04434;
    font-size: 11px;
    font-style: italic;
  }
  .rowlabel {
    fill: #6d655a;
    font-size: 10px;
  }
  .arc {
    fill: #274c43;
    opacity: 0.28;
  }
  .reign {
    fill: #274c43;
    opacity: 0.6;
  }
  .endcap {
    fill: #a04434;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0 0 0.5rem;
  }
  .arcs li {
    margin-bottom: 0.4rem;
  }
  .quiet {
    color: #6d655a;
    font-size: 0.95rem;
  }
  .delta li {
    display: flex;
    gap: 0.6rem;
    align-items: baseline;
    margin-bottom: 0.55rem;
  }
  .dyear {
    font-variant-numeric: tabular-nums;
    color: #8a4a3f;
    min-width: 2.6rem;
    text-align: right;
  }
  .dkind {
    font-family: ui-monospace, monospace;
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #8a7f6d;
    min-width: 9.5rem;
  }
  .dtext {
    flex: 1;
  }
  .mocknote {
    font-style: italic;
    color: #8a7f6d;
    font-size: 0.85rem;
    margin: 0.5rem 0 0;
  }
  .domaintitle {
    fill: #8a7f6d;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
  }
  .spoke {
    stroke: #d8d1c0;
    stroke-width: 1;
  }
  .edge {
    stroke: #b3a992;
    stroke-width: 1;
    stroke-dasharray: 3 2;
  }
  .node {
    fill: #f2eee3;
    stroke: #274c43;
    stroke-width: 1.25;
  }
  .initials {
    fill: #274c43;
    font-size: 11px;
    letter-spacing: 0.05em;
  }
  .nodelabel {
    fill: #1a1712;
    font-size: 9.5px;
  }
  .edgenotes {
    color: #8a7f6d;
    font-size: 0.85rem;
    font-style: italic;
    margin-bottom: 0.75rem;
  }
  .edgenotes li {
    margin-bottom: 0.2rem;
  }
  .people li {
    margin-bottom: 0.8rem;
  }
  .cross li {
    margin-bottom: 0.8rem;
  }
  .absencenote {
    font-style: italic;
    color: #6d655a;
    margin: 0.5rem 0 0;
  }
  .people .entry {
    margin: 0;
  }
  .presence {
    color: #8a7f6d;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    margin-left: 0.6rem;
  }
  .blurb {
    margin: 0.1rem 0 0;
    color: #6d655a;
    font-size: 0.95rem;
  }
  .sep {
    color: #b3a992;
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
  .door.small {
    font-size: 0.85em;
  }
</style>
