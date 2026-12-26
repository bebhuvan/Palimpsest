import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import {
  ApiManifestSchema,
  type Coords,
  DossierSchema,
  EntitySummariesSchema,
  formatYear,
  formatYearSpan,
  OriginTrailsSchema,
  PolitiesIndexSchema,
  REGION_TEMPER,
  ShortHistoriesIndexSchema,
  TEMPER_SEA,
  type Temper,
  TRAIL_TEMPER,
  temperOf,
  type Year,
} from "@palimpsest/schema";
import satori, { type Font } from "satori";
import sharp from "sharp";
import { z } from "zod";

/**
 * Social and answer-engine preview cards, one per page, drawn at build time as the page itself
 * opens (BUILD_PLAN §13.10): one flat sea, white land turned to the place, and the page's name, or
 * a dossier's year, as large as it will go. No photographs, so nothing is fetched.
 */

const W = 1200;
const H = 630;
const MARGIN = 56;
const LAND = "#ffffff";
const NIGHT_LAND = "#2b3036";
const INK = "#121417";
const RUBRIC = "#e0482c";

interface OgCard {
  /** Written to `og/{path}.png` under the web static folder. */
  path: string;
  kicker: string;
  title: string;
  dek: string;
  /** The sea it opens on. */
  temper: Temper;
  /** A realm has no one point: its land is shown, not a place in it. */
  unmarked?: boolean | undefined;
  /** A dossier's year, set where the name would be. */
  year?: Year | undefined;
  /** The period, beside the kicker. */
  when?: string | undefined;
  /** Where the globe turns to; omitted cards show one whole face of it. */
  coords?: Coords | undefined;
  /** A journey drawn as joined legs in ink, as on an origin trail. */
  route?: readonly Coords[] | undefined;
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

/** The year already stands beside it, so "1348 CE: " before a title or " (1783 CE)" after it goes. */
const cardTitle = (title: string) =>
  title
    .replace(/^\d{1,4}(?:\s*[–-]\s*\d{1,4})?\s*(?:BCE|CE)?:\s+/, "")
    .replace(/\s*\((?:c\.\s*)?\d{1,4}(?:\s*(?:BCE|CE))?\)$/, "");

function titleSize(title: string): number {
  if (title.length <= 16) return 148;
  if (title.length <= 26) return 112;
  if (title.length <= 48) return 82;
  return 62;
}

const inkOf = (card: OgCard) => (card.temper === "night" ? "#ffffff" : INK);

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

/** One place is seen from close by; a journey, or no place at all, shows a whole face of the globe. */
function standpoint(card: OgCard): { cx: number; cy: number; r: number; view: Coords } {
  const at = { cx: 850, cy: 236 };
  if (card.route && card.route.length > 1) return { ...at, r: 330, view: viewFor(card.route) };
  if (card.coords) return { ...at, r: 640, view: card.coords };
  return { cx: 830, cy: 250, r: 420, view: [40, 24] };
}

/** Rings under about a degree across read as specks at this size, not as islands or lakes. */
function isSpeck(ring: readonly Coords[]): boolean {
  const lons = ring.map((c) => c[0]);
  const lats = ring.map((c) => c[1]);
  return Math.max(...lons) - Math.min(...lons) < 1.6 && Math.max(...lats) - Math.min(...lats) < 1.6;
}

function globeSvg(card: OgCard, land: readonly (readonly Coords[])[]): string {
  const { cx, cy, r, view } = standpoint(card);
  const ink = inkOf(card);
  const shore = card.temper === "night" ? NIGHT_LAND : LAND;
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
    .filter((ring) => !isSpeck(ring) && ring.some((pt) => orth(pt).visible))
    .map((ring) => `M${ring.map(clamped).join("L")}Z`)
    .join("");
  const marks: string[] = [];
  if (card.route && card.route.length > 1) {
    const legs = card.route.slice(1).map((to, i) => open(greatCircle(card.route?.[i] ?? to, to)));
    marks.push(
      `<path d="${legs.join("")}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
    for (const stop of card.route) {
      const o = orth(stop);
      if (o.visible) {
        const [x, y] = xy(o.x, o.y).split(" ");
        marks.push(
          `<circle cx="${x}" cy="${y}" r="7" fill="${LAND}" stroke="${ink}" stroke-width="2.4"/>`,
        );
      }
    }
  } else if (card.coords && !card.unmarked) {
    const o = orth(card.coords);
    if (o.visible) {
      const [x, y] = xy(o.x, o.y).split(" ");
      marks.push(
        `<circle cx="${x}" cy="${y}" r="11" fill="${RUBRIC}" stroke="${ink}" stroke-width="2.4"/>`,
      );
    }
  }
  return [`<path fill-rule="evenodd" d="${landPath}" fill="${shore}"/>`, ...marks].join("");
}

function markSvg(ink: string): string {
  // PalimpsestMark.svelte at 40px: the bowl is the world, the stem the timeline's needle.
  const s = 40 / 32;
  const x = MARGIN;
  const y = 40;
  const t = (px: number, py: number) => `${(x + px * s).toFixed(1)} ${(y + py * s).toFixed(1)}`;
  return [
    `<circle cx="${x + 17.5 * s}" cy="${y + 12 * s}" r="${8.5 * s}" fill="none" stroke="${ink}" stroke-width="1.6"/>`,
    `<ellipse cx="${x + 17.5 * s}" cy="${y + 12 * s}" rx="${3.6 * s}" ry="${8.5 * s}" fill="none" stroke="${ink}" stroke-opacity="0.45" stroke-width="1"/>`,
    `<path d="M${t(9, 12)}L${t(26, 12)}" stroke="${ink}" stroke-opacity="0.45" stroke-width="1"/>`,
    `<path d="M${t(9, 2.5)}L${t(9, 29.5)}" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`,
  ].join("");
}

type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

function layout(card: OgCard): Node {
  const ink = inkOf(card);
  const at = (style: Record<string, unknown>, text: string) =>
    el("div", { position: "absolute", color: ink, ...style }, text);
  const about = { fontFamily: "Figtree, Figtree Ext", fontWeight: 500, fontSize: 21 };
  const name = {
    fontWeight: 300,
    lineHeight: 0.98,
    letterSpacing: "-0.035em",
  };
  const words =
    card.year === undefined
      ? [
          el(
            "div",
            {
              position: "absolute",
              left: MARGIN,
              bottom: MARGIN - 10,
              width: 900,
              display: "flex",
              flexDirection: "column",
              color: ink,
            },
            [
              el("div", about, [card.kicker, card.when].filter((x) => x !== undefined).join(", ")),
              el(
                "div",
                { ...name, marginTop: 14, fontSize: titleSize(card.title) },
                drawable(card.title),
              ),
              el(
                "div",
                { marginTop: 20, width: 760, fontSize: 27, lineHeight: 1.28 },
                fitDek(card.dek, 120),
              ),
            ],
          ),
        ]
      : [
          at(
            {
              left: MARGIN - 14,
              bottom: 0,
              fontWeight: 200,
              fontSize: 330,
              lineHeight: 0.92,
              letterSpacing: "-0.06em",
            },
            String(Math.abs(card.year)),
          ),
          at(
            {
              ...name,
              right: MARGIN,
              bottom: MARGIN,
              width: 370,
              fontSize: card.title.length > 48 ? 34 : 42,
              lineHeight: 1.04,
              letterSpacing: "-0.02em",
              fontWeight: 400,
            },
            `${card.year < 0 ? "BCE. " : ""}${drawable(cardTitle(card.title))}`,
          ),
        ];
  return el(
    "div",
    {
      width: W,
      height: H,
      display: "flex",
      position: "relative",
      fontFamily: "Newsreader, Newsreader Ext",
    },
    [
      at({ left: MARGIN + 50, top: 40, fontSize: 33, letterSpacing: "-0.01em" }, "Palimpsest"),
      ...words,
    ],
  );
}

// ---------------------------------------------------------------- doing: fonts, files, rendering

/** @internal exported for tests */
export function loadOgFonts(): Font[] {
  const require = createRequire(import.meta.url);
  const news = join(dirname(require.resolve("@fontsource/newsreader/package.json")), "files");
  const fig = join(dirname(require.resolve("@fontsource/figtree/package.json")), "files");
  const font = (file: string, name: string, weight: 200 | 300 | 400 | 500): Font => ({
    name,
    data: readFileSync(join(file)),
    weight,
    style: "normal",
  });
  // Satori picks one face per family name, so the accented subset is its own family and the
  // styles below name both (Kumārajīva, Aśmaka).
  return [
    ["latin", ""],
    ["latin-ext", " Ext"],
  ].flatMap(([subset, suffix]) => [
    font(join(news, `newsreader-${subset}-200-normal.woff`), `Newsreader${suffix}`, 200),
    font(join(news, `newsreader-${subset}-300-normal.woff`), `Newsreader${suffix}`, 300),
    font(join(news, `newsreader-${subset}-400-normal.woff`), `Newsreader${suffix}`, 400),
    font(join(fig, `figtree-${subset}-500-normal.woff`), `Figtree${suffix}`, 500),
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
  // The sea and the land go beneath the words, which stand on both.
  const svg = text
    .replace(
      /<svg[^>]*>/,
      (open) =>
        `${open}<rect width="${W}" height="${H}" fill="${TEMPER_SEA[card.temper]}"/>${globeSvg(card, land)}`,
    )
    .replace(/<\/svg>\s*$/, `${markSvg(inkOf(card))}</svg>`);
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
  const cards: OgCard[] = [
    {
      path: "site",
      temper: "voyage",
      kicker: "An atlas of when",
      title: "Connected world history on a globe",
      dek: `${s.politiesCount.toLocaleString("en")} realms, ${s.citiesCount.toLocaleString("en")} cities and ${s.languagesCount.toLocaleString("en")} languages across 5,400 years, told from many sides at once, with every claim cited.`,
    },
    {
      path: "explore",
      temper: "trade",
      kicker: "Explore",
      title: "Search the atlas",
      dek: `${s.dossiersCount} dossiers, ${s.trailsCount} origin trails, ${s.entitiesCount.toLocaleString("en")} people, events and works, and every realm.`,
    },
    {
      path: "polity",
      temper: "war",
      kicker: "Realms",
      title: "Every realm, from its rise to its fall",
      dek: "Kingdoms, empires, republics and confederacies, each with its rulers, its wars and its turning points.",
    },
    {
      path: "stories",
      temper: "plague",
      kicker: "Short histories",
      title: "Stories behind the map",
      dek: "Two-to-four-minute readings on the people, plants, instruments, laws and accidents that braided the world together.",
    },
    {
      path: "culture",
      temper: "making",
      kicker: "Cultural almanac",
      title: "What the world was making",
      dek: "Literature, poetry, art, architecture, music and science, year by year across world history.",
    },
    {
      path: "about",
      temper: "trade",
      kicker: "About",
      title: "Why Palimpsest exists",
      dek: "A globe of connected world history where no single nation is the protagonist and every claim carries its source.",
    },
    {
      path: "ai",
      temper: "plague",
      kicker: "Method",
      title: "How AI is used here",
      dek: "What the models draft, what they never touch, and how their work is checked against the sources.",
    },
    {
      path: "credits",
      temper: "making",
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
      temper: temperOf(slug, d.connections),
      year: d.focalYear,
      coords: d.coords,
    });
  }
  for (const t of OriginTrailsSchema.parse(read("trails.json"))) {
    cards.push({
      path: `trail/${t.slug}`,
      kicker: "Origin trail",
      title: t.title,
      dek: t.hook,
      temper: TRAIL_TEMPER[t.theme ?? "kitchen-crops"],
      when: formatYearSpan(t.yearSpan[0], t.yearSpan[1]),
      route: t.stops.map((stop) => stop.coords),
    });
  }
  for (const story of ShortHistoriesIndexSchema.parse(read("stories-index.json")).stories) {
    cards.push({
      path: `story/${story.slug}`,
      kicker: "Short history",
      title: story.title,
      dek: story.dek,
      temper: REGION_TEMPER[story.region],
      when: formatYear(story.year),
      coords: story.coords,
    });
  }
  for (const p of PolitiesIndexSchema.parse(read("polities-index.json"))) {
    if (!p.slug) continue;
    cards.push({
      path: `polity/${p.slug}`,
      kicker: "Realm",
      title: p.name,
      dek: p.summary ?? `${p.name} on the Palimpsest globe.`,
      unmarked: true,
      temper: p.region ? REGION_TEMPER[p.region] : "voyage",
      when: formatYearSpan(p.from, p.to),
      coords: p.coords,
    });
  }
  for (const e of ["entities-index.json", "people-index.json"].flatMap((list) =>
    EntitySummariesSchema.parse(read(list)),
  )) {
    cards.push({
      path: `entity/${e.slug}`,
      kicker: KIND_LABEL[e.kind],
      title: e.name,
      dek: e.shortBlurb,
      temper: REGION_TEMPER[e.region],
      when: e.dateLabel,
      coords: e.coords,
    });
  }
  return cards;
}

const CoastSchema = z.object({
  coordinates: z.array(z.array(z.array(z.tuple([z.number(), z.number()])))),
});

/** Render every card into `{webStatic}/og/`, a few at a time so the rasteriser's threads stay busy. */
export async function buildOgImages(
  webStatic: string,
  opts: { concurrency?: number; only?: (path: string) => boolean } = {},
): Promise<number> {
  const apiDir = join(webStatic, "api/v1");
  const cards = collectCards(apiDir).filter((c) => opts.only?.(c.path) ?? true);
  const concurrency = opts.concurrency ?? 6;
  // The website's own coastline, which is in the repository, so cards have land in every build.
  const coast = CoastSchema.parse(
    JSON.parse(readFileSync(join(webStatic, "../src/lib/assets/coast.json"), "utf8")),
  );
  const land = coast.coordinates.flat();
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
