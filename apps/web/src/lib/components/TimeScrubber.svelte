<script lang="ts">
import {
  eraTileIdForYear,
  formatYear,
  type MapLens,
  SLIDER_MAX,
  type StoryBeacon,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@atlas/schema";
import Icon from "./Icon.svelte";

interface Props {
  year: Year;
  lens: MapLens;
  beacons: StoryBeacon[];
  activeSlug: string | null;
  onInputYear: (year: Year) => void;
  onCommitYear: (year: Year) => void;
  onSelectBeacon: (beacon: StoryBeacon) => void;
}

const { year, lens, beacons, activeSlug, onInputYear, onCommitYear, onSelectBeacon }: Props = $props();

/*
 * A vernier, as on a measuring instrument: the whole of history on one quiet line above, and
 * beneath it a magnified stretch of years that slides under a fixed vermilion needle and names
 * the stories near the reader. The magnified span widens in deep time, where stories are sparse.
 */
const ERAS = [
  { id: "ancient", label: "Ancient world", from: -3400, to: 499 },
  { id: "medieval", label: "Medieval", from: 500, to: 1499 },
  { id: "early-modern", label: "Early modern", from: 1500, to: 1799 },
  { id: "modern", label: "Modern", from: 1800, to: 2024 },
] as const;

const MIN_YEAR = -3400;
const MAX_YEAR = 2024;
const H = 152;
const OVER_Y = 30;
const FINE_Y = 116;
const LABEL_ROWS = [97, 76] as const;

const frac = (y: number) => yearToWarpedSlider(y as Year) / SLIDER_MAX;
const fmt = (y: number) => (y < 0 ? `${-y} BCE` : y === 0 ? "1 CE" : String(y));

let width = $state(800);
let playing = $state(false);
let dragging = $state<null | "fine" | "over">(null);
let hoverSlug = $state<string | null>(null);
let dragFrom = { x: 0, year: 0 };

const currentEra = $derived(eraTileIdForYear(year));
const sliderPos = $derived(yearToWarpedSlider(year));

/** Years shown on the magnified scale, and the tick rhythm that keeps it legible. */
const fine = $derived.by(() => {
  const span = year < -1000 ? 1200 : year < 500 ? 600 : year < 1450 ? 300 : year < 1800 ? 160 : 90;
  const minor = span >= 1200 ? 50 : span >= 600 ? 25 : span >= 300 ? 10 : span >= 160 ? 5 : 2;
  const major = span >= 1200 ? 200 : span >= 600 ? 100 : span >= 300 ? 50 : span >= 160 ? 25 : 10;
  return { span, minor, major, lo: year - span / 2, hi: year + span / 2 };
});
const fx = (y: number) => ((y - fine.lo) / fine.span) * width;

/** Era names only where they fit; the current era is always named and its neighbours give way. */
const eraLabels = $derived.by(() => {
  const all = ERAS.map((e) => {
    const lo = frac(e.from) * width;
    const hi = frac(e.to) * width;
    return { ...e, x: (lo + hi) / 2, edge: lo, half: e.label.length * 4.4 + 8 };
  });
  const current = all.find((e) => e.id === currentEra);
  return all.map((e) => {
    const clashesCurrent = current && e !== current && Math.abs(e.x - current.x) < e.half + current.half;
    const fits = all.every((o) => o === e || Math.abs(o.x - e.x) >= o.half + e.half);
    return { ...e, show: e === current || (fits && !clashesCurrent) };
  });
});

const overview = $derived({
  eras: eraLabels,
  ticks: [-3000, -2000, -1000, 1, 500, 1000, 1250, 1500, 1750, 2000].map((y) => frac(y) * width),
  windowLo: frac(Math.max(MIN_YEAR, fine.lo)) * width,
  windowHi: frac(Math.min(MAX_YEAR, fine.hi)) * width,
  here: frac(year) * width,
  dots: beacons.filter((b) => b.lenses.includes(lens)).map((b) => ({ id: b.id, x: frac(b.year) * width, on: true })),
});

/** The engraved fan: two curves opening from the window above to the ends of the magnified scale. */
const fan = $derived.by(() => {
  const { windowLo: a, windowHi: b } = overview;
  const top = OVER_Y + 7;
  const bottom = FINE_Y - 34;
  const mid = (top + bottom) / 2;
  const left = `M${a} ${top}C${a} ${mid} 0 ${mid} 0 ${bottom}`;
  const right = `M${b} ${top}C${b} ${mid} ${width} ${mid} ${width} ${bottom}`;
  return { left, right };
});

const ticks = $derived.by(() => {
  const out: { x: number; y: number; major: boolean }[] = [];
  for (let y = Math.ceil(fine.lo / fine.minor) * fine.minor; y <= fine.hi; y += fine.minor) {
    if (y < MIN_YEAR || y > MAX_YEAR) continue;
    out.push({ x: fx(y), y, major: y % fine.major === 0 });
  }
  return out;
});

/** Stories on the magnified scale; the nearest few are named, staggered on two rows, never touching. */
const marks = $derived.by(() => {
  const inView = beacons
    .filter((b) => b.year >= fine.lo && b.year <= fine.hi)
    .map((b) => ({ b, x: fx(b.year), on: b.lenses.includes(lens), active: b.dossierSlug === activeSlug }));
  const placed: { b: StoryBeacon; x: number; row: number; w: number; left: boolean }[] = [];
  const maxChars = width < 520 ? 26 : 38;
  const maxLabels = width < 520 ? 3 : 5;
  const byNearness = [...inView].sort(
    (p, q) => Number(q.active) - Number(p.active) || Math.abs(p.x - width / 2) - Math.abs(q.x - width / 2),
  );
  for (const m of byNearness) {
    if (placed.length >= maxLabels) break;
    const w = Math.min(maxChars, m.b.title.length) * 7.4 + 16;
    const left = m.x > width - w && m.x - w >= 0;
    const start = left ? m.x - w : m.x;
    for (let row = 0; row < LABEL_ROWS.length; row += 1) {
      const clash = placed.some((p) => p.row === row && start < p.x + p.w && start + w > p.x);
      if (!clash) {
        placed.push({ b: m.b, x: start, row, w, left });
        break;
      }
    }
  }
  return { inView, labels: placed, maxChars };
});

function yearFromOverview(clientX: number, rect: DOMRect): Year {
  const f = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  return warpedSliderToYear(f * SLIDER_MAX);
}

function onPointerDown(ev: PointerEvent) {
  const target = ev.currentTarget as SVGSVGElement;
  const rect = target.getBoundingClientRect();
  const y = ev.clientY - rect.top;
  playing = false;
  target.setPointerCapture(ev.pointerId);
  if (y < (OVER_Y + FINE_Y) / 2 - 20) {
    dragging = "over";
    onInputYear(yearFromOverview(ev.clientX, rect));
  } else {
    dragging = "fine";
    dragFrom = { x: ev.clientX, year };
  }
}

function onPointerMove(ev: PointerEvent) {
  if (!dragging) return;
  const rect = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
  if (dragging === "over") {
    onInputYear(yearFromOverview(ev.clientX, rect));
    return;
  }
  const moved = ((dragFrom.x - ev.clientX) / rect.width) * fine.span;
  onInputYear(Math.round(Math.max(MIN_YEAR, Math.min(MAX_YEAR, dragFrom.year + moved))) as Year);
}

function onPointerUp() {
  if (!dragging) return;
  dragging = null;
  onCommitYear(year);
}

$effect(() => {
  if (!playing) return;
  const id = setInterval(() => {
    const nextPos = yearToWarpedSlider(year) + 9;
    if (nextPos >= SLIDER_MAX) {
      playing = false;
      onCommitYear(MAX_YEAR);
      return;
    }
    onInputYear(warpedSliderToYear(nextPos));
  }, 180);
  return () => clearInterval(id);
});

function togglePlay() {
  if (playing) {
    playing = false;
    onCommitYear(year);
  } else {
    if (year >= MAX_YEAR) onInputYear(MIN_YEAR);
    playing = true;
  }
}
</script>

<footer class="scrubber">
  <div class="readout">
    <div class="year">{Math.abs(year)}</div>
    <div class="era">{year < 0 ? "BCE" : "CE"}, {ERAS.find((e) => e.id === currentEra)?.label.toLowerCase()}</div>
    <button
      type="button"
      class="play"
      aria-pressed={playing}
      onclick={togglePlay}
      aria-label={playing ? "Pause timelapse" : "Play timelapse"}
    >
      <Icon name={playing ? "pause" : "play"} size={15} /><span>{playing ? "Pause" : "Play through time"}</span>
    </button>
  </div>

  <div class="instrument" bind:clientWidth={width}>
    <svg
      class:dragging
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="presentation"
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
    >
      <!-- The whole of history: a fine ruler, its eras, and a tick for each story on the lens -->
      {#each overview.eras as e (e.id)}
        {#if e.edge > 0}<line x1={e.edge} x2={e.edge} y1={OVER_Y - 7} y2={OVER_Y + 7} class="era-edge" />{/if}
        {#if e.show}
          <text x={e.x} y={OVER_Y - 13} text-anchor="middle" class="era-name" class:current={currentEra === e.id}>
            {e.label}
          </text>
        {/if}
      {/each}
      {#each overview.ticks as t (t)}
        <line x1={t} x2={t} y1={OVER_Y} y2={OVER_Y + 3} class="over-tick" />
      {/each}
      {#each overview.dots as d (d.id)}
        <line x1={d.x} x2={d.x} y1={OVER_Y - 5} y2={OVER_Y} class="over-story" />
      {/each}
      <line x1="0" x2={width} y1={OVER_Y} y2={OVER_Y} class="over-line" />

      <!-- Caliper jaws on the stretch being read, and the quiet fan that magnifies it -->
      <path d={fan.left} class="fan-line" />
      <path d={fan.right} class="fan-line" />
      <path
        d={`M${overview.windowLo} ${OVER_Y + 7}V${OVER_Y}H${overview.windowHi}V${OVER_Y + 7}`}
        class="window"
      />

      <!-- The magnified scale -->
      <line x1="0" x2={width} y1={FINE_Y} y2={FINE_Y} class="fine-line" />
      {#each ticks as t (t.y)}
        <line x1={t.x} x2={t.x} y1={FINE_Y} y2={FINE_Y + (t.major ? 8 : 4)} class="tick" class:major={t.major} />
        {#if t.major}<text x={t.x} y={FINE_Y + 24} text-anchor="middle" class="tick-label">{fmt(t.y)}</text>{/if}
      {/each}
      <!-- The needle stays put; the years slide beneath it -->
      <line x1={width / 2} x2={width / 2} y1={FINE_Y - 22} y2={FINE_Y + 10} class="needle" />
      <path d={`M${width / 2} ${FINE_Y - 30}l4.5 4.5-4.5 4.5-4.5-4.5z`} class="needle-head" />
      {#each marks.labels as l, li (l.b.id)}
        {@const mx = fx(l.b.year)}
        {@const ly = LABEL_ROWS[l.row] ?? LABEL_ROWS[0]}
        <line x1={mx} x2={mx} y1={ly + 5} y2={FINE_Y - 6} class="leader" />
        <text
          x={l.left ? mx - 6 : mx + 6}
          y={ly}
          text-anchor={l.left ? "end" : "start"}
          class="story-label"
          class:near={li === 0}
          class:hot={hoverSlug === l.b.dossierSlug || l.b.dossierSlug === activeSlug}
          role="link"
          tabindex="-1"
          onpointerdown={(e) => e.stopPropagation()}
          onclick={() => onSelectBeacon(l.b)}
          onkeydown={(e) => e.key === "Enter" && onSelectBeacon(l.b)}
          onpointerenter={() => (hoverSlug = l.b.dossierSlug)}
          onpointerleave={() => (hoverSlug = null)}
        >
          {l.b.title.length > marks.maxChars ? `${l.b.title.slice(0, marks.maxChars - 1).trimEnd()}…` : l.b.title}
        </text>
      {/each}
      {#each marks.inView as m (m.b.id)}
        <path
          d={`M${m.x} ${FINE_Y - 5}l5 5-5 5-5-5z`}
          class="mark"
          class:on={m.on}
          class:active={m.active}
          class:hot={hoverSlug === m.b.dossierSlug}
          role="presentation"
          onpointerdown={(e) => e.stopPropagation()}
          onclick={() => onSelectBeacon(m.b)}
          onpointerenter={() => (hoverSlug = m.b.dossierSlug)}
          onpointerleave={() => (hoverSlug = null)}
        >
          <title>{formatYear(m.b.year)}: {m.b.title}</title>
        </path>
      {/each}

    </svg>
    <input
      type="range"
      min={0}
      max={SLIDER_MAX}
      step={0.25}
      value={sliderPos}
      aria-label="Year"
      aria-valuetext={formatYear(year)}
      oninput={(e) => {
        playing = false;
        onInputYear(warpedSliderToYear(Number(e.currentTarget.value)));
      }}
      onchange={(e) => onCommitYear(warpedSliderToYear(Number(e.currentTarget.value)))}
    />
  </div>
</footer>

<style>
  .scrubber {
    flex: none;
    display: flex;
    align-items: center;
    gap: 36px;
    padding: 14px 36px 8px 32px;
    border-top: 1px solid var(--line-strong);
    background: var(--paper);
  }
  .readout {
    flex: none;
    align-self: stretch;
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 200px;
    padding-right: 28px;
    border-right: 1px solid var(--line);
  }
  .year {
    font-family: var(--serif);
    font-size: 56px;
    font-weight: 330;
    line-height: 1;
    letter-spacing: -0.035em;
    font-variant-numeric: lining-nums tabular-nums;
  }
  .era {
    margin-top: 6px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .play {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    margin-top: 12px;
    min-height: 26px;
    padding: 0;
    border: 0;
    background: none;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
  }
  .play :global(.icon) {
    color: var(--rubric);
  }
  .play:hover span {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .instrument {
    position: relative;
    flex: 1;
    min-width: 0;
  }
  svg {
    display: block;
    width: 100%;
    overflow: visible;
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  svg.dragging {
    cursor: grabbing;
  }
  .era-name {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    fill: var(--muted);
    transition: fill 200ms ease;
  }
  .era-name.current {
    fill: var(--ink);
  }
  .over-line {
    stroke: var(--ink);
    stroke-width: 0.9;
  }
  .era-edge {
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.5;
  }
  .over-tick {
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.45;
  }
  .over-story {
    stroke: var(--ink-2);
    stroke-width: 1;
    opacity: 0.55;
  }
  .window {
    fill: none;
    stroke: var(--rubric);
    stroke-width: 1.75;
  }
  .fan-line {
    fill: none;
    stroke: var(--ink);
    stroke-width: 0.6;
    opacity: 0.3;
  }
  .fine-line {
    stroke: var(--ink);
    stroke-width: 1;
  }
  .tick {
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.55;
  }
  .tick.major {
    stroke-width: 1;
    opacity: 1;
  }
  .tick-label {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    fill: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
  .leader {
    stroke: var(--ink);
    stroke-width: 0.6;
    opacity: 0.35;
  }
  .story-label {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    fill: var(--ink-2);
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 5px;
    stroke-linejoin: round;
    cursor: pointer;
    transition: fill 160ms ease;
  }
  .story-label.near {
    fill: var(--ink);
  }
  .story-label.hot {
    fill: var(--rubric);
  }
  .mark {
    fill: var(--paper);
    stroke: var(--ink);
    stroke-width: 1;
    cursor: pointer;
    transition: fill 160ms ease;
  }
  .mark.on {
    fill: var(--lens-routes);
    stroke: var(--paper);
  }
  .mark.active,
  .mark.hot {
    fill: var(--rubric);
    stroke: var(--paper);
  }
  .needle {
    stroke: var(--rubric);
    stroke-width: 1.5;
  }
  .needle-head {
    fill: var(--rubric);
  }
  input[type="range"] {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    width: 100%;
    height: 1px;
    margin: 0;
    opacity: 0;
    pointer-events: none;
  }
  .instrument:has(input:focus-visible) .window {
    stroke-width: 3;
  }
  @media (max-width: 860px) {
    .scrubber {
      flex-direction: column;
      align-items: stretch;
      gap: 4px;
      padding: 10px 16px 4px;
    }
    .readout {
      width: auto;
      flex-direction: row;
      align-items: baseline;
      gap: 12px;
      padding-right: 0;
      border-right: 0;
    }
    .year {
      font-size: 36px;
    font-weight: 330;
    }
    .era {
      margin-top: 0;
    }
    .play {
      margin: 0 0 0 auto;
    }
    .play span {
      display: none;
    }
    .era-name {
      display: none;
    }
  }
</style>
