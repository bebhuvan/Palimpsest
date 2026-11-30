import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  cityToPlaceSlug,
  classifyRegionFromCoords,
  type EvidenceTier,
  formatYear,
  formatYearSpan,
  type HistoricalCity,
  PlaceCorePayloadSchema,
  REGION_LABELS,
  type WorldRegion,
} from "@palimpsest/schema";
import { z } from "zod";
import {
  type CliopatriaPolitySeed,
  fetchWikipediaTitlesIntoVault,
  type ParsedWikipediaArticle,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { filterPendingCandidates, shouldSkipExistingPass } from "./catalog-dot-synthesis.ts";
import { extractCoordsStrata, loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import {
  type BatchPassOptions,
  collectArticleSectionSlices,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  formatWikiPromptLines,
  generateAndRepairPassRecord,
  measureWikiEvidenceTier,
  resolveCleanWikiArticle,
  runBoundedConcurrency,
  selectBalancedBatch,
} from "./llm-batch.ts";
import { buildCities, resolveCityWikiTitle } from "./seed-data-tables.ts";

export const PLACE_PASS_ID = "place.core";
export const PLACE_PROMPT_VERSION = "place-v2.0";
const DEFAULT_PLACE_MODEL = "opencode/deepseek-v4.1-flash-free";

const STRATIGRAPHY_AXES: ReadonlyArray<{
  key: string;
  re: RegExp;
  hint: string;
}> = [
  {
    key: "geographyWaterways",
    re: /\b(?:rivers?|canals?|coasts?|harbou?rs?|lagoons?|monsoons?|deltas?|valleys?|oas(?:is|es)|pass(?:es)?|straits?|basins?|ridges?|ports?|bays?|estuar(?:y|ies)|hills?|plains?|deserts?|islands?|bridges?|aqueducts?|wells?|flood(?:s|ing)?|marsh(?:es)?|tributar(?:y|ies)|confluences?|shores?|peninsulas?|plateaus?|steppes?|waterways?|springs?|creeks?|seas?|lakes?|inland|uplands?|highlands?|forests?|savannah?s?|gulf|channel|heath(?:land)?s?|moor(?:land)?s?)\b/i,
    hint: "geography/waterways (river, harbor, coast, oasis, valley, pass, delta, monsoon, plain, or sea)",
  },
  {
    key: "inhabitantsEras",
    re: /\b(?:centur(?:y|ies)|bce|ce|bc|ad|founded|prior|before|earlier|conquered|settled|settlers?|dynast(?:y|ies)|empires?|kingdoms?|sultanates?|caliphates?|colonial|independence|refugees?|migrants?|indigenous|ancient|medieval|inhabitants?|populations?|residents?|dynastic|eras?|peoples?|rulers?|reigns?)\b/i,
    hint: "inhabitants & rulers across eras (prior settlers, dynasties, empires, sultanates, colonial rule, centuries/BCE/CE)",
  },
  {
    key: "craftTaxMarket",
    re: /\b(?:tax(?:es|ation|ed)?|customs|tariffs?|guilds?|mints?|coins?(?:age)?|bazaars?|markets?(?:place)?s?|workshops?|kilns?|looms?|silks?|cotton|spices?|silver|gold|salt|copper|iron|porcelain|tea|sugar|warehouses?|whar(?:f|ves)|caravans?|docks?|merchants?|artisans?|weavers?|tributes?|trad(?:e|es|ed|ing|ers?)|commerce|commercial|foundr(?:y|ies)|shipyards?|textiles?|crafts?(?:men)?|pottery|ceramics?|dyes?|indigo|ivory|timber|grain|coal|steel|oil|petroleum|mills?|factor(?:y|ies)|min(?:e|es|ing|ers?)|collier(?:y|ies)|smelt(?:er|ers|ing)|ship(?:ping|building)|exports?|imports?|banking|industry|industrial|manufacturing|brewer(?:y|ies)|tobacco|coffee|rubber|cattle|wool)\b/i,
    hint: "craft/tax/market mechanics (merchants, guilds, workshops, looms, kilns, mints, customs, tariffs, bazaars, or trade goods)",
  },
  {
    key: "physicalTraceShock",
    re: /\b(?:walls?|mosques?|temples?|forts?|fortress(?:es)?|citadels?|cathedrals?|ruins?|excavations?|inscriptions?|plaques?|earthquakes?|plagues?|famines?|fires?|sieges?|sacks?|sacked|railways?|railroads?|stations?|mills?|factor(?:y|ies)|mines?|collier(?:y|ies)|furnaces?|barracks|garrisons?|strikes?|bomb(?:ing|ings|ed)|shell(?:ing|ed)|epidemics?|hurricanes?|typhoons?|cyclones?|wars?|battles?|rebellions?|uprisings?|depressions?|deindustrializ(?:ation|ed)|rebuilt|demolished|collapsed?|monuments?|tombs?|palaces?|ramparts?|stupas?|church(?:es)?|shrines?|minarets?|bridges?|aqueducts?|wells?|floods?|droughts?|shattered|burned|burnt|razed|cholera|gates?|towers?)\b/i,
    hint: "physical trace or demographic shock (walls, mosques, temples, forts, citadels, ruins, railways, sieges, famines, plagues, or floods)",
  },
];

function countAttestedAxes(item: PlaceWorkItem): number {
  const slices = collectArticleSectionSlices(item.wp, 6000);
  const evidence = [
    item.wp?.leadSummary ?? "",
    ...(item.wp?.leadParagraphs.map((p) => p.text) ?? []),
    ...slices.map((s) => s.body),
    ...item.strata,
  ]
    .join(" ")
    .replace(/\b(?:as\s+well(?:\s+as)?|well[-\s]\w+)\b/gi, " ");
  return STRATIGRAPHY_AXES.filter((axis) => axis.re.test(evidence)).length;
}

const COORD_PAIR_RE = /(\d+(?:\.\d+)?)\s*°\s*([NS])\s*[,;/]?\s*(\d+(?:\.\d+)?)\s*°\s*([EW])/gi;

/** @internal exported for tests */
export function formatPlaceCoordinates(coords: readonly [number, number]): string {
  const [lon, lat] = coords;
  const latLabel = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
  const lonLabel = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? "E" : "W"}`;
  return `${latLabel}, ${lonLabel} (latitude ${lat.toFixed(2)}, longitude ${lon.toFixed(2)} — NEVER swap latitude and longitude, and NEVER claim coastal/maritime features unless attested by evidence/coordinates)`;
}

function formatExpectedCoords(lon: number, lat: number): string {
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? "E" : "W"}`;
  return `${latStr}, ${lonStr} (latitude ${lat.toFixed(2)}, longitude ${lon.toFixed(2)})`;
}

/** @internal exported for tests */
export function findSwappedCoordinateError(
  text: string,
  coords: readonly [number, number],
): string | null {
  const [lon, lat] = coords;
  const absLon = Math.abs(lon);
  const absLat = Math.abs(lat);
  if (Math.abs(lat - lon) <= 1.0 || Math.abs(absLat - absLon) <= 1.0) {
    return null;
  }
  for (const match of text.matchAll(COORD_PAIR_RE)) {
    const x = Number(match[1]);
    const y = Number(match[3]);
    if (Math.abs(x - absLon) <= 0.15 && Math.abs(y - absLat) <= 0.15) {
      return `Swapped latitude/longitude coordinates ("${match[0]}"); expected ${formatExpectedCoords(lon, lat)}.`;
    }
  }
  return null;
}

/** @internal exported for tests */
export function buildPlaceUpgradeSchema(
  evidenceTier: EvidenceTier,
  attestedAxes: number,
  coords: readonly [number, number],
) {
  const requiredAxes = evidenceTier === "sparse" ? 3 : Math.max(3, Math.min(4, attestedAxes));
  return PlaceCorePayloadSchema.extend({
    blurb: z.string().min(130).max(280),
    overview: z.array(z.string().min(200).max(720)).length(2),
    signatureDetail: z.string().min(45).max(320),
  }).superRefine((data, ctx) => {
    const overviewChars = data.overview.join(" ").length;
    if (overviewChars < 480) {
      ctx.addIssue({
        code: "custom",
        path: ["overview"],
        message: `Combined overview is ${overviewChars} chars; expand both paragraphs so combined overview >= 480 chars (each 250-650 chars).`,
      });
    }
    const fullText = `${data.blurb}\n${data.signatureDetail}\n${data.overview.join(" ")}`;
    const swappedCoordError = findSwappedCoordinateError(fullText, coords);
    if (swappedCoordError) {
      ctx.addIssue({
        code: "custom",
        path: ["overview"],
        message: swappedCoordError,
      });
    }
    const missing = STRATIGRAPHY_AXES.filter((axis) => !axis.re.test(fullText));
    const hitCount = STRATIGRAPHY_AXES.length - missing.length;
    if (hitCount < requiredAxes) {
      ctx.addIssue({
        code: "custom",
        path: ["overview"],
        message: `Covered ${hitCount}/4 stratigraphy axes (need >= ${requiredAxes}/4). Missing: ${missing.map((m) => `${m.key} [${m.hint}]`).join("; ")}.`,
      });
    }
  });
}

interface PlaceWorkSeed {
  slug: string;
  city: HistoricalCity;
  region: WorldRegion;
  wikiCandidate: string;
  firstYear: number;
  lastYear: number;
  peakYear: number;
  peakPop: number;
}

interface PlaceWorkItem {
  seed: PlaceWorkSeed;
  wp?: ParsedWikipediaArticle | undefined;
  strata: string[];
  allowedSourceIds: Set<string>;
  evidenceTier: EvidenceTier;
  evidenceSha256: string;
}

const PLACE_SYSTEM_PROMPT = `You write dense, vivid, unsanitized urban stratigraphies for historical cities and archaeological sites in Palimpsest.

MISSION:
Using ONLY the supplied urban population curve, sovereignty strata, and encyclopedic historical excerpts, write a 4-axis layered city profile:
- "blurb": 135-270 chars (STRICTLY >= 135 chars, <= 280). One arresting historical sentence capturing the city's geographic anchor, political/commercial role, and ordinary human reality.
- "overview": EXACTLY 2 tight paragraphs, each 260-650 chars (combined total >= 520 chars, each <= 720).
- "signatureDetail": REQUIRED 50-300 chars (<= 320) on EVERY city (NEVER omit, even when Wikipedia is unavailable: ground it in concrete Chandler population surges/drops and Cliopatria sovereignty transitions without inventing unattested facts).

FOUR MANDATORY STRATIGRAPHY AXES (weave ALL FOUR explicitly across blurb + overview + signatureDetail using concrete nouns from the sources):
1. Geography & waterways: river, coast, harbor, oasis, valley, pass, delta, strait, ridge, plain, monsoon, or sea.
2. Inhabitants & rulers across eras: prior inhabitants/settlers, centuries or BCE/CE dates, dynasties, empires, sultanates, colonial shifts, refugees, or migrants.
3. Craft, tax & market mechanics: workshops, kilns, looms, guilds, bazaars, merchants, artisans, weavers, mints, customs, tariffs, tributes, caravans, docks, or specific traded commodities (silk, cotton, salt, silver, spices, grain, textiles).
4. Physical trace or demographic shock: walls, forts, citadels, mosques, temples, churches, palaces, ruins, inscriptions, railways, or demographic shocks (siege, famine, plague, flood, earthquake, fire, sack).

RULES:
- Never fabricate rulers, dates, populations, coastal/maritime features, or unattested workshops/monuments outside the supplied sources.
- Never break historian voice or mention prompt containers ("the packet", "evidence packet", "nearby archive", "source dossier", "the archive records", "provides physical evidence", "palimpsest records", "according to the provided").
- Never use AI clichés ("not just", "not merely", "not only", "rich tapestry", "testament to", "beacon of", "vibrant hub", "pivotal role", "indelible mark", "complex interplay", "delve into", "stands as a", "golden age of art and", "shaping the course of history", "it is worth noting"), comparative apologia ("more brutal than"), anachronistic labels, or parenthetical author-year citations like "Smith (2012)".
- End every sentence cleanly on words and punctuation (never trail off with "c." or "ca.").
- Every citation ID in "citations" MUST appear verbatim in "Allowed citation IDs".
- Return ONLY raw JSON matching {"blurb": "...", "overview": ["...", "..."], "signatureDetail": "...", "citations": [...]}.`;

function scoreCityPriority(seed: PlaceWorkSeed): number {
  const earlyBonus = seed.firstYear < 1500 ? 18 : seed.firstYear < 1800 ? 8 : 0;
  return seed.city.samples.length * 10 + earlyBonus + Math.log10(Math.max(1000, seed.peakPop)) * 4;
}

function buildPlaceSeed(city: HistoricalCity, seen: Set<string>): PlaceWorkSeed {
  let slug = cityToPlaceSlug(city.name, city.country);
  if (seen.has(slug)) {
    let n = 2;
    while (seen.has(`${slug}-${n}`)) n += 1;
    slug = `${slug}-${n}`;
  }
  seen.add(slug);

  const sortedByYear = [...city.samples].sort((a, b) => a[0] - b[0]);
  const peak = [...city.samples].sort((a, b) => b[1] - a[1])[0] ?? sortedByYear[0];
  return {
    slug,
    city,
    region: classifyRegionFromCoords(city.coords),
    wikiCandidate: resolveCityWikiTitle(city.name, city.country),
    firstYear: sortedByYear[0]?.[0] ?? 1800,
    lastYear: sortedByYear[sortedByYear.length - 1]?.[0] ?? 1900,
    peakYear: peak?.[0] ?? 1900,
    peakPop: peak?.[1] ?? 10_000,
  };
}

function selectCityBatch(
  seeds: readonly PlaceWorkSeed[],
  opts: Pick<BatchPassOptions, "slugs" | "limit" | "balanced">,
): PlaceWorkSeed[] {
  return selectBalancedBatch(seeds, opts, {
    getSlug: (s) => s.slug,
    score: scoreCityPriority,
    getBucket: (s) => s.region,
    label: "city",
  });
}

/** @internal exported for tests */
export function formatPlacePrompt(item: PlaceWorkItem): string {
  const { seed, wp, strata, allowedSourceIds, evidenceTier } = item;
  const milestones = [...seed.city.samples]
    .sort((a, b) => a[0] - b[0])
    .filter(
      (_, idx, arr) =>
        arr.length <= 8 || idx % Math.ceil(arr.length / 8) === 0 || idx === arr.length - 1,
    )
    .map(([y, pop]) => `${formatYear(y)}: ${pop.toLocaleString("en-US")}`);
  const wikiLines = formatWikiPromptLines(wp, collectArticleSectionSlices(wp, 6000), {
    missingLine:
      "Wikipedia excerpt: unavailable (tier=SPARSE — ground prose strictly in the real latitude/longitude, Chandler population curve, and Cliopatria sovereignty strata including imperial/colonial taxation, tribute, or regional trade; NEVER invent coastal terrain, named workshops, or monuments, and NEVER write negative checklists of missing items; 3/4 axes is sufficient).",
  });

  return [
    `CITY SOURCE NOTES (tier=${evidenceTier.toUpperCase()} — blurb 135-240 chars, overview 2 paragraphs >=500 chars total, signatureDetail 50-250 chars REQUIRED):`,
    `City: ${seed.city.name} (${seed.city.country})`,
    `Slug: ${seed.slug}`,
    `Region: ${REGION_LABELS[seed.region]}`,
    `Coordinates: ${formatPlaceCoordinates(seed.city.coords)}`,
    `Attested urban curve: ${formatYearSpan(seed.firstYear, seed.lastYear)} · Peak ~${seed.peakPop.toLocaleString("en-US")} in ${formatYear(seed.peakYear)}${seed.city.endedYear ? ` · Abandoned/ended c. ${formatYear(seed.city.endedYear)}` : ""}`,
    `Chandler milestones: ${milestones.join("; ")}`,
    ...(strata.length ? [`Sovereignty layers at coordinates: ${strata.join("; ")}`] : []),
    `Allowed citation IDs (use EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    ...(wp === undefined
      ? [
          "Sparse-city rule: Wikipedia is absent — describe inland terrain (e.g. plains or plateau) when inland, Chandler demographic shifts, and Cliopatria imperial/colonial taxation, tribute, or trade; NEVER invent coastal terrain or named workshops/monuments, and NEVER paste negative lists of unattested items (3/4 axes is sufficient).",
        ]
      : []),
    "",
    ...wikiLines,
  ].join("\n");
}

async function harvestMissingCityWikis(
  vault: Vault,
  batch: readonly PlaceWorkSeed[],
): Promise<void> {
  const missing: string[] = [];
  for (const seed of batch) {
    if (!seed.wikiCandidate.trim()) continue;
    const hit = await vault.get("wikipedia", `en:${seed.wikiCandidate}`);
    if (hit.status !== "hit") missing.push(seed.wikiCandidate);
  }
  if (missing.length === 0) return;
  const res = await fetchWikipediaTitlesIntoVault(vault, [...new Set(missing)], "en");
  console.log(
    `City Wikipedia harvest: pinned=${res.pinned}, skipped=${res.skipped}, misses=${res.failed.length}`,
  );
}

function computePlaceEvidenceHash(
  seed: PlaceWorkSeed,
  strata: readonly string[],
  wp: ParsedWikipediaArticle | undefined,
  slices: readonly { heading: string; body: string }[],
): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        v: PLACE_PROMPT_VERSION,
        slug: seed.slug,
        samples: seed.city.samples,
        strata,
        wpTitle: wp?.title ?? null,
        slices: slices.map((s) => s.heading),
      }),
    )
    .digest("hex");
}

async function buildPlaceWorkItem(
  seed: PlaceWorkSeed,
  vault: Vault,
  cells: ReadonlyMap<number, number[]>,
  politiesById: ReadonlyMap<number, CliopatriaPolitySeed>,
): Promise<PlaceWorkItem> {
  const wp = await resolveCleanWikiArticle(vault, seed.wikiCandidate);
  const strata = extractCoordsStrata(seed.city.coords, cells, politiesById, 14);
  const allowedSourceIds = new Set<string>(["chandler"]);
  if (strata.length > 0) allowedSourceIds.add("cliopatria");
  if (wp) allowedSourceIds.add(`wp-${seed.slug}`);

  const slices = collectArticleSectionSlices(wp, 6000);
  const evidenceTier = measureWikiEvidenceTier(wp, slices, 2800, 1);
  const evidenceSha256 = computePlaceEvidenceHash(seed, strata, wp, slices);
  return { seed, wp, strata, allowedSourceIds, evidenceTier, evidenceSha256 };
}

async function collectPlaceQueue(
  rootDir: string,
  vault: Vault,
  batch: readonly PlaceWorkSeed[],
  opts: BatchPassOptions,
): Promise<{ queue: PlaceWorkItem[]; skipped: number }> {
  const strat = loadCliopatriaStratigraphy(join(rootDir, "data/raw/cliopatria-v0.2.0.zip"));
  const politiesById = new Map(strat.polities.map((p) => [p.id, p]));
  const queue: PlaceWorkItem[] = [];
  let skipped = 0;

  for (const seed of batch) {
    const item = await buildPlaceWorkItem(seed, vault, strat.cells, politiesById);
    const existing = await vault.getEnrichmentPass("place", item.seed.slug, PLACE_PASS_ID);
    if (shouldSkipExistingPass(existing, item.evidenceSha256, PLACE_PROMPT_VERSION, opts)) {
      skipped += 1;
      continue;
    }
    queue.push(item);
  }
  return { queue, skipped };
}

/**
 * Run `place.core` enrichment across prioritized or regionally balanced Chandler historical cities,
 * defaulting to free `opencode/deepseek-v4.1-flash-free`.
 */
export async function runSynthesizePlaces(opts: BatchPassOptions = {}): Promise<{
  synthesized: number;
  skipped: number;
  failed: string[];
  estimatedUsd: number;
}> {
  const rootDir = opts.rootDir ?? process.cwd();
  const models = createModelSelector(opts, DEFAULT_PLACE_MODEL);
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(6, opts.concurrency ?? 3));
  const maxUsd = opts.maxUsd ?? 0.5;
  const rawCities = buildCities(join(rootDir, "data/raw/chandlerV2.csv"));
  const seenSlugs = new Set<string>();
  const allSeeds = rawCities.map((c) => buildPlaceSeed(c, seenSlugs));
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const candidates = filterPendingCandidates(
      allSeeds,
      vault,
      "place",
      PLACE_PASS_ID,
      PLACE_PROMPT_VERSION,
      opts,
      (s) => s.slug,
    );
    const batch = selectCityBatch(candidates, opts);
    if (!opts.dryRun) await harvestMissingCityWikis(vault, batch);
    const { queue, skipped } = await collectPlaceQueue(rootDir, vault, batch, opts);

    if (opts.dryRun || queue.length === 0) {
      console.log(
        `Place synthesis${opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped}, model=${models.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Pass "${PLACE_PASS_ID}" [${PLACE_PROMPT_VERSION}] -> ${models.summary}: running ${queue.length} (skipped=${skipped}), concurrency=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const picked = models.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.seed.slug,
          targetKind: "place",
          passId: PLACE_PASS_ID,
          domain: "core",
          promptVersion: PLACE_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: item.evidenceTier,
          allowedSourceIds: item.allowedSourceIds,
          payloadSchema: buildPlaceUpgradeSchema(
            item.evidenceTier,
            countAttestedAxes(item),
            item.seed.city.coords,
          ),
          systemPrompt: PLACE_SYSTEM_PROMPT,
          userPrompt: formatPlacePrompt(item),
          repairHint:
            'Fix ALL validation issues: blurb MUST be 135-270 chars (<= 280), overview MUST have 2 paragraphs of 250-650 chars each (combined >= 500 chars), signatureDetail MUST be present (50-300 chars, <= 320), cover >= 3/4 stratigraphy axes when Wikipedia is absent (4/4 when attested) using attested geography (e.g. inland plains/plateau), eras/sovereignties, and colonial/imperial taxation, tribute, or regional trade — never swap latitude/longitude coordinates, never invent coastal terrain or named workshops/monuments, never write negative checklists of unattested nouns, use exact allowed citation IDs, and remove any cliché ("not just", "not merely", "not only", etc.) or meta-leak.',
          ...picked,
          reasoningEffort,
          maxTokens: 1600,
          temperature: 0.45,
          state,
        });
        await vault.putEnrichmentPass(record);
      },
      (item) => item.seed.slug,
      models.isOpencodePool,
    );

    return finishPassBatch(PLACE_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}
