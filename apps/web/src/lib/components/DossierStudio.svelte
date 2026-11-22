<script lang="ts">
import {
  arcMidpointAndZoom,
  type ConnectionArc,
  type Coords,
  type Dossier,
  formatYear,
  formatYearSpan,
  REGION_LABELS,
  segmentTextWithDoors,
  type Year,
} from "@atlas/schema";
import { ageIn, dossierKindLabel } from "#lib/dossier-view.ts";
import { bridgeView, LENS_COLOR } from "#lib/glaze.ts";

interface Props {
  dossier: Dossier;
  onClose: () => void;
  onHoverArc: (arcId: string | null) => void;
  onFlyTo: (coords: Coords, zoom?: number) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onPeekEntity: (slug: string) => void;
}

const { dossier, onClose, onHoverArc, onFlyTo, onSelectDossier, onPeekEntity }: Props = $props();

type Tab = "brief" | "conn" | "sky";
let tab = $state<Tab>("brief");
let pickedArc = $state<string | null>(null);

$effect(() => {
  dossier.slug;
  tab = "brief";
  pickedArc = null;
});

const tabs = $derived(
  (
    [
      ["brief", "Briefing", true],
      ["conn", "Connections", dossier.connections.length > 0],
      ["sky", "Same sky", dossier.contemporaries.length > 0],
    ] as [Tab, string, boolean][]
  ).filter(([, , show]) => show),
);

const firstPara = $derived(
  segmentTextWithDoors(dossier.historianIntro.paragraphs[0] ?? "", dossier.peekDoors ?? [], new Set()),
);
const voice = $derived(dossier.voices[0]);
const nextThread = $derived(dossier.relatedCards.find((c) => bridgeView(c) !== null));

const lifeRange = $derived.by(() => {
  const people = dossier.contemporaries;
  if (people.length === 0) return null;
  const start = Math.min(...people.map((p) => p.birthYear));
  const end = Math.max(...people.map((p) => p.deathYear));
  const w = Math.max(1, end - start);
  return {
    start,
    end,
    focal: ((dossier.focalYear - start) / w) * 100,
    rows: people.map((p) => ({
      p,
      age: ageIn(dossier.focalYear, p.birthYear),
      l: ((p.birthYear - start) / w) * 100,
      w: ((p.deathYear - p.birthYear) / w) * 100,
    })),
  };
});

function pickArc(arc: ConnectionArc) {
  if (pickedArc === arc.id) {
    pickedArc = null;
    onHoverArc(null);
    return;
  }
  pickedArc = arc.id;
  const { coords, zoom } = arcMidpointAndZoom(arc.from.coords, arc.to.coords);
  onHoverArc(arc.id);
  onFlyTo(coords, zoom);
}

function traceVoice() {
  if (!voice) return;
  const match =
    dossier.connections.find((c) => c.id === voice.arcId) ??
    dossier.connections.find((c) => c.kind === "letter");
  if (match) pickArc(match);
  else onFlyTo(voice.origin.coords, 3.2);
}

function peek(ev: MouseEvent, slug: string) {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeekEntity(slug);
}
</script>

<article class="studio" aria-label={dossier.title}>
  <header class="head">
    <div class="head-row">
      <nav aria-label="Breadcrumb" class="crumbs">
        <span>{dossierKindLabel(dossier)}</span><span aria-hidden="true">/</span>
        <span>{REGION_LABELS[dossier.region]}</span><span aria-hidden="true">/</span>
        <span class="tabular">{formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1])}</span>
      </nav>
      <div class="head-actions">
        <a href={`/dossier/${dossier.slug}`} class="icon-btn" aria-label="Open the full dossier page">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M8 2h4v4M12 2L7 7M6 3H2.5v8.5H11V8" fill="none" stroke="#3A4664" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>
        </a>
        <button type="button" class="icon-btn" aria-label="Close dossier" onclick={onClose}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="#3A4664" stroke-width="1.4" stroke-linecap="round"></path></svg>
        </button>
      </div>
    </div>
    <h1>{dossier.title}</h1>
    <p class="subtitle">{dossier.subtitle}</p>
    <div class="tabs" role="tablist" aria-label="Dossier sections">
      {#each tabs as [id, label] (id)}
        <button type="button" role="tab" aria-selected={tab === id} onclick={() => (tab = id)}>{label}</button>
      {/each}
    </div>
  </header>

  <div class="body">
    {#if tab === "brief"}
      <p class="provenance">
        {dossier.synthesisMeta ? "Historian's briefing, drafted from" : "Historian's briefing, from"}
        {dossier.sources.length} cited sources ·
        <a href={`/dossier/${dossier.slug}#sources`} class="gz-quiet-link">see the evidence</a>
      </p>
      <p class="lede">{dossier.historianIntro.headline}</p>
      <p class="reading">
        {#each firstPara as seg, j (j)}
          {#if seg.kind === "door"}
            {@const slug = seg.slug}
            <a href={`/entity/${slug}`} class="inline-door" onclick={(ev) => peek(ev, slug)}>{seg.text}</a>
          {:else}
            {seg.text}
          {/if}
        {/each}
      </p>
      <h2 class="gz-label">What to watch for</h2>
      <ol class="watch">
        {#each dossier.historianIntro.watchFor as note, i (i)}
          <li><span class="num">{i + 1}</span><span>{note}</span></li>
        {/each}
      </ol>
      {#if voice}
        <figure class="letter">
          <div class="letter-head gz-meta">From the archive · {voice.title}</div>
          <div class="dateline">{voice.dateline}</div>
          <blockquote>“{voice.excerpt.length > 240 ? `${voice.excerpt.slice(0, 240).trimEnd()}…` : voice.excerpt}”</blockquote>
          <figcaption>
            <span class="parties">{voice.author}{voice.recipient ? ` → ${voice.recipient}` : ""}</span>
            {#if voice.destination}
              <button type="button" class="trace" onclick={traceVoice}>
                <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true"><path d="M1 9 Q9 -3 17 9" fill="none" stroke="#2443C9" stroke-width="1.5"></path></svg>
                Trace on the globe
              </button>
            {/if}
          </figcaption>
        </figure>
      {/if}
    {:else if tab === "conn"}
      <p class="tab-intro">No pure people: each thread is drawn on the globe. Choose one to follow it.</p>
      <div class="conns">
        {#each dossier.connections as arc (arc.id)}
          <button
            type="button"
            class="conn"
            aria-pressed={pickedArc === arc.id}
            onclick={() => pickArc(arc)}
            onmouseenter={() => onHoverArc(arc.id)}
            onmouseleave={() => onHoverArc(pickedArc)}
          >
            <span class="dot" style:background={LENS_COLOR[arc.lenses[0] ?? "routes"]}></span>
            <span>
              <span class="conn-label">{arc.label}</span>
              <span class="conn-meta">
                {arc.from.name} → {arc.to.name} · {formatYearSpan(arc.yearSpan[0], arc.yearSpan[1])}
              </span>
            </span>
          </button>
        {/each}
      </div>
    {:else if lifeRange}
      <p class="tab-intro">Who else was alive under the same sky in {formatYear(dossier.focalYear)}, and how old they were.</p>
      <div class="lives">
        {#each lifeRange.rows as row (row.p.id)}
          <div>
            <div class="life-head">
              {#if row.p.entitySlug}
                {@const slug = row.p.entitySlug}
                <a href={`/entity/${slug}`} class="life-name" onclick={(ev) => peek(ev, slug)}>{row.p.name}</a>
              {:else}
                <span class="life-name">{row.p.name}</span>
              {/if}
              <span class="life-place">· {row.p.place}</span>
              <span class="life-age tabular">{row.age >= 0 ? `age ${row.age}` : "not yet born"}</span>
            </div>
            <div class="life-bar">
              <span class="span" style:left={`${row.l}%`} style:width={`${row.w}%`}></span>
              <span class="focal" style:left={`${lifeRange.focal}%`}></span>
            </div>
          </div>
        {/each}
      </div>
      <div class="life-axis tabular">
        <span>{formatYear(lifeRange.start)}</span><span>{formatYear(dossier.focalYear)}</span><span>{formatYear(lifeRange.end)}</span>
      </div>
    {/if}

    <a href={`/dossier/${dossier.slug}`} class="gz-btn full-link">
      Read the full dossier <span class="arrow">→</span>
    </a>
    {#if nextThread}
      {@const next = nextThread}
      <a
        href={`/dossier/${next.slug}`}
        class="next-thread"
        onclick={(ev) => {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
          ev.preventDefault();
          onSelectDossier(next.slug, next.focalYear);
        }}
      >
        <span class="gz-meta">Next thread</span>
        <span class="next-title">{next.title}</span>
      </a>
    {/if}
  </div>
</article>

<style>
  .head {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 22px 36px 0;
    background: rgba(255, 255, 255, 0.97);
  }
  .head-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .crumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 13px;
    color: var(--muted);
  }
  .head-actions {
    display: flex;
    gap: 6px;
  }
  .icon-btn {
    width: 36px;
    height: 36px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--paper);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  h1 {
    margin: 16px 0 8px;
    font-size: 32px;
    line-height: 1.2;
  }
  .subtitle {
    margin: 0 0 18px;
    font-size: 16px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .tabs {
    display: flex;
    gap: 24px;
    border-bottom: 1px solid var(--line);
  }
  .tabs button {
    padding: 0 0 12px;
    margin-bottom: -1px;
    border: 0;
    border-bottom: 2px solid transparent;
    background: none;
    color: var(--muted);
    font-size: 14.5px;
    font-weight: 500;
  }
  .tabs button[aria-selected="true"] {
    color: var(--ink);
    border-bottom-color: var(--cobalt);
  }
  .body {
    padding: 24px 36px 44px;
  }
  .provenance {
    margin: 0 0 16px;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--muted);
  }
  .lede {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-size: 22px;
    line-height: 1.4;
  }
  .reading {
    margin: 0 0 26px;
    font-family: var(--serif);
    font-size: 16.5px;
    line-height: 1.75;
    color: var(--reading);
  }
  .body h2 {
    margin: 0 0 12px;
    font-family: var(--sans);
    letter-spacing: 0;
  }
  .watch {
    list-style: none;
    margin: 0 0 30px;
    padding: 0;
    display: grid;
    gap: 14px;
  }
  .watch li {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    font-size: 15.5px;
    line-height: 1.6;
  }
  .num {
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    color: var(--muted);
  }
  .letter {
    margin: 0 0 8px;
    padding: 22px 24px 18px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
  }
  .dateline {
    margin: 14px 0 8px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    color: var(--ink-2);
  }
  .letter blockquote {
    margin: 0;
    font-family: var(--serif);
    font-size: 18px;
    line-height: 1.55;
  }
  .letter figcaption {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .parties {
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .trace {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--cobalt);
    font-size: 14.5px;
    font-weight: 500;
  }
  .tab-intro {
    margin: 0 0 14px;
    font-size: 14.5px;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .conns {
    display: grid;
    gap: 4px;
  }
  .conn {
    display: grid;
    grid-template-columns: 14px minmax(0, 1fr);
    gap: 14px;
    align-items: start;
    padding: 14px 12px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    text-align: left;
  }
  .conn:hover {
    background: var(--paper-2);
  }
  .conn[aria-pressed="true"] {
    background: var(--select);
  }
  .dot {
    width: 10px;
    height: 10px;
    margin-top: 7px;
    border-radius: 3px;
  }
  .conn-label {
    display: block;
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
    line-height: 1.35;
  }
  .conn-meta {
    display: block;
    margin-top: 4px;
    font-size: 13.5px;
    color: var(--muted);
  }
  .lives {
    display: grid;
    gap: 18px;
  }
  .life-head {
    display: flex;
    align-items: baseline;
    gap: 6px;
    font-size: 15px;
  }
  .life-name {
    font-weight: 600;
    color: var(--ink);
  }
  a.life-name:hover {
    color: var(--cobalt);
  }
  .life-place {
    flex: 1;
    color: var(--muted);
  }
  .life-age {
    font-size: 13px;
    color: var(--muted);
  }
  .life-bar {
    position: relative;
    height: 6px;
    margin-top: 8px;
    border-radius: 3px;
    background: #f1f2f5;
  }
  .life-bar .span {
    position: absolute;
    top: 0;
    height: 6px;
    border-radius: 3px;
    background: #c5d1ee;
  }
  .life-bar .focal {
    position: absolute;
    top: -4px;
    width: 2px;
    height: 14px;
    border-radius: 1px;
    background: var(--cobalt);
  }
  .life-axis {
    display: flex;
    justify-content: space-between;
    margin-top: 10px;
    font-size: 12.5px;
    color: var(--muted);
  }
  .full-link {
    width: 100%;
    justify-content: space-between;
    min-height: 52px;
    margin-top: 26px;
  }
  .arrow {
    color: var(--cobalt);
  }
  .next-thread {
    display: block;
    margin-top: 18px;
    color: var(--ink);
  }
  .next-title {
    display: block;
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
    line-height: 1.35;
  }
  .next-thread:hover .next-title {
    color: var(--cobalt);
  }
  @media (max-width: 860px) {
    .head {
      position: static;
      padding: 0 20px;
    }
    .head-row {
      align-items: flex-start;
    }
    h1 {
      margin-top: 8px;
      font-size: 24px;
    }
    .subtitle {
      font-size: 15px;
    }
    .body {
      padding: 20px 20px 28px;
    }
    .lede {
      font-size: 19px;
    }
  }
</style>
