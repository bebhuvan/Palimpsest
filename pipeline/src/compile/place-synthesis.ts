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
import {
  type CliopatriaPolitySeed,
  fetchWikipediaTitlesIntoVault,
  type ParsedWikipediaArticle,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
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
export const PLACE_PROMPT_VERSION = "place-v1.0";
const DEFAULT_PLACE_MODEL = "opencode-go/hy4-flash-free";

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

const PLACE_SYSTEM_PROMPT = `You write concise, vivid, unsanitized urban histories for historical cities and archaeological sites in Palimpsest.

MISSION:
Using ONLY the supplied urban population curve, sovereignty strata, and encyclopedic historical excerpts, write a compact, high-signal city profile:
- "blurb": 40-240 chars. One arresting historical sentence capturing the city's rise, trade or political role, and human reality (artisans, caravans, port customs, sieges, famines, or ruins).
- "overview": 1 to 2 tight paragraphs (each 60-520 chars). Show how geography, waterways, states, workshops, markets, and conflicts shaped ordinary life and demography across the centuries in view.
- "signatureDetail": OPTIONAL 30-260 chars. One concrete physical trace, tax, demographic swing, famine, siege, or primary inscription attested in the supplied sources (OMIT on sparse cities lacking extra detail).

RULES:
- Never fabricate rulers, dates, populations, or monuments outside the supplied sources.
- Never break historian voice or mention prompt containers ("the packet", "evidence packet", "nearby archive", "source dossier", "the archive records", "provides physical evidence").
- Never use AI clichés ("tapestry", "testament", "beacon", "vibrant", "complex web", "pivotal", "double-edged sword"), comparative apologia ("more brutal than"), anachronistic labels, or parenthetical author-year citations like "Smith (2012)".
- End every sentence cleanly on words and punctuation (never trail off with "c." or "ca.").
- Every citation ID in "citations" MUST appear verbatim in "Allowed citation IDs".
- Return ONLY raw JSON matching {"blurb": "...", "overview": ["..."], "signatureDetail": "...", "citations": [...]}.`;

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

function formatPlacePrompt(item: PlaceWorkItem): string {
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
      "Wikipedia excerpt: unavailable (stick strictly to Chandler curve and Cliopatria sovereignty strata).",
  });

  return [
    `CITY SOURCE NOTES (tier=${evidenceTier.toUpperCase()} — omit signatureDetail if tier=SPARSE):`,
    `City: ${seed.city.name} (${seed.city.country})`,
    `Slug: ${seed.slug}`,
    `Region: ${REGION_LABELS[seed.region]}`,
    `Coordinates: (${seed.city.coords[0].toFixed(2)}, ${seed.city.coords[1].toFixed(2)})`,
    `Attested urban curve: ${formatYearSpan(seed.firstYear, seed.lastYear)} · Peak ~${seed.peakPop.toLocaleString("en-US")} in ${formatYear(seed.peakYear)}${seed.city.endedYear ? ` · Abandoned/ended c. ${formatYear(seed.city.endedYear)}` : ""}`,
    `Chandler milestones: ${milestones.join("; ")}`,
    ...(strata.length ? [`Sovereignty layers at coordinates: ${strata.join("; ")}`] : []),
    `Allowed citation IDs (use EXACT strings): ${[...allowedSourceIds].join(", ")}`,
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

async function isPlacePassFresh(vault: Vault, item: PlaceWorkItem): Promise<boolean> {
  const existing = await vault.getEnrichmentPass("place", item.seed.slug, PLACE_PASS_ID);
  return Boolean(
    existing &&
      existing.evidenceSha256 === item.evidenceSha256 &&
      existing.promptVersion === PLACE_PROMPT_VERSION,
  );
}

async function collectPlaceQueue(
  rootDir: string,
  vault: Vault,
  batch: readonly PlaceWorkSeed[],
  force: boolean,
): Promise<{ queue: PlaceWorkItem[]; skipped: number }> {
  const strat = loadCliopatriaStratigraphy(join(rootDir, "data/raw/cliopatria-v0.2.0.zip"));
  const politiesById = new Map(strat.polities.map((p) => [p.id, p]));
  const queue: PlaceWorkItem[] = [];
  let skipped = 0;

  for (const seed of batch) {
    const item = await buildPlaceWorkItem(seed, vault, strat.cells, politiesById);
    if (!force && (await isPlacePassFresh(vault, item))) {
      skipped += 1;
      continue;
    }
    queue.push(item);
  }
  return { queue, skipped };
}

/**
 * Run `place.core` enrichment across prioritized or regionally balanced Chandler historical cities,
 * defaulting to free `opencode-go/hy4-flash-free`.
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
    const candidates =
      opts.limit !== undefined && !opts.force && !opts.slugs
        ? (() => {
            const pinned = vault.getPinnedSlugsForPass(
              "place",
              PLACE_PASS_ID,
              PLACE_PROMPT_VERSION,
            );
            return allSeeds.filter((s) => !pinned.has(s.slug));
          })()
        : allSeeds;
    const batch = selectCityBatch(candidates, opts);
    if (!opts.dryRun) await harvestMissingCityWikis(vault, batch);
    const { queue, skipped } = await collectPlaceQueue(rootDir, vault, batch, Boolean(opts.force));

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
          payloadSchema: PlaceCorePayloadSchema,
          systemPrompt: PLACE_SYSTEM_PROMPT,
          userPrompt: formatPlacePrompt(item),
          repairHint:
            "Fix ALL validation issues (blurb 40-240 chars, overview 1-2 items of 60-520 chars each, optional signatureDetail 30-260 chars, exact allowed citation IDs, zero meta-prompt words/clichés) and return valid JSON.",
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
