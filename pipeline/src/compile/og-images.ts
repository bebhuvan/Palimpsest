import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import {
  ApiManifestSchema,
  type Coords,
  DossierSchema,
  EntitySummariesSchema,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  LandOutlineSchema,
  OriginTrailsSchema,
  PolitiesIndexSchema,
  ShortHistoriesIndexSchema,
  SLIDER_MAX,
  type WorldRegion,
  type Year,
  yearToWarpedSlider,
} from "@palimpsest/schema";
import satori, { type Font } from "satori";
import sharp from "sharp";

/**
 * Social and answer-engine preview cards, one per page, drawn at build time in the site's
 * printed-atlas manner: paper, ink, one vermilion accent, a small engraved globe turned to the
 * place, and a rule placing the period in all of history. No photographs, so nothing is fetched.
 */

const W = 1200;
const H = 630;
const MARGIN = 72;

// Light-mode tokens from apps/web/src/app.css and REGION_TONE in apps/web/src/lib/glaze.ts;
// the pipeline may not import the web app, so the few values a card needs are restated here.
const PAPER = "#ffffff";
const INK = "#10131a";
const INK_2 = "#3c4253";
const MUTED = "#6c7385";
const LINE = "#e7e9ed";
const LINE_STRONG = "#c9ced7";
const RUBRIC = "#cf3f28";
const REGION: Record<WorldRegion, { wash: string; deep: string }> = {
  europe: { wash: "#DCE4F5", deep: "#2E4A9E" },
  americas: { wash: "#F4EAB0", deep: "#665600" },
  "south-asia": { wash: "#F9DCD3", deep: "#953A22" },
  "central-asia-steppe": { wash: "#E5E0F5", deep: "#56459A" },
  "east-asia": { wash: "#F4E0E6", deep: "#8E3554" },
  "southeast-asia-oceania": { wash: "#DAEBF3", deep: "#1F5F7E" },
  "west-asia-north-africa": { wash: "#D3EBEA", deep: "#1C605B" },
  africa: { wash: "#E1ECD6", deep: "#3E6A26" },
};
const NEUTRAL_TONE = { wash: "#EEF0F3", deep: INK_2 };

interface OgCard {
  /** Written to `og/{path}.png` under the web static folder. */
  path: string;
  kicker: string;
  title: string;
  dek: string;
  span?: readonly [Year, Year] | undefined;
  /** How the period is written under the rule; defaults to the span. */
  when?: string | undefined;
  /** Where the globe turns to; omitted cards show the whole-world plate. */
  coords?: Coords | undefined;
  /** A journey drawn as joined vermilion legs, as on an origin trail. */
  route?: readonly Coords[] | undefined;
  region?: WorldRegion | undefined;
}

// ---------------------------------------------------------------- deciding: text and geometry

// What Newsreader and Figtree can draw: Latin with its extensions, combining accents, punctuation.
const DRAWABLE_RANGES: readonly (readonly [number, number])[] = [
  [0x20, 0x24f],
  [0x2bb, 0x2bc],
  [0x300, 0x36f],
  [0x1e00, 0x1eff],
  [0x2000, 0x206f],
  [0x20ac, 0x20ac],
  [0x2122, 0x2122],
  [0x2190, 0x2193],
  [0x2212, 0x2212],
];
const canDraw = (ch: string) => {
  const cp = ch.codePointAt(0) ?? 0;
  return DRAWABLE_RANGES.some(([lo, hi]) => cp >= lo && cp <= hi);
};
const allDrawable = (text: string) => [...text].every(canDraw);

/**
 * Cards are set only in the site's Latin faces, so a gloss in another script, such as
 * "Khao Sam Kaeo (เขาสามแก้ว)", loses its parenthesis rather than printing blank boxes.
 * The page itself keeps the original.
 * @internal exported for tests
 */
export function drawable(text: string): string {
  return text
    .replaceAll("\u02bf", "\u02bb")
    .replaceAll("\u02be", "\u02bc")
    .replace(/\s*\(([^()]*)\)/g, (whole, inner: string) => (allDrawable(inner) ? whole : ""))
    .replace(/\s/g, " ")
    .replace(/./gsu, (ch) => (canDraw(ch) ? ch : ""))
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Keep a summary to what fits three lines: whole sentences where possible, else whole words.
 * @internal exported for tests
 */
export function fitDek(text: string, max = 165): string {
  const clean = drawable(text);
  if (clean.length <= max) return clean;
  const head = clean.slice(0, max);
  const sentenceEnd = Math.max(
    head.lastIndexOf(". "),
    head.lastIndexOf("? "),
    head.lastIndexOf("! "),
  );
  if (sentenceEnd >= max * 0.55) return head.slice(0, sentenceEnd + 1);
  const wordEnd = head.lastIndexOf(" ");
  return `${head.slice(0, wordEnd > 0 ? wordEnd : max).replace(/[,;:–—-]+$/, "")}…`;
}

function titleSize(title: string): number {
  if (title.length <= 24) return 78;
  if (title.length <= 44) return 64;
  if (title.length <= 64) return 54;
  return 46;
}

const RAD = Math.PI / 180;
type Vec = [number, number, number];

function toVec([lon, lat]: Coords): Vec {
  return [
    Math.cos(lat * RAD) * Math.cos(lon * RAD),
    Math.cos(lat * RAD) * Math.sin(lon * RAD),
    Math.sin(lat * RAD),
  ];
}

function toCoords([x, y, z]: Vec): Coords {
  return [Math.atan2(y, x) / RAD, Math.asin(Math.max(-1, Math.min(1, z))) / RAD];
}

/** Turn the globe to the spherical mean of a journey when that keeps every stop in view. */
function viewFor(points: readonly Coords[]): Coords {
  const sum = points
    .map(toVec)
    .reduce<Vec>((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]);
  const n = Math.hypot(...sum);
  const first = points[0] ?? [20, 20];
  if (n < 1e-6) return first;
  return toCoords([sum[0] / n, sum[1] / n, sum[2] / n]);
}

/** Points along the great circle between two places, so a long leg bows as it would on a globe. */
function greatCircle(a: Coords, b: Coords, steps = 24): Coords[] {
  const va = toVec(a);
  const vb = toVec(b);
  const dot = Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-6) return [a, b];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const k1 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const k2 = Math.sin(t * omega) / Math.sin(omega);
    return toCoords([k1 * va[0] + k2 * vb[0], k1 * va[1] + k2 * vb[1], k1 * va[2] + k2 * vb[2]]);
  });
}

function globeSvg(card: OgCard, land: readonly (readonly Coords[])[]): string {
  const cx = 958;
  const cy = 262;
  const r = 178;
  const tone = card.region ? REGION[card.region] : NEUTRAL_TONE;
  const view =
    card.route && card.route.length > 1 ? viewFor(card.route) : (card.coords ?? [30, 22]);
  // Orthographic projection as a change of basis: the view direction, local east and local north.
  const centre = toVec(view);
  const east: Vec = [-Math.sin(view[0] * RAD), Math.cos(view[0] * RAD), 0];
  const north: Vec = [
    -Math.sin(view[1] * RAD) * Math.cos(view[0] * RAD),
    -Math.sin(view[1] * RAD) * Math.sin(view[0] * RAD),
    Math.cos(view[1] * RAD),
  ];
  const dot = (u: Vec, v: Vec) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const orth = (pt: Coords) => {
    const v = toVec(pt);
    return { x: dot(v, east), y: dot(v, north), visible: dot(v, centre) >= 0 };
  };
  const xy = (x: number, y: number) => `${(cx + x * r).toFixed(1)} ${(cy - y * r).toFixed(1)}`;
  // Far-side points are pinned to the limb so a coastline that turns away closes along the edge.
  const clamped = (pt: Coords) => {
    const o = orth(pt);
    const n = o.visible ? 1 : Math.hypot(o.x, o.y) || 1;
    return xy(o.x / n, o.y / n);
  };
  const open = (pts: readonly Coords[]) => {
    let d = "";
    let pen = false;
    for (const pt of pts) {
      const o = orth(pt);
      if (!o.visible) {
        pen = false;
        continue;
      }
      d += `${pen ? "L" : "M"}${xy(o.x, o.y)}`;
      pen = true;
    }
    return d;
  };
  const landPath = land
    .filter((ring) => ring.some((pt) => orth(pt).visible))
    .map((ring) => `M${ring.map(clamped).join("L")}Z`)
    .join("");
  const graticule = [
    ...Array.from({ length: 12 }, (_, i) =>
      open(Array.from({ length: 37 }, (_, j) => [i * 30 - 180, j * 5 - 90] as Coords)),
    ),
    ...[-60, -30, 0, 30, 60].map((lat) =>
      open(Array.from({ length: 73 }, (_, j) => [j * 5 - 180, lat] as Coords)),
    ),
  ].join("");
  const marks: string[] = [];
  if (card.route && card.route.length > 1) {
    const legs = card.route.slice(1).map((to, i) => open(greatCircle(card.route?.[i] ?? to, to)));
    marks.push(
      `<path d="${legs.join("")}" fill="none" stroke="${RUBRIC}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
    for (const stop of card.route) {
      const o = orth(stop);
      if (o.visible) {
        const [x, y] = xy(o.x, o.y).split(" ");
        marks.push(
          `<circle cx="${x}" cy="${y}" r="5" fill="${PAPER}" stroke="${RUBRIC}" stroke-width="2.2"/>`,
        );
      }
    }
  } else if (card.coords) {
    const o = orth(card.coords);
    if (o.visible) {
      const [x, y] = xy(o.x, o.y).split(" ").map(Number) as [number, number];
      const s = 9;
      marks.push(
        `<path d="M${x} ${y - s - 4}L${x + s + 4} ${y}L${x} ${y + s + 4}L${x - s - 4} ${y}Z" fill="${PAPER}"/>`,
        `<path d="M${x} ${y - s}L${x + s} ${y}L${x} ${y + s}L${x - s} ${y}Z" fill="${RUBRIC}"/>`,
      );
    }
  }
  return [
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${PAPER}"/>`,
    `<path d="${graticule}" fill="none" stroke="${LINE}" stroke-width="1"/>`,
    `<path d="${landPath}" fill="${tone.wash}" stroke="${tone.deep}" stroke-width="0.8" stroke-opacity="0.4" stroke-linejoin="round"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK_2}" stroke-width="1.4"/>`,
    ...marks,
  ].join("");
}

/** A level rule for all of recorded history with the page's period struck in vermilion. */
function historyRuleSvg(span: readonly [Year, Year] | undefined): string {
  const x0 = 470;
  const x1 = W - MARGIN;
  const y = 572;
  const parts = [`<path d="M${x0} ${y}H${x1}" stroke="${LINE_STRONG}" stroke-width="1"/>`];
  for (const x of [x0, x1])
    parts.push(`<path d="M${x} ${y - 5}V${y + 5}" stroke="${LINE_STRONG}" stroke-width="1"/>`);
  if (span) {
    const at = (year: Year) => x0 + (yearToWarpedSlider(year) / SLIDER_MAX) * (x1 - x0);
    const a = at(span[0]);
    const b = Math.max(at(span[1]), a + 6);
    parts.push(
      `<path d="M${a.toFixed(1)} ${y}H${b.toFixed(1)}" stroke="${RUBRIC}" stroke-width="5"/>`,
    );
  }
  return parts.join("");
}

function markSvg(): string {
  // PalimpsestMark.svelte at 40px: the bowl is the world, the stem the timeline's needle.
  const s = 40 / 32;
  const x = MARGIN;
  const y = 44;
  const t = (px: number, py: number) => `${(x + px * s).toFixed(1)} ${(y + py * s).toFixed(1)}`;
  return [
    `<circle cx="${x + 17.5 * s}" cy="${y + 12 * s}" r="${8.5 * s}" fill="none" stroke="${INK}" stroke-width="1.6"/>`,
    `<ellipse cx="${x + 17.5 * s}" cy="${y + 12 * s}" rx="${3.6 * s}" ry="${8.5 * s}" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="1"/>`,
    `<path d="M${t(9, 12)}L${t(26, 12)}" stroke="${INK}" stroke-opacity="0.45" stroke-width="1"/>`,
    `<path d="M${t(9, 2.5)}L${t(9, 29.5)}" stroke="${RUBRIC}" stroke-width="2.4" stroke-linecap="round"/>`,
  ].join("");
}

type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

function layout(card: OgCard): Node {
  const textWidth = 690;
  return el(
    "div",
    {
      width: W,
      height: H,
      display: "flex",
      position: "relative",
      background: PAPER,
      fontFamily: "Newsreader",
    },
    [
      el(
        "div",
        {
          position: "absolute",
          left: MARGIN + 54,
          top: 46,
          fontSize: 32,
          color: INK,
          letterSpacing: "-0.01em",
        },
        "Palimpsest",
      ),
      el(
        "div",
        {
          position: "absolute",
          left: MARGIN,
          top: 150,
          width: textWidth,
          display: "flex",
          flexDirection: "column",
        },
        [
          el(
            "div",
            {
              fontFamily: "Figtree, Figtree Ext",
              fontWeight: 600,
              fontSize: 17,
              letterSpacing: "0.16em",
              color: RUBRIC,
              textTransform: "uppercase",
            },
            card.kicker,
          ),
          el(
            "div",
            {
              marginTop: 18,
              fontSize: titleSize(card.title),
              lineHeight: 1.04,
              color: INK,
              letterSpacing: "-0.015em",
            },
            card.title,
          ),
          el(
            "div",
            { marginTop: 22, fontSize: 27, lineHeight: 1.32, fontStyle: "italic", color: INK_2 },
            fitDek(card.dek),
          ),
        ],
      ),
      el("div", {
        position: "absolute",
        left: MARGIN,
        right: MARGIN,
        top: 530,
        height: 1,
        background: INK,
      }),
      el(
        "div",
        {
          position: "absolute",
          left: MARGIN,
          top: 552,
          fontSize: 28,
          color: INK,
          fontVariantNumeric: "oldstyle-nums",
        },
        card.when ?? (card.span ? formatYearSpan(card.span[0], card.span[1]) : "3400 BCE to today"),
      ),
      el(
        "div",
        {
          position: "absolute",
          left: 470,
          top: 584,
          fontFamily: "Figtree, Figtree Ext",
          fontWeight: 500,
          fontSize: 13,
          color: MUTED,
          letterSpacing: "0.06em",
        },
        "3400 BCE",
      ),
      el(
        "div",
        {
          position: "absolute",
          right: MARGIN,
          top: 584,
          fontFamily: "Figtree, Figtree Ext",
          fontWeight: 500,
          fontSize: 13,
          color: MUTED,
          letterSpacing: "0.06em",
        },
        "TODAY",
      ),
      el(
        "div",
        {
          position: "absolute",
          right: MARGIN,
          top: 48,
          fontFamily: "Figtree, Figtree Ext",
          fontWeight: 600,
          fontSize: 15,
          color: INK_2,
          letterSpacing: "0.14em",
        },
        "PALIMPSEST.WORLD",
      ),
    ],
  );
}

// ---------------------------------------------------------------- doing: fonts, files, rendering

/** @internal exported for tests */
export function loadOgFonts(): Font[] {
  const require = createRequire(import.meta.url);
  const news = join(dirname(require.resolve("@fontsource/newsreader/package.json")), "files");
  const fig = join(dirname(require.resolve("@fontsource/figtree/package.json")), "files");
  const font = (
    file: string,
    name: string,
    weight: 400 | 500 | 600,
    style: "normal" | "italic",
  ): Font => ({
    name,
    data: readFileSync(join(file)),
    weight,
    style,
  });
  // Satori picks one face per family name, so the accented subset is its own family and the
  // styles below name both (Kumārajīva, Aśmaka).
  return [
    ["latin", ""],
    ["latin-ext", " Ext"],
  ].flatMap(([subset, suffix]) => [
    font(join(news, `newsreader-${subset}-400-normal.woff`), `Newsreader${suffix}`, 400, "normal"),
    font(join(news, `newsreader-${subset}-400-italic.woff`), `Newsreader${suffix}`, 400, "italic"),
    font(join(fig, `figtree-${subset}-500-normal.woff`), `Figtree${suffix}`, 500, "normal"),
    font(join(fig, `figtree-${subset}-600-normal.woff`), `Figtree${suffix}`, 600, "normal"),
  ]);
}

/** @internal exported for tests */
export async function renderOgCard(
  card: OgCard,
  fonts: Font[],
  land: readonly (readonly Coords[])[],
): Promise<Buffer> {
  const text = await satori(layout(card) as Parameters<typeof satori>[0], {
    width: W,
    height: H,
    fonts,
  });
  const svg = text.replace(
    /<\/svg>\s*$/,
    `${globeSvg(card, land)}${historyRuleSvg(card.span)}${markSvg()}</svg>`,
  );
  return sharp(Buffer.from(svg)).png({ palette: true, colours: 96, effort: 7 }).toBuffer();
}

const KIND_LABEL = {
  person: "Person",
  event: "Event",
  work: "Work",
  artifact: "Object",
  place: "Place",
  polity: "Realm",
} as const;

/** Every page with its own address gets a card; the card path mirrors the page path. */
function collectCards(apiDir: string): OgCard[] {
  const read = (file: string): unknown => JSON.parse(readFileSync(join(apiDir, file), "utf8"));
  const manifest = ApiManifestSchema.parse(read("manifest.json"));
  const s = manifest.stats;
  const allHistory: [Year, Year] = [HISTORY_START as Year, HISTORY_END as Year];
  const cards: OgCard[] = [
    {
      path: "site",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "An atlas of when",
      title: "Connected world history on a globe",
      dek: `${s.politiesCount.toLocaleString("en")} realms, ${s.citiesCount.toLocaleString("en")} cities and ${s.languagesCount.toLocaleString("en")} languages across 5,400 years, told from many sides at once, with every claim cited.`,
    },
    {
      path: "explore",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "Explore",
      title: "Search the atlas",
      dek: `${s.dossiersCount} dossiers, ${s.trailsCount} origin trails, ${s.entitiesCount.toLocaleString("en")} people, events and works, and every realm.`,
    },
    {
      path: "polity",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "Realms",
      title: "Every realm, from its rise to its fall",
      dek: "Kingdoms, empires, republics and confederacies, each with its rulers, its wars and its turning points.",
    },
    {
      path: "stories",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "Short histories",
      title: "Stories behind the map",
      dek: "Two-to-four-minute readings on the people, plants, instruments, laws and accidents that braided the world together.",
    },
    {
      path: "culture",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "Cultural almanac",
      title: "What the world was making",
      dek: "Literature, poetry, art, architecture, music and science, year by year across world history.",
    },
    {
      path: "about",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "About",
      title: "Why Palimpsest exists",
      dek: "A globe of connected world history where no single nation is the protagonist and every claim carries its source.",
    },
    {
      path: "ai",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "Method",
      title: "How AI is used here",
      dek: "What the models draft, what they never touch, and how their work is checked against the sources.",
    },
    {
      path: "credits",
      span: allHistory,
      when: "3400 BCE to today",
      kicker: "Credits",
      title: "Built on open knowledge",
      dek: "The open datasets, encyclopedias, museums, archives and tools Palimpsest stands on, with their licences.",
    },
  ];
  for (const slug of manifest.dossierSlugs) {
    const d = DossierSchema.parse(read(`dossiers/${slug}.json`));
    cards.push({
      path: `dossier/${slug}`,
      kicker: "Dossier",
      title: d.title,
      dek: d.subtitle,
      span: d.yearSpan,
      coords: d.coords,
      region: d.region,
    });
  }
  for (const t of OriginTrailsSchema.parse(read("trails.json"))) {
    cards.push({
      path: `trail/${t.slug}`,
      kicker: "Origin trail",
      title: t.title,
      dek: t.hook,
      span: t.yearSpan,
      route: t.stops.map((stop) => stop.coords),
    });
  }
  for (const story of ShortHistoriesIndexSchema.parse(read("stories-index.json")).stories) {
    cards.push({
      path: `story/${story.slug}`,
      kicker: "Short history",
      title: story.title,
      dek: story.dek,
      span: [story.year, story.year],
      coords: story.coords,
      region: story.region,
    });
  }
  for (const p of PolitiesIndexSchema.parse(read("polities-index.json"))) {
    if (!p.slug) continue;
    cards.push({
      path: `polity/${p.slug}`,
      kicker: "Realm",
      title: p.name,
      dek: p.summary ?? `${p.name} on the Palimpsest globe.`,
      span: [p.from, p.to],
      coords: p.coords,
      region: p.region,
    });
  }
  for (const e of EntitySummariesSchema.parse(read("entities-index.json"))) {
    cards.push({
      path: `entity/${e.slug}`,
      kicker: KIND_LABEL[e.kind],
      title: e.name,
      dek: e.shortBlurb,
      span: [e.focalYear, e.focalYear],
      when: e.dateLabel,
      coords: e.coords,
      region: e.region,
    });
  }
  return cards;
}

/** Render every card into `{webStatic}/og/`, a few at a time so the rasteriser's threads stay busy. */
export async function buildOgImages(
  webStatic: string,
  opts: { concurrency?: number; only?: (path: string) => boolean } = {},
): Promise<number> {
  const apiDir = join(webStatic, "api/v1");
  const cards = collectCards(apiDir).filter((c) => opts.only?.(c.path) ?? true);
  const concurrency = opts.concurrency ?? 6;
  // Built from an optional raw file (README "Map land and terrain"); without it globes draw no land.
  const landPath = join(apiDir, "land.json");
  const land = existsSync(landPath)
    ? LandOutlineSchema.parse(JSON.parse(readFileSync(landPath, "utf8"))).rings
    : [];
  const fonts = loadOgFonts();
  let next = 0;
  const worker = async () => {
    while (next < cards.length) {
      const card = cards[next++];
      if (!card) break;
      const out = join(webStatic, "og", `${card.path}.png`);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, await renderOgCard(card, fonts, land));
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return cards.length;
}
