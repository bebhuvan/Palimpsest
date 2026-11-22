<script lang="ts">
import { onBroken } from "#lib/image-fallback.ts";
import Icon from "./Icon.svelte";
import ModelNote from "./ModelNote.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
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
import { bridgeView, LENS_COLOR, REGION_TONE } from "#lib/glaze.ts";
import DoorText from "./DoorText.svelte";
import WatchList from "./WatchList.svelte";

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
  plateFailed = {};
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
let plateFailed = $state<Record<string, boolean>>({});
/** The frontispiece: one real picture from the dossier, preferring a portrait-ish shape. */
const plate = $derived.by(() => {
  const withMedia = dossier.entities.filter((e) => e.media && !plateFailed[e.id]);
  const shaped = withMedia.find((e) => {
    const r = (e.media?.width ?? 0) / (e.media?.height || 1);
    return r > 0.55 && r < 1.3;
  });
  return shaped ?? withMedia[0];
});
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

<article
  class="studio"
  aria-label={dossier.title}
  style:--deep={REGION_TONE[dossier.region].deep}
  style:--wash={REGION_TONE[dossier.region].wash}
>
  <div class="head-actions">
    <a href={`/dossier/${dossier.slug}`} class="gz-medal" aria-label="Open the full dossier page" title="Open the full page">
      <Icon name="expand" size={16} />
    </a>
    <button type="button" class="gz-medal" aria-label="Close dossier" title="Close" onclick={onClose}>
      <Icon name="close" size={16} />
    </button>
  </div>

  <header class="head" class:with-plate={plate}>
    {#if plate?.media}
      {@const media = plate.media}
      {@const id = plate.id}
      <figure class="plate">
        <img src={media.url} alt={media.alt} use:onBroken={() => (plateFailed = { ...plateFailed, [id]: true })} />
        <figcaption>{plate.name}<span>, {plate.dateLabel}</span></figcaption>
      </figure>
    {/if}
    <p class="kicker">
      <span class="kind">{dossierKindLabel(dossier)}</span>
      <span class="era">{REGION_LABELS[dossier.region]}, {formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1])}</span>
    </p>
    <h1>{dossier.title}</h1>
    <p class="subtitle">{dossier.subtitle}</p>
  </header>

  <div class="tabs" role="tablist" aria-label="Dossier sections">
    {#each tabs as [id, label] (id)}
      <button type="button" role="tab" aria-selected={tab === id} onclick={() => (tab = id)}>{label}</button>
    {/each}
  </div>

  <div class="body">
    {#if tab === "brief"}
      <div class="provenance">
        <ProvenanceSeal drafted={Boolean(dossier.synthesisMeta)} sources={dossier.sources.length} href={`/dossier/${dossier.slug}#sources`} />
      </div>
      <p class="lede">{dossier.historianIntro.headline}</p>
      <p class="reading"><DoorText segments={firstPara} onPeek={onPeekEntity} /></p>
      <h2 class="gz-label">What to watch for</h2>
      <div class="watch"><WatchList notes={dossier.historianIntro.watchFor} /></div>
      {#if voice}
        <figure class="letter">
          <div class="gz-label">From the archive</div>
          <div class="letter-title">{voice.title}</div>
          <blockquote>{voice.excerpt.length > 260 ? `${voice.excerpt.slice(0, 260).trimEnd()}…` : voice.excerpt}</blockquote>
          <div class="dateline">{voice.dateline}</div>
          <figcaption>
            <span class="parties">{voice.author}{voice.recipient ? ` to ${voice.recipient}` : ""}</span>
            {#if voice.destination}
              <button type="button" class="gz-action trace" onclick={traceVoice}>
                <span class="gz-medal"><Icon name="routes" size={18} /></span>Trace on the globe
              </button>
            {/if}
          </figcaption>
        </figure>
      {/if}
    {:else if tab === "conn"}
      <p class="tab-intro">No pure people. Each thread is drawn on the globe; choose one to follow it.</p>
      {#if dossier.synthesisMeta}<ModelNote />{/if}
      <div class="conns">
        {#each dossier.connections as arc (arc.id)}
          {@const lensOf = arc.lenses[0] ?? "routes"}
          <button
            type="button"
            class="conn"
            aria-pressed={pickedArc === arc.id}
            onclick={() => pickArc(arc)}
            onmouseenter={() => onHoverArc(arc.id)}
            onmouseleave={() => onHoverArc(pickedArc)}
          >
            <span class="gz-medal conn-medal" style:--medal-fill={LENS_COLOR[lensOf]} class:on={pickedArc === arc.id}>
              <Icon name={lensOf} size={18} />
            </span>
            <span class="conn-text">
              <span class="conn-label">{arc.label}</span>
              <span class="conn-route">{arc.from.name.replace(/\s*\(.*\)$/, "")} to {arc.to.name.replace(/\s*\(.*\)$/, "")}</span>
            </span>
            <span class="conn-date tabular">{formatYearSpan(arc.yearSpan[0], arc.yearSpan[1])}</span>
          </button>
        {/each}
      </div>
    {:else if lifeRange}
      <p class="tab-intro">Who else was alive under the same sky in {formatYear(dossier.focalYear)}, and how old they were.</p>
      <div class="lives">
        {#each lifeRange.rows as row (row.p.id)}
          <div class="life">
            <span class="age">{row.age >= 0 ? row.age : "–"}</span>
            <div class="life-main">
              <div class="life-head">
                {#if row.p.entitySlug}
                  {@const slug = row.p.entitySlug}
                  <a href={`/entity/${slug}`} class="life-name" onclick={(ev) => peek(ev, slug)}>{row.p.name}</a>
                {:else}
                  <span class="life-name">{row.p.name}</span>
                {/if}
                <span class="life-place">{row.p.place}</span>
              </div>
              <div class="life-bar">
                <span class="span" style:left={`${row.l}%`} style:width={`${row.w}%`}></span>
                <span class="focal" style:left={`${lifeRange.focal}%`}></span>
              </div>
            </div>
          </div>
        {/each}
      </div>
      <div class="life-axis">
        <span>{formatYear(lifeRange.start)}</span><span>{formatYear(dossier.focalYear)}</span><span>{formatYear(lifeRange.end)}</span>
      </div>
    {/if}

    <div class="ending">
      <a href={`/dossier/${dossier.slug}`} class="gz-action primary">
        <span class="gz-medal"><Icon name="arrow" size={18} /></span>Read the full dossier
      </a>
      {#if nextThread}
        {@const next = nextThread}
        <a
          href={`/dossier/${next.slug}`}
          class="next-thread"
          style:--next={REGION_TONE[next.region].deep}
          onclick={(ev) => {
            if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
            ev.preventDefault();
            onSelectDossier(next.slug, next.focalYear);
          }}
        >
          <span class="gz-label">Next thread</span>
          <span class="next-title">{next.title}</span>
          <span class="next-era">{next.eraLabel}</span>
        </a>
      {/if}
    </div>
  </div>
</article>

<style>
  .studio {
    position: relative;
    --soft: color-mix(in srgb, var(--wash) 48%, var(--paper));
  }
  .head-actions {
    position: absolute;
    top: 18px;
    right: 22px;
    z-index: 3;
    display: flex;
    gap: 6px;
  }
  .head-actions .gz-medal {
    background: rgba(255, 255, 255, 0.92);
  }
  .head {
    padding: 28px 36px 22px;
    background: linear-gradient(180deg, var(--soft) 0%, var(--soft) 70%, var(--paper) 100%);
  }
  .plate {
    margin: 30px 0 22px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .plate img {
    display: block;
    max-width: 70%;
    max-height: 168px;
    object-fit: contain;
    border: 6px solid #ffffff;
    box-shadow:
      0 0 0 1px rgba(22, 29, 51, 0.08),
      0 12px 28px rgba(22, 29, 51, 0.14);
  }
  .plate figcaption {
    margin-top: 10px;
    max-width: 90%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-align: center;
    font-family: var(--serif);
    font-style: italic;
    font-size: 13.5px;
    color: var(--ink-2);
  }
  .plate figcaption span {
    color: var(--muted);
  }
  .kicker {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 12px;
    margin: 0;
    padding-right: 92px;
  }
  .head.with-plate .kicker {
    padding-right: 0;
  }
  .kind {
    font-family: var(--serif);
    font-size: 11.5px;
    font-weight: 500;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--deep);
  }
  .era {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14.5px;
    color: var(--ink-2);
  }
  h1 {
    margin: 10px 0 8px;
    font-size: 31px;
    font-weight: 440;
    line-height: 1.12;
    letter-spacing: -0.02em;
  }
  .subtitle {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    line-height: 1.5;
    color: var(--reading);
  }
  .tabs {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    gap: 26px;
    padding: 14px 36px 0;
    background: var(--paper);
    border-bottom: 1px solid var(--line);
  }
  .tabs button {
    padding: 0 0 12px;
    margin-bottom: -1px;
    border: 0;
    border-bottom: 1.5px solid transparent;
    background: none;
    color: var(--muted);
    font-family: var(--serif);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .tabs button[aria-selected="true"] {
    color: var(--ink);
    border-bottom-color: var(--deep);
  }
  .body {
    padding: 26px 36px 44px;
  }
  .provenance {
    margin: 0 0 26px;
  }
  .lede {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-size: 23px;
    line-height: 1.38;
  }
  .reading {
    margin: 0 0 30px;
    font-family: var(--serif);
    font-size: 16.5px;
    line-height: 1.75;
    color: var(--reading);
  }
  .reading::first-letter {
    float: left;
    margin: 0.06em 0.1em 0 0;
    font-size: 3.7em;
    line-height: 0.82;
    font-weight: 500;
    color: var(--deep);
  }
  .body h2 {
    margin: 0 0 14px;
  }
  .watch {
    margin: 0 0 34px;
  }
  .letter {
    margin: 0 -36px 6px;
    padding: 26px 36px 22px;
    background: var(--soft);
  }
  .letter-title {
    margin: 6px 0 14px;
    font-family: var(--serif);
    font-size: 15px;
    color: var(--ink-2);
  }
  .letter blockquote {
    margin: 0;
    font-family: var(--serif);
    font-size: 19px;
    line-height: 1.55;
  }
  .letter blockquote::before {
    content: "“";
    display: block;
    height: 0.6em;
    font-size: 3.4em;
    line-height: 1;
    color: var(--deep);
  }
  .dateline {
    margin-top: 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    color: var(--ink-2);
  }
  .letter figcaption {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 14px;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid rgba(22, 29, 51, 0.1);
  }
  .parties {
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .trace .gz-medal {
    --medal-size: 32px;
    background: transparent;
    border-color: rgba(22, 29, 51, 0.22);
  }
  .tab-intro {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15.5px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .conns {
    display: grid;
  }
  .conn {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    gap: 14px;
    align-items: center;
    padding: 14px 0;
    border: 0;
    border-top: 1px solid var(--line);
    background: transparent;
    text-align: left;
  }
  .conn-medal {
    --medal-size: 36px;
    color: var(--medal-fill);
    border-color: color-mix(in srgb, var(--medal-fill) 45%, transparent);
  }
  .conn:hover .conn-label {
    color: var(--lapis);
  }
  .conn-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .conn-label {
    font-family: var(--serif);
    font-size: 16.5px;
    font-weight: 500;
    line-height: 1.35;
  }
  .conn-route {
    margin-top: 2px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    color: var(--ink-2);
  }
  .conn-date {
    font-size: 12.5px;
    color: var(--muted);
    white-space: nowrap;
  }
  .lives {
    display: grid;
    gap: 16px;
  }
  .life {
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    gap: 12px;
    align-items: center;
  }
  .age {
    font-family: var(--serif);
    font-size: 32px;
    line-height: 1;
    font-variant-numeric: oldstyle-nums;
    color: var(--deep);
  }
  .life-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .life-name {
    font-family: var(--serif);
    font-size: 16px;
    font-weight: 500;
    color: var(--ink);
  }
  a.life-name:hover {
    color: var(--lapis);
  }
  .life-place {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    color: var(--muted);
  }
  .life-bar {
    position: relative;
    height: 1px;
    margin-top: 10px;
    background: var(--line-strong);
  }
  .life-bar .span {
    position: absolute;
    top: -1px;
    height: 3px;
    border-radius: 2px;
    background: color-mix(in srgb, var(--deep) 55%, var(--paper));
  }
  .life-bar .focal {
    position: absolute;
    top: -5px;
    width: 1px;
    height: 11px;
    background: var(--lapis);
  }
  .life-axis {
    display: flex;
    justify-content: space-between;
    margin: 10px 0 0 64px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 12.5px;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .ending {
    margin-top: 36px;
    padding-top: 22px;
    border-top: 1px solid var(--line);
    display: grid;
    gap: 22px;
  }
  .next-thread {
    display: flex;
    flex-direction: column;
    gap: 4px;
    color: var(--ink);
  }
  .next-thread .gz-label {
    color: var(--next);
  }
  .next-title {
    font-family: var(--serif);
    font-size: 18px;
    font-weight: 500;
    line-height: 1.3;
  }
  .next-thread:hover .next-title {
    color: var(--lapis);
  }
  .next-era {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    .head-actions {
      top: 4px;
      right: 14px;
    }
    .head {
      padding: 6px 20px 16px;
    }
    .plate {
      display: none;
    }
    h1 {
      font-size: 25px;
    }
    .subtitle {
      font-size: 15.5px;
    }
    .tabs {
      padding: 10px 20px 0;
    }
    .body {
      padding: 20px 20px 28px;
    }
    .letter {
      margin: 0 -20px 6px;
      padding: 22px 20px 18px;
    }
    .lede {
      font-size: 20px;
    }
  }
</style>
