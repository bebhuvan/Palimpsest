import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  type Dossier,
  type EnrichmentDomain,
  EnrichmentPassRecordSchema,
  type EnrichmentTargetKind,
  type EntityRecord,
  formatYear,
  type HistoricalBeliefSite,
  type HistoricalConflict,
  type HistoricalDiscovery,
  type HistoricalVoice,
  type ModelAttribution,
  type Qid,
  REGION_LABELS,
  type SourceCitation,
  THEMATIC_INSIGHT_META,
  THEMATIC_INSIGHT_THEMES,
  type ThematicInsightEntry,
  ThematicInsightPayloadSchema,
  type ThematicInsightShard,
  ThematicInsightShardSchema,
  type ThematicInsightTheme,
  verifyEnrichmentPassRecord,
  WORLD_REGIONS,
  type WorldRegion,
} from "@palimpsest/schema";
import { trimCleanSentences } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { CORE_DOSSIER_SPECS } from "./catalogs/core/core-catalog.ts";
import {
  type CatalogSeedRef,
  type CuratedSeedEntry,
  cur,
  FOOD_MEDICINE_SEEDS,
  INVENTIONS_OBJECTS_SEEDS,
  LAWS_TRIALS_SEEDS,
  LOVE_GRIEF_SEEDS,
  ref,
  type ThemeSeedEntry,
} from "./catalogs/core/insight-seeds-p9.ts";
import { BELIEF_CATALOG } from "./catalogs/layers/belief-catalog.ts";
import { CONFLICT_CATALOG } from "./catalogs/layers/conflict-catalog.ts";
import { DISCOVERY_CATALOG } from "./catalogs/layers/discovery-catalog.ts";
import { VOICE_CATALOG } from "./catalogs/layers/voice-catalog.ts";
import {
  buildMultiArticleEvidencePacket,
  formatEvidencePacketPrompt,
  type MultiArticleEvidencePacket,
  toWikiCitationId,
} from "./evidence-packet.ts";
import { extractAttestedYears } from "./grounding-gate.ts";
import {
  type BatchPassOptions,
  checkProseStringsHygiene,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  isBannedModel,
  runBoundedConcurrency,
  runTwoStageAnthropicBatch,
  selectBalancedBatch,
} from "./llm-batch.ts";

const INSIGHT_PROMPT_VERSION = "insight-v1.0";
const DEFAULT_INSIGHT_MODEL = "anthropic/claude-sonnet-5-5";
const INSIGHT_MAX_BYTES = 245 * 1024;
const MULTILINGUAL_LANGS = ["zh", "ar", "es", "fr", "hi", "ta", "fa"] as const;

interface ThemeSpec {
  passId: string;
  domain: EnrichmentDomain;
  promptFocus: string;
}

const INSIGHT_THEME_CONFIG: Readonly<Record<ThematicInsightTheme, ThemeSpec>> = {
  "multilingual-contrasts": {
    passId: "insights.multilingual-contrasts",
    domain: "critique",
    promptFocus:
      "Compare how non-English Wikipedia traditions in BLOCK C differ in periodization, moral emphasis, terminology, heroes, or blind spots versus English historiography in BLOCK A.",
  },
  "blood-wars-shocks": {
    passId: "insights.blood-wars-shocks",
    domain: "society",
    promptFocus:
      "Examine the structural shock: logistics, disease vectors, ecological collapses, coerced labor, civilian costs, or institutional aftermath—never romanticizing war or ranking cruelty.",
  },
  "money-economics": {
    passId: "insights.money-economics",
    domain: "exchange",
    promptFocus:
      "Focus on tangible economic plumbing: mint alloys, credit instruments, taxes, peasant/artisan livelihoods, irrigation commons, prices, or contraband circuits.",
  },
  "mind-science-folklore": {
    passId: "insights.mind-science-folklore",
    domain: "mind",
    promptFocus:
      "Highlight intellectual breakthroughs, astronomical/mathematical instruments, medical or philosophical disputes, heterodox critiques, scripts, or folk epics grounded in the evidence.",
  },
  "follies-satire-absurdities": {
    passId: "insights.follies-satire-absurdities",
    domain: "critique",
    promptFocus:
      "Write with dry, literate wit grounded strictly in primary evidence: expose the absurd mechanics, speculative mania, bureaucratic hubris, court-jester inversion, or street-level lampoon attested in the record. Zero slapstick exaggeration, zero invented quotes, and zero AI clichés ('not merely X; it was Y').",
  },
  "great-minds-philosophy": {
    passId: "insights.great-minds-philosophy",
    domain: "mind",
    promptFocus:
      "State the precise conceptual stakes: pinpoint the exact argument, logical paradox, metaphysical premise, or orthodox dogma the thinker broke, grounded in their attested treatise, dialogue, or historical controversy rather than generic biography.",
  },
  "frightful-wars-reckonings": {
    passId: "insights.frightful-wars-reckonings",
    domain: "society",
    promptFocus:
      "Deliver an unflinching structural accounting of logistics, civilian toll, famine policy, coerced extraction, and primary survivor or dissenting testimonies—zero glorification, zero melodrama, and zero ranking of suffering.",
  },
  "love-grief-private-life": {
    passId: "insights.love-grief-private-life",
    domain: "society",
    promptFocus:
      "Center private human experience attested in letters home, marriage contracts, elegies, lullabies, exile diaries, or family budgets—highlight concrete personal stakes, household economics, and lived emotion without melodrama.",
  },
  "food-medicine-chemistry": {
    passId: "insights.food-medicine-chemistry",
    domain: "material",
    promptFocus:
      "Trace concrete biological, culinary, pharmacological, or chemical mechanisms: domesticated crops, fermentation microbes, refining vessels, surgical instruments, quarantine wards, or alchemy becoming quantitative chemistry.",
  },
  "laws-trials-dissent": {
    passId: "insights.laws-trials-dissent",
    domain: "critique",
    promptFocus:
      "Pinpoint the exact statutory clause, courtroom clash, tax burden, petition demand, or strike action—name specific defendants, jurists, charters, or guilds attested in the record.",
  },
  "inventions-everyday-objects": {
    passId: "insights.inventions-everyday-objects",
    domain: "material",
    promptFocus:
      "Explain how the object actually worked—raw materials, mechanical or chemical leap, workshop lineage, and the practical barrier it broke when moving into everyday household or civic hands.",
  },
};

const THEME_TARGET_KIND: Readonly<Record<ThematicInsightTheme, EnrichmentTargetKind>> = {
  "multilingual-contrasts": "dossier",
  "blood-wars-shocks": "conflict",
  "money-economics": "dossier",
  "mind-science-folklore": "discovery",
  "follies-satire-absurdities": "voice",
  "great-minds-philosophy": "discovery",
  "frightful-wars-reckonings": "conflict",
  "love-grief-private-life": "voice",
  "food-medicine-chemistry": "discovery",
  "laws-trials-dissent": "voice",
  "inventions-everyday-objects": "discovery",
};

export interface InsightPassRegistrySpec {
  theme: ThematicInsightTheme;
  passId: string;
  targetKind: EnrichmentTargetKind;
  domain: EnrichmentDomain;
  promptVersion: string;
  description: string;
}

export const INSIGHT_PASS_SPECS: readonly InsightPassRegistrySpec[] = THEMATIC_INSIGHT_THEMES.map(
  (theme) => ({
    theme,
    passId: INSIGHT_THEME_CONFIG[theme].passId,
    targetKind: THEME_TARGET_KIND[theme],
    domain: INSIGHT_THEME_CONFIG[theme].domain,
    promptVersion: INSIGHT_PROMPT_VERSION,
    description: THEMATIC_INSIGHT_META[theme].subtitle,
  }),
);

interface InsightTarget {
  theme: ThematicInsightTheme;
  targetKind: ThematicInsightEntry["targetKind"];
  slug: string;
  title: string;
  region: WorldRegion;
  year: number;
  qid?: Qid | undefined;
  wpTitle?: string | undefined;
  relatedWpTitles?: readonly string[] | undefined;
  dossierSlug?: string | undefined;
  entitySlug?: string | undefined;
  politySlug?: string | undefined;
  langs: readonly string[];
  seedSummary: string;
  score: number;
}

interface PreparedInsightItem {
  target: InsightTarget;
  packet: MultiArticleEvidencePacket;
  allowedSourceIds: ReadonlySet<string>;
  attestedYears: ReadonlySet<number>;
  evidenceSha256: string;
  userPrompt: string;
}

const INSIGHT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["angle", "insight", "citations"],
  properties: {
    angle: { type: "string" },
    insight: { type: "string" },
    primaryHook: { type: "string" },
    contrastLangs: { type: "array", items: { type: "string" } },
    citations: { type: "array", items: { type: "string" } },
  },
};

const INSIGHT_BASE_SYSTEM_PROMPT = `You write razor-sharp, concrete, non-euphemistic thematic historical briefs for Palimpsest.
Use ONLY facts, mechanisms, quotes, scripts, institutions, and years explicitly attested in the evidence packet.
Guardrails:
- Zero AI clichés ("tapestry", "testament", "beacon", "vibrant", "complex interplay", "pivotal", "not merely X; it was Y", "more brutally than"). Where sources disagree or doubt remains, present competing interpretations plainly as they stand.
- Zero meta-prompt phrases ("evidence packet", "the dossier", "supplied notes", "Wikipedia article says", "the notes show").
- Zero parenthetical citations like "Smith (2012)".
- Cite ONLY exact IDs copied verbatim from ALLOWED CITATION IDS.`;

function buildThemeContextBlock(theme: ThematicInsightTheme): string {
  const spec = INSIGHT_THEME_CONFIG[theme];
  const meta = THEMATIC_INSIGHT_META[theme];
  return [
    `THEME: ${meta.label}`,
    `FOCUS: ${spec.promptFocus}`,
    `OUTPUT JSON SHAPE:`,
    `- "angle": 8-150 chars sharp thematic thesis title naming specific actors, institutions, or contrasting traditions.`,
    `- "insight": 60-850 chars (2-4 lucid sentences) explaining concrete mechanics, evidence, or cross-language divergence.`,
    `- "primaryHook": OPTIONAL 15-260 chars naming an attested primary text, inscription, artifact, tax roll, or chronicler.`,
    `- "contrastLangs": OPTIONAL array of 2-letter language codes ONLY if BLOCK C has concrete non-English insights you actually used.`,
    `- "citations": array of >=1 exact string IDs copied from ALLOWED CITATION IDS.`,
  ].join("\n");
}

function digestSha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function resolveSlugRef(
  targetKind: InsightTarget["targetKind"],
  slug: string,
  dossierSlugs: ReadonlySet<string>,
  entitySlugs: ReadonlySet<string>,
): Pick<InsightTarget, "dossierSlug" | "entitySlug"> {
  if (targetKind === "dossier" && dossierSlugs.has(slug)) return { dossierSlug: slug };
  if (targetKind === "entity" && entitySlugs.has(slug)) return { entitySlug: slug };
  if (dossierSlugs.has(slug)) return { dossierSlug: slug };
  if (entitySlugs.has(slug)) return { entitySlug: slug };
  return {};
}

function toDossierInsightTarget(
  theme: ThematicInsightTheme,
  d: (typeof CORE_DOSSIER_SPECS)[number],
  langs: readonly string[],
  score: number,
): InsightTarget {
  return {
    theme,
    targetKind: "dossier",
    slug: d.slug,
    title: d.title,
    region: d.region,
    year: d.focalYear,
    qid: d.primaryQid,
    wpTitle: d.wpTitle,
    relatedWpTitles: d.entities.map((e) => e.wpTitle),
    dossierSlug: d.slug,
    politySlug: d.hostPolitySlug,
    langs,
    seedSummary: d.headline,
    score,
  };
}

function toEntityInsightTarget(
  theme: ThematicInsightTheme,
  d: (typeof CORE_DOSSIER_SPECS)[number],
  e: (typeof CORE_DOSSIER_SPECS)[number]["entities"][number],
  langs: readonly string[],
  score: number,
): InsightTarget {
  return {
    theme,
    targetKind: "entity",
    slug: e.slug,
    title: e.name,
    region: e.region ?? d.region,
    year: d.focalYear,
    qid: e.qid,
    wpTitle: e.wpTitle,
    relatedWpTitles: [d.wpTitle],
    dossierSlug: d.slug,
    entitySlug: e.slug,
    politySlug: d.hostPolitySlug,
    langs,
    seedSummary: `${e.subtitle}: ${e.shortBlurb}`,
    score,
  };
}

function collectDossierTargets(
  theme: ThematicInsightTheme,
  langs: readonly string[],
  filter: (d: (typeof CORE_DOSSIER_SPECS)[number]) => boolean,
  scoreFn: (d: (typeof CORE_DOSSIER_SPECS)[number]) => number,
): InsightTarget[] {
  return CORE_DOSSIER_SPECS.filter(filter).map((d) =>
    toDossierInsightTarget(theme, d, langs, scoreFn(d)),
  );
}

const FOLLIES_SEEDS: readonly ThemeSeedEntry[] = [
  // South Asia (8)
  cur(
    "voice",
    "birbal-akbar-court-wit",
    "Birbal & Mughal Court Satire",
    "south-asia",
    1578,
    "Q2605491",
    "Birbal",
    "Mahesh Das (Birbal): Fatehpur Sikri wit deflating sectarian arrogance",
    { dossierSlug: "fatehpur-sikri-ibadat-1578", langs: ["hi", "fa", "es", "fr"], score: 20 },
  ),
  cur(
    "voice",
    "tenali-ramakrishna-vijayanagara",
    "Tenali Ramakrishna of Vijayanagara",
    "south-asia",
    1520,
    "Q3521359",
    "Tenali Rama",
    "Telugu poet-jester lampooning court astrologers and literal-minded pandits",
    { langs: ["ta", "hi", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "gopal-bhar-nadia",
    "Gopal Bhar & Nadia Court Wit",
    "south-asia",
    1750,
    "Q4143327",
    "Gopal Bhar",
    "Eighteenth-century Bengali court jester poking holes in zamindar vanity",
    { langs: ["hi", "fr", "es"], score: 18 },
  ),
  cur(
    "voice",
    "mricchakatika-little-clay-cart",
    "Mrcchakatika (The Little Clay Cart)",
    "south-asia",
    400,
    "Q3429324",
    "Mṛcchakatika",
    "Sanskrit urban comedy of bungling magistrates, thieves, and palace coups",
    { langs: ["hi", "ta", "fr", "de"], score: 18 },
  ),
  cur(
    "voice",
    "panchatantra-fables",
    "Panchatantra Animal Satires",
    "south-asia",
    -200,
    "Q233780",
    "Panchatantra",
    "Mirror-for-princes animal fables skewering gullible lions and scheming jackals",
    {
      dossierSlug: "gondishapur-sasanians-panchatantra-550",
      langs: ["ar", "fa", "hi", "fr"],
      score: 19,
    },
  ),
  ref("discovery", "kabir-banaras-weaver-couplets", 18, ["hi", "fr", "es"]),
  ref("discovery", "rokeya-hossain-sultanas-dream", 18, ["hi", "fr", "es"]),
  ref("discovery", "charvaka-lokayata-skepticism", 17, ["hi", "fr", "es"]),
  // East Asia (8)
  cur(
    "voice",
    "edo-kibyoshi-comic-books",
    "Edo Kibyoshi Yellow-Cover Satires",
    "east-asia",
    1775,
    "Q3196335",
    "Kibyōshi",
    "Illustrated Edo woodblock novellas parodying samurai austerity and urban fads",
    { langs: ["ja", "zh", "fr", "es"], score: 20 },
  ),
  cur(
    "voice",
    "hokusai-manga-sketchbooks",
    "Hokusai Manga & Edo Caricature",
    "east-asia",
    1814,
    "Q2489747",
    "Hokusai Manga",
    "Woodblock comic notebooks turning acrobats, ghosts, and townsfolk into visual wit",
    { langs: ["ja", "zh", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "choju-giga-animal-scrolls",
    "Choju-jinbutsu-giga Animal Scrolls",
    "east-asia",
    1150,
    "Q736832",
    "Chōjū-jinbutsu-giga",
    "Ink scrolls of wrestling frogs and robed rabbits lampooning Heian clergy",
    { langs: ["ja", "zh", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "wu-jingzi-the-scholars",
    "Wu Jingzi's The Scholars (Rulin Waishi)",
    "east-asia",
    1750,
    "Q1218689",
    "The Scholars (novel)",
    "Qing realist satire exposing civil-service examination mania and sycophancy",
    { langs: ["zh", "ja", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "kyogen-comic-theater",
    "Kyogen Farce Theater",
    "east-asia",
    1400,
    "Q944671",
    "Kyōgen",
    "Muromachi comic interludes where clever servants outmaneuver pompous masters",
    { langs: ["ja", "zh", "fr", "es"], score: 18 },
  ),
  ref("discovery", "sei-shonagon-pillow-book", 18, ["ja", "zh", "fr"]),
  ref("discovery", "li-zhi-book-to-burn", 17, ["zh", "ja", "fr"]),
  ref("discovery", "lu-xun-call-to-arms", 18, ["zh", "ja", "fr"]),
  // SE Asia & Oceania (8)
  cur(
    "conflict",
    "great-emu-war-1932",
    "Great Emu War of Western Australia",
    "southeast-asia-oceania",
    1932,
    "Q14665",
    "Emu War",
    "Royal Australian Artillery Lewis-gun deployment defeated by 20,000 emigrating emus",
    { langs: ["es", "fr", "zh", "ja"], score: 20 },
  ),
  cur(
    "voice",
    "panakawan-javanese-clowns",
    "Panakawan Javanese Wayang Clowns",
    "southeast-asia-oceania",
    1600,
    "Q7260483",
    "Panakawan",
    "Semar, Gareng, Petruk, and Bagong deflating royal epics on the shadow screen",
    { langs: ["id", "fr", "es", "zh"], score: 19 },
  ),
  cur(
    "voice",
    "sang-kancil-mouse-deer",
    "Sang Kancil Trickster Fables",
    "southeast-asia-oceania",
    1500,
    "Q6361102",
    "Sang Kancil",
    "Malay-Indonesian mouse-deer outwitting tigers and crocodiles through sheer nerve",
    { langs: ["id", "ms", "fr", "zh"], score: 18 },
  ),
  cur(
    "conflict",
    "rum-rebellion-1808",
    "New South Wales Rum Rebellion",
    "southeast-asia-oceania",
    1808,
    "Q2065299",
    "Rum Rebellion",
    "Colonial military junta seizing Governor Bligh over liquor-currency monopolies",
    { langs: ["fr", "es", "zh"], score: 18 },
  ),
  cur(
    "voice",
    "multatuli-max-havelaar",
    "Multatuli's Max Havelaar Coffee Satire",
    "southeast-asia-oceania",
    1860,
    "Q919067",
    "Max Havelaar",
    "Savage framing satire contrasting Dutch coffee broker piety with Javanese extraction",
    { langs: ["nl", "id", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "sri-thanonchai-siamese-trickster",
    "Sri Thanonchai Court Trickster Tales",
    "southeast-asia-oceania",
    1750,
    "Q2315316",
    "Sri Thanonchai",
    "Siamese literalist prankster turning royal commands into courtroom embarrassments",
    { langs: ["th", "fr", "es"], score: 18 },
  ),
  ref("discovery", "ho-xuan-huong-satire", 19, ["vi", "zh", "fr"]),
  ref("discovery", "jose-rizal-noli-me-tangere", 18, ["es", "fr", "zh"]),
  // West Asia & N. Africa (8)
  cur(
    "voice",
    "nasreddin-hodja-anecdotes",
    "Nasreddin Hodja Anecdotes",
    "west-asia-north-africa",
    1250,
    "Q178638",
    "Nasreddin",
    "Anatolian and Eurasian folk sage exposing courtroom greed through deadpan paradox",
    { langs: ["tr", "ar", "fa", "fr"], score: 20 },
  ),
  cur(
    "voice",
    "karagoz-hacivat-shadow-play",
    "Karagoz & Hacivat Shadow Satire",
    "west-asia-north-africa",
    1600,
    "Q909011",
    "Karagöz and Hacivat",
    "Ottoman coffeehouse puppetry lampooning tax collectors and pretentious scholars",
    { langs: ["tr", "ar", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "al-hamadhani-maqamat",
    "Al-Hamadhani's Maqamat",
    "west-asia-north-africa",
    995,
    "Q374608",
    "Badi' al-Zaman al-Hamadani",
    "Rhymed Arabic picaresque tales of eloquent rogues fleecing gullible notables",
    { langs: ["ar", "fa", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "ubayd-zakani-satire",
    "Ubayd Zakani's Ethics of the Aristocrats",
    "west-asia-north-africa",
    1340,
    "Q2018948",
    "Ubayd Zakani",
    "Fourteenth-century Persian inversion praising hypocrisy and predatory rulers",
    { langs: ["fa", "ar", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "yaqub-sanu-abu-naddara",
    "Yaqub Sanu & Abu Naddara Satire",
    "west-asia-north-africa",
    1877,
    "Q2918978",
    "Yaqub Sanu",
    "Pioneering colloquial Arabic cartoon weekly mocking Khedivial debt and occupation",
    { langs: ["ar", "fr", "es"], score: 18 },
  ),
  ref("voice", "complaint-tablet-ea-nasir", 19, ["ar", "es", "fr", "zh"]),
  ref("discovery", "al-jahiz-basra-book-of-animals", 18, ["ar", "fa", "fr"]),
  ref("discovery", "al-maarri-skeptical-poetics", 18, ["ar", "fa", "fr"]),
  // Sub-Saharan Africa (8)
  cur(
    "voice",
    "anansi-akan-trickster",
    "Anansi Spider Trickster Cycles",
    "africa",
    1650,
    "Q485953",
    "Anansi",
    "Akan oral narratives where small wit outmaneuvers kings, leopards, and sky-gods",
    { langs: ["fr", "es", "pt", "zh"], score: 20 },
  ),
  cur(
    "voice",
    "okot-pbitek-song-of-lawino",
    "Okot p'Bitek's Song of Lawino",
    "africa",
    1966,
    "Q1809068",
    "Song of Lawino",
    "Acholi satirical verse ridiculing borrowed colonial etiquette and political posturing",
    { langs: ["fr", "es", "sw"], score: 19 },
  ),
  cur(
    "voice",
    "ousmane-sembene-xala",
    "Ousmane Sembene's Xala",
    "africa",
    1973,
    "Q1538018",
    "Xala",
    "Dakar satire targeting post-independence ministers buying luxury cars with embezzled rice aid",
    { langs: ["fr", "es", "ar"], score: 19 },
  ),
  cur(
    "voice",
    "mongo-beti-poor-christ-bomba",
    "Mongo Beti's Poor Christ of Bomba",
    "africa",
    1956,
    "Q3225320",
    "The Poor Christ of Bomba",
    "Deadpan Cameroonian cook's diary exposing missionary and colonial self-deception",
    { langs: ["fr", "es"], score: 18 },
  ),
  cur(
    "voice",
    "soyinka-trials-brother-jero",
    "Wole Soyinka's Trials of Brother Jero",
    "africa",
    1964,
    "Q9358278",
    "The Trials of Brother Jero",
    "Bar Beach farce dissecting charismatic profiteers and gullible parliamentarians",
    { langs: ["fr", "es"], score: 18 },
  ),
  cur(
    "voice",
    "achebe-man-of-the-people",
    "Chinua Achebe's A Man of the People",
    "africa",
    1966,
    "Q3312551",
    "A Man of the People",
    "Dry political satire of populist patronage collapsing into military coup",
    { langs: ["fr", "es", "zh"], score: 18 },
  ),
  ref("discovery", "ama-ata-aidoo-killjoy-prose", 18, ["fr", "es"]),
  ref("conflict", "war-of-the-golden-stool", 18, ["fr", "es", "zh"]),
  // Central Asia & Steppe (8)
  cur(
    "voice",
    "molla-nasraddin-magazine-1906",
    "Molla Nasraddin Satirical Weekly",
    "central-asia-steppe",
    1906,
    "Q2664606",
    "Molla Nasraddin (magazine)",
    "Tbilisi-Baku illustrated weekly skewering clerical obscurantism and Tsarist officials",
    { langs: ["fa", "tr", "ru", "ar"], score: 20 },
  ),
  cur(
    "voice",
    "saadi-gulistan-fables",
    "Saadi's Gulistan Court Parables",
    "central-asia-steppe",
    1258,
    "Q404191",
    "Gulistan (book)",
    "Wry Persian prose fables puncturing royal flattery and ascetic hypocrisy",
    { langs: ["fa", "ar", "fr", "es"], score: 19 },
  ),
  cur(
    "voice",
    "gogol-government-inspector",
    "Gogol's The Government Inspector",
    "central-asia-steppe",
    1836,
    "Q471066",
    "The Government Inspector",
    "Provincial bureaucrats bribing a penniless fop mistaken for an imperial auditor",
    { langs: ["ru", "fr", "es", "zh"], score: 19 },
  ),
  cur(
    "voice",
    "ilf-petrov-twelve-chairs",
    "Ilf & Petrov's The Twelve Chairs",
    "central-asia-steppe",
    1928,
    "Q245194",
    "The Twelve Chairs",
    "Picaresque Soviet satire of NEP conmen chasing jewels sewn into dining chairs",
    { langs: ["ru", "fr", "es"], score: 18 },
  ),
  ref("voice", "omar-khayyam-algebra-rubaiyat", 18, ["fa", "ar", "fr"]),
  ref("voice", "sogdian-ancient-letters", 18, ["zh", "fa", "fr"]),
  ref("discovery", "abai-qunanbaiuly-book-of-words", 18, ["ru", "tr", "fr"]),
  ref("conflict", "tumu-crisis-1449", 18, ["zh", "ja", "fr"]),
  // Europe (8)
  cur(
    "entity",
    "tulip-mania-1637",
    "Dutch Tulip Mania",
    "europe",
    1637,
    "Q219217",
    "Tulip mania",
    "1637 Haarlem tavern futures bubble where single Semper Augustus bulbs outpriced houses",
    { dossierSlug: "amsterdam-finance-1602", langs: ["nl", "fr", "es", "zh"], score: 20 },
  ),
  cur(
    "entity",
    "south-sea-bubble-1720",
    "South Sea Bubble",
    "europe",
    1720,
    "Q1210696",
    "South Sea Company",
    "1720 London stock mania underwriting phantom trade for 'an undertaking of great advantage'",
    { langs: ["fr", "es", "de", "zh"], score: 20 },
  ),
  cur(
    "voice",
    "erasmus-praise-of-folly-1511",
    "Erasmus's In Praise of Folly",
    "europe",
    1511,
    "Q569869",
    "In Praise of Folly",
    "Lady Folly delivering an ironic encomium exposing scholastic theologians and warmongers",
    { langs: ["fr", "es", "de", "it"], score: 20 },
  ),
  cur(
    "voice",
    "pompeii-roman-graffiti-79",
    "Pompeii Street & Tavern Graffiti",
    "europe",
    79,
    "Q21592127",
    "Roman graffiti",
    "Charcoal and scratched electoral insults, inn tabs, and lover boasts preserved by Vesuvius",
    { langs: ["it", "fr", "es", "de"], score: 20 },
  ),
  cur(
    "conflict",
    "war-of-the-bucket-1325",
    "War of the Bucket (Zappolino)",
    "europe",
    1325,
    "Q7968673",
    "War of the Bucket",
    "Modena–Bologna clash remembered through Alessandro Tassoni's mock-heroic oaken bucket",
    { langs: ["it", "fr", "es", "de"], score: 20 },
  ),
  cur(
    "voice",
    "swift-modest-proposal-1729",
    "Jonathan Swift's A Modest Proposal",
    "europe",
    1729,
    "Q264143",
    "A Modest Proposal",
    "Deadpan economic pamphlet weaponizing arithmetic to indict Anglo-Irish rack-renting",
    { langs: ["fr", "es", "de", "zh"], score: 19 },
  ),
  ref("discovery", "diogenes-cynic-cosmopolitan", 18, ["el", "fr", "es", "zh"]),
  ref("discovery", "cervantes-don-quixote-madrid", 18, ["es", "fr", "zh"]),
  // Americas (8)
  cur(
    "entity",
    "emperor-norton-san-francisco",
    "Emperor Norton I of the United States",
    "americas",
    1859,
    "Q299204",
    "Emperor Norton",
    "Bankrupt San Francisco rice speculator issuing imperial decrees, scrip, and bridge orders",
    { langs: ["es", "fr", "de", "zh"], score: 20 },
  ),
  cur(
    "conflict",
    "olympic-marathon-1904",
    "1904 St. Louis Olympic Marathon",
    "americas",
    1904,
    "Q499079",
    "Athletics at the 1904 Summer Olympics – Men's marathon",
    "Dust-choked 40 km race featuring strychnine doses, stolen rides, and napping runners",
    { langs: ["es", "fr", "de", "ja"], score: 20 },
  ),
  cur(
    "conflict",
    "pig-war-1859",
    "San Juan Island Pig War",
    "americas",
    1859,
    "Q1064335",
    "Pig War (1859)",
    "US-British naval standoff along Puget Sound whose sole casualty was a stray Berkshire boar",
    { langs: ["es", "fr", "zh"], score: 19 },
  ),
  cur(
    "voice",
    "bras-cubas-machado-de-assis",
    "Posthumous Memoirs of Bras Cubas",
    "americas",
    1881,
    "Q1464493",
    "The Posthumous Memoirs of Brás Cubas",
    "Brazilian corpse narrator dedicating his vain life to the worm that gnawed him",
    { langs: ["pt", "es", "fr"], score: 19 },
  ),
  cur(
    "voice",
    "posada-calavera-catrina",
    "Jose Guadalupe Posada's Calaveras",
    "americas",
    1910,
    "Q732526",
    "José Guadalupe Posada",
    "Penny broadside skeleton prints mocking Porfirian elites and imported French hats",
    { langs: ["es", "fr", "zh"], score: 18 },
  ),
  cur(
    "voice",
    "bierce-devils-dictionary",
    "Ambrose Bierce's The Devil's Dictionary",
    "americas",
    1906,
    "Q1147121",
    "The Devil's Dictionary",
    "Acidic lexical definitions stripping civic, military, and financial euphemisms bare",
    { langs: ["es", "fr", "zh"], score: 18 },
  ),
  ref("voice", "guaman-poma-nueva-coronica", 18, ["es", "fr", "zh"]),
  ref("discovery", "sor-juana-mexico-philosopher", 18, ["es", "fr", "zh"]),
];

const PHILOSOPHY_SEEDS: readonly ThemeSeedEntry[] = [
  // South Asia (8)
  ref("discovery", "nagarjuna-madhyamaka-logic", 20, ["hi", "zh", "ja", "fr"]),
  ref("discovery", "charvaka-lokayata-skepticism", 20, ["hi", "fr", "es"]),
  ref("voice", "ambedkar-annihilation-of-caste", 20, ["hi", "ta", "fr", "es"]),
  ref("entity", "gautama-buddha", 19, ["hi", "zh", "ja", "fr"]),
  ref("entity", "mahavira", 19, ["hi", "fr", "es"]),
  cur(
    "discovery",
    "adi-shankara-advaita",
    "Adi Shankara & Advaita Vedanta",
    "south-asia",
    800,
    "Q180967",
    "Adi Shankara",
    "Eighth-century exegete debating Mimamsa ritualists and Buddhist logicians across India",
    { langs: ["hi", "ta", "fr", "zh"], score: 19 },
  ),
  ref("discovery", "panini-ashtadhyayi-grammar", 18, ["hi", "fr", "de"]),
  ref("discovery", "thiruvalluvar-tirukkural-ethics", 18, ["ta", "hi", "fr"]),
  // East Asia (8)
  cur(
    "discovery",
    "laozi-daodejing",
    "Laozi & the Daodejing",
    "east-asia",
    -500,
    "Q9333",
    "Laozi",
    "Daoist critique of coercive statecraft, artificial naming, and militarized ritual",
    { langs: ["zh", "ja", "ko", "fr"], score: 20 },
  ),
  ref("discovery", "zhuangzi-parables-qi", 20, ["zh", "ja", "fr"]),
  ref("voice", "confucius-analects", 19, ["zh", "ja", "ko", "fr"]),
  cur(
    "discovery",
    "wang-yangming-mind-philosophy",
    "Wang Yangming (Unity of Knowledge & Action)",
    "east-asia",
    1509,
    "Q378462",
    "Wang Yangming",
    "Ming philosopher breaking Zhu Xi scholasticism by locating moral principle inside mind",
    { langs: ["zh", "ja", "ko", "fr"], score: 19 },
  ),
  cur(
    "discovery",
    "mozi-universal-love",
    "Mozi & Mohist Logicians",
    "east-asia",
    -430,
    "Q272411",
    "Mozi",
    "Impartial care (jian'ai), defensive siege engineering, and anti-fatalist dialectics",
    { langs: ["zh", "ja", "fr"], score: 19 },
  ),
  cur(
    "discovery",
    "mencius-moral-psychology",
    "Mencius (Mengzi)",
    "east-asia",
    -320,
    "Q188903",
    "Mencius",
    "Sprouts of moral sympathy and the conditional right to depose tyrannical rulers",
    { langs: ["zh", "ja", "ko", "fr"], score: 18 },
  ),
  cur(
    "discovery",
    "dogen-shobogenzo",
    "Dogen Zenji's Shobogenzo",
    "east-asia",
    1231,
    "Q318064",
    "Dōgen",
    "Kamakura Zen treatise dismantling dualisms of practice, time, and enlightenment",
    { langs: ["ja", "zh", "fr"], score: 18 },
  ),
  ref("discovery", "li-zhi-book-to-burn", 18, ["zh", "ja", "fr"]),
  // SE Asia & Oceania (8)
  ref("discovery", "hamzah-fansuri-sumatra-syair", 20, ["id", "ms", "ar", "fr"]),
  ref("discovery", "kartini-jepara-letters", 20, ["id", "nl", "fr", "es"]),
  ref("discovery", "jose-rizal-noli-me-tangere", 19, ["es", "fr", "zh"]),
  ref("discovery", "epeli-hauofa-sea-of-islands", 19, ["fr", "es"]),
  ref("discovery", "pramoedya-buru-quartet", 19, ["id", "nl", "fr"]),
  ref("discovery", "nguyen-du-tale-of-kieu", 18, ["vi", "zh", "fr"]),
  cur(
    "discovery",
    "tan-malaka-madilog",
    "Tan Malaka's Madilog",
    "southeast-asia-oceania",
    1943,
    "Q561682",
    "Tan Malaka",
    "Materialism, dialectics, and logic written in clandestine Jakarta to counter fatalism",
    { langs: ["id", "nl", "fr"], score: 19 },
  ),
  ref("voice", "tupaia-chart", 18, ["fr", "es"]),
  // West Asia & N. Africa (8)
  cur(
    "discovery",
    "ibn-rushd-averroes",
    "Ibn Rushd (Averroes)",
    "west-asia-north-africa",
    1180,
    "Q39837",
    "Averroes",
    "Andalusi-Maghrebi jurist defending demonstrative Aristotelian reason against Al-Ghazali",
    { langs: ["ar", "es", "fr", "fa"], score: 20 },
  ),
  ref("entity", "maimonides", 20, ["ar", "he", "es", "fr"]),
  cur(
    "discovery",
    "al-ghazali-incoherence",
    "Al-Ghazali's Incoherence of the Philosophers",
    "west-asia-north-africa",
    1095,
    "Q9546",
    "Al-Ghazali",
    "Baghdad critique of necessary causation and Avicennian metaphysics",
    { langs: ["ar", "fa", "tr", "fr"], score: 19 },
  ),
  ref("discovery", "ibn-khaldun-muqaddimah-tunis", 19, ["ar", "fr", "es", "tr"]),
  ref("discovery", "ibn-tufayl-hayy-ibn-yaqdhan", 19, ["ar", "es", "fr"]),
  ref("discovery", "al-maarri-skeptical-poetics", 18, ["ar", "fa", "fr"]),
  ref("discovery", "hypatia-alexandria-conics", 18, ["ar", "el", "fr", "es"]),
  cur(
    "discovery",
    "al-kindi-baghdad-philosophy",
    "Al-Kindi (Philosopher of the Arabs)",
    "west-asia-north-africa",
    850,
    "Q179759",
    "Al-Kindi",
    "Abbasid translator-philosopher arguing truth deserves acceptance from every tongue",
    { langs: ["ar", "fa", "fr", "es"], score: 18 },
  ),
  // Sub-Saharan Africa (8)
  ref("discovery", "zera-yacob-hatata-rationalism", 20, ["am", "fr", "es", "de"]),
  ref("discovery", "anton-amo-mind-philosophy", 20, ["de", "fr", "es"]),
  cur(
    "discovery",
    "walda-heywat-hatata",
    "Walda Heywat's Ethiopian Rationalism",
    "africa",
    1690,
    "Q7961364",
    "Walda Heywat",
    "Gondar treatise testing marriage, labor, and superstition by natural reason",
    { dossierSlug: "gondar-zara-yaqob-hatata-1667", langs: ["am", "fr", "es"], score: 19 },
  ),
  cur(
    "discovery",
    "augustine-of-hippo",
    "Augustine of Hippo",
    "africa",
    397,
    "Q8018",
    "Augustine of Hippo",
    "Numidian bishop analyzing time, memory, and fractured human will in Confessions",
    { langs: ["fr", "es", "ar", "de"], score: 19 },
  ),
  cur(
    "discovery",
    "frantz-fanon-wretched-earth",
    "Frantz Fanon on Colonial Alienation",
    "africa",
    1961,
    "Q193670",
    "Frantz Fanon",
    "Psychiatrist diagnosing racialized violence and post-colonial bourgeoisie in Algiers",
    { langs: ["fr", "ar", "es"], score: 19 },
  ),
  cur(
    "discovery",
    "kwasi-wiredu-conceptual-decolonization",
    "Kwasi Wiredu & Akan Philosophy",
    "africa",
    1980,
    "Q570103",
    "Kwasi Wiredu",
    "Testing English metaphysical categories against Twi linguistic concepts of truth",
    { langs: ["fr", "es", "de"], score: 18 },
  ),
  ref("discovery", "nana-asmau-sokoto-yan-taru", 18, ["ar", "fr", "ha"]),
  ref("voice", "sol-plaatje-native-life", 18, ["fr", "es"]),
  // Central Asia & Steppe (8)
  ref("discovery", "al-farabi-otrar-acoustics", 20, ["ar", "fa", "tr", "fr"]),
  ref("discovery", "ibn-sina-canon-of-medicine", 20, ["ar", "fa", "fr", "es"]),
  ref("dossier", "ghazna-nandana-al-biruni-1030", 19, ["ar", "fa", "hi", "fr"]),
  ref("voice", "omar-khayyam-algebra-rubaiyat", 19, ["fa", "ar", "fr"]),
  ref("discovery", "yusuf-balasaguni-kutadgu-bilig", 18, ["tr", "fa", "ru"]),
  ref("discovery", "rumi-balkh-mystical-masnavi", 18, ["fa", "tr", "ar"]),
  cur(
    "discovery",
    "fakhr-al-din-al-razi",
    "Fakhr al-Din al-Razi",
    "central-asia-steppe",
    1190,
    "Q333703",
    "Fakhr al-Din al-Razi",
    "Herat and Rayy dialectician dismantling naive Aristotelianism and defending inquiry",
    { langs: ["ar", "fa", "tr", "fr"], score: 18 },
  ),
  ref("discovery", "abai-qunanbaiuly-book-of-words", 18, ["ru", "tr", "fr"]),
  // Europe (8)
  cur(
    "discovery",
    "epicurus-garden-athens",
    "Epicurus & the Athenian Garden",
    "europe",
    -306,
    "Q43216",
    "Epicurus",
    "Materialist atomism welcoming women and enslaved thinkers while rejecting divine terror",
    { langs: ["el", "fr", "es", "de"], score: 20 },
  ),
  ref("entity", "marcus-aurelius", 20, ["el", "fr", "es", "de"]),
  ref("discovery", "spinoza-amsterdam-ethics", 20, ["nl", "fr", "es", "de"]),
  cur(
    "discovery",
    "immanuel-kant-critique-1781",
    "Immanuel Kant's Critical Turn",
    "europe",
    1781,
    "Q9312",
    "Immanuel Kant",
    "Königsberg revolution grounding universal moral duty in autonomous reason",
    { langs: ["de", "fr", "es", "zh"], score: 20 },
  ),
  ref("discovery", "wollstonecraft-rights-of-woman", 20, ["fr", "es", "de"]),
  cur(
    "discovery",
    "hannah-arendt-origins-1951",
    "Hannah Arendt on Totalitarianism & Judgment",
    "europe",
    1951,
    "Q60025",
    "Hannah Arendt",
    "Political theorist dissecting statelessness, ideological terror, and thoughtless evil",
    { langs: ["de", "fr", "es", "he"], score: 20 },
  ),
  ref("discovery", "diogenes-cynic-cosmopolitan", 18, ["el", "fr", "es"]),
  ref("discovery", "christine-de-pizan-city-ladies", 18, ["fr", "es", "it"]),
  // Americas (8)
  ref("discovery", "nezahualcoyotl-nahuatl-flower-songs", 20, ["es", "fr", "zh"]),
  ref("discovery", "sor-juana-mexico-philosopher", 20, ["es", "fr", "pt"]),
  ref("discovery", "douglass-rochester-narrative", 20, ["es", "fr", "zh"]),
  ref("dossier", "haudenosaunee-great-law-1450", 19, ["fr", "es"]),
  cur(
    "discovery",
    "bartolome-de-las-casas-valladolid",
    "Bartolome de las Casas & Valladolid Debate",
    "americas",
    1550,
    "Q207416",
    "Bartolomé de las Casas",
    "1550 Chiapas-Valladolid disputation challenging Sepúlveda on natural slavery",
    { langs: ["es", "fr", "pt"], score: 19 },
  ),
  cur(
    "discovery",
    "web-du-bois-souls-black-folk",
    "W. E. B. Du Bois & Double Consciousness",
    "americas",
    1903,
    "Q158060",
    "W. E. B. Du Bois",
    "Empirical sociology and phenomenology of racialized citizenship in Jim Crow America",
    { langs: ["es", "fr", "zh"], score: 19 },
  ),
  cur(
    "discovery",
    "charles-sanders-peirce-pragmatism",
    "Charles Sanders Peirce's Pragmatism",
    "americas",
    1878,
    "Q187520",
    "Charles Sanders Peirce",
    "Triadic semiotics and scientific fallibilism anchoring meaning in conceivable practice",
    { langs: ["es", "fr", "de"], score: 18 },
  ),
  ref("discovery", "borges-ficciones-buenos-aires", 18, ["es", "fr", "pt"]),
];

const RECKONINGS_SEEDS: readonly ThemeSeedEntry[] = [
  // South Asia (8)
  ref("conflict", "kalinga-war", 20, ["hi", "fr", "es", "zh"]),
  ref("conflict", "great-bengal-famine-1770", 20, ["hi", "fr", "es"]),
  ref("conflict", "great-famine-india-1876", 20, ["hi", "ta", "fr"]),
  ref("conflict", "bengal-famine-1943", 20, ["hi", "fr", "es", "zh"]),
  ref("dossier", "india-partition-1947", 20, ["hi", "ur", "fr", "es"]),
  ref("conflict", "bangladesh-liberation-war-1971", 19, ["hi", "fr", "es", "zh"]),
  ref("conflict", "indian-rebellion-1857", 18, ["hi", "ur", "fr", "es"]),
  ref("conflict", "timur-sack-of-delhi-1398", 18, ["fa", "hi", "fr"]),
  // East Asia (8)
  ref("dossier", "an-lushan-du-fu-tang-755", 20, ["zh", "ja", "fr", "es"]),
  ref("conflict", "taiping-rebellion", 20, ["zh", "ja", "fr", "es"]),
  ref("conflict", "second-sino-japanese-war-1937", 20, ["zh", "ja", "fr", "es"]),
  ref("conflict", "hiroshima-nagasaki-1945", 20, ["ja", "zh", "fr", "es"]),
  ref("conflict", "great-chinese-famine-1959", 20, ["zh", "ja", "fr", "es"]),
  ref("conflict", "imjin-war", 19, ["ko", "ja", "zh", "fr"]),
  ref("conflict", "northern-chinese-famine-1876", 18, ["zh", "ja", "fr"]),
  ref("conflict", "korean-war-1950", 18, ["ko", "zh", "ja", "fr"]),
  // SE Asia & Oceania (8)
  ref("dossier", "banda-ternate-spices-1610", 20, ["id", "nl", "fr", "es"]),
  ref("conflict", "java-war-1825", 19, ["id", "nl", "fr"]),
  ref("conflict", "aceh-war-1873", 19, ["id", "nl", "fr"]),
  ref("conflict", "philippine-american-war-1899", 20, ["es", "fr", "zh"]),
  ref("conflict", "fall-of-ayutthaya-1767", 18, ["th", "my", "fr"]),
  ref("conflict", "tet-offensive-1968", 19, ["vi", "fr", "es", "zh"]),
  cur(
    "conflict",
    "cambodian-genocide-1975",
    "Cambodian Genocide & Tuol Sleng",
    "southeast-asia-oceania",
    1975,
    "Q2885072",
    "Cambodian genocide",
    "Khmer Rouge forced evacuations, agrarian starvation, and Extraordinary Chambers trials",
    { langs: ["fr", "es", "zh", "vi"], score: 20 },
  ),
  cur(
    "conflict",
    "australian-frontier-wars",
    "Australian Frontier Wars",
    "southeast-asia-oceania",
    1824,
    "Q2889339",
    "Australian frontier wars",
    "Decades of pastoral land dispossession, punitive raids, and Aboriginal resistance",
    { langs: ["fr", "es", "zh"], score: 19 },
  ),
  // West Asia & N. Africa (8)
  ref("conflict", "siege-of-baghdad-1258", 20, ["ar", "fa", "fr", "es"]),
  ref("conflict", "great-famine-mount-lebanon", 20, ["ar", "tr", "fr"]),
  ref("conflict", "algerian-war-1954", 20, ["ar", "fr", "es"]),
  cur(
    "conflict",
    "armenian-genocide-1915",
    "Armenian Deportations & Massacres (1915)",
    "west-asia-north-africa",
    1915,
    "Q80034",
    "Armenian genocide",
    "Wartime Ottoman deportations, Syrian desert death marches, and survivor testimonies",
    { langs: ["hy", "tr", "ar", "fr"], score: 20 },
  ),
  ref("conflict", "iran-iraq-war", 19, ["fa", "ar", "fr", "es"]),
  ref("conflict", "first-jewish-roman-war", 19, ["he", "ar", "fr", "es"]),
  ref("conflict", "siege-of-jerusalem-1099", 18, ["ar", "fr", "es"]),
  ref("dossier", "justinian-plague-541", 18, ["ar", "el", "fr", "es"]),
  // Sub-Saharan Africa (8)
  ref("conflict", "herero-nama-genocide-1904", 20, ["de", "fr", "es"]),
  cur(
    "conflict",
    "congo-free-state-1885",
    "Congo Free State Rubber Terror",
    "africa",
    1899,
    "Q76048",
    "Congo Free State",
    "Hostage quotas, Force Publique coercion, and the Casement-Morel reckoning",
    { langs: ["fr", "nl", "es", "de"], score: 20 },
  ),
  ref("conflict", "maji-maji-rebellion", 20, ["de", "sw", "fr"]),
  ref("conflict", "rwandan-genocide-1994", 20, ["fr", "es", "sw"]),
  ref("conflict", "nigerian-civil-war-1967", 19, ["fr", "es", "zh"]),
  ref("conflict", "ethiopian-famine-1984", 19, ["am", "fr", "es"]),
  ref("conflict", "second-italo-ethiopian-war-1935", 19, ["it", "am", "fr"]),
  ref("conflict", "second-boer-war", 18, ["nl", "fr", "es"]),
  // Central Asia & Steppe (8)
  ref("conflict", "holodomor-1932", 20, ["uk", "ru", "fr", "es"]),
  ref("conflict", "kazakh-famine-1931", 20, ["kk", "ru", "fr", "es"]),
  ref("conflict", "central-asian-revolt-1916", 20, ["ru", "kk", "fr"]),
  ref("conflict", "dzungar-qing-wars", 20, ["zh", "ru", "fr"]),
  ref("conflict", "siege-of-samarkand-1220", 19, ["fa", "ru", "fr"]),
  ref("conflict", "soviet-afghan-war-1979", 19, ["fa", "ru", "fr", "es"]),
  ref("conflict", "black-death-steppe-1338", 18, ["ru", "ar", "fr"]),
  ref("conflict", "aral-sea-collapse-1987", 18, ["ru", "uz", "fr"]),
  // Europe (8)
  ref("conflict", "thirty-years-war-1618", 20, ["de", "fr", "es", "cs"]),
  ref("conflict", "great-irish-famine-1845", 20, ["ga", "fr", "es", "de"]),
  ref("conflict", "battle-of-stalingrad", 20, ["ru", "de", "fr", "es"]),
  ref("conflict", "battle-of-the-somme-1916", 19, ["fr", "de", "es"]),
  ref("conflict", "spanish-civil-war", 19, ["es", "fr", "de"]),
  cur(
    "conflict",
    "the-holocaust-1941",
    "The Holocaust & Nuremberg Reckoning",
    "europe",
    1941,
    "Q2763",
    "The Holocaust",
    "Bureaucratic rail deportation, extermination camps, and Allied war-crimes jurisprudence",
    { langs: ["de", "pl", "fr", "he"], score: 20 },
  ),
  ref("conflict", "chernobyl-disaster-1986", 18, ["uk", "ru", "fr", "es"]),
  ref("conflict", "great-famine-of-1315-1317", 18, ["fr", "de", "es"]),
  // Americas (8)
  ref("dossier", "cocoliztli-epidemics-mexico-1545", 20, ["es", "fr", "zh"]),
  ref("dossier", "potosi-manila-1580", 20, ["es", "fr", "zh"]),
  ref("dossier", "haiti-atlantic-1791", 20, ["fr", "es", "ht"]),
  ref("conflict", "war-of-the-triple-alliance-1864", 20, ["es", "pt", "fr"]),
  cur(
    "conflict",
    "trail-of-tears-1838",
    "Indian Removal & the Trail of Tears",
    "americas",
    1838,
    "Q750448",
    "Trail of Tears",
    "Armed winter deportation of Cherokee, Choctaw, Chickasaw, Creek, and Seminole nations",
    { dossierSlug: "tahlequah-cherokee-press-1828", langs: ["es", "fr"], score: 20 },
  ),
  ref("conflict", "battle-of-gettysburg", 18, ["es", "fr", "de"]),
  ref("conflict", "tupac-amaru-rebellion-1780", 19, ["es", "fr"]),
  ref("conflict", "caste-war-of-yucatan", 18, ["es", "fr"]),
];

function buildCatalogIndex() {
  const dossiers = new Map(CORE_DOSSIER_SPECS.map((d) => [d.slug, d]));
  const entities = new Map(
    CORE_DOSSIER_SPECS.flatMap((d) =>
      d.entities.map((e) => [e.slug, { dossier: d, entity: e }] as const),
    ),
  );
  return {
    dossiers,
    entities,
    conflicts: new Map(CONFLICT_CATALOG.map((c) => [c.slug, c])),
    beliefs: new Map(BELIEF_CATALOG.map((b) => [b.slug, b])),
    discoveries: new Map(DISCOVERY_CATALOG.map((d) => [d.slug, d])),
    voices: new Map(VOICE_CATALOG.map((v) => [v.slug, v])),
  };
}

function resolveCuratedSeed(
  theme: ThematicInsightTheme,
  seed: CuratedSeedEntry,
  langs: readonly string[],
  coreSlugs: ReadonlySet<string>,
  entitySlugs: ReadonlySet<string>,
): InsightTarget {
  const dossierSlug =
    seed.dossierSlug && coreSlugs.has(seed.dossierSlug) ? seed.dossierSlug : undefined;
  const entitySlug =
    seed.entitySlug && entitySlugs.has(seed.entitySlug) ? seed.entitySlug : undefined;
  return {
    theme,
    targetKind: seed.targetKind,
    slug: seed.slug,
    title: seed.title,
    region: seed.region,
    year: seed.year,
    qid: seed.qid,
    wpTitle: seed.wpTitle,
    ...(dossierSlug ? { dossierSlug } : {}),
    ...(entitySlug ? { entitySlug } : {}),
    langs,
    seedSummary: seed.seedSummary,
    score: seed.score ?? 18,
  };
}

function resolveDotSeed(
  theme: ThematicInsightTheme,
  kind: "conflict" | "belief" | "voice" | "discovery",
  dot: { slug: string; name: string; region: WorldRegion; year: number; wikiTitle?: string },
  seedSummary: string,
  langs: readonly string[],
  score: number,
  coreSlugs: ReadonlySet<string>,
  entitySlugs: ReadonlySet<string>,
): InsightTarget {
  return {
    theme,
    targetKind: kind,
    slug: dot.slug,
    title: dot.name,
    region: dot.region,
    year: dot.year,
    wpTitle: dot.wikiTitle,
    ...resolveSlugRef(kind, dot.slug, coreSlugs, entitySlugs),
    langs,
    seedSummary,
    score,
  };
}

function resolveDossierOrEntitySeed(
  theme: ThematicInsightTheme,
  seed: CatalogSeedRef,
  idx: ReturnType<typeof buildCatalogIndex>,
  langs: readonly string[],
  score: number,
): InsightTarget | undefined {
  if (seed.source === "dossier") {
    const d = idx.dossiers.get(seed.slug);
    return d ? toDossierInsightTarget(theme, d, langs, score) : undefined;
  }
  const hit = idx.entities.get(seed.slug);
  return hit ? toEntityInsightTarget(theme, hit.dossier, hit.entity, langs, score) : undefined;
}

function resolveLayerDotSeed(
  theme: ThematicInsightTheme,
  seed: CatalogSeedRef,
  idx: ReturnType<typeof buildCatalogIndex>,
  langs: readonly string[],
  score: number,
  coreSlugs: ReadonlySet<string>,
  entitySlugs: ReadonlySet<string>,
): InsightTarget | undefined {
  const entry =
    seed.source === "conflict"
      ? idx.conflicts.get(seed.slug)
      : seed.source === "belief"
        ? idx.beliefs.get(seed.slug)
        : seed.source === "voice"
          ? idx.voices.get(seed.slug)
          : idx.discoveries.get(seed.slug);
  if (!entry) return undefined;
  const summary =
    "fallbackBelligerents" in entry
      ? `${entry.fallbackBelligerents} — ${entry.fallbackOutcome}`
      : "fallbackTradition" in entry
        ? `${entry.fallbackTradition}: ${entry.fallbackLegacy}`
        : "fallbackAuthor" in entry
          ? `${entry.fallbackAuthor}: ${entry.fallbackWork}`
          : `${entry.fallbackCreator}: ${entry.fallbackBreakthrough}`;
  const kind = seed.source as "conflict" | "belief" | "voice" | "discovery";
  return resolveDotSeed(theme, kind, entry, summary, langs, score, coreSlugs, entitySlugs);
}

function resolveSeedTarget(
  theme: ThematicInsightTheme,
  seed: ThemeSeedEntry,
  idx: ReturnType<typeof buildCatalogIndex>,
  coreSlugs: ReadonlySet<string>,
  entitySlugs: ReadonlySet<string>,
): InsightTarget | undefined {
  const langs = seed.langs ?? ["fr", "es", "zh", "ar"];
  const score = seed.score ?? 18;
  if (seed.source === "curated") {
    return resolveCuratedSeed(theme, seed, langs, coreSlugs, entitySlugs);
  }
  if (seed.source === "dossier" || seed.source === "entity") {
    return resolveDossierOrEntitySeed(theme, seed, idx, langs, score);
  }
  return resolveLayerDotSeed(theme, seed, idx, langs, score, coreSlugs, entitySlugs);
}

function selectBalancedPerRegion(
  targets: readonly InsightTarget[],
  perRegion: number,
): InsightTarget[] {
  const unique = dedupeTargetsBySlug(targets);
  const picked: InsightTarget[] = [];
  for (const region of WORLD_REGIONS) {
    const regional = unique
      .filter((t) => t.region === region)
      .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
    picked.push(...regional.slice(0, perRegion));
  }
  return picked;
}

const THEME_SEED_LISTS: Partial<Record<ThematicInsightTheme, readonly ThemeSeedEntry[]>> = {
  "follies-satire-absurdities": FOLLIES_SEEDS,
  "great-minds-philosophy": PHILOSOPHY_SEEDS,
  "frightful-wars-reckonings": RECKONINGS_SEEDS,
  "love-grief-private-life": LOVE_GRIEF_SEEDS,
  "food-medicine-chemistry": FOOD_MEDICINE_SEEDS,
  "laws-trials-dissent": LAWS_TRIALS_SEEDS,
  "inventions-everyday-objects": INVENTIONS_OBJECTS_SEEDS,
};

function collectSeedTargets(theme: ThematicInsightTheme): InsightTarget[] {
  const coreSlugs = new Set(CORE_DOSSIER_SPECS.map((d) => d.slug));
  const entitySlugs = new Set(CORE_DOSSIER_SPECS.flatMap((d) => d.entities.map((e) => e.slug)));
  const curatedSeeds = THEME_SEED_LISTS[theme];
  if (curatedSeeds) {
    const idx = buildCatalogIndex();
    const resolved = curatedSeeds
      .map((seed) => resolveSeedTarget(theme, seed, idx, coreSlugs, entitySlugs))
      .filter((item): item is InsightTarget => item !== undefined);
    return selectBalancedPerRegion(resolved, 8);
  }
  if (theme === "multilingual-contrasts") {
    return collectDossierTargets(
      theme,
      MULTILINGUAL_LANGS,
      () => true,
      (d) => 10 + d.entities.length + (d.voice ? 3 : 0),
    );
  }
  if (theme === "blood-wars-shocks") {
    const conflicts: InsightTarget[] = CONFLICT_CATALOG.map((c) => ({
      theme,
      targetKind: "conflict" as const,
      slug: c.slug,
      title: c.name,
      region: c.region,
      year: c.year,
      wpTitle: c.wikiTitle,
      ...resolveSlugRef("conflict", c.slug, coreSlugs, entitySlugs),
      langs: ["es", "fr", "ar", "zh"],
      seedSummary: `${c.fallbackBelligerents} — ${c.fallbackOutcome}`,
      score: c.wikiTitle ? 16 : 8,
    }));
    const shockDossiers = collectDossierTargets(
      theme,
      ["fr", "es", "ar", "zh"],
      (d) => d.beacons.some((b) => b.lenses.includes("shocks")),
      () => 14,
    );
    return [...conflicts, ...shockDossiers];
  }
  if (theme === "money-economics") {
    const econFacets = new Set(["exchange", "craft", "daily-life"]);
    const entities: InsightTarget[] = CORE_DOSSIER_SPECS.flatMap((d) =>
      d.entities
        .filter((e) => econFacets.has(e.facet))
        .map((e) =>
          toEntityInsightTarget(
            theme,
            d,
            e,
            ["fr", "es", "zh", "ar"],
            e.facet === "exchange" ? 18 : 13,
          ),
        ),
    );
    const routeDossiers = collectDossierTargets(
      theme,
      ["fr", "es", "zh", "ar"],
      (d) => d.beacons.some((b) => b.lenses.includes("routes")),
      () => 15,
    );
    return [...entities, ...routeDossiers];
  }
  const discoveries: InsightTarget[] = DISCOVERY_CATALOG.map((d) => ({
    theme,
    targetKind: "discovery" as const,
    slug: d.slug,
    title: d.name,
    region: d.region,
    year: d.year,
    wpTitle: d.wikiTitle,
    ...resolveSlugRef("discovery", d.slug, coreSlugs, entitySlugs),
    langs: ["fr", "es", "zh", "ar"],
    seedSummary: `${d.fallbackCreator}: ${d.fallbackBreakthrough}`,
    score: d.wikiTitle ? 18 : 9,
  }));
  const beliefs: InsightTarget[] = BELIEF_CATALOG.map((b) => ({
    theme,
    targetKind: "belief" as const,
    slug: b.slug,
    title: b.name,
    region: b.region,
    year: b.year,
    wpTitle: b.wikiTitle,
    ...resolveSlugRef("belief", b.slug, coreSlugs, entitySlugs),
    langs: ["fr", "es", "zh", "ar", "hi"],
    seedSummary: `${b.fallbackTradition}: ${b.fallbackLegacy}`,
    score: b.wikiTitle ? 16 : 8,
  }));
  return [...discoveries, ...beliefs];
}

function dedupeTargetsBySlug(targets: readonly InsightTarget[]): InsightTarget[] {
  const seen = new Map<string, InsightTarget>();
  for (const t of targets) {
    const prev = seen.get(t.slug);
    if (!prev || t.score > prev.score) seen.set(t.slug, t);
  }
  return [...seen.values()];
}

async function prepareCandidateItem(
  vault: Vault,
  target: InsightTarget,
): Promise<PreparedInsightItem | undefined> {
  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: target.qid,
    primaryWpTitle: target.wpTitle,
    relatedWpTitles: target.relatedWpTitles,
    langs: target.langs,
    maxArticleChars: 2100,
    minWords: 90,
    minSources: 1,
  });
  if (!packet.blockF.ok && packet.citationIds.length === 0) return undefined;
  if (target.theme === "multilingual-contrasts" && packet.blockC.length === 0) {
    return undefined;
  }
  const packetText = formatEvidencePacketPrompt(packet);
  const attestedTexts = [target.title, formatYear(target.year), target.seedSummary, packetText];
  const attestedYears = extractAttestedYears(attestedTexts);
  attestedYears.add(target.year);
  const userPrompt = [
    `TOPIC: ${target.title} (${REGION_LABELS[target.region]}, ${formatYear(target.year)})`,
    `ANCHOR SUMMARY: ${target.seedSummary}`,
    "",
    packetText,
  ].join("\n");
  return {
    target,
    packet,
    allowedSourceIds: new Set(packet.citationIds),
    attestedYears,
    evidenceSha256: digestSha256(userPrompt),
    userPrompt,
  };
}

function toWikiCitation(id: string, title: string, url: string, lang: string): SourceCitation {
  return {
    id,
    source: "wikipedia",
    title: `${lang.toUpperCase()} Wikipedia — ${title}`,
    url,
    license: "CC BY-SA 4.0",
    pdBasis: "cc-by-sa",
  };
}

function toWikiFallbackUrl(lang: string, wpTitle: string): string {
  const slug = encodeURIComponent(wpTitle.trim().replace(/ /g, "_"));
  return `https://${lang}.wikipedia.org/wiki/${slug}`;
}

const GENERIC_WIKI_ID_RE = /^wp-([a-z-]+)-article$/i;

function addDotWikiSources(
  dots: ReadonlyArray<
    HistoricalConflict | HistoricalBeliefSite | HistoricalDiscovery | HistoricalVoice
  >,
  map: Map<string, SourceCitation>,
): void {
  for (const dot of dots) {
    if (!dot.wikipediaUrl) continue;
    const titleMatch = /\/wiki\/(.+)$/.exec(dot.wikipediaUrl)?.[1];
    if (!titleMatch) continue;
    const title = decodeURIComponent(titleMatch).replace(/_/g, " ");
    const cid = toWikiCitationId("en", title);
    if (!map.has(cid)) map.set(cid, toWikiCitation(cid, title, dot.wikipediaUrl, "en"));
  }
}

function addTargetSources(
  targets: readonly InsightTarget[],
  map: Map<string, SourceCitation>,
): void {
  for (const t of targets) {
    if (t.qid) {
      const wdId = `wd-${t.qid.toLowerCase()}`;
      if (!map.has(wdId)) {
        map.set(wdId, {
          id: wdId,
          source: "wikidata",
          title: `Wikidata — ${t.title} (${t.qid})`,
          url: `https://www.wikidata.org/wiki/${t.qid}`,
          license: "CC0 1.0 Public Domain",
          pdBasis: "cc0",
        });
      }
    }
    if (!t.wpTitle?.trim()) continue;
    const enId = toWikiCitationId("en", t.wpTitle);
    if (!map.has(enId)) {
      map.set(enId, toWikiCitation(enId, t.wpTitle, toWikiFallbackUrl("en", t.wpTitle), "en"));
    }
  }
}

function collectCandidateSourcesMap(
  targets: readonly InsightTarget[],
  dossiers: readonly Dossier[],
  entities: readonly EntityRecord[],
  dots: ReadonlyArray<
    HistoricalConflict | HistoricalBeliefSite | HistoricalDiscovery | HistoricalVoice
  >,
): Map<string, SourceCitation> {
  const map = new Map<string, SourceCitation>();
  for (const d of dossiers) {
    for (const s of d.sources) if (!GENERIC_WIKI_ID_RE.test(s.id)) map.set(s.id, s);
  }
  for (const e of entities) {
    for (const s of e.sources) if (!GENERIC_WIKI_ID_RE.test(s.id)) map.set(s.id, s);
  }
  addDotWikiSources(dots, map);
  addTargetSources(targets, map);
  return map;
}

function indexPacketCitations(packet: MultiArticleEvidencePacket): {
  byId: Map<string, SourceCitation>;
  byLang: Map<string, SourceCitation>;
} {
  const byId = new Map<string, SourceCitation>();
  const byLang = new Map<string, SourceCitation>();
  const record = (lang: string, title: string, url: string) => {
    const cid = toWikiCitationId(lang, title);
    const citation = toWikiCitation(cid, title, url, lang);
    if (!byId.has(cid)) byId.set(cid, citation);
    if (!byLang.has(lang)) byLang.set(lang, citation);
  };
  if (packet.blockA.wpTitle && packet.blockA.url) {
    record("en", packet.blockA.wpTitle, packet.blockA.url);
  }
  for (const rel of packet.blockB) record("en", rel.title, rel.url);
  for (const ml of packet.blockC) record(ml.lang, ml.title, ml.url);
  return { byId, byLang };
}

function resolveSingleCitationId(
  cid: string,
  sourceMap: Map<string, SourceCitation>,
  byId: ReadonlyMap<string, SourceCitation>,
  byLang: ReadonlyMap<string, SourceCitation>,
): string | undefined {
  const genericMatch = GENERIC_WIKI_ID_RE.exec(cid);
  if (genericMatch?.[1]) {
    const hit = byLang.get(genericMatch[1].toLowerCase());
    if (!hit) return undefined;
    if (!sourceMap.has(hit.id)) sourceMap.set(hit.id, hit);
    return hit.id;
  }
  if (sourceMap.has(cid)) return cid;
  const packetHit = byId.get(cid);
  if (!packetHit) return undefined;
  sourceMap.set(cid, packetHit);
  return cid;
}

async function resolveEntryCitations(
  vault: Vault,
  target: InsightTarget,
  passCitations: readonly string[],
  sourceMap: Map<string, SourceCitation>,
): Promise<string[]> {
  if (!passCitations.some((c) => GENERIC_WIKI_ID_RE.test(c) || !sourceMap.has(c))) {
    return [...new Set(passCitations)];
  }
  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: target.qid,
    primaryWpTitle: target.wpTitle,
    relatedWpTitles: target.relatedWpTitles,
    langs: target.langs,
    maxArticleChars: 400,
    minWords: 20,
    minSources: 1,
  });
  const { byId, byLang } = indexPacketCitations(packet);
  const resolved: string[] = [];
  for (const cid of passCitations) {
    const nextId = resolveSingleCitationId(cid, sourceMap, byId, byLang);
    if (nextId) resolved.push(nextId);
  }
  return [...new Set(resolved)];
}

function buildModelAttribution(modelSpec: string, generatedAt: string): ModelAttribution {
  return {
    model: modelSpec,
    promptVersion: INSIGHT_PROMPT_VERSION,
    synthesizedAt: generatedAt.slice(0, 10),
  };
}

function validateInsightRecordDraft(
  item: PreparedInsightItem,
  theme: ThematicInsightTheme,
  rawParsed: unknown,
  modelSpec: string,
) {
  const cfg = INSIGHT_THEME_CONFIG[theme];
  const parsed = ThematicInsightPayloadSchema.safeParse(rawParsed);
  const rawCites =
    typeof rawParsed === "object" &&
    rawParsed !== null &&
    "citations" in rawParsed &&
    Array.isArray((rawParsed as { citations?: unknown }).citations)
      ? (rawParsed as { citations: unknown[] }).citations.filter(
          (c): c is string => typeof c === "string" && item.allowedSourceIds.has(c),
        )
      : [];
  const citations =
    rawCites.length > 0 ? [...new Set(rawCites)] : item.packet.citationIds.slice(0, 3);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  const hygiene: string[] = [];
  checkProseStringsHygiene(
    [
      parsed.data.angle,
      parsed.data.insight,
      ...(parsed.data.primaryHook ? [parsed.data.primaryHook] : []),
    ],
    hygiene,
  );
  if (hygiene.length > 0) return { ok: false as const, error: hygiene.join("; ") };

  const record = EnrichmentPassRecordSchema.parse({
    schemaVersion: 1,
    targetKind: item.target.targetKind,
    slug: item.target.slug,
    passId: cfg.passId,
    domain: cfg.domain,
    promptVersion: INSIGHT_PROMPT_VERSION,
    model: modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256: item.evidenceSha256,
    evidenceTier: item.packet.blockF.ok ? "rich" : "medium",
    citations,
    payload: parsed.data,
  });
  const checked = verifyEnrichmentPassRecord(record, item.allowedSourceIds);
  if (!checked.ok) return { ok: false as const, error: checked.errors.join("; ") };
  return { ok: true as const, record };
}

async function preparePendingInsightItems(
  vault: Vault,
  selected: readonly InsightTarget[],
  passId: string,
  force?: boolean,
  replaceBanned?: boolean,
): Promise<{ prepared: PreparedInsightItem[]; skipped: number }> {
  const prepared: PreparedInsightItem[] = [];
  let skipped = 0;
  for (const target of selected) {
    if (!force) {
      const existing = await vault.getEnrichmentPass(target.targetKind, target.slug, passId);
      const upgradeBanned = Boolean(replaceBanned && existing && isBannedModel(existing.model));
      if (existing?.promptVersion === INSIGHT_PROMPT_VERSION && !upgradeBanned) {
        skipped += 1;
        continue;
      }
    }
    const item = await prepareCandidateItem(vault, target);
    if (item) prepared.push(item);
  }
  return { prepared, skipped };
}

async function runInsightAnthropicBatch(
  vault: Vault,
  theme: ThematicInsightTheme,
  passId: string,
  prepared: readonly PreparedInsightItem[],
  skipped: number,
  modelSpec: string,
  opts: BatchPassOptions,
): Promise<void> {
  if (prepared.length === 0) {
    console.log(`Pass "${passId}": 0 pending items (skipped=${skipped}).`);
    return;
  }
  const outcome = await runTwoStageAnthropicBatch({
    label: passId,
    modelSpec,
    maxUsd: opts.maxUsd ?? 2.5,
    systemPrompt: INSIGHT_BASE_SYSTEM_PROMPT,
    cachedContextBlock: buildThemeContextBlock(theme),
    outputSchema: INSIGHT_JSON_SCHEMA,
    maxTokens: 900,
    items: prepared,
    skipped,
    temperature: 0.3,
    repairTemperature: 0.2,
    batchId: opts.batchId,
    submitOnly: opts.batchSubmitOnly,
    getSlug: (item) => item.target.slug,
    getUserPrompt: (item) => item.userPrompt,
    buildRepairPrompt: (item, prev, err) =>
      `${item.userPrompt}\n\nPREVIOUS OUTPUT FAILED:\n${err}\nPREVIOUS DRAFT:\n${JSON.stringify(prev ?? null)}\nReturn strict valid JSON matching the schema with zero AI clichés or meta-leaks.`,
    validateAndCommit: async (item, rawParsed, activeModel) => {
      const v = validateInsightRecordDraft(item, theme, rawParsed, activeModel);
      if (!v.ok) return { ok: false, error: v.error };
      await vault.putEnrichmentPass(v.record);
      console.log(`  + [${theme}] ${item.target.slug}`);
      return { ok: true };
    },
  });
  if (outcome.failed.length > 0) {
    console.warn(`! [${passId}] unresolved failures (${outcome.failed.length}):`);
    for (const msg of outcome.failed) console.warn(`  - ${msg}`);
  }
}

/** Synthesize one thematic insight shard pass (`insights.<theme>`) and pin verified records in Vault. */
export async function runSynthesizeInsightTheme(
  theme: ThematicInsightTheme,
  opts: BatchPassOptions = {},
): Promise<void> {
  const rootDir = opts.rootDir ?? process.cwd();
  const cfg = INSIGHT_THEME_CONFIG[theme];
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const rawTargets = dedupeTargetsBySlug(collectSeedTargets(theme));
    const selected = selectBalancedBatch(rawTargets, opts, {
      getSlug: (t) => t.slug,
      score: (t) => t.score,
      getBucket: (t) => t.region,
      label: cfg.passId,
    });
    const replaceBanned = (opts as { replaceBanned?: boolean }).replaceBanned;
    const { prepared, skipped } = await preparePendingInsightItems(
      vault,
      selected,
      cfg.passId,
      opts.force,
      replaceBanned,
    );
    if (opts.dryRun) {
      console.log(
        `Pass "${cfg.passId}" (dry-run): prepared=${prepared.length}, skipped=${skipped}, model=${opts.modelSpec ?? DEFAULT_INSIGHT_MODEL}`,
      );
      return;
    }

    const selector = createModelSelector(opts, DEFAULT_INSIGHT_MODEL);
    if (opts.batch) {
      await runInsightAnthropicBatch(
        vault,
        theme,
        cfg.passId,
        prepared,
        skipped,
        selector.primaryModels[0] ?? DEFAULT_INSIGHT_MODEL,
        opts,
      );
      return;
    }

    const state = createTelemetryState();
    const concurrency = opts.concurrency ?? 4;
    const maxUsd = opts.maxUsd ?? 2.5;
    const combinedSystemPrompt = `${INSIGHT_BASE_SYSTEM_PROMPT}\n\n${buildThemeContextBlock(theme)}`;
    console.log(
      `Pass "${cfg.passId}" [${INSIGHT_PROMPT_VERSION}] -> ${selector.summary}: running ${prepared.length} (skipped=${skipped}), concurrency=${concurrency}`,
    );
    await runBoundedConcurrency(
      prepared,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const { modelSpec, fallbackModels } = selector.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.target.slug,
          targetKind: item.target.targetKind,
          passId: cfg.passId,
          domain: cfg.domain,
          promptVersion: INSIGHT_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: item.packet.blockF.ok ? "rich" : "medium",
          allowedSourceIds: item.allowedSourceIds,
          attestedYears: item.attestedYears,
          payloadSchema: ThematicInsightPayloadSchema,
          systemPrompt: combinedSystemPrompt,
          userPrompt: item.userPrompt,
          repairHint:
            "Return strict JSON {angle, insight, primaryHook?, contrastLangs?, citations} with zero clichés or meta-leaks.",
          modelSpec,
          fallbackModels,
          reasoningEffort: opts.reasoningEffort ?? "low",
          maxTokens: 1200,
          temperature: 0.3,
          state,
        });
        await vault.putEnrichmentPass(record);
      },
      (item) => item.target.slug,
    );
    finishPassBatch(cfg.passId, skipped, state);
  } finally {
    vault.close();
  }
}

async function compileSingleInsightEntry(
  vault: Vault,
  theme: ThematicInsightTheme,
  passId: string,
  target: InsightTarget,
  sourceMap: Map<string, SourceCitation>,
): Promise<ThematicInsightEntry | undefined> {
  const pass = await vault.getEnrichmentPass(target.targetKind, target.slug, passId);
  if (!pass) return undefined;
  const parsed = ThematicInsightPayloadSchema.safeParse(pass.payload);
  if (!parsed.success) return undefined;
  const resolvedCitations = await resolveEntryCitations(vault, target, pass.citations, sourceMap);
  if (resolvedCitations.length === 0) return undefined;
  return {
    id: `${theme}:${target.slug}`,
    theme,
    targetKind: target.targetKind,
    slug: target.slug,
    title: trimCleanSentences(target.title, 155),
    region: target.region,
    year: target.year,
    dateLabel: formatYear(target.year),
    angle: trimCleanSentences(parsed.data.angle, 155),
    insight: trimCleanSentences(parsed.data.insight, 880),
    ...(parsed.data.primaryHook
      ? { primaryHook: trimCleanSentences(parsed.data.primaryHook, 270) }
      : {}),
    ...(parsed.data.contrastLangs?.length ? { contrastLangs: parsed.data.contrastLangs } : {}),
    ...(target.dossierSlug ? { dossierSlug: target.dossierSlug } : {}),
    ...(target.entitySlug ? { entitySlug: target.entitySlug } : {}),
    ...(target.politySlug ? { politySlug: target.politySlug } : {}),
    citations: resolvedCitations,
    modelMeta: buildModelAttribution(pass.model, pass.synthesizedAt),
  };
}

/** Compile `/api/v1/insights/<theme>.json` shards from Vault-pinned `insights.*` passes, strictly <= 260 KB each. */
export async function compileAllThematicInsightShards(input: {
  vault: Vault | null;
  generatedAt: string;
  sourceMode: "live-local-archives" | "pinned-fallback";
  dossiers: readonly Dossier[];
  entities: readonly EntityRecord[];
  conflicts: readonly HistoricalConflict[];
  beliefs: readonly HistoricalBeliefSite[];
  discoveries: readonly HistoricalDiscovery[];
  voices: readonly HistoricalVoice[];
}): Promise<Map<ThematicInsightTheme, ThematicInsightShard>> {
  const shards = new Map<ThematicInsightTheme, ThematicInsightShard>();
  const allTargets = THEMATIC_INSIGHT_THEMES.flatMap((t) => collectSeedTargets(t));
  const sourceMap = collectCandidateSourcesMap(allTargets, input.dossiers, input.entities, [
    ...input.conflicts,
    ...input.beliefs,
    ...input.discoveries,
    ...input.voices,
  ]);

  for (const theme of THEMATIC_INSIGHT_THEMES) {
    const cfg = INSIGHT_THEME_CONFIG[theme];
    const meta = THEMATIC_INSIGHT_META[theme];
    const entries: ThematicInsightEntry[] = [];
    if (input.vault) {
      for (const target of dedupeTargetsBySlug(collectSeedTargets(theme))) {
        const entry = await compileSingleInsightEntry(
          input.vault,
          theme,
          cfg.passId,
          target,
          sourceMap,
        );
        if (entry) entries.push(entry);
      }
    }
    entries.sort((a, b) => a.year - b.year || a.slug.localeCompare(b.slug));
    const pruned = pruneEntriesToByteCap(theme, meta, input, entries, sourceMap);
    shards.set(theme, ThematicInsightShardSchema.parse(pruned));
  }
  return shards;
}

function pruneEntriesToByteCap(
  theme: ThematicInsightTheme,
  meta: { label: string; subtitle: string },
  ctx: { generatedAt: string; sourceMode: "live-local-archives" | "pinned-fallback" },
  entries: readonly ThematicInsightEntry[],
  sourceMap: ReadonlyMap<string, SourceCitation>,
): ThematicInsightShard {
  let kept = [...entries];
  while (kept.length > 0) {
    const shard = assembleShard(theme, meta, ctx, kept, sourceMap);
    if (Buffer.byteLength(JSON.stringify(shard), "utf8") <= INSIGHT_MAX_BYTES) return shard;
    kept = kept.slice(0, Math.max(0, kept.length - 4));
  }
  return assembleShard(theme, meta, ctx, [], sourceMap);
}

function assembleShard(
  theme: ThematicInsightTheme,
  meta: { label: string; subtitle: string },
  ctx: { generatedAt: string; sourceMode: "live-local-archives" | "pinned-fallback" },
  entries: readonly ThematicInsightEntry[],
  sourceMap: ReadonlyMap<string, SourceCitation>,
): ThematicInsightShard {
  const usedIds = new Set(entries.flatMap((e) => e.citations));
  const sources = [...usedIds]
    .map((id) => sourceMap.get(id))
    .filter((s): s is SourceCitation => s !== undefined);
  return {
    schemaVersion: 1,
    generatedAt: ctx.generatedAt,
    theme,
    label: meta.label,
    subtitle: meta.subtitle,
    sourceMode: ctx.sourceMode,
    totals: {
      entries: entries.length,
      regions: new Set(entries.map((e) => e.region)).size,
    },
    entries: [...entries],
    sources,
  };
}
