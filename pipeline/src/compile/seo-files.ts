import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  type AtlasIndex,
  LENS_META,
  MAP_LENSES,
  WORLD_YEARS,
  worldYearSlug,
} from "@palimpsest/schema";

/** What crawlers and answer engines are told about: every page that has its own address. */
export interface SeoCatalog {
  stats: AtlasIndex["stats"];
  dossiers: readonly { slug: string; title: string; subtitle: string }[];
  trails: readonly { slug: string; title: string; hook: string }[];
  stories: readonly { slug: string; title: string; dek: string }[];
  entitySlugs: readonly string[];
  politySlugs: readonly string[];
}

// Markdown link text and descriptions come from our own catalog, but a stray bracket or newline
// would still break the list for an agent parsing it.
function inline(text: string): string {
  return text.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
}

function link(name: string, url: string, note?: string): string {
  return `- [${inline(name)}](${url})${note ? `: ${inline(note)}` : ""}`;
}

/** llms.txt per https://llmstxt.org: H1, a one-line summary, context, then H2 lists of links. */
function formatLlmsTxt(siteUrl: string, catalog: SeoCatalog): string {
  const { stats } = catalog;
  const api = (path: string) => `${siteUrl}/api/v1/${path}`;
  return [
    "# Palimpsest",
    "",
    `> An open atlas of connected world history from 3400 BCE to today: a globe you scrub through time, with ${stats.politiesCount.toLocaleString("en")} mapped polities (${catalog.politySlugs.length.toLocaleString("en")} with their own page), ${stats.citiesCount.toLocaleString("en")} cities, ${stats.languagesCount.toLocaleString("en")} languages, ${stats.dossiersCount} historical dossiers, ${stats.entitiesCount.toLocaleString("en")} people, events and works, ${stats.trailsCount} origin trails for everyday things, and ${stats.lettersCount.toLocaleString("en")} primary-source letters. Every claim carries a citation to its source.`,
    "",
    "Palimpsest tells world history from many sides at once, so no single empire or nation is the protagonist. Pages are static HTML; each one also has a JSON twin under `/api/v1/` that carries the same record with structured `sources` (title, URL, licence) for every claim.",
    "",
    "When quoting or summarising, cite the page URL (for example `https://palimpsest.world/dossier/timbuktu-1325`) and, where a claim matters, the original source it lists. Prose is CC BY-SA 4.0 (much of it is drawn from Wikipedia); code is MIT. Some text is drafted by AI models from cited sources and checked at build time; https://palimpsest.world/ai explains exactly what and how.",
    "",
    "Six lenses organise the globe:",
    ...MAP_LENSES.map((lens) => `- ${LENS_META[lens].label}: ${LENS_META[lens].question}`),
    "",
    "## Start here",
    link("Home", `${siteUrl}/`, "a globe of every dossier, year by year"),
    link("Map", `${siteUrl}/atlas`, "the full interactive map; add ?year=1543 to open at a year"),
    link(
      "Explore",
      `${siteUrl}/explore`,
      "search and browse every dossier, trail, person and realm; ?q= runs a search",
    ),
    link("Stories", `${siteUrl}/dossier`, "every dossier: one place in one year"),
    link("Trails", `${siteUrl}/trail`, "everyday things followed back to where they began"),
    link(
      "Realms",
      `${siteUrl}/polity`,
      `directory of ${catalog.politySlugs.length.toLocaleString("en")} kingdoms, empires and republics; each has its own page at /polity/{slug}, e.g. ${siteUrl}/polity/ottoman-empire`,
    ),
    link(
      "Years side by side",
      `${siteUrl}/world`,
      `every region in one year, who ruled, who was alive and what was made; e.g. ${siteUrl}/world/1500 or ${siteUrl}/world/500-bce`,
    ),
    link("People", `${siteUrl}/entity`, "everyone in the atlas by lifetime; ?alive=1500 filters"),
    link(
      "Short histories",
      `${siteUrl}/stories`,
      "two-to-four-minute readings on people, plants, instruments, laws and accidents",
    ),
    link(
      "Cultural almanac",
      `${siteUrl}/culture`,
      "literature, art, music and science across time",
    ),
    link("About", `${siteUrl}/about`, "why Palimpsest exists and how to read it"),
    link(
      "How AI is used",
      `${siteUrl}/ai`,
      "what models draft, what they never touch, and how it is checked",
    ),
    link(
      "Credits and licences",
      `${siteUrl}/credits`,
      "every dataset, archive and museum the site is built on",
    ),
    "",
    "## Dossiers",
    "Long-form pages on one place and moment, told from several languages and sides.",
    "",
    ...catalog.dossiers.map((d) => link(d.title, `${siteUrl}/dossier/${d.slug}`, d.subtitle)),
    "",
    "## Origin trails",
    "How an everyday thing travelled across the world, stop by stop.",
    "",
    ...catalog.trails.map((t) => link(t.title, `${siteUrl}/trail/${t.slug}`, t.hook)),
    "",
    "## Short histories",
    "Brief readings, each anchored to a year and a place.",
    "",
    ...catalog.stories.map((s) => link(s.title, `${siteUrl}/story/${s.slug}`, s.dek)),
    "",
    "## Data",
    link("API manifest", api("manifest.json"), "every endpoint and URL pattern, with counts"),
    link(
      "Realms index",
      api("polities-index.json"),
      "every realm with its slug, dates, region and summary; full record at /api/v1/polities/{slug}.json",
    ),
    link(
      "People, events and works index",
      api("entities-index.json"),
      "every entity with its slug; page at /entity/{slug}, record at /api/v1/entities/{slug}.json",
    ),
    link(
      "Dossier records",
      api("dossiers/timbuktu-1325.json"),
      "one example; the pattern is /api/v1/dossiers/{slug}.json",
    ),
    link("Origin trails", api("trails.json"), "all trails with their stops and sources"),
    link(
      "Search",
      api("search?q=Timbuktu"),
      "full-text search across the atlas; also takes kind, region, from and to",
    ),
    "",
    "## Optional",
    link("Atlas index", api("atlas-index.json"), "dossier summaries and corpus stats"),
    link(
      "Cities, languages and long-distance links",
      api("cities.json"),
      "see also peoples.json and global-arcs.json",
    ),
    link(
      "Wars, sieges and plagues",
      api("conflicts/modern.json"),
      "also ancient.json and medieval-early-modern.json",
    ),
    link("Archives", api("archives.json"), "primary letters, archival books and museum objects"),
    link(
      "Culture by year",
      api("culture?year=1600"),
      "works near a year; era shards at /api/v1/culture/shards/{era}.json",
    ),
    link(
      "What stood here",
      api("ground?lat=41.01&lon=28.98&year=1500"),
      "realms, cities and languages at a point and year",
    ),
    link("Runtime", api("runtime.json"), "which live endpoints are available"),
    "",
  ].join("\n");
}

function formatSitemap(
  siteUrl: string,
  lastChanged: ReadonlyMap<string, string>,
  catalog: SeoCatalog,
): string {
  const paths = [
    "/",
    "/explore",
    "/dossier",
    "/trail",
    "/polity",
    "/atlas",
    "/culture",
    "/stories",
    "/entity",
    "/world",
    "/about",
    "/ai",
    "/credits",
    ...catalog.dossiers.map((d) => `/dossier/${d.slug}`),
    ...catalog.trails.map((t) => `/trail/${t.slug}`),
    ...catalog.stories.map((s) => `/story/${s.slug}`),
    ...WORLD_YEARS.map((year) => `/world/${worldYearSlug(year)}`),
    ...catalog.politySlugs.map((slug) => `/polity/${slug}`),
    ...catalog.entitySlugs.map((slug) => `/entity/${slug}`),
  ];
  const entries = paths
    .map((path) => {
      const changed = lastChanged.get(path);
      const lastmod = changed ? `\n    <lastmod>${changed}</lastmod>` : "";
      return `  <url>\n    <loc>${siteUrl}${path}</loc>${lastmod}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export function emitSeoFiles(
  webStatic: string,
  siteUrl: string,
  lastChanged: ReadonlyMap<string, string>,
  catalog: SeoCatalog,
): void {
  writeFileSync(
    join(webStatic, "sitemap.xml"),
    formatSitemap(siteUrl, lastChanged, catalog),
    "utf8",
  );
  writeFileSync(
    join(webStatic, "robots.txt"),
    `User-agent: *\nAllow: /\n\n# Agent & LLM guide: ${siteUrl}/llms.txt\nSitemap: ${siteUrl}/sitemap.xml\n`,
    "utf8",
  );
  writeFileSync(join(webStatic, "llms.txt"), formatLlmsTxt(siteUrl, catalog), "utf8");
}
