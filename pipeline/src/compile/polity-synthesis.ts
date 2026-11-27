import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  type PolityBriefOverlay,
  PolityBriefOverlaySchema,
  type Qid,
  REGION_LABELS,
  verifyPolityBriefOverlay,
  WORLD_REGIONS,
} from "@palimpsest/schema";
import {
  DEFAULT_SYNTHESIS_MODEL,
  fetchWikidataQidsIntoVault,
  fetchWikipediaTitlesIntoVault,
  harvestCommonsFilesIntoVault,
  loadLocalArchivesCorpus,
  parseWikidataEntity,
  summarizeWikidataEntity,
  type WikidataSummary,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { buildArchivesIndexData, loadReferenceLayers } from "./build.ts";
import { buildSeedContent } from "./catalogs/dossiers/seed-dossiers.ts";
import { loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import {
  type BatchPassOptions,
  checkProseStringsHygiene,
  collectArticleSectionSlices,
  completeOverlayJson,
  createModelSelector,
  createTelemetryState,
  logCallCost,
  recordUsage,
  runBoundedConcurrency,
  selectPriorityWikiSections,
  type TelemetryState,
} from "./llm-batch.ts";
import {
  assignPolitySlugs,
  buildPolityEvidenceContext,
  type PolityEvidenceInput,
  preparePolityCompilationEnv,
  resolvePolityWikiBundle,
  type SlottedPolitySeed,
  wikidataEntityFitsSpan,
} from "./polity-briefs.ts";

export const POLITY_PROMPT_VERSION = "polity-v1.4";

/**
 * Keep the system prompt strictly static (>2,100 tokens) so Z.AI automatic prefix caching hits on calls 2..N.
 */
const POLITY_SYSTEM_PROMPT = `You write concise, unflinching, deeply informative historical briefs for polities in the Palimpsest globe workbench.

NORTH STAR & EDITORIAL STANDARDS:
- Help readers encounter history whole, without sanitization or romance. Show administration, trade, irrigation, coinage, shipyards, law codes, architecture, and scholarship alongside the violence and extraction that paid for them: frontier massacres, tribute confiscation, peasant debt bondage, forced corvée, chattel slavery, hereditary caste barriers, sectarian persecution, famine, and succession purges. Never hide coercion behind passive euphemisms ("faced social tensions", "complex dynamics") and never use moralizing slogans or gimmicky "pros and cons" lists.
- Write concrete, direct English built on active verbs and sharp nouns: specific rivers, mountain passes, ports, coins, grain taxes, military ranks, edicts, commodities, and social strata attested in the EVIDENCE packet. Every sentence should teach something tangible.
- Explain institutional contradictions plainly when documented: how a state preaching cosmic justice still enforced forced resettlement and secret policing, or how a commercial republic funded civic hospitals and navigation charts through plantation slavery and naval blockades.
- Depth calibration (CRITICAL):
  * Rich polities (long Wikipedia excerpts or multiple substantive historical sections): write 4 rich paragraphs in "overview" (each 200-680 chars). Cover: (1) geography, capitals, origins, and military foundation; (2) governance, fiscal extraction, law, commerce, and religious/cultural institutions; (3) lived society and human cost—peasantry, women, slaves, guilds, conscripts, minorities, caste or status boundaries where documented; (4) internal cracks, revolts, succession bloodshed, plagues, external invasions, and dissolution. Include "closerLook" whenever an arresting, human-scale detail exists in EVIDENCE.
  * Sparse polities (short summary, minimal sections, or mainly boundary/dynastic metadata): write 2 or 3 tight paragraphs stating strictly what territory, seats, rulers, tongues, and regional neighbors are verified. Never pad thin facts with generic filler to reach 4 paragraphs, and OMIT "closerLook" when evidence is thin.
- BANNED PHRASES (never write any variant): "testament", "tapestry", "vibrant", "complex web", "rich history", "worth noting", "crucial role", "played a key role", "interplay", "delve", "pivotal", "multifaceted", "beacon", "landscape of", "woven into", "stood as a", "enduring legacy", "in conclusion", "overall", "profound impact", "double-edged sword", "dark underbelly", "shining example", "unsung", "fostered", "shaping the", "what is now", "not just", "not only", "not merely", "Atlas of When", "the atlas", "this atlas", "encyclopedic excerpt".
- No parenthetical academic citations: never drop raw Wikipedia inline references like "Kim (2015)", "Smith (1998)", or "et al." into prose—attribute naturally ("archaeologists estimate", "excavations indicate", "chroniclers recorded").
- No comparative apologia or uncritical ideological clichés: never rank evils or soften one rule against another ("more oppressively than", "less brutal than", "far harsher than Dutch rule") and never repeat dated textbook labels ("state socialism", "first welfare state") uncritically—describe each regime's concrete taxes, laws, confiscations, and coercion directly.
- Strict honesty: assert only claims supported by the supplied EVIDENCE packet. Never fabricate rulers, years, taxes, or casualties, and NEVER attribute events, rulers, or scholars from "Neighboring dossiers" (different polities/eras) to this polity.
- End every headline, paragraph, closerLook note, and turning-point detail cleanly on complete words and punctuation—never end with "c." or "ca.".

RETURN STRICT JSON MATCHING THIS SCHEMA:
{
  "headline": "string (60-135 chars, STRICT max 160; crisp one-line historical portrait holding reach and tension)",
  "overview": [
    "paragraph 1 (200-680 chars, hard max 750): origins, seat of power, territory conquered or settled, core strategic base",
    "paragraph 2 (200-680 chars, hard max 750): state machinery, revenue collection, coinage/trade routes, court scholarship or architecture",
    "paragraph 3 (180-680 chars; include on rich polities): daily hierarchies—peasant burdens, forced/slave labor, gender/caste/religious policing, punitive justice",
    "paragraph 4 (160-680 chars; omit if evidence is sparse): structural strains, succession bloodshed, mutinies, ecological shocks, wars, or collapse"
  ],
  "closerLook": "OPTIONAL string (70-310 chars, hard limits 40-340; omit on sparse packets): one vivid, documented ground-level vignette—a tax rate, market rule, inscription oath, travel observation, household burden, or siege ordeal—without trivia tone",
  "turningPoints": [
    {
      "year": 320,
      "dateLabel": "320 CE",
      "title": "Short event title (8-90 chars, hard limits 4-120)",
      "detail": "Concrete historical turning point in 1-2 tight sentences (55-330 chars, hard limits 12-380).",
      "citations": ["exact-id-from-allowed-list"]
    }
  ],
  "connectedWorld": "string (90-350 chars, hard limits 24-400; links this polity to predecessors, successors, rival courts, commercial routes, or shared tongues)",
  "citations": ["exact-id-from-allowed-list"]
}

RULES ON FIELDS:
- "turningPoints": provide 3 to 5 milestones (schema bounds 2 to 5). Mix territorial shifts, legal/fiscal reforms, rebellions, and defeats. Every "year" MUST be a non-zero integer between -4000 and 2025 (omit "year" only when genuinely uncertain); never pass year 0. Always include "BCE" or "CE" on "dateLabel" (e.g. "1649 CE", "c. 1450 CE", "261 BCE"), unless writing a full day-month-year date ("8 March 1942").
- Every citation ID in "citations" and in every turningPoint MUST appear verbatim in "Allowed citation IDs" from the user packet.
- Total overview items: 2 to 4 paragraphs (hard schema limits 1 to 4; each string 40 to 750 chars).
- Output raw JSON only—no markdown fences, no commentary outside the JSON object.

EXEMPLAR 1 (RICH IMPERIAL POLITY):
{
  "headline": "North Indian imperial dynasty built on Ganges tribute, gold coinage, hardened caste law, and fifth-century Huna wars.",
  "overview": [
    "Rising out of Magadha in the fourth century CE, Gupta emperors consolidated an agrarian and river-port core around Pataliputra and Ujjain across northern India. Samudragupta's Allahabad pillar inscription catalogues kings crushed in the Ganges valley alongside forest chiefs and coastal rulers coerced into paying tribute and supplying brides.",
    "Royal chanceries issued copper-plate charters granting tax-free villages to Brahmins and temples, while guild banks in Malwa funded shrines and Sanskrit poets, astronomers, and jurists worked under court patronage. Gold dinars minted after the western conquests financed inland markets stretching toward Central Asian Silk Road towns.",
    "Permanent land grants steadily deepened village hierarchy by transferring judicial and fiscal authority over cultivators to religious and noble landlords. Dharmashastra legal compilations sharpened caste and gender restrictions, and the Chinese pilgrim Faxian observed outcastes outside Pataliputra forced to strike wood clappers so higher-caste residents would clear the street.",
    "By the late fifth century, Alchon Hun invasions under Toramana and Mihirakula ravaged Gandhara and western Malwa, breaking royal garrisons and starving the treasury of Gujarat customs bullion. Late gold issues show falling purity as provincial governors carved autonomous kingdoms out of the imperial shell by 550 CE."
  ],
  "closerLook": "At Pataliputra, Faxian praised free hospitals supported by townspeople for the sick and orphaned, in the very same decade he recorded chandalas beating wooden sticks at city gates to warn upper-caste walkers of their approach.",
  "turningPoints": [
    {
      "year": 320,
      "dateLabel": "320 CE",
      "title": "Coronation of Chandragupta I",
      "detail": "Marriage into the Licchavi republic joined middle-Ganges farmland and iron resources under Magadhan dynastic rule.",
      "citations": ["wp-gupta-empire", "cliopatria"]
    },
    {
      "year": 395,
      "dateLabel": "395 CE",
      "title": "Conquest of the Western Satraps",
      "detail": "Chandragupta II seized Gujarat ports including Bharuch, capturing Arabian Sea customs revenue and Indo-Roman silver flows.",
      "citations": ["wp-gupta-empire"]
    },
    {
      "year": 480,
      "dateLabel": "480 CE",
      "title": "Alchon Hun frontier invasions",
      "detail": "Successive Huna armies breached northwestern passes into Malwa, shattering imperial field armies and empowering regional feudatories.",
      "citations": ["wp-gupta-empire", "cliopatria"]
    },
    {
      "year": 550,
      "dateLabel": "550 CE",
      "title": "Fracture into regional dynasties",
      "detail": "With direct tax collection confined to eastern pockets, central Gupta authority dissolved among Maukhari, Later Gupta, and Maitraka houses.",
      "citations": ["cliopatria", "wdSpine"]
    }
  ],
  "connectedWorld": "Inherited Kushan commercial arteries across northwestern passes, anchored Indian Ocean traffic through Bharuch, drew East Asian Buddhist pilgrims to Nalanda and Bodh Gaya, and gave way to Harsha's Kanauj confederacy.",
  "citations": ["wp-gupta-empire", "cliopatria", "wdSpine"]
}

EXEMPLAR 2 (RICH ATLANTIC CONTACT POLITY):
{
  "headline": "Central African kingdom built on raffia currency and iron tribute before Atlantic slave wars tore its provinces apart.",
  "overview": [
    "From the hilltop capital of M'banza-Kongo in present-day northern Angola, the Kingdom of Kongo bound six Kikongo-speaking provinces between the Congo estuary and the Kwanza river basin. Appointed provincial governors collected iron tools, copper ingots, ivory, and woven raffia cloth while the crown monopolized nzimbu cowrie beds off Luanda Island as state currency.",
    "After Portuguese caravels entered the Congo River in 1483, King Nzinga Nkuwu and his son Afonso I embraced Catholic baptism, imported printing and Latin instruction, and dispatched Kongolese envoys to Lisbon and Rome. Church schools created a literate Kikongo-speaking elite who drafted royal decrees and commercial treaties in Portuguese.",
    "That partnership trapped the monarchy inside an expanding slave economy as royal guards needed European muskets and Indian textiles only Portuguese factors supplied. Slave raids depopulated border districts, and Afonso I complained to Lisbon in 1526 that merchants seized even free-born nobles and children without permission.",
    "When Luanda governors bypassed royal customs and invaded Kongo over supposed copper mines, King António I and thousands of foot soldiers fell at Mbwila in 1665, where Portuguese troops beheaded him. Rival royal houses fought for generations over M'banza-Kongo's ruined throne while brokers marched war captives to coastal barracoons."
  ],
  "closerLook": "In a 1526 letter to King João III, Afonso I charged Portuguese traders with hiding kidnapped youths—even sons of Kongolese nobles—inside river barracoons and branding them with hot iron before boarding caravels for São Tomé.",
  "turningPoints": [
    {
      "year": 1390,
      "dateLabel": "1390 CE",
      "title": "Consolidation at M'banza-Kongo",
      "detail": "Early manikongo lineages united ironworking clans and riverine tolls south of the lower Congo basin.",
      "citations": ["wp-kingdom-of-kongo", "cliopatria"]
    },
    {
      "year": 1491,
      "dateLabel": "1491 CE",
      "title": "Royal baptism and Portuguese alliance",
      "detail": "Nzinga Nkuwu accepted Christian baptism as João I, sealing military aid and direct maritime trade with Lisbon.",
      "citations": ["wp-kingdom-of-kongo"]
    },
    {
      "year": 1526,
      "dateLabel": "1526 CE",
      "title": "Afonso I protests illegal enslavement",
      "detail": "Kongo's king demanded Portuguese crown inspectors stop unregulated kidnappings of free subjects inside his provinces.",
      "citations": ["wp-kingdom-of-kongo"]
    },
    {
      "year": 1665,
      "dateLabel": "1665 CE",
      "title": "Battle of Mbwila and royal beheading",
      "detail": "A Portuguese colonial force defeated Kongo's army and killed António I, igniting prolonged civil wars across the realm.",
      "citations": ["wp-kingdom-of-kongo", "cliopatria"]
    }
  ],
  "connectedWorld": "Connected Congo basin copper and raffia networks to Loango, Ndongo, the papacy, Dutch West India Company fleets, and Brazilian sugar ports.",
  "citations": ["wp-kingdom-of-kongo", "cliopatria"]
}

EXEMPLAR 3 (SPARSE STUB PACKET — STRICTLY 2 OVERVIEW PARAGRAPHS, OMITS closerLook, ZERO EXTRAPOLATION):
{
  "headline": "Pyrenean frontier county on the southern slopes between Aragón and Pallars from 872 to 1018 CE.",
  "overview": [
    "Formed in the eastern Pyrenees around 872 CE, the County of Ribagorza held roughly 2,800 square kilometers along mountain valleys south of the main divide. Cliopatria and Wikidata sources trace its mapped seat at Graus and Roda de Isábena through the early eleventh century.",
    "Carved out of Frankish frontier lordships linked to the County of Toulouse, it bordered neighboring Pyrenean counties before dynastic inheritance absorbed its territory into the Kingdom of Pamplona in 1018 CE."
  ],
  "turningPoints": [
    {
      "year": 872,
      "dateLabel": "872 CE",
      "title": "Emergence as an autonomous Pyrenean county",
      "detail": "First documented rule separating Ribagorza from direct Frankish comital administration out of Toulouse.",
      "citations": ["wp-county-of-ribagorza", "cliopatria"]
    },
    {
      "year": 1018,
      "dateLabel": "1018 CE",
      "title": "Incorporation into the Kingdom of Pamplona",
      "detail": "Following succession disputes, Sancho III of Pamplona annexed Ribagorza into his expanding Pyrenean realm.",
      "citations": ["wp-county-of-ribagorza", "wdSpine"]
    }
  ],
  "connectedWorld": "Separated from Frankish Toulouse across the central Pyrenees before passing into the Kingdom of Pamplona alongside Sobrarbe.",
  "citations": ["wp-county-of-ribagorza", "cliopatria", "wdSpine"]
}`;

export type PolityBatchOptions = Pick<
  BatchPassOptions,
  "rootDir" | "slugs" | "limit" | "balanced" | "dryRun"
>;
export type SynthesizePolitiesOptions = BatchPassOptions;

function scorePolityPriority(seed: SlottedPolitySeed): number {
  const duration = Math.max(5, seed.to - seed.from + 1);
  let score = Math.log10(Math.max(10, seed.maxAreaKm2)) * 2 + Math.log10(duration);
  if (seed.qid) score += 2.2;
  if (seed.wikipediaTitle) score += 2.0;
  if (seed.seshatId) score += 1.0;
  if (seed.from < 1945) score += 1.5;
  return score;
}

function classifyEraBucket(fromYear: number): 0 | 1 | 2 {
  if (fromYear < 0) return 0;
  if (fromYear <= 1450) return 1;
  return 2;
}

function interleaveByEra(items: readonly SlottedPolitySeed[]): SlottedPolitySeed[] {
  const buckets: [SlottedPolitySeed[], SlottedPolitySeed[], SlottedPolitySeed[]] = [[], [], []];
  for (const item of items) buckets[classifyEraBucket(item.from)].push(item);
  const out: SlottedPolitySeed[] = [];
  let idx = 0;
  while (out.length < items.length) {
    for (const bucket of buckets) {
      const pick = bucket[idx];
      if (pick) out.push(pick);
    }
    idx += 1;
  }
  return out;
}

/**
 * Select a polity target batch either by explicit slugs, balanced world-region + era round-robin,
 * or descending prominence score.
 */
function selectPolityBatch(
  slotted: readonly SlottedPolitySeed[],
  opts: Pick<PolityBatchOptions, "slugs" | "limit" | "balanced">,
): SlottedPolitySeed[] {
  if (opts.slugs && opts.slugs.length > 0) {
    const bySlug = new Map(slotted.map((p) => [p.slug, p]));
    return opts.slugs.map((slug) => {
      const found = bySlug.get(slug);
      if (!found) throw new Error(`Unknown polity slug "${slug}".`);
      return found;
    });
  }

  const ranked = [...slotted].sort(
    (a, b) => scorePolityPriority(b) - scorePolityPriority(a) || a.slug.localeCompare(b.slug),
  );
  const limit = opts.limit ?? ranked.length;
  if (!opts.balanced) return ranked.slice(0, limit);

  const regionalQueues = WORLD_REGIONS.map((region) =>
    interleaveByEra(ranked.filter((p) => p.region === region)),
  );
  const selected: SlottedPolitySeed[] = [];
  let round = 0;
  while (selected.length < limit) {
    let addedInRound = false;
    for (const queue of regionalQueues) {
      const candidate = queue[round];
      if (!candidate) continue;
      selected.push(candidate);
      addedInRound = true;
      if (selected.length >= limit) break;
    }
    if (!addedInRound) break;
    round += 1;
  }
  return selected;
}

async function filterMissingKeys(
  vault: Vault,
  source: "wikidata" | "wikipedia",
  keys: readonly string[],
): Promise<string[]> {
  const missing: string[] = [];
  for (const key of keys) {
    const res = await vault.get(source, key);
    if (res.status !== "hit") missing.push(key);
  }
  return missing;
}

function collectLinkedQidsFromSummary(wd: WikidataSummary): Qid[] {
  return [
    ...(wd.capitalQids?.slice(0, 3) ?? []),
    ...(wd.languageQids?.slice(0, 3) ?? []),
    ...(wd.govFormQids?.slice(0, 2) ?? []),
    ...(wd.religionQids?.slice(0, 2) ?? []),
    ...(wd.currencyQids?.slice(0, 2) ?? []),
    ...(wd.replacesQids?.slice(0, 4) ?? []),
    ...(wd.replacedByQids?.slice(0, 4) ?? []),
    ...(wd.followsQids?.slice(0, 4) ?? []),
    ...(wd.followedByQids?.slice(0, 4) ?? []),
    ...(wd.headOfStateQids?.slice(0, 6) ?? []),
    ...(wd.headOfGovQids?.slice(0, 4) ?? []),
  ];
}

function isDirectEnWikiTitle(title: string | undefined): title is string {
  return Boolean(title && !/^[a-z-]+\.wikipedia\.org\//i.test(title));
}

async function loadSpanFittingWikidata(
  vault: Vault,
  seed: SlottedPolitySeed,
  linkedQids: Set<Qid>,
  imageTitles: Set<string>,
): Promise<WikidataSummary | undefined> {
  if (!seed.qid) return undefined;
  const hit = await vault.get("wikidata", seed.qid);
  if (hit.status !== "hit") return undefined;
  const parsedWd = summarizeWikidataEntity(parseWikidataEntity(hit.bytes));
  if (!wikidataEntityFitsSpan(parsedWd, seed)) return undefined;
  for (const q of collectLinkedQidsFromSummary(parsedWd)) linkedQids.add(q);
  if (parsedWd.imageFileTitle) imageTitles.add(parsedWd.imageFileTitle);
  return parsedWd;
}

async function inspectPolityHarvestSeed(
  vault: Vault,
  seed: SlottedPolitySeed,
  linkedQids: Set<Qid>,
  wikiTitles: Set<string>,
  imageTitles: Set<string>,
): Promise<void> {
  const wd = await loadSpanFittingWikidata(vault, seed, linkedQids, imageTitles);
  const bundle = await resolvePolityWikiBundle(vault, seed, wd);
  if (isDirectEnWikiTitle(seed.wikipediaTitle)) wikiTitles.add(seed.wikipediaTitle);
  const chosenTitle = bundle.title ?? seed.wikipediaTitle ?? wd?.sitelinks.enwiki;
  if (!bundle.article && isDirectEnWikiTitle(chosenTitle)) wikiTitles.add(chosenTitle);
}

async function collectPolityHarvestNeeds(vault: Vault, batch: readonly SlottedPolitySeed[]) {
  const linkedQids = new Set<Qid>();
  const wikiTitles = new Set<string>();
  const imageTitles = new Set<string>();

  for (const seed of batch) {
    await inspectPolityHarvestSeed(vault, seed, linkedQids, wikiTitles, imageTitles);
  }

  const missingLinkedQids = (await filterMissingKeys(vault, "wikidata", [...linkedQids])) as Qid[];
  const missingWikiKeys = await filterMissingKeys(
    vault,
    "wikipedia",
    [...wikiTitles].map((t) => `en:${t}`),
  );
  const missingWikiTitles = missingWikiKeys.map((k) => k.slice(3));
  return { missingLinkedQids, missingWikiTitles, imageTitles: [...imageTitles] };
}

/**
 * Harvest missing Wikidata summaries, linked entities, English Wikipedia articles, and Commons
 * frontispiece images into `data/vault` for a selected batch of Cliopatria polities.
 */
export async function runHarvestPolities(opts: PolityBatchOptions = {}): Promise<{
  targets: number;
  qidFetched: number;
  wikiPinned: number;
  commonsPinned: number;
}> {
  const rootDir = opts.rootDir ?? process.cwd();
  const strat = loadCliopatriaStratigraphy(join(rootDir, "data/raw/cliopatria-v0.2.0.zip"));
  const slotted = assignPolitySlugs(strat.polities);
  const batch = selectPolityBatch(slotted, opts);

  const vaultDir = join(rootDir, "data/vault");
  mkdirSync(vaultDir, { recursive: true });
  const vault = new Vault(vaultDir);
  try {
    const seedQids = [...new Set(batch.map((p) => p.qid).filter((q): q is Qid => Boolean(q)))];
    const missingSeedQids = (await filterMissingKeys(vault, "wikidata", seedQids)) as Qid[];
    let qidFetched = 0;
    if (!opts.dryRun && missingSeedQids.length > 0) {
      qidFetched += (await fetchWikidataQidsIntoVault(vault, missingSeedQids)).pinned;
    }

    const needs = await collectPolityHarvestNeeds(vault, batch);
    if (opts.dryRun) {
      console.log(
        `Harvest polities (dry-run): targets=${batch.length}, missingSeedQids=${missingSeedQids.length}, missingLinkedQids=${needs.missingLinkedQids.length}, missingWiki=${needs.missingWikiTitles.length}, imageCandidates=${needs.imageTitles.length}`,
      );
      return { targets: batch.length, qidFetched: 0, wikiPinned: 0, commonsPinned: 0 };
    }

    if (needs.missingLinkedQids.length > 0) {
      qidFetched += (await fetchWikidataQidsIntoVault(vault, needs.missingLinkedQids)).pinned;
    }
    const wikiRes =
      needs.missingWikiTitles.length > 0
        ? await fetchWikipediaTitlesIntoVault(vault, needs.missingWikiTitles, "en")
        : { pinned: 0, skipped: 0, failed: [] as string[] };
    if (wikiRes.failed.length > 0) {
      console.warn(
        `Wikipedia misses (${wikiRes.failed.length}): ${wikiRes.failed.slice(0, 5).join("; ")}`,
      );
    }
    const wikiPinned = wikiRes.pinned;
    const commonsPinned =
      needs.imageTitles.length > 0
        ? await harvestCommonsFilesIntoVault(vault, needs.imageTitles)
        : 0;

    console.log(
      `Harvested polities: targets=${batch.length}, qidsFetched=${qidFetched}, wikiPinned=${wikiPinned}, commonsPinned=${commonsPinned}`,
    );
    return { targets: batch.length, qidFetched, wikiPinned, commonsPinned };
  } finally {
    vault.close();
  }
}

function computePolityEvidenceHash(ctx: PolityEvidenceInput): string {
  const selectedHeadings = selectPriorityWikiSections(ctx.wp)
    .slice(0, 8)
    .map((s) => s.heading);
  const payload = {
    promptVersion: POLITY_PROMPT_VERSION,
    id: ctx.seed.id,
    slug: ctx.seed.slug,
    name: ctx.seed.name,
    span: [ctx.seed.from, ctx.seed.to, ctx.seed.peakYear],
    maxAreaKm2: Math.round(ctx.seed.maxAreaKm2),
    qid: ctx.seed.qid ?? null,
    seshatId: ctx.seed.seshatId ?? null,
    facts: ctx.facts,
    predecessors: ctx.predecessors.map((p) => p.name),
    successors: ctx.successors.map((s) => s.name),
    rulers: ctx.rulers.map((r) => [r.name, r.role ?? "", r.dateLabel ?? ""]),
    cities: ctx.cities.slice(0, 6).map((c) => c.name),
    languages: ctx.languages.slice(0, 6).map((l) => l.name),
    archives: ctx.archives.slice(0, 4).map((a) => a.title),
    dossiers: ctx.relatedDossiers.slice(0, 3).map((d) => d.title),
    wpTitle: ctx.wpTitle ?? null,
    wpLead: ctx.wp?.leadSummary ?? null,
    wpLeads: ctx.wp?.leadParagraphs.slice(0, 3).map((p) => p.text) ?? [],
    selectedHeadings,
    allowedSources: [...ctx.allowedSourceIds].sort(),
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export interface EvidenceTierSpec {
  tier: "sparse" | "medium" | "rich";
  wikiChars: number;
  sectionCount: number;
  maxOverview: number;
  allowCloserLook: boolean;
  maxTurningPoints: number;
}

export function measurePolityEvidenceTier(ctx: PolityEvidenceInput): EvidenceTierSpec {
  const leadChars = ctx.wp
    ? ctx.wp.leadParagraphs.length > 0
      ? ctx.wp.leadParagraphs.slice(0, 3).reduce((acc, p) => acc + p.text.length, 0)
      : ctx.wp.leadSummary.length
    : 0;
  const slices = collectArticleSectionSlices(ctx.wp);
  const sectionChars = slices.reduce((acc, s) => acc + s.body.length, 0);
  const wikiChars = leadChars + sectionChars;
  const sectionCount = slices.length;

  const hasMediumEvidence =
    Boolean(ctx.wp) && (wikiChars >= 1200 || (wikiChars >= 950 && sectionCount >= 1));
  if (!hasMediumEvidence) {
    return {
      tier: "sparse",
      wikiChars,
      sectionCount,
      maxOverview: 2,
      allowCloserLook: false,
      maxTurningPoints: 3,
    };
  }
  if (wikiChars < 3500 || sectionCount < 2) {
    return {
      tier: "medium",
      wikiChars,
      sectionCount,
      maxOverview: 3,
      allowCloserLook: true,
      maxTurningPoints: 4,
    };
  }
  return {
    tier: "rich",
    wikiChars,
    sectionCount,
    maxOverview: 4,
    allowCloserLook: true,
    maxTurningPoints: 5,
  };
}

export function formatWikiExcerpts(ctx: PolityEvidenceInput): string[] {
  if (!ctx.wp) return ["Wikipedia excerpt: none pinned (rely strictly on Wikidata/atlas facts)."];
  return [
    `Wikipedia article: ${ctx.wpTitle ?? ctx.wp.title}`,
    ...(ctx.wp.leadSummary ? [`Wikipedia lead summary: ${ctx.wp.leadSummary}`] : []),
    ...(ctx.wp.infoboxFacts?.length
      ? ["Wikipedia infobox facts:", ...ctx.wp.infoboxFacts.map((f) => `- ${f}`)]
      : []),
    ...ctx.wp.leadParagraphs.slice(0, 3).map((p, i) => `Lead paragraph ${i + 1}: ${p.text}`),
    ...collectArticleSectionSlices(ctx.wp).map((s) => `Section "${s.heading}": ${s.body}`),
  ];
}

export function formatPolityLinksSummary(ctx: PolityEvidenceInput): string[] {
  const lines: string[] = [];
  if (ctx.predecessors.length) {
    lines.push(`Predecessors: ${ctx.predecessors.map((p) => p.name).join("; ")}`);
  }
  if (ctx.successors.length) {
    lines.push(`Successors: ${ctx.successors.map((s) => s.name).join("; ")}`);
  }
  if (ctx.rulers.length) {
    const names = ctx.rulers
      .slice(0, 8)
      .map((r) => `${r.name}${r.dateLabel ? ` (${r.dateLabel})` : ""}`);
    lines.push(`Named figures/rulers: ${names.join("; ")}`);
  }
  if (ctx.cities.length) {
    lines.push(
      `Cities inside footprint: ${ctx.cities
        .slice(0, 6)
        .map((c) => c.name)
        .join(", ")}`,
    );
  }
  if (ctx.languages.length) {
    const langs = ctx.languages.slice(0, 6).map((l) => `${l.name} (${l.family})`);
    lines.push(`Languages mapped nearby: ${langs.join(", ")}`);
  }
  if (ctx.archives.length) {
    const archs = ctx.archives
      .slice(0, 4)
      .map((a) => `${a.title} (${formatYearSpan(a.year, a.year)})`);
    lines.push(`Primary archives nearby: ${archs.join("; ")}`);
  }
  const inSpanDossiers = ctx.relatedDossiers.filter(
    (d) => d.focalYear >= ctx.seed.from - 50 && d.focalYear <= ctx.seed.to + 50,
  );
  if (inSpanDossiers.length) {
    lines.push(
      `Neighboring dossiers (DIFFERENT polities/eras — context only, NEVER attribute their events, rulers, or scholars to ${ctx.seed.name}): ${inSpanDossiers
        .slice(0, 3)
        .map((d) => `${d.title} (${d.eraLabel})`)
        .join("; ")}`,
    );
  }
  return lines;
}

function collectEvidenceTierBanner(tier: EvidenceTierSpec): string {
  if (tier.tier === "sparse") {
    return `EVIDENCE TIER: SPARSE (${tier.wikiChars} wiki chars, ${tier.sectionCount} sections) — HARD LIMITS: write ONLY 1–2 concise overview paragraphs (MAX 2), OMIT "closerLook", write ONLY 2–3 turningPoints (MAX 3). Use ONLY facts explicitly printed in this EVIDENCE PACKET; never import unmentioned tribes, rulers, rivers, coinage, taxes, or sieges from memory.`;
  }
  if (tier.tier === "medium") {
    return `EVIDENCE TIER: MEDIUM (${tier.wikiChars} wiki chars, ${tier.sectionCount} sections) — HARD LIMITS: write 2–3 overview paragraphs (MAX 3), include "closerLook" ONLY if explicitly stated in this packet, write 2–4 turningPoints (MAX 4).`;
  }
  return `EVIDENCE TIER: RICH (${tier.wikiChars} wiki chars, ${tier.sectionCount} sections) — write 3–4 full overview paragraphs, optional "closerLook" strictly grounded in this packet, 3–5 turningPoints.`;
}

export function formatPolityHeader(ctx: PolityEvidenceInput): string[] {
  const { seed } = ctx;
  return [
    `Polity: ${seed.name}`,
    `Slug: ${seed.slug}`,
    `Region: ${REGION_LABELS[seed.region]}`,
    `Lifespan: ${formatYearSpan(seed.from, seed.to)} (from=${seed.from}, to=${seed.to}, peakYear=${seed.peakYear})`,
    `Mapped peak footprint: ${Math.max(1, Math.round(seed.maxAreaKm2)).toLocaleString("en-US")} km² around (${seed.coords[0].toFixed(2)}, ${seed.coords[1].toFixed(2)})`,
    `Allowed citation IDs (use EXACT strings): ${[...ctx.allowedSourceIds].join(", ")}`,
  ];
}

function formatPolityUserPrompt(ctx: PolityEvidenceInput, tier: EvidenceTierSpec): string {
  const header = [collectEvidenceTierBanner(tier), ...formatPolityHeader(ctx)];
  const factsLines = ctx.facts.map((f) => `- ${f.label}: ${f.value}`);
  const linkLines = formatPolityLinksSummary(ctx);

  return [
    "EVIDENCE PACKET:",
    ...header,
    "",
    "Structured facts:",
    ...factsLines,
    ...(linkLines.length ? ["", ...linkLines] : []),
    "",
    ...formatWikiExcerpts(ctx),
  ].join("\n");
}

function normalizeTurningPointYear(raw: unknown): number | undefined {
  if (typeof raw !== "number" || !Number.isInteger(raw)) return undefined;
  if (raw === 0 || raw < HISTORY_START || raw > HISTORY_END) return undefined;
  return raw;
}

function normalizeDateLabel(raw: unknown, year: number | undefined): unknown {
  if (typeof raw !== "string") return raw;
  const trimmed = raw.trim();
  if (!trimmed || /\b(?:BCE|CE)\b/i.test(trimmed)) return trimmed;
  if (/^(?:c\.\s*)?\d{1,4}(?:[–-]\d{1,4})?$/.test(trimmed)) {
    const era = year !== undefined && year < 0 ? "BCE" : "CE";
    return `${trimmed} ${era}`;
  }
  return trimmed;
}

function cleanOptionalCloserLook(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function checkPolityDraftHygiene(overlay: PolityBriefOverlay, tier: EvidenceTierSpec): string[] {
  const errors: string[] = [];
  if (overlay.overview.length > tier.maxOverview) {
    errors.push(
      `overview: ${tier.tier.toUpperCase()} evidence allows at most ${tier.maxOverview} paragraphs (got ${overlay.overview.length}); cut unattested expansion and stick strictly to supplied facts.`,
    );
  }
  if (!tier.allowCloserLook && overlay.closerLook !== undefined) {
    errors.push(`closerLook: OMIT "closerLook" for SPARSE evidence.`);
  }
  if (overlay.turningPoints.length > tier.maxTurningPoints) {
    errors.push(
      `turningPoints: ${tier.tier.toUpperCase()} evidence allows at most ${tier.maxTurningPoints} items (got ${overlay.turningPoints.length}).`,
    );
  }
  const texts = [
    overlay.headline,
    ...overlay.overview,
    ...(overlay.closerLook ? [overlay.closerLook] : []),
    overlay.connectedWorld,
    ...overlay.turningPoints.flatMap((t) => [t.title, t.detail]),
  ];
  checkProseStringsHygiene(texts, errors);
  return errors;
}

function validateCandidateOverlay(
  rawParsed: unknown,
  seed: SlottedPolitySeed,
  modelSpec: string,
  evidenceSha256: string,
  allowedSourceIds: ReadonlySet<string>,
  tier: EvidenceTierSpec,
): { ok: true; overlay: PolityBriefOverlay } | { ok: false; error: string } {
  if (!rawParsed || typeof rawParsed !== "object" || Array.isArray(rawParsed)) {
    return { ok: false, error: "Response must be a JSON object." };
  }
  const obj = rawParsed as Record<string, unknown>;
  const rawTurns = Array.isArray(obj.turningPoints) ? obj.turningPoints : [];
  const cleanedTurns = rawTurns.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    const tp = { ...(item as Record<string, unknown>) };
    const cleanYear = normalizeTurningPointYear(tp.year);
    if (cleanYear === undefined) delete tp.year;
    else tp.year = cleanYear;
    tp.dateLabel = normalizeDateLabel(tp.dateLabel, cleanYear);
    return tp;
  });
  const closerLook = cleanOptionalCloserLook(obj.closerLook);

  const candidate = {
    schemaVersion: 1,
    slug: seed.slug,
    model: modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256,
    promptVersion: POLITY_PROMPT_VERSION,
    headline: obj.headline,
    overview: obj.overview,
    ...(closerLook ? { closerLook } : {}),
    turningPoints: cleanedTurns,
    connectedWorld: obj.connectedWorld,
    citations: obj.citations,
  };
  const parsed = PolityBriefOverlaySchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  const checked = verifyPolityBriefOverlay(parsed.data, allowedSourceIds);
  if (!checked.ok) return { ok: false, error: checked.errors.join("; ") };
  const hygieneErrors = checkPolityDraftHygiene(parsed.data, tier);
  if (hygieneErrors.length > 0) return { ok: false, error: hygieneErrors.join("; ") };
  return { ok: true, overlay: parsed.data };
}

export interface SynthesisWorkItem {
  ctx: PolityEvidenceInput;
  evidenceSha256: string;
}

function formatRepairPrompt(userPrompt: string, rawParsed: unknown, error: string): string {
  const lengths: string[] = [];
  if (rawParsed && typeof rawParsed === "object" && !Array.isArray(rawParsed)) {
    const obj = rawParsed as Record<string, unknown>;
    if (typeof obj.headline === "string") lengths.push(`headline=${obj.headline.length}/160`);
    if (typeof obj.closerLook === "string") lengths.push(`closerLook=${obj.closerLook.length}/340`);
    if (typeof obj.connectedWorld === "string") {
      lengths.push(`connectedWorld=${obj.connectedWorld.length}/400`);
    }
    if (Array.isArray(obj.overview)) {
      obj.overview.forEach((p, i) => {
        if (typeof p === "string") lengths.push(`overview[${i}]=${p.length}/750`);
      });
    }
  }
  const diag = lengths.length ? `\nField char lengths: ${lengths.join(", ")}` : "";
  const draft = JSON.stringify(rawParsed ?? null);
  return `${userPrompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION:\n${error}${diag}\n\nPREVIOUS DRAFT JSON:\n${draft}\n\nRevise ONLY the failing parts (strictly obey allowed citation IDs, char limits, zero banned AI words, and no trailing "c."/"ca.") and return valid JSON.`;
}

async function generateAndRepairOverlay(
  item: SynthesisWorkItem,
  modelSpec: string,
  state: TelemetryState,
  fallback?: string | readonly string[],
  reasoningEffort: "low" | "medium" | "high" | "max" = "low",
): Promise<PolityBriefOverlay> {
  const tier = measurePolityEvidenceTier(item.ctx);
  const userPrompt = formatPolityUserPrompt(item.ctx, tier);
  const isPool = Array.isArray(fallback) && fallback.length > 0;
  const retryOpts = isPool
    ? { retries: 0, retryDelayMs: 0, timeoutMs: 150_000 }
    : { retries: 3, retryDelayMs: 1200, timeoutMs: 90_000 };
  const repairRetryOpts = isPool
    ? retryOpts
    : { retries: 2, retryDelayMs: 1200, timeoutMs: 90_000 };
  const first = await completeOverlayJson(
    {
      modelSpec,
      systemPrompt: POLITY_SYSTEM_PROMPT,
      userPrompt,
      temperature: 0.55,
      maxTokens: 4000,
      reasoningEffort,
      ...retryOpts,
    },
    item.ctx.seed.slug,
    fallback,
  );
  let callUsd = recordUsage(state, first.usage, first.modelSpec);
  const v1 = validateCandidateOverlay(
    first.parsed,
    item.ctx.seed,
    first.modelSpec,
    item.evidenceSha256,
    item.ctx.allowedSourceIds,
    tier,
  );
  if (v1.ok) {
    logCallCost(item.ctx.seed.slug, first.usage, callUsd);
    return v1.overlay;
  }

  const repairPrompt = formatRepairPrompt(userPrompt, first.parsed, v1.error);
  const repairFallback = isPool
    ? [...new Set([modelSpec, ...fallback].filter((m) => m !== first.modelSpec))]
    : fallback;
  const second = await completeOverlayJson(
    {
      modelSpec: first.modelSpec,
      systemPrompt: POLITY_SYSTEM_PROMPT,
      userPrompt: repairPrompt,
      temperature: 0.35,
      maxTokens: 4000,
      reasoningEffort,
      ...repairRetryOpts,
    },
    item.ctx.seed.slug,
    repairFallback,
  );
  callUsd += recordUsage(state, second.usage, second.modelSpec);
  const v2 = validateCandidateOverlay(
    second.parsed,
    item.ctx.seed,
    second.modelSpec,
    item.evidenceSha256,
    item.ctx.allowedSourceIds,
    tier,
  );
  logCallCost(item.ctx.seed.slug, second.usage, callUsd, true);
  if (!v2.ok) throw new Error(`Validation failed after repair: ${v2.error}`);
  return v2.overlay;
}

/** Load Cliopatria, local archives, seed dossiers, and polity lookup env for batch synthesis passes. */
export async function loadPolityEnvForSynthesis(rootDir: string, vault: Vault) {
  const rawDir = join(rootDir, "data/raw");
  const strat = loadCliopatriaStratigraphy(join(rawDir, "cliopatria-v0.2.0.zip"));
  const { cities, languages } = loadReferenceLayers(rawDir);
  const localCorpus = loadLocalArchivesCorpus();
  const seedContent = await buildSeedContent(vault, localCorpus.excerpts, {
    applySynthesis: false,
  });
  const archivesIndex = buildArchivesIndexData(
    process.env.PALIMPSEST_BUILD_TIME ?? "2026-01-01T00:00:00.000Z",
    localCorpus,
    seedContent,
  );
  const env = preparePolityCompilationEnv({
    rawPolities: strat.polities,
    cells: strat.cells,
    dossiers: seedContent.dossiers,
    entitySummaries: seedContent.entitySummaries,
    cities,
    languages,
    archivesIndex,
  });
  return { strat, seedContent, ...env };
}

async function collectPolityWorkQueue(
  rootDir: string,
  vault: Vault,
  opts: PolityBatchOptions,
  shouldSkip: (item: SynthesisWorkItem) => Promise<boolean>,
  preSkipSlugs?: ReadonlySet<string>,
): Promise<{ queue: SynthesisWorkItem[]; skipped: number }> {
  const { slotted, lookup, catalog } = await loadPolityEnvForSynthesis(rootDir, vault);
  const candidates =
    preSkipSlugs && preSkipSlugs.size > 0
      ? slotted.filter((s) => !preSkipSlugs.has(s.slug))
      : slotted;
  const batch = selectPolityBatch(candidates, opts);
  const wdCache = new Map<Qid, WikidataSummary | null>();
  const queue: SynthesisWorkItem[] = [];
  let skipped = 0;

  for (const seed of batch) {
    const { ctx } = await buildPolityEvidenceContext(seed, vault, lookup, catalog, wdCache);
    const evidenceSha256 = computePolityEvidenceHash(ctx);
    const item: SynthesisWorkItem = { ctx, evidenceSha256 };
    if (await shouldSkip(item)) {
      skipped += 1;
      continue;
    }
    queue.push(item);
  }
  return { queue, skipped };
}

export async function collectNonSparsePolityPassQueue(
  rootDir: string,
  vault: Vault,
  opts: SynthesizePolitiesOptions,
  passId: string,
  promptVersion: string,
  includeSparse = false,
): Promise<{ queue: SynthesisWorkItem[]; skipped: number; skippedSparse: number }> {
  let skippedSparse = 0;
  const preSkipSlugs =
    opts.limit !== undefined && !opts.force && !opts.slugs
      ? vault.getPinnedSlugsForPass("polity", passId, promptVersion)
      : undefined;
  const { queue, skipped } = await collectPolityWorkQueue(
    rootDir,
    vault,
    opts,
    async ({ ctx, evidenceSha256 }) => {
      if (!includeSparse && measurePolityEvidenceTier(ctx).tier === "sparse") {
        skippedSparse += 1;
        return true;
      }
      if (opts.force) return false;
      const existing = await vault.getEnrichmentPass("polity", ctx.seed.slug, passId);
      return Boolean(
        existing &&
          existing.evidenceSha256 === evidenceSha256 &&
          existing.promptVersion === promptVersion,
      );
    },
    preSkipSlugs,
  );
  return { queue, skipped, skippedSparse };
}

async function prepareWorkQueue(
  rootDir: string,
  vault: Vault,
  opts: SynthesizePolitiesOptions,
): Promise<{ queue: SynthesisWorkItem[]; skipped: number }> {
  return collectPolityWorkQueue(rootDir, vault, opts, async ({ ctx, evidenceSha256 }) => {
    if (opts.force) return false;
    const existing = await vault.getPolitySynthesis(ctx.seed.slug);
    return Boolean(
      existing &&
        existing.evidenceSha256 === evidenceSha256 &&
        existing.promptVersion === POLITY_PROMPT_VERSION,
    );
  });
}

async function runWorkItem(
  item: SynthesisWorkItem,
  vault: Vault,
  modelSpec: string,
  state: TelemetryState,
  fallback?: string | readonly string[],
  reasoningEffort: "low" | "medium" | "high" | "max" = "low",
): Promise<void> {
  const overlay = await generateAndRepairOverlay(item, modelSpec, state, fallback, reasoningEffort);
  await vault.putPolitySynthesis(overlay);
}

/**
 * Synthesize crisp, evidence-pinned `PolityBriefOverlay` records into `data/vault` using Z.AI prefix
 * caching or OpenCode pool rotation and live USD budget protection.
 */
export async function runSynthesizePolities(opts: SynthesizePolitiesOptions = {}): Promise<{
  synthesized: number;
  skipped: number;
  failed: string[];
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  estimatedUsd: number;
}> {
  const rootDir = opts.rootDir ?? process.cwd();
  const selector = createModelSelector(opts, DEFAULT_SYNTHESIS_MODEL);
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(5, opts.concurrency ?? 3));
  const maxUsd = opts.maxUsd ?? 4.5;
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const { queue, skipped } = await prepareWorkQueue(rootDir, vault, opts);
    if (opts.dryRun || queue.length === 0) {
      console.log(
        `Polity synthesis${opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped}, model=${selector.summary}`,
      );
      return {
        synthesized: 0,
        skipped,
        failed: [],
        promptTokens: 0,
        cachedTokens: 0,
        completionTokens: 0,
        estimatedUsd: 0,
      };
    }

    const state = createTelemetryState();
    const warmupNote = selector.isOpencodePool ? "" : "warmup #1 solo then ";

    console.log(
      `Polity synthesis [${POLITY_PROMPT_VERSION}] -> ${selector.summary}: running ${queue.length} (skipped=${skipped}), ${warmupNote}concurrency=${concurrency}, budget cap=$${maxUsd.toFixed(2)}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      (item) => {
        const picked = selector.pick();
        const fallback =
          picked.fallbackModels.length > 0 ? picked.fallbackModels : opts.fallbackModelSpec;
        return runWorkItem(item, vault, picked.modelSpec, state, fallback, reasoningEffort);
      },
      (item) => item.ctx.seed.slug,
      selector.isOpencodePool,
    );

    const cachePct =
      state.promptTokens > 0 ? ((state.cachedTokens / state.promptTokens) * 100).toFixed(1) : "0.0";
    console.log(
      `Polity synthesis complete: synthesized=${state.synthesized}, skipped=${skipped}, failed=${state.failed.length}, promptTokens=${state.promptTokens} (cached=${state.cachedTokens}, ${cachePct}%), completionTokens=${state.completionTokens}, estUsd=$${state.totalUsd.toFixed(4)}`,
    );
    if (state.budgetHalted) {
      console.warn(`Stopped early upon reaching --max-usd $${maxUsd.toFixed(2)} cap.`);
    }
    return {
      synthesized: state.synthesized,
      skipped,
      failed: state.failed,
      promptTokens: state.promptTokens,
      cachedTokens: state.cachedTokens,
      completionTokens: state.completionTokens,
      estimatedUsd: state.totalUsd,
    };
  } finally {
    vault.close();
  }
}
