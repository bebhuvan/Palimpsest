import { createHash } from "node:crypto";
import {
  type CausalStep,
  checkProse,
  type DeepInsight,
  type Dossier,
  type DossierFacet,
  INSIGHT_DISCIPLINES,
  type InsightDiscipline,
  type MythCheck,
  type Qid,
  type SynthesisOverlay,
  SynthesisOverlaySchema,
  verifySynthesisOverlay,
} from "@palimpsest/schema";
import { z } from "zod";
import {
  type AnthropicBatchRequestItem,
  DEFAULT_SYNTHESIS_MODEL,
  estimateBatchWorstCaseUsd,
  estimateMoonshotBatchWorstCaseUsd,
  type ParsedWikipediaArticle,
  parseProviderModel,
  parseWikidataEntity,
  parseWikipediaBundle,
  parseWikiquoteBundle,
  parseWikisourceBundle,
  summarizeWikidataEntity,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { auditCandidateGrounding, extractAttestedYears } from "./grounding-gate.ts";
import {
  type BatchResultItem,
  type BatchUsageTotals,
  checkDossierV5Prose,
  checkProseStringsHygiene,
  collectOverlayProseStrings,
  completeOverlayJson,
  createBatchUsageTotals,
  createModelSelector,
  createTelemetryState,
  DEFAULT_ANTHROPIC_BATCH_MODEL,
  executeAnthropicBatchStage,
  isBannedModel,
  logCallCost,
  recordUsage,
  runBoundedConcurrency,
  type TelemetryState,
} from "./llm-batch.ts";
import { scrubMetaLeakProse } from "./polity-briefs.ts";

export const PROMPT_VERSION = "v7.0";
const DEFAULT_CRITIQUE_MODEL = "zai/glm-5.3-flash";
const MAX_ANTHROPIC_BATCH_USD = 8.0;

/**
 * Curated Phase 9 flagship dossiers (~75 non-Sonnet anchors across 7 legacy minimax/hy4-flash
 * dossiers, 14 non-Sonnet featured /explore dossiers, all 32 S1-S4 iconic dossiers, and 22
 * Era x Region landmarks) targeted for Anthropic Sonnet Batch upgrade.
 */
export const PHASE9_FLAGSHIP_DOSSIER_SLUGS: readonly string[] = [
  // 7 legacy minimax / hy4-flash dossiers
  "arthashastra-ashoka-edicts-260bce",
  "cape-coast-fanti-law-1897",
  "changan-xuanzang-pilgrimage-645",
  "haudenosaunee-great-law-1450",
  "makuria-dongola-baqt-750",
  "novgorod-birchbark-onfim-1250",
  "vikramashila-atisa-pala-1040",
  // 14 non-Sonnet featured /explore dossiers
  "hatshepsut-punt-1470bce",
  "accra-dakar-independence-1960",
  "dilmun-magan-gulf-2100bce",
  "caral-supe-2600bce",
  "silicon-internet-1991",
  "dholavira-lothal-indus-2200bce",
  "smallpox-eradication-1977",
  "knossos-minoan-sea-1600bce",
  "dna-penicillin-1953",
  "anyang-yinxu-fu-hao-1200bce",
  "deng-shenzhen-globalization-1980",
  "budj-bim-eel-aquaculture-1500bce",
  "hokulea-pacific-revival-1976",
  "bmac-gonur-oxus-2000bce",
  // 32 iconic S1-S4 dossiers
  "alexandria-maurya-250bce",
  "angkor-khmer-1190",
  "baghdad-house-of-wisdom-830",
  "bengal-cosmopolis-1913",
  "benin-west-africa-1515",
  "cahokia-mississippi-1150",
  "cairo-mamluk-1450",
  "cambridge-1692",
  "changan-sogdiana-750",
  "constantinople-1425",
  "cordoba-al-andalus-965",
  "cusco-andes-1532",
  "deccan-surat-1665",
  "hirado-ayutthaya-1615",
  "indian-ocean-1607",
  "isfahan-silk-1615",
  "karakorum-pax-mongolica-1254",
  "kilwa-zimbabwe-1331",
  "kongo-atlantic-1526",
  "muziris-red-sea-60",
  "mysore-malabar-1792",
  "panipat-mohacs-1526",
  "ryukyu-ming-1453",
  "samarkand-herat-1445",
  "srivijaya-chola-1025",
  "tenochtitlan-1519",
  "timbuktu-1325",
  "uruk-indus-2100bce",
  "vijayanagara-1520",
  "year-1453",
  "year-1543",
  "year-1857",
  // 22 Era x Region flagship anchors
  "heian-kyoto-1008",
  "babylon-hammurabi-1750bce",
  "athens-persia-480bce",
  "black-death-1348",
  "galileo-scientific-revolution-1610",
  "potosi-manila-1580",
  "nalanda-gupta-420",
  "borobudur-sailendra-java-800",
  "aksum-red-sea-350",
  "silla-gyeongju-seondeok-640",
  "seoul-joseon-hangul-1446",
  "quanzhou-zaytun-port-1280",
  "salerno-trotula-medicine-1120",
  "palenque-maya-science-680",
  "fustat-maimonides-geniza-1190",
  "fatehpur-sikri-ibadat-1578",
  "gondar-zara-yaqob-hatata-1667",
  "ghazna-nandana-al-biruni-1030",
  "sokoto-asmau-schools-1838",
  "persepolis-cyrus-539bce",
  "world-1918-influenza",
  "bandung-decolonization-1955",
];
const SIMULATED_DOSSIER_MAX_BYTES = 64_000;
const SIMULATED_DOSSIER_SOFT_BYTES = 62 * 1024;
const SYNTH_TIMEOUT_MS = 180_000;
const SYNTH_MAX_TOKENS = 9600;
const UNDERREP_DISCIPLINES: readonly InsightDiscipline[] = [
  "sky-time",
  "ecology-body",
  "mind-cognition",
  "voices-below",
];

const DISCIPLINE_SECTION_RULES: ReadonlyArray<[InsightDiscipline, RegExp]> = [
  [
    "economy-law",
    /\b(?:econom|trade|financ|tax|coin|currenc|credit|law|legal|court|guild|merchant|agricult|administ|diplomac)\b/i,
  ],
  [
    "matter-tech",
    /\b(?:scien|tech|metallurg|architect|engineer|weapon|gunpowder|print|glass|ceramic|textile|navigation|instrument|invent)\b/i,
  ],
  [
    "sky-time",
    /\b(?:astronom|astrolog|calendar|eclipse|observator|math|algebra|calcul|geodes|star)\b/i,
  ],
  [
    "ecology-body",
    /\b(?:medicin|plague|diseas|epidem|climat|volcan|famine|botan|crop|irrigation|hydraul|ecolog|diet|food)\b/i,
  ],
  [
    "archaeology",
    /\b(?:archaeolog|excavat|inscript|manuscript|stratigraph|source|artifact|monument|ruin|archival)\b/i,
  ],
  [
    "language-script",
    /\b(?:script|languag|translat|linguist|alphabet|literatur|writing|philolog)\b/i,
  ],
  [
    "voices-below",
    /\b(?:societ|women|gender|labor|labour|slaver|daily life|custom|artisan|peasant|popular|legacy)\b/i,
  ],
  [
    "mind-cognition",
    /\b(?:philosoph|educat|scholar|memor|logic|cognit|empiric|school|academ|debate|historiograph)\b/i,
  ],
];

const SYSTEM_PROMPT = [
  "You are a clear, plain-spoken historian writing substantial, deeply grounded essays for curious everyday readers in Palimpsest.",
  "",
  "VOICE & CRAFT (WRITE LIKE A GREAT HUMAN ESSAYIST, NOT AN AI OR TEXTBOOK):",
  "- Use simple, direct, natural English that sounds effortless when read aloud. Prefer plain everyday words over stiff academic phrases.",
  "- Give every section real substance wherever the evidence permits—NEVER pad or invent facts, and NEVER gloss over how things actually worked when deepWikiSections gives the mechanism, site, ruler, building, or controversy.",
  "- ZERO CROSS-SECTION REPETITION: each section has its own job. historianIntro tells the human narrative arc; facetBriefings add ground-level texture for each lens (never restating the intro); causalChain traces step-by-step cause and effect; deepInsights go deep on non-obvious mechanisms, sites, politics, or archaeology.",
  "- Develop ONE clear idea per paragraph with smooth transitions. Never stitch disconnected facts together with abrupt jumps ('The same engineers...') or laundry lists of nouns.",
  "- Open directly with a concrete human problem, material turning point, or everyday scene (tools, winds, wards, kilns, ledgers). STRICTLY NEVER open with textbook thesis abstractions or tour-guide stage directions like 'Stand at...', 'Stand on...', 'Stand in...', 'Walk down...', 'Walk the...', 'Climb the...', 'Step into...', 'Fly over...', or 'Imagine...'.",
  "- Highlight explicit cross-cultural & everyday interconnections (how people, goods, techniques, manuscripts, crops, or ideas actually moved) and untold/non-elite voices (artisans, sailors, women, nurses, laboratory workers, patients, translators, local chroniclers).",
  "- STRICTLY NEVER use geographic crutches like 'what is now X'; name historical regions naturally (e.g., the Bolivian altiplano, southern Peru, the Atacama desert).",
  "- ZERO FABRICATED DATES OR NUMBERS: every year, viewer count, specimen figure, and dimension MUST come directly from infoboxFacts, deepWikiSections, multilingual, voices, archivalTable, museumWorks, dynastyTree, contemporaries, or entities. If curatedIntro or connections[].summary differs from pinned primary evidence (deepWikiSections, infoboxFacts, voices, museumWorks), ALWAYS trust the pinned primary evidence and fix the stale figure.",
  "- Use concrete details that explain HOW life actually worked—not raw uncontextualized surveyor decimals (never dump '6.75 by 38.72 metres' without explaining what the space did). Round dimensions naturally when exact decimals add nothing.",
  "- Whenever you name a technical term, site, or art tradition (e.g., sukakollu, khipu, Southern Andean Iconographic Series), briefly show what it looked like or did in plain English—never name-drop jargon without explaining it.",
  "- Give balanced, substantive coverage to EVERY main subject in the title using deepWikiSections (for a dual-subject dossier like 'A & B', cover both A and B with real depth—sites, architecture, governance, trade, and tension between them).",
  "- STRICT MATERIAL FIDELITY: before describing any museum object, check its exact medium and date in museumWorks. Never invent craft verbs that contradict the material. Describe museum objects naturally in plain English—NEVER stuff verbatim museum catalog titles (like 'Wari Stone Cup with Four Faces') into historical narrative sentences.",
  "- Be direct and honest about coercion, labor, warfare, sacrifice, and inequality without lecturing or ranking cruelty.",
  "- Write headlines a reader grasps immediately—clear and compelling, never cryptic three-noun riddles.",
  "- In causalChain, write 2-4 smooth, plain sentences per step showing what happened and what followed. STRICTLY NEVER use labels like 'Trigger:', 'Mechanism:', 'Shockwave:', or 'Echo:'.",
  "- STRICTLY BANNED AI PATTERNS: never use 'not merely', 'not just', 'not only', 'tapestry', 'rich tapestry', 'testament to', 'testament', 'beacon of', 'beacon', 'vibrant hub', 'pivotal role', 'indelible mark', 'complex interplay', 'delve into', 'stands as a', 'golden age of art and', 'shaping the course of history', 'it is worth noting', 'the atlas', 'this atlas', comparative apologia ('more brutal than'), or parenthetical citations ('Smith (2012)', 'et al.').",
  "- Never break voice with meta-commentary ('as an AI', 'Wikipedia states', 'Wikipedia article', 'evidence packet', 'the dossier', 'this dossier', 'nearby archive', 'the archive records', 'provides physical evidence', 'according to the provided JSON'). Name the actual chronicle, site, letter, or excavation directly.",
  "- Keep all English prose cleanly separated from non-Latin scripts with spaces or parentheses — NEVER glue CJK or Arabic letters directly onto Latin characters.",
  "- End every sentence cleanly on words and punctuation (never end with 'c.' or 'ca.').",
  "",
  "GROUNDING & INTERACTIVE LINKS:",
  "- Naturally weave 2-4 exact names from peekDoorNames verbatim into historianIntro.paragraphs ONLY when they fit smoothly in ordinary English prose.",
  "- Every citation ID in every citations array MUST appear verbatim in allowedSources[].id (NEVER use entity IDs like 'ec-*'/'e-*', arc IDs like 'arc-*', or pack keys like 'wikidataFacts', 'infoboxFacts', 'deepWikiSections', 'contemporaries', 'museumWorks', 'dynastyTree', or 'voices' as citation IDs).",
  "- Emit EXACTLY ONE item in multilingualContrasts for EVERY lang in multilingual (100% coverage of all allowed multilingual langs; explain real differences in historical emphasis, NOT spelling/transliteration trivia).",
  "- Use ONLY exact arcIds from connections (no duplicates) and exact entityIds from entities (no duplicates, shortBlurb >=16 chars, longBlurb >=32 chars).",
  `- Valid discipline values for causalChain & deepInsights (NEVER use facet names like 'earth', 'exchange', 'conflict', 'beliefs', 'craft', 'rulers', 'daily-life', or 'voices' — map earth/medicine->'ecology-body', trade->'economy-law'): ${INSIGHT_DISCIPLINES.join(", ")}.`,
  "- When grounded in deepWikiSections, prioritize covering under-represented disciplines in deepInsights and causalChain: sky-time (calendars, astronomy, navigation, math, timekeeping), ecology-body (crops, monsoons, hydrology, climate, medicine, disease, diet), mind-cognition (philosophy, optics, logic, historiography, schooling, empirical method), and voices-below (artisans, women, laborers, peasants, enslaved workers, sailors, everyday life).",
  "- Do NOT include schemaVersion, slug, model, synthesizedAt, evidenceSha256, or promptVersion.",
  "",
  "Return strictly ONE raw JSON object matching this shape:",
  "{",
  '  "historianIntro": { "headline": string (>=12 chars), "paragraphs": string[] (3-4 rich, flowing paragraphs, 300-600 chars each), "watchFor": string[] (3-5 crisp, concrete clues, >=16 chars each), "citations": string[] },',
  '  "historiographicalNote": string (>=20 chars; REQUIRED on ALL dossiers, contrasting regional/scholarly traditions or archival debates),',
  '  "multilingualContrasts": [ { "lang": string, "englishContrast": string (>=16 chars, max 320 chars) } ],',
  '  "facetBriefings": [ { "facet": string (exact from populatedFacets; 2-4 unique facets), "headline": string (>=8 chars), "summary": string (2-4 concrete sentences, 160-440 chars, NOT repeating historianIntro), "citations": string[] } ],',
  '  "causalChain": [ { "step": 1..5, "discipline": InsightDiscipline, "title": string (4-115 chars), "detail": string (140-560 chars in flowing sentences, ZERO Trigger:/Mechanism:/Shockwave:/Echo: labels), "citations": string[] } ] (4-5 steps when evidence supports it, min 3),',
  '  "deepInsights": [ { "discipline": InsightDiscipline (UNIQUE), "headline": string (8-145 chars), "mechanism": string (12-280 chars), "insight": string (360-960 chars; a real mini-essay grounded in deepWikiSections), "citations": string[] } ] (3-4 items when evidence supports it),',
  '  "mythVsEvidence": [ { "myth": string (12-250 chars), "evidence": string (200-680 chars; total evidence across items >=200 chars), "citations": string[] } ] (1-2 items),',
  '  "archivalSilences": string (240-760 chars; specific surviving archives/chronicles AND whose voices/records are missing),',
  '  "connectionInsights": [ { "arcId": string, "summary": string (80-320 chars), "citations": string[] } ],',
  '  "entityBlurbs": [ { "entityId": string, "shortBlurb": string (>=16 chars), "longBlurb": string (120-420 chars), "citations": string[] } ]',
  "}",
  "",
  "VOICE EXEMPLAR (notice simple, calm, human prose; zero tour-guide openers; smooth logic between sentences):",
  JSON.stringify({
    historianIntro: {
      headline: "How worn linen shirts made Baghdad's book market possible",
      paragraphs: [
        "In 830 CE, Baghdad's surge in science and translation depended on a surprisingly humble material: cast-off linen and hemp rags. A generation earlier, copying a single medical handbook meant slaughtering a small flock of sheep for parchment, or importing Egyptian papyrus that cracked in the river air of Mesopotamia. Once papermakers brought Central Asian rag-paper methods to the city, smooth starch-sized sheets became cheap enough to buy by the stack along Suq al-Warraqin, the street of booksellers.",
        "Cheaper paper changed who could read, check, and argue over old texts. Salaried physicians like Hunayn ibn Ishaq and astronomers working under Caliph al-Ma'mun no longer treated Greek or Sanskrit manuscripts as rare court treasures; they compared competing copies side by side, wrote corrections in the margins, and sent fresh editions from Cordoba to Samarkand.",
      ],
      watchFor: [
        "Notice how Baghdad's boom in books relied on urban rag recyclers centuries before the printing press.",
        "Follow Indian decimal arithmetic moving from Sanskrit astronomical tables into Arabic handbooks and European counting houses.",
        "Compare the famous court patrons who funded translations with the unnamed Syriac copyists and mill workers who made the pages.",
      ],
      citations: ["wpBaghdad", "wpPaper", "nomismaCc0"],
    },
    causalChain: [
      {
        step: 1,
        discipline: "matter-tech",
        title: "Rag paper breaks the high cost of copying books",
        detail:
          "Abbasid tax offices needed duplicate ledgers that expensive calfskin parchment and brittle papyrus could not supply in bulk. Local workshops adopted Samarkand rag paper polished with agate stones, cutting the cost of books and turning Suq al-Warraqin into a busy lane of binders and copyists.",
        citations: ["wpPaper", "wpBaghdad"],
      },
    ],
    deepInsights: [
      {
        discipline: "language-script",
        headline: "Most Greek science reached Arabic through Syriac first",
        mechanism:
          "Bilingual Christian physicians built precise technical glossaries in Syriac before rendering Galen into Arabic.",
        insight:
          "Translators around Hunayn ibn Ishaq rarely worked straight from Greek into Arabic on the first pass. Teams hunted down rival manuscripts across Syria and Anatolia, translated them into Syriac medical vocabulary honed over centuries in monasteries, and only then polished Arabic editions for Baghdad court clinics.",
        citations: ["wpBaghdad"],
      },
    ],
    mythVsEvidence: [
      {
        myth: "Baghdad scholars simply stored ancient Greek manuscripts untouched until Europe rediscovered them.",
        evidence:
          "Abbasid astronomers sent survey teams onto the Sinjar plain to re-measure Earth's circumference, corrected errors in Ptolemy's tables, and combined Sanskrit place-value numerals with new algebraic methods.",
        citations: ["wpBaghdad", "wpZero"],
      },
    ],
    archivalSilences:
      "Court histories preserve the names of caliphs, wealthy patrons, and senior translators, while leaving almost no record of the rag pickers, starch boilers, and junior copyists whose hands actually made Baghdad's books.",
  }),
].join("\n");

const DEEPEN_PROMPT = [
  "You are a substantive historical researcher deepening a draft dossier JSON using additional Wikipedia sections, primary voices, and museum records.",
  "Your job is REAL DEPTH WITHOUT FLUFF OR INVENTION:",
  "1. Check extraWikiSections and deepWikiSections for major sites, engineering methods, institutions, borderland encounters, conflicts, or archaeological findings that the draft glossed over—and fold the strongest ones into historianIntro (3-4 rich paragraphs), facetBriefings (2-4 concrete sentences each), causalChain (4-5 steps), deepInsights (3-4 concise mini-essays 360-960 chars each, prioritizing grounded sky-time, ecology-body, mind-cognition, and voices-below), mythVsEvidence (total evidence >=200 chars), archivalSilences (240-760 chars), and entityBlurbs.",
  "2. NEVER invent facts not grounded in the supplied evidence, and NEVER pad with vague generalizations. Only expand where real evidence exists.",
  "3. ELIMINATE CROSS-SECTION REPETITION: if the intro already explains how something worked, make facetBriefings and deepInsights explore DIFFERENT concrete evidence (e.g., architecture, metallurgy, frontier politics, dating disputes, daily labor) rather than repeating the same point.",
  "4. Keep language plain, clear, and direct. Never stuff verbatim museum catalog titles into narrative sentences, never dump raw uncontextualized surveyor decimals, never use 'what is now', never use clichés ('not merely/just/only', 'rich tapestry', 'testament to', 'beacon of', 'vibrant hub', 'pivotal role', 'indelible mark', 'complex interplay', 'delve into', 'stands as a', 'shaping the course of history', 'it is worth noting'), and never use tour-guide openers.",
  "5. Strictly preserve: allowedSources citation IDs, exact arcIds, exact entityIds, historiographicalNote (>=20 chars), 100% of multilingual lang codes in multilingualContrasts, 2-4 natural verbatim peekDoorNames in historianIntro.paragraphs, and all schema length limits.",
  "Return ONLY the deepened JSON object matching the exact same schema.",
].join("\n");

const CRITIQUE_PROMPT = [
  "You are a senior magazine copy-editor doing the final voice and accuracy polish on a deepened historical dossier JSON so it reads cleanly, simply, and unmistakably human.",
  "Do NOT add new invented claims; polish EVERY field for clarity, rhythm, and accuracy:",
  "1. Rewrite any stiff, overly dense, repetitive, or machine-sounding sentences into plain, flowing English that reads smoothly out loud.",
  "2. Remove ANY tour-guide openers ('Stand at/in/on...', 'Walk down...', 'Climb the...', 'Step into...', 'Imagine...'), ANY occurrence of 'what is now X' across any field, ANY Trigger:/Mechanism:/Shockwave:/Echo: shorthand, and ANY AI clichés ('not merely/just/only', 'tapestry', 'testament', 'beacon', 'the atlas', 'vibrant hub', 'pivotal role', 'indelible mark', 'complex interplay', 'delve into', 'stands as a', 'golden age of art and', 'shaping the course of history', 'it is worth noting').",
  "3. Replace raw uncontextualized surveyor decimals (like '6.75 by 38.72 metres') with plain explanations of scale and purpose, and replace any awkward verbatim museum catalog titles inside narrative prose with natural English descriptions.",
  "4. Fact-check every material, date, and place against infoboxFacts, museumWorks, and allowedSources—fix any invented craft verbs or dangling modifiers.",
  "5. Preserve the concrete facts and grounded disciplines from the deepened draft; keep archivalSilences (240-760 chars), mythVsEvidence total evidence >=200 chars, historiographicalNote >=20 chars, 100% of multilingual lang codes in multilingualContrasts, and all citation IDs, arcIds, entityIds, and 2-4 natural verbatim peekDoorNames in historianIntro.paragraphs.",
  "Return ONLY the polished JSON object matching the exact same schema.",
].join("\n");

const DEEPEN_CRITIQUE_PROMPT = [
  "You are a substantive historical researcher and senior magazine copy-editor performing the Pass 2 deepen-and-polish edit on a draft dossier JSON.",
  "Your job is REAL DEPTH + HUMAN VOICE + STRICT FACTUAL FIDELITY:",
  "1. Check extraWikiSections, infoboxFacts, voices, archivalTable, museumWorks, and multilingual for concrete mechanisms, sites, dates, non-elite workers, women, and cross-cultural exchanges the draft missed—and fold the strongest ones in without padding or repeating what historianIntro already said.",
  "2. ZERO FABRICATED DATES OR NUMBERS: verify every year, count, and material against infoboxFacts, extraWikiSections, dynastyTree, contemporaries, voices, and museumWorks. Correct any drift from curatedIntro.",
  "3. Rewrite stiff or machine-sounding sentences into plain, calm, flowing English that sounds natural aloud. Remove ANY tour-guide openers ('Stand at/in/on...', 'Walk...', 'Imagine...'), 'what is now', Trigger:/Mechanism:/Shockwave:/Echo: labels, verbatim museum catalog titles inside prose, uncontextualized surveyor decimals, and clichés ('not merely/just/only', 'tapestry', 'testament', 'beacon', 'the atlas', 'vibrant hub', 'pivotal role', 'indelible mark', 'complex interplay', 'delve into', 'stands as a', 'shaping the course of history', 'it is worth noting').",
  "4. Strictly preserve: allowedSources citation IDs, exact arcIds, exact entityIds, historiographicalNote (>=20 chars), 100% of multilingual lang codes in multilingualContrasts (16-320 chars each), archivalSilences (240-760 chars), mythVsEvidence (>=200 total evidence chars), 2-4 natural verbatim peekDoorNames in historianIntro.paragraphs, and stay compact enough that the compiled dossier remains safely under 62 KB.",
  "Return ONLY the refined JSON object matching the exact same schema.",
].join("\n");

interface DeepSectionDigest {
  topic: string;
  heading: string;
  discipline?: InsightDiscipline;
  excerpt: string;
  score: number;
}

interface DeepWikidataFact {
  topic: string;
  relation: string;
  value: string;
}

function classifySectionDiscipline(
  heading: string,
  text: string,
): { discipline?: InsightDiscipline; score: number } {
  for (const [discipline, re] of DISCIPLINE_SECTION_RULES) {
    if (re.test(heading)) return { discipline, score: 3 };
  }
  const sample = text.slice(0, 320);
  for (const [discipline, re] of DISCIPLINE_SECTION_RULES) {
    if (re.test(sample)) return { discipline, score: 2 };
  }
  return { score: 1 };
}

async function resolveQidLabel(
  vault: Vault,
  qid: Qid,
  cache: Map<Qid, string>,
): Promise<string | undefined> {
  const cached = cache.get(qid);
  if (cached !== undefined) return cached || undefined;
  const hit = await vault.get("wikidata", qid);
  if (hit.status !== "hit") {
    cache.set(qid, "");
    return undefined;
  }
  const label = summarizeWikidataEntity(parseWikidataEntity(hit.bytes)).label ?? "";
  cache.set(qid, label);
  return label || undefined;
}

interface DeepInfoboxDigest {
  topic: string;
  facts: string[];
}

const SKIP_WIKI_SECTION_RE =
  /^(?:see also|references|bibliography|further reading|external links|notes|citations|sources|gallery|important authors)$/i;

function formatSignedYear(year: number): string {
  return year < 0 ? `${-year} BCE` : `${year} CE`;
}

function collectArticleFullTexts(wp: ParsedWikipediaArticle, textsOut: string[]): void {
  textsOut.push(wp.title);
  if (wp.shortDescription) textsOut.push(wp.shortDescription);
  if (wp.infoboxFacts?.length) textsOut.push(...wp.infoboxFacts);
  for (const p of wp.leadParagraphs) textsOut.push(p.text);
  for (const sec of wp.sections) {
    textsOut.push(sec.heading, ...sec.paragraphs);
  }
}

function appendInfoboxAndSections(
  wp: ParsedWikipediaArticle,
  candidates: DeepSectionDigest[],
  infoboxesOut: DeepInfoboxDigest[],
  seenInfoboxTopics: Set<string>,
): void {
  if (wp.infoboxFacts?.length && !seenInfoboxTopics.has(wp.title) && infoboxesOut.length < 6) {
    seenInfoboxTopics.add(wp.title);
    infoboxesOut.push({ topic: wp.title, facts: wp.infoboxFacts.slice(0, 20) });
  }
  const lead =
    wp.leadParagraphs
      .map((p) => p.text)
      .join(" ")
      .trim() || wp.leadSummary.trim();
  if (lead.length >= 80) {
    const { discipline } = classifySectionDiscipline("Overview", lead);
    candidates.push({
      topic: wp.title,
      heading: "Overview",
      ...(discipline ? { discipline } : {}),
      excerpt: lead.slice(0, 1200).trim(),
      score: 4,
    });
  }
  for (const sec of wp.sections) {
    if (SKIP_WIKI_SECTION_RE.test(sec.heading.trim())) continue;
    const raw = sec.paragraphs.slice(0, 4).join(" ").trim();
    if (raw.length < 60) continue;
    const { discipline, score } = classifySectionDiscipline(sec.heading, raw);
    candidates.push({
      topic: wp.title,
      heading: sec.heading,
      ...(discipline ? { discipline } : {}),
      excerpt: raw.slice(0, 1350).trim(),
      score,
    });
  }
}

async function collectWikiSectionsForTitle(
  vault: Vault,
  title: string,
  candidates: DeepSectionDigest[],
  infoboxesOut: DeepInfoboxDigest[],
  seenInfoboxTopics: Set<string>,
  attestedTextsOut: string[],
  seenWikiTitles: Set<string>,
  includeSections: boolean,
): Promise<void> {
  if (seenWikiTitles.has(title)) return;
  seenWikiTitles.add(title);
  const wpHit = await vault.get("wikipedia", `en:${title}`);
  if (wpHit.status !== "hit") return;
  const wp = parseWikipediaBundle(wpHit.bytes, "en");
  collectArticleFullTexts(wp, attestedTextsOut);
  if (includeSections) {
    appendInfoboxAndSections(wp, candidates, infoboxesOut, seenInfoboxTopics);
  }
}

function groupSectionsByTopic(
  candidates: readonly DeepSectionDigest[],
): Map<string, DeepSectionDigest[]> {
  const byTopic = new Map<string, DeepSectionDigest[]>();
  for (const sec of candidates) {
    const list = byTopic.get(sec.topic) ?? [];
    list.push(sec);
    byTopic.set(sec.topic, list);
  }
  for (const list of byTopic.values()) list.sort((a, b) => b.score - a.score);
  return byTopic;
}

function selectBalancedWikiSections(
  candidates: readonly DeepSectionDigest[],
  primaryTopics: readonly string[] = [],
  opts?: { maxSections?: number; maxChars?: number; excludeKeys?: ReadonlySet<string> },
): Array<Omit<DeepSectionDigest, "score">> {
  const maxSections = opts?.maxSections ?? 16;
  const maxChars = opts?.maxChars ?? 18_000;
  const picked: Array<Omit<DeepSectionDigest, "score">> = [];
  const seenKeys = new Set<string>(opts?.excludeKeys ?? []);
  const usedDisciplines = new Set<string>();
  let chars = 0;

  const tryAdd = (sec: DeepSectionDigest): boolean => {
    const key = `${sec.topic}::${sec.heading}`;
    if (picked.length >= maxSections || chars >= maxChars || seenKeys.has(key)) return false;
    seenKeys.add(key);
    if (sec.discipline) usedDisciplines.add(sec.discipline);
    const { score: _score, ...clean } = sec;
    picked.push(clean);
    chars += clean.excerpt.length;
    return true;
  };

  const byTopic = groupSectionsByTopic(candidates);
  const orderedTopics = [...new Set([...primaryTopics, ...byTopic.keys()])].filter((t) =>
    byTopic.has(t),
  );
  for (let round = 0; round < 8 && picked.length < maxSections && chars < maxChars; round += 1) {
    for (const topic of orderedTopics) {
      const next = byTopic.get(topic)?.[round];
      if (next) tryAdd(next);
    }
  }

  const ranked = [...candidates].sort((a, b) => b.score - a.score);
  for (const sec of ranked) {
    if (!sec.discipline || !usedDisciplines.has(sec.discipline)) tryAdd(sec);
  }
  for (const sec of ranked) tryAdd(sec);
  return picked;
}

async function collectWdPrimaryArchiveTexts(
  vault: Vault,
  wd: ReturnType<typeof summarizeWikidataEntity>,
  attestedTextsOut: string[],
): Promise<void> {
  for (const year of [wd.birthOrStart?.year, wd.deathOrEnd?.year, wd.pointInTime?.year]) {
    if (year !== undefined) attestedTextsOut.push(formatSignedYear(year));
  }
  if (wd.wikisourceTitle) {
    const wsHit = await vault.get("wikisource", wd.wikisourceTitle);
    if (wsHit.status === "hit") {
      const ws = parseWikisourceBundle(wsHit.bytes);
      attestedTextsOut.push(ws.title, ws.excerpt);
    }
  }
  if (wd.wikiquoteTitle) {
    const wqHit = await vault.get("wikiquote", wd.wikiquoteTitle);
    if (wqHit.status === "hit") {
      const wq = parseWikiquoteBundle(wqHit.bytes);
      attestedTextsOut.push(wq.title, ...wq.quotes.slice(0, 10));
    }
  }
}

async function collectWikidataFactsForQid(
  vault: Vault,
  qid: Qid,
  factsOut: DeepWikidataFact[],
  wikiTitlesOut: string[],
  labelCache: Map<Qid, string>,
  attestedTextsOut: string[],
  collectFacts = true,
): Promise<void> {
  const wdHit = await vault.get("wikidata", qid);
  if (wdHit.status !== "hit") return;
  const wd = summarizeWikidataEntity(parseWikidataEntity(wdHit.bytes));
  if (wd.sitelinks.enwiki) wikiTitlesOut.push(wd.sitelinks.enwiki);
  await collectWdPrimaryArchiveTexts(vault, wd, attestedTextsOut);
  if (!collectFacts) return;

  const topic = wd.label ?? qid;
  if (wd.label) labelCache.set(qid, wd.label);
  if (wd.wikisourceTitle && factsOut.length < 28) {
    factsOut.push({ topic, relation: "wikisource", value: wd.wikisourceTitle });
  }
  const rels: ReadonlyArray<[string, readonly Qid[] | undefined]> = [
    ["capital", wd.capitalQids],
    ["language", wd.languageQids],
    ["religion", wd.religionQids],
    ["fieldOfWork", wd.fieldOfWorkQids],
    ["material", wd.materialQids],
    ["product", wd.productQids],
    ["discoverer", wd.discovererQids],
    ["cause", wd.causeQids],
    ["effect", wd.effectQids],
    ["spokenLanguage", wd.spokenLanguageQids],
    ["precededBy", wd.replacesQids],
    ["succeededBy", wd.replacedByQids],
    ["teacher", wd.studentOfQids],
    ["notableStudent", wd.notableStudentQids],
    ["influencedBy", wd.influencedByQids],
    ["notableWork", wd.notableWorkQids],
    ["conflict", wd.conflictQids],
    ["movement", wd.movementQids],
  ];
  for (const [relation, qids] of rels) {
    if (!qids?.[0] || factsOut.length >= 28) continue;
    const label = await resolveQidLabel(vault, qids[0], labelCache);
    if (label) factsOut.push({ topic, relation, value: label });
  }
}

function collectPrimaryDossierQids(dossier: Dossier): Qid[] {
  const qids = new Set<Qid>();
  for (const item of dossier.entities) {
    if (item.kind !== "artifact" && item.qid) qids.add(item.qid);
  }
  for (const ruler of dossier.dynastyTree) {
    if (ruler.qid) qids.add(ruler.qid);
  }
  return [...qids];
}

function collectFallbackDoorQids(dossier: Dossier, exclude: ReadonlySet<Qid>): Qid[] {
  const qids = new Set<Qid>();
  for (const door of dossier.peekDoors ?? []) {
    if (door.kind !== "artifact" && door.qid && !exclude.has(door.qid)) qids.add(door.qid);
  }
  return [...qids];
}

function collectDossierWikiTitles(dossier: Dossier): string[] {
  const wikiTitles: string[] = [];
  for (const src of dossier.sources) {
    if (src.source !== "wikipedia" || !src.url) continue;
    const m = /en\.wikipedia\.org\/wiki\/([^?#]+)/.exec(src.url);
    if (m?.[1]) wikiTitles.push(decodeURIComponent(m[1]).replace(/_/g, " "));
  }
  return wikiTitles;
}

function collectPopulatedFacets(dossier: Dossier): DossierFacet[] {
  const facets = new Set<DossierFacet>();
  if (dossier.dynastyTree.length >= 2) facets.add("rulers");
  if (dossier.voices.length > 0) facets.add("voices");
  for (const card of dossier.entities) facets.add(card.facet);
  return [...facets];
}

function isNaturalDoorName(name: string): boolean {
  return name.length >= 4 && name.length <= 36 && !/[&:—–|]/.test(name);
}

function resolveNaturalDoorTerm(
  rawName: string,
  doorByName: ReadonlyMap<string, NonNullable<Dossier["peekDoors"]>[number]>,
): string | undefined {
  if (isNaturalDoorName(rawName)) return rawName;
  const door = doorByName.get(rawName);
  return door?.aliases?.find(isNaturalDoorName);
}

function collectPriorityDoorNames(dossier: Dossier): string[] {
  const doors = dossier.peekDoors ?? [];
  const nonArtifactDoors = doors.filter((d) => d.kind !== "artifact");
  const eligibleDoors = nonArtifactDoors.length > 0 ? nonArtifactDoors : doors;
  const doorByName = new Map(eligibleDoors.map((d) => [d.name, d]));
  const names = new Set<string>();
  const primary = [
    ...dossier.entities.filter((e) => e.kind !== "artifact").map((e) => e.name),
    ...dossier.dynastyTree.map((r) => r.name),
    ...dossier.contemporaries.map((c) => c.name),
  ];
  for (const name of primary) {
    if (!doorByName.has(name)) continue;
    const term = resolveNaturalDoorTerm(name, doorByName);
    if (term) names.add(term);
  }
  for (const door of eligibleDoors) {
    if (names.size >= 20) break;
    const term = resolveNaturalDoorTerm(door.name, doorByName);
    if (term) names.add(term);
  }
  return [...names];
}

async function collectDeepContext(vault: Vault, dossier: Dossier) {
  const primaryQids = collectPrimaryDossierQids(dossier);
  const wikiTitles = collectDossierWikiTitles(dossier);
  const labelCache = new Map<Qid, string>();
  const attestedTexts: string[] = [];

  const wikidataFacts: DeepWikidataFact[] = [];
  for (const qid of primaryQids.slice(0, 8)) {
    await collectWikidataFactsForQid(
      vault,
      qid,
      wikidataFacts,
      wikiTitles,
      labelCache,
      attestedTexts,
      true,
    );
  }

  const primaryTitles = [...new Set(wikiTitles)];
  const fallbackQids = collectFallbackDoorQids(dossier, new Set(primaryQids));
  if (primaryTitles.length < 3) {
    for (const qid of fallbackQids.slice(0, 4)) {
      await collectWikidataFactsForQid(
        vault,
        qid,
        wikidataFacts,
        wikiTitles,
        labelCache,
        attestedTexts,
        true,
      );
    }
  }
  const extraAttestQids = [
    ...primaryQids.slice(8),
    ...(primaryTitles.length < 3 ? fallbackQids.slice(4) : fallbackQids),
  ];
  for (const qid of extraAttestQids.slice(0, 12)) {
    await collectWikidataFactsForQid(
      vault,
      qid,
      wikidataFacts,
      wikiTitles,
      labelCache,
      attestedTexts,
      false,
    );
  }

  const candidates: DeepSectionDigest[] = [];
  const infoboxFacts: DeepInfoboxDigest[] = [];
  const seenInfoboxTopics = new Set<string>();
  const seenWikiTitles = new Set<string>();
  const uniqueTitles = [...new Set(wikiTitles)];
  for (const [idx, title] of uniqueTitles.slice(0, 20).entries()) {
    await collectWikiSectionsForTitle(
      vault,
      title,
      candidates,
      infoboxFacts,
      seenInfoboxTopics,
      attestedTexts,
      seenWikiTitles,
      idx < 6,
    );
  }
  const deepWikiSections = selectBalancedWikiSections(candidates, primaryTitles, {
    maxSections: 16,
    maxChars: 18_000,
  });
  const usedKeys = new Set(deepWikiSections.map((s) => `${s.topic}::${s.heading}`));
  const extraWikiSections = selectBalancedWikiSections(candidates, primaryTitles, {
    maxSections: 12,
    maxChars: 14_000,
    excludeKeys: usedKeys,
  });
  return {
    deepWikiSections,
    extraWikiSections,
    infoboxFacts,
    wikidataFacts,
    attestedTexts,
  };
}

const MULTILINGUAL_SKIP_SECTION_RE =
  /^(?:see also|references|bibliography|further reading|external links|notes|gallery|citations|sources|voir aussi|bibliographie|références|liens externes|véase también|referencias|bibliografía|enlaces externos|ver também|referências|ligações externas|см\. также|примечания|литература|ссылки|kaynakça|dış bağlantılar|notlar|galeri|参考资料|參考資料|外部链接|外部連結|注释|参考文献|関連項目|脚注|外部リンク|منابع|پانویس|پیوند به بیرون|جستارهای وابسته|انظر أيضًا|مراجع|مصادر|وصلات خارجية|सन्दर्भ|बाहरी कड़ियाँ|इन्हें भी देखें|மேற்கோள்கள்|வெளி இணைப்புகள்|தொடர்புடைய பக்கங்கள்|deporte|تیم‌های ورزشی)\b/i;

const MULTILINGUAL_HIST_WEIGHT_RE =
  /histor|econom|commerc|trade|societ|sociét|socied|polit|govern|administr|scien|cienc|technolog|tecnolog|cultur|relig|philosoph|architect|art|legacy|héritag|legad|postérit|war|guerr|diplomac|impact|influenc|origin|orig|biograf|règne|历史|歷史|经济|經濟|贸易|貿易|社会|社會|政治|制度|科学|科學|技术|技術|文化|宗教|艺术|藝術|影响|影響|背景|经过|經過|战争|戰爭|外交|考古|人物|遗产|遺產|歴史|経済|社会|科学|技術|文化|芸術|影響|経緯|戦争|業績|生涯|功績|تاريخ|التاريخ|اقتصاد|تجارة|مجتمع|سياسة|علوم|علم|تقنية|تكنولوجيا|ثقافة|دين|حضارة|تأثير|إرث|حرب|دبلوماسية|تاریخ|تاریخچه|اقتصاد|تجارت|جامعه|سیاست|علم|فناوری|فرهنگ|دین|مذهب|هنر|تاثیر|میراث|جنگ|इतिहास|अर्थव्यवस्था|व्यापार|समाज|प्रशासन|राजनीति|विज्ञान|तकनीक|संस्कृति|धर्म|कला|प्रभाव|विरासत|युद्ध|मुद्रा|வரலாறு|பொருளாதாரம்|வணிகம்|சமூகம்|அரசியல்|அறிவியல்|தொழில்நுட்பம்|பண்பாடு|சமயம்|கலை|தாக்கம்|போர்|ஆட்சி|истор|эконом|торгов|обществ|политик|внутренн|наук|техник|культур|религ|искусств|наслед|влиян|войн|дипломат|отношен|арми|tarih|ekonom|ticaret|toplum|siyaset|yönetim|bilim|teknoloj|kültür|din|sanat|etki|miras|savaş|diplomas|kazı|sejarah|uchumi|perdagangan|biashara|masyarakat|jamii|utamaduni|budaya|warisan/i;

function scoreMultilingualSection(heading: string, body: string): number {
  const cleanHeading = heading.trim();
  if (MULTILINGUAL_SKIP_SECTION_RE.test(cleanHeading)) return -1;
  if (MULTILINGUAL_HIST_WEIGHT_RE.test(cleanHeading)) return 3;
  if (body.length >= 180) return 2;
  return 1;
}

/** @internal exported for tests */
export function collectMultilingualSectionExcerpt(
  bytes: Uint8Array,
  lang: string,
): string | undefined {
  const article = parseWikipediaBundle(bytes, lang);
  const ranked = article.sections
    .map((sec, idx) => {
      const body = sec.paragraphs.slice(0, 3).join(" ").trim();
      return {
        heading: sec.heading,
        body,
        idx,
        score: body.length >= 40 ? scoreMultilingualSection(sec.heading, body) : -1,
      };
    })
    .filter((item) => item.score >= 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  const parts: string[] = [];
  let chars = 0;
  for (const sec of ranked.slice(0, 6)) {
    const chunk = `${sec.heading}: ${sec.body}`;
    const remaining = 2200 - chars;
    if (remaining <= 60) break;
    const clipped = chunk.slice(0, remaining).trim();
    parts.push(clipped);
    chars += clipped.length + 3;
  }
  return parts.length > 0 ? parts.join(" | ") : undefined;
}

async function buildMultilingualPack(dossier: Dossier, vault: Vault, attestedTextsOut?: string[]) {
  const out = [];
  for (const m of dossier.multilingualPerspectives ?? []) {
    if (m.summary.trim().length < 40) continue;
    attestedTextsOut?.push(m.summary);
    const hit = await vault.get("wikipedia", `${m.lang}:${m.nativeTitle}`);
    let sectionExcerpt: string | undefined;
    if (hit.status === "hit") {
      if (attestedTextsOut) {
        collectArticleFullTexts(parseWikipediaBundle(hit.bytes, m.lang), attestedTextsOut);
      }
      sectionExcerpt = collectMultilingualSectionExcerpt(hit.bytes, m.lang);
    }
    out.push({
      lang: m.lang,
      langLabel: m.langLabel,
      nativeTitle: m.nativeTitle,
      summary: m.summary.slice(0, 480),
      ...(sectionExcerpt ? { sectionExcerpt } : {}),
      citationId: m.citationId,
    });
  }
  return out;
}

function collectCatalogAttestedTexts(dossier: Dossier): string[] {
  const out: string[] = [
    dossier.title,
    dossier.subtitle,
    dossier.eraLabel,
    formatSignedYear(dossier.focalYear),
    formatSignedYear(dossier.yearSpan[0]),
    formatSignedYear(dossier.yearSpan[1]),
  ];
  for (const src of dossier.sources) out.push(src.title);
  for (const conn of dossier.connections) {
    out.push(
      conn.label,
      conn.summary,
      formatSignedYear(conn.yearSpan[0]),
      formatSignedYear(conn.yearSpan[1]),
    );
  }
  for (const r of dossier.dynastyTree) {
    out.push(
      r.name,
      r.role,
      r.reignLabel,
      r.blurb,
      formatSignedYear(r.startYear),
      formatSignedYear(r.endYear),
    );
  }
  for (const c of dossier.contemporaries) {
    out.push(
      c.name,
      c.role,
      c.place,
      c.blurb,
      formatSignedYear(c.birthYear),
      formatSignedYear(c.deathYear),
    );
  }
  for (const e of dossier.entities) {
    out.push(
      e.name,
      e.subtitle,
      e.dateLabel,
      e.shortBlurb,
      e.longBlurb,
      e.museumMeta?.repository ?? "",
      e.museumMeta?.medium ?? "",
    );
  }
  for (const v of dossier.voices) {
    out.push(
      v.title,
      v.author,
      v.dateline,
      formatSignedYear(v.year),
      v.excerpt,
      v.modernizedExcerpt ?? "",
      v.editorialContext,
    );
  }
  if (dossier.archivalTable) {
    out.push(
      dossier.archivalTable.title,
      dossier.archivalTable.subtitle ?? "",
      ...dossier.archivalTable.columns,
      ...dossier.archivalTable.rows.flat(),
    );
  }
  return out.filter(Boolean);
}

export async function buildEvidencePack(dossier: Dossier, vault: Vault) {
  const { deepWikiSections, extraWikiSections, infoboxFacts, wikidataFacts, attestedTexts } =
    await collectDeepContext(vault, dossier);
  const multilingual = await buildMultilingualPack(dossier, vault, attestedTexts);
  attestedTexts.push(...collectCatalogAttestedTexts(dossier));
  const attestedYears = extractAttestedYears(attestedTexts);
  const museumWorks = dossier.entities
    .filter((e) => e.museumMeta !== undefined)
    .map((e) => ({
      id: e.id,
      name: e.name,
      dateLabel: e.dateLabel,
      repository: e.museumMeta?.repository ?? "",
      medium: e.museumMeta?.medium ?? "",
      shortBlurb: e.shortBlurb,
      citations: e.citations,
    }));
  const pack = {
    slug: dossier.slug,
    title: dossier.title,
    subtitle: dossier.subtitle,
    eraLabel: dossier.eraLabel,
    focalYear: dossier.focalYear,
    yearSpan: dossier.yearSpan,
    region: dossier.region,
    kind: dossier.kind,
    populatedFacets: collectPopulatedFacets(dossier),
    allowedSources: dossier.sources.map((s) => ({ id: s.id, source: s.source, title: s.title })),
    curatedIntro: dossier.historianIntro,
    connections: dossier.connections.map((c) => ({
      id: c.id,
      kind: c.kind,
      from: c.from.name,
      to: c.to.name,
      label: c.label,
      summary: c.summary,
      citations: c.citations,
    })),
    dynastyTree: dossier.dynastyTree.map((r) => ({
      name: r.name,
      role: r.role,
      reignLabel: r.reignLabel,
      startYear: r.startYear,
      endYear: r.endYear,
      blurb: r.blurb,
      citations: r.citations,
    })),
    entities: dossier.entities.map((e) => ({
      id: e.id,
      kind: e.kind,
      facet: e.facet,
      name: e.name,
      subtitle: e.subtitle,
      dateLabel: e.dateLabel,
      shortBlurb: e.shortBlurb,
      longBlurb: e.longBlurb,
      citations: e.citations,
    })),
    museumWorks,
    voices: dossier.voices.map((v) => ({
      archive: v.archive,
      author: v.author,
      dateline: v.dateline,
      title: v.title,
      editorialContext: v.editorialContext,
      excerptPreview: v.excerpt.slice(0, 1200),
      citationId: v.citationId,
    })),
    ...(dossier.archivalTable
      ? {
          archivalTable: {
            title: dossier.archivalTable.title,
            columns: dossier.archivalTable.columns,
            rows: dossier.archivalTable.rows.slice(0, 8),
            citationId: dossier.archivalTable.citationId,
          },
        }
      : {}),
    contemporaries: dossier.contemporaries.map((c) => ({
      name: c.name,
      role: c.role,
      place: c.place,
      region: c.region,
      birthYear: c.birthYear,
      deathYear: c.deathYear,
      blurb: c.blurb,
    })),
    multilingual,
    infoboxFacts,
    deepWikiSections,
    extraWikiSections,
    wikidataFacts,
    peekDoorNames: collectPriorityDoorNames(dossier),
  };

  const evidenceSha256 = createHash("sha256")
    .update(JSON.stringify({ promptVersion: PROMPT_VERSION, pack }))
    .digest("hex");
  return { pack, evidenceSha256, attestedYears };
}

export type EvidencePack = Awaited<ReturnType<typeof buildEvidencePack>>["pack"];

export function buildAllowedSets(dossier: Dossier) {
  return {
    sourceIds: new Set(dossier.sources.map((s) => s.id)),
    arcIds: new Set(dossier.connections.map((c) => c.id)),
    entityIds: new Set(dossier.entities.map((e) => e.id)),
  };
}

function addAllCitations(target: Set<string>, items: readonly { citations: readonly string[] }[]) {
  for (const item of items) {
    for (const id of item.citations) target.add(id);
  }
}

export function collectOverlayCitationIds(overlay: SynthesisOverlay): Set<string> {
  const ids = new Set<string>(overlay.historianIntro.citations);
  addAllCitations(ids, overlay.connectionInsights);
  addAllCitations(ids, overlay.entityBlurbs);
  addAllCitations(ids, overlay.facetBriefings ?? []);
  addAllCitations(ids, overlay.causalChain ?? []);
  addAllCitations(ids, overlay.deepInsights ?? []);
  addAllCitations(ids, overlay.mythVsEvidence ?? []);
  return ids;
}

function collectUniqueSources(overlay: SynthesisOverlay): number {
  return collectOverlayCitationIds(overlay).size;
}

function applyFacetBriefings(dossier: Dossier, overlay: SynthesisOverlay): void {
  const briefings = overlay.facetBriefings;
  if (!briefings || briefings.length === 0) return;
  const record: Partial<
    Record<DossierFacet, { headline: string; summary: string; citations: string[] }>
  > = {};
  for (const b of briefings) {
    record[b.facet] = { headline: b.headline, summary: b.summary, citations: [...b.citations] };
  }
  dossier.facetBriefings = record;
}

function applyMultilingualContrasts(dossier: Dossier, overlay: SynthesisOverlay): void {
  const contrasts = overlay.multilingualContrasts;
  if (!contrasts || contrasts.length === 0 || !dossier.multilingualPerspectives) return;
  const byLang = new Map(contrasts.map((c) => [c.lang, c.englishContrast]));
  for (const item of dossier.multilingualPerspectives) {
    const contrast = byLang.get(item.lang);
    if (contrast) item.englishContrast = contrast;
  }
}

function cloneInsightLists(overlay: SynthesisOverlay): {
  causalChain?: CausalStep[];
  deepInsights?: DeepInsight[];
  mythVsEvidence?: MythCheck[];
} {
  return {
    ...(overlay.causalChain
      ? {
          causalChain: overlay.causalChain.map((s) => ({ ...s, citations: [...s.citations] })),
        }
      : {}),
    ...(overlay.deepInsights
      ? {
          deepInsights: overlay.deepInsights.map((d) => ({ ...d, citations: [...d.citations] })),
        }
      : {}),
    ...(overlay.mythVsEvidence
      ? {
          mythVsEvidence: overlay.mythVsEvidence.map((m) => ({
            ...m,
            citations: [...m.citations],
          })),
        }
      : {}),
  };
}

function mergeAddedSources(dossier: Dossier, overlay: SynthesisOverlay): void {
  if (!overlay.addedSources || overlay.addedSources.length === 0) return;
  const seenSources = new Set(dossier.sources.map((s) => s.id));
  for (const src of overlay.addedSources) {
    if (!seenSources.has(src.id)) {
      dossier.sources.push(src);
      seenSources.add(src.id);
    }
  }
}

function applyOverlayToDossier(dossier: Dossier, overlay: SynthesisOverlay): void {
  dossier.historianIntro = {
    headline: scrubMetaLeakProse(overlay.historianIntro.headline),
    paragraphs: overlay.historianIntro.paragraphs.map(scrubMetaLeakProse),
    watchFor: overlay.historianIntro.watchFor.map(scrubMetaLeakProse),
    citations: [...overlay.historianIntro.citations],
  };
  if (overlay.historiographicalNote !== undefined) {
    dossier.historiographicalNote = scrubMetaLeakProse(overlay.historiographicalNote);
  }
  if (overlay.archivalSilences !== undefined) {
    dossier.archivalSilences = scrubMetaLeakProse(overlay.archivalSilences);
  }
  const insightLists = cloneInsightLists(overlay);
  if (insightLists.causalChain) dossier.causalChain = insightLists.causalChain;
  if (insightLists.deepInsights) dossier.deepInsights = insightLists.deepInsights;
  if (insightLists.mythVsEvidence) dossier.mythVsEvidence = insightLists.mythVsEvidence;

  applyFacetBriefings(dossier, overlay);
  applyMultilingualContrasts(dossier, overlay);

  const insightsByArc = new Map(overlay.connectionInsights.map((c) => [c.arcId, c]));
  for (const arc of dossier.connections) {
    const insight = insightsByArc.get(arc.id);
    if (insight) {
      arc.summary = insight.summary;
      arc.citations = [...insight.citations];
    }
  }
  const blurbsByEntity = new Map(overlay.entityBlurbs.map((e) => [e.entityId, e]));
  for (const ent of dossier.entities) {
    const blurb = blurbsByEntity.get(ent.id);
    if (blurb) {
      ent.shortBlurb = blurb.shortBlurb;
      ent.longBlurb = blurb.longBlurb;
      ent.citations = [...blurb.citations];
    }
  }

  mergeAddedSources(dossier, overlay);

  dossier.synthesisMeta = {
    model: overlay.model,
    synthesizedAt: overlay.synthesizedAt,
    evidenceSha256: overlay.evidenceSha256,
    promptVersion: overlay.promptVersion,
    sourceCount: collectUniqueSources(overlay),
  };
}

/**
 * Overlay cached synthesis prose and verified provenance onto pre-built dossiers (fail-closed).
 */
export async function applyVaultSyntheses(
  vault: Vault | null,
  dossiers: Dossier[],
): Promise<number> {
  if (vault === null) return 0;
  let applied = 0;

  for (const dossier of dossiers) {
    const overlay = await vault.getSynthesis(dossier.slug);
    if (!overlay || overlay.slug !== dossier.slug) continue;
    const verdict = verifySynthesisOverlay(overlay, buildAllowedSets(dossier));
    if (!verdict.ok) {
      console.warn(
        `Skipping invalid synthesis overlay for "${dossier.slug}": ${verdict.errors.join("; ")}`,
      );
      continue;
    }
    applyOverlayToDossier(dossier, overlay);
    applied += 1;
  }
  return applied;
}

function expandDossierSlugAlias(raw: string): readonly string[] {
  const token = raw.trim();
  if (token === "flagship") return PHASE9_FLAGSHIP_DOSSIER_SLUGS;
  if (token === "flagship-top21") return PHASE9_FLAGSHIP_DOSSIER_SLUGS.slice(0, 21);
  if (token === "flagship-rest54") return PHASE9_FLAGSHIP_DOSSIER_SLUGS.slice(21);
  return [raw];
}

function selectTargetDossiers(dossiers: readonly Dossier[], slugs?: readonly string[]): Dossier[] {
  if (!slugs || slugs.length === 0) return [...dossiers];
  const expanded = slugs.flatMap(expandDossierSlugAlias);
  const bySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const selected: Dossier[] = [];
  const seen = new Set<string>();
  for (const raw of expanded) {
    const slug = raw.trim();
    if (!slug) continue;
    const dossier = bySlug.get(slug);
    if (!dossier) throw new Error(`Unknown dossier slug "${slug}"`);
    if (!seen.has(slug)) {
      seen.add(slug);
      selected.push(dossier);
    }
  }
  return selected;
}

function stripOverlayMeta(draft: SynthesisOverlay) {
  const {
    schemaVersion: _sv,
    slug: _sl,
    model: _m,
    synthesizedAt: _at,
    evidenceSha256: _sha,
    promptVersion: _pv,
    ...draftContent
  } = draft;
  return draftContent;
}

function buildDisciplineNudge(pack: EvidencePack): string {
  const present = new Set<InsightDiscipline>();
  for (const sec of [...pack.deepWikiSections, ...pack.extraWikiSections]) {
    if (sec.discipline) present.add(sec.discipline);
  }
  const groundedUnderrep = UNDERREP_DISCIPLINES.filter((d) => present.has(d));
  const preferred = groundedUnderrep.length > 0 ? groundedUnderrep : UNDERREP_DISCIPLINES;
  return `When grounded in the evidence packet (never invent), prioritize under-represented deepInsights disciplines: ${preferred.join(", ")}.`;
}

function buildUserPrompt(pack: EvidencePack, baseBytes = 0): string {
  const { extraWikiSections: _reserve, ...corePack } = pack;
  const mlLangs = pack.multilingual.map((m) => m.lang);
  const mlLine =
    mlLangs.length > 0
      ? `Required multilingualContrasts langs (ALL ${mlLangs.length}): ${mlLangs.join(", ")}.`
      : "No multilingual perspectives attached; still write a substantive historiographicalNote (>=20 chars).";
  const sizeHint =
    baseBytes > 36_000
      ? ` SIZE BUDGET: keep prose concise (3 paragraphs in historianIntro, 3 deepInsights, compact entityBlurbs) so compiled JSON stays safely under 62 KB.`
      : "";
  return [
    `Synthesize the comparative interdisciplinary dossier "${pack.slug}" (${pack.title}, ${pack.eraLabel}).`,
    `${buildDisciplineNudge(pack)} ${mlLine}${sizeHint}`,
    "Ground every claim in the evidence pack below (prefer infoboxFacts, deepWikiSections, voices, archivalTable, and museumWorks over curatedIntro if figures differ):",
    JSON.stringify(corePack),
  ].join("\n\n");
}

/** The live `v7` dossier prompts, exposed so the Scriptorium bench can score them as its baseline. */
export function buildV7Prompts(
  pack: EvidencePack,
  baseBytes: number,
): { system: string; user: string } {
  return { system: SYSTEM_PROMPT, user: buildUserPrompt(pack, baseBytes) };
}

const TOUR_GUIDE_OPENER_RE =
  /^(?:Stand|Walk|Climb|Step|Fly|Ride|Sit|Enter|Imagine|Picture)\s+(?:at|in|on|into|onto|down|up|over|through|across|beside|the|a|an|yourself)\b/i;
const WHAT_IS_NOW_RE = /\bwhat is now\b/i;
const TAPESTRY_CLICHE_RE =
  /\b(?:(?:rich|vast|complex|cultural|intricate)\s+tapestry|tapestry\s+of)\b/i;
const CITATION_TAG_RE = /\[(?:cita requerida|citation needed)\]/i;
const WIKIQUOTE_BOX_RE = /\(more on wikiquote\)/i;
const BROKEN_CIRCA_END_RE = /(?:^|[\s([])(?:around\s+c\.|ca\.|c\.)\s*$/;

function buildRefinementEvidenceBase(pack: EvidencePack) {
  return {
    slug: pack.slug,
    title: pack.title,
    eraLabel: pack.eraLabel,
    focalYear: pack.focalYear,
    yearSpan: pack.yearSpan,
    allowedSources: pack.allowedSources,
    populatedFacets: pack.populatedFacets,
    peekDoorNames: pack.peekDoorNames,
    connections: pack.connections.map((c) => ({
      id: c.id,
      label: c.label,
      from: c.from,
      to: c.to,
    })),
    dynastyTree: pack.dynastyTree,
    contemporaries: pack.contemporaries,
    entities: pack.entities.map((e) => ({
      id: e.id,
      name: e.name,
      dateLabel: e.dateLabel,
      citations: e.citations,
    })),
    museumWorks: pack.museumWorks,
    infoboxFacts: pack.infoboxFacts,
    multilingual: pack.multilingual,
    voices: pack.voices,
  };
}

function buildDeepEvidencePacket(pack: EvidencePack) {
  return {
    ...buildRefinementEvidenceBase(pack),
    extraWikiSections: pack.extraWikiSections,
    ...(pack.extraWikiSections.length === 0
      ? { deepWikiSections: pack.deepWikiSections.slice(0, 6) }
      : {}),
    archivalTable: pack.archivalTable,
  };
}

function buildDeepenPrompt(pack: EvidencePack, draft: SynthesisOverlay): string {
  const draftContent = stripOverlayMeta(draft);
  const deepEvidence = buildDeepEvidencePacket(pack);
  return [
    `Deepen the draft dossier "${pack.slug}" wherever real evidence in extraWikiSections, infoboxFacts, voices, and museumWorks permits—without fluff, invention, or cross-section repetition. ${buildDisciplineNudge(pack)} Keep all arcId values strictly from connections[].id and emit 100% of multilingualContrasts.`,
    `Draft JSON:\n${JSON.stringify(draftContent)}`,
    `Supplemental evidence packet:\n${JSON.stringify(deepEvidence)}`,
  ].join("\n\n");
}

function buildCritiquePrompt(pack: EvidencePack, draft: SynthesisOverlay): string {
  const draftContent = stripOverlayMeta(draft);
  const compactEvidence = buildRefinementEvidenceBase(pack);
  return [
    `Do the final human copy-edit and fact-check on the deepened dossier "${pack.slug}". Keep all concrete depth and valid arcId values (strictly from connections[].id) while making every sentence clean, simple, and fluent.`,
    `Deepened JSON:\n${JSON.stringify(draftContent)}`,
    `Fact-check reference:\n${JSON.stringify(compactEvidence)}`,
  ].join("\n\n");
}

function buildDeepenCritiquePrompt(
  pack: EvidencePack,
  draft: SynthesisOverlay,
  baseBytes = 0,
): string {
  const draftContent = stripOverlayMeta(draft);
  const deepEvidence = buildDeepEvidencePacket(pack);
  const sizeHint =
    baseBytes > 36_000
      ? " Keep output compact so compiled dossier JSON remains safely under 62 KB."
      : "";
  return [
    `Deepen and copy-edit the draft dossier "${pack.slug}" using extraWikiSections, infoboxFacts, voices, archivalTable, museumWorks, and multilingual. Verify every year and number against the evidence packet and fix any drift from curatedIntro. ${buildDisciplineNudge(pack)}${sizeHint}`,
    `Draft JSON:\n${JSON.stringify(draftContent)}`,
    `Supplemental & fact-check evidence:\n${JSON.stringify(deepEvidence)}`,
  ].join("\n\n");
}

const REPAIR_BANNED_PHRASE_RE =
  /\b(?:not\s+(?:only|just|merely)|what\s+is\s+now|stands\s+as\s+a|rich\s+tapestry|tapestry\s+of|testament(?:\s+to)?|beacon(?:\s+of)?|vibrant\s+hub|pivotal\s+role|indelible\s+mark|complex\s+interplay|delve\s+into|shaping\s+the\s+course\s+of\s+history|it\s+is\s+worth\s+noting|wikipedia\s+(?:article|states|says|notes)|this\s+dossier|the\s+dossier|this\s+packet|the\s+packet|evidence\s+packet|the\s+archive\s+records)\b/i;

function collectRepairOffendingLocations(
  value: unknown,
  path: string,
  out: string[],
  depth = 0,
): void {
  if (depth > 6 || out.length >= 16 || value === null || value === undefined) return;
  if (typeof value === "string") {
    const match = REPAIR_BANNED_PHRASE_RE.exec(value);
    if (match) {
      const idx = match.index;
      const snippet = value.slice(Math.max(0, idx - 45), Math.min(value.length, idx + 85));
      out.push(`  * ${path}: matched "${match[0]}" in "...${snippet}..."`);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      collectRepairOffendingLocations(value[i], `${path}[${i}]`, out, depth + 1);
    }
    return;
  }
  if (typeof value === "object") {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      collectRepairOffendingLocations(val, path ? `${path}.${key}` : key, out, depth + 1);
    }
  }
}

function buildRepairPrompt(
  contextPrompt: string,
  previousResponse: unknown,
  errors: readonly string[],
): string {
  const hints: string[] = [];
  collectRepairOffendingLocations(previousResponse, "", hints);
  return [
    contextPrompt,
    "Your previous JSON output failed validation with these exact errors:",
    errors.map((err) => `- ${err}`).join("\n"),
    ...(hints.length > 0
      ? [`Exact fields containing banned phrasing to rewrite:\n${hints.join("\n")}`]
      : []),
    `Allowed InsightDiscipline enum values (use ONLY these exact strings on EVERY causalChain[].discipline and deepInsights[].discipline — NEVER use facet names like 'earth', 'exchange', 'conflict', 'beliefs', 'craft', 'rulers', 'daily-life', or 'voices'): ${INSIGHT_DISCIPLINES.join(", ")}. Use ONLY exact allowedSources[].id strings in citations (never entity/arc IDs like ec-*/arc-* or pack keys like infoboxFacts, deepWikiSections, contemporaries, museumWorks, dynastyTree, voices, wikidataFacts). For BCE dates ALWAYS write "BCE" immediately after the year (e.g. "1177 BCE", never bare "1177"), and remove any unattested year not in the evidence packet.`,
    `Previous JSON output:\n${JSON.stringify(previousResponse).slice(0, 28000)}`,
    "Return strictly ONE corrected JSON object fixing every error above.",
  ].join("\n\n");
}

function checkExtraProseHygiene(texts: readonly string[], label: string, errors: string[]): void {
  for (const text of texts) {
    if (WHAT_IS_NOW_RE.test(text)) {
      errors.push(
        `${label}: remove geographic crutch "what is now" — name historical regions naturally.`,
      );
    }
    if (TAPESTRY_CLICHE_RE.test(text)) {
      errors.push(
        `${label}: remove cliché "tapestry" phrasing — state the concrete link directly.`,
      );
    }
    if (text.includes("ⓘ")) {
      errors.push(`${label}: remove stray "ⓘ" symbol.`);
    }
    if (CITATION_TAG_RE.test(text)) {
      errors.push(`${label}: remove Wikipedia citation tag leak.`);
    }
    if (WIKIQUOTE_BOX_RE.test(text)) {
      errors.push(`${label}: remove "(more on Wikiquote)" leak.`);
    }
    if (BROKEN_CIRCA_END_RE.test(text.trim())) {
      errors.push(`${label}: sentence ends mid-abbreviation ("c."/"ca.").`);
    }
  }
}

function checkIntroProseGates(overlay: SynthesisOverlay, dossier: Dossier, errors: string[]): void {
  const artifactTitles = dossier.entities
    .filter((e) => e.kind === "artifact" && e.name.length > 18)
    .map((e) => e.name);
  for (const [idx, para] of overlay.historianIntro.paragraphs.entries()) {
    const opener = TOUR_GUIDE_OPENER_RE.exec(para.trim());
    if (opener) {
      errors.push(
        `historianIntro.paragraphs[${idx}]: remove tour-guide opener "${opener[0]}" — start directly with a concrete historical fact, problem, or turning point.`,
      );
    }
    for (const title of artifactTitles) {
      if (para.includes(title)) {
        errors.push(
          `historianIntro.paragraphs[${idx}]: do not insert raw museum catalog title "${title}" verbatim into narrative prose — describe the object naturally in plain English.`,
        );
      }
    }
  }
}

function checkMultilingualContrastCompleteness(
  overlay: SynthesisOverlay,
  dossier: Dossier,
  errors: string[],
): void {
  const allowedLangs = new Set(
    (dossier.multilingualPerspectives ?? [])
      .filter((m) => m.summary.trim().length >= 40)
      .map((m) => m.lang),
  );
  const contrastByLang = new Map<string, string>();
  for (const c of overlay.multilingualContrasts ?? []) {
    if (!allowedLangs.has(c.lang)) {
      errors.push(
        `Unknown multilingualContrast lang "${c.lang}" (allowed: ${[...allowedLangs].join(", ") || "none"})`,
      );
    } else {
      contrastByLang.set(c.lang, c.englishContrast.trim());
    }
  }
  for (const lang of allowedLangs) {
    const contrast = contrastByLang.get(lang);
    if (!contrast || contrast.length < 16) {
      errors.push(`Missing multilingualContrasts entry (>=16 chars) for required lang "${lang}".`);
    }
  }
}

function checkDossierSpecificOverlay(
  overlay: SynthesisOverlay,
  dossier: Dossier,
  requireAllSections: boolean,
): string[] {
  const errors = checkDossierV5Prose(overlay);
  checkIntroProseGates(overlay, dossier, errors);
  checkExtraProseHygiene(collectOverlayProseStrings(overlay), "overlay", errors);
  checkMultilingualContrastCompleteness(overlay, dossier, errors);
  // The Scriptorium writes these sections only when evidence supports them (BUILD_PLAN §10.1 rule 4).
  if (!requireAllSections) return errors;

  if (!overlay.historiographicalNote || overlay.historiographicalNote.trim().length < 20) {
    errors.push("historiographicalNote (>=20 chars) is required on all dossiers.");
  }
  if ((overlay.archivalSilences ?? "").trim().length < 240) {
    errors.push(
      "archivalSilences must be >= 240 chars naming surviving sources and missing voices.",
    );
  }
  const mythEvidenceChars = (overlay.mythVsEvidence ?? []).reduce(
    (sum, item) => sum + item.evidence.trim().length,
    0,
  );
  if ((overlay.mythVsEvidence ?? []).length === 0 || mythEvidenceChars < 200) {
    errors.push("mythVsEvidence must include >= 1 item with >= 200 total chars of evidence.");
  }
  return errors;
}

/** @internal exported for tests */
export function validateParsedOverlay(
  parsed: unknown,
  dossier: Dossier,
  modelSpec: string,
  evidenceSha256: string,
  requireAllSections = true,
  promptVersion = PROMPT_VERSION,
): { ok: true; overlay: SynthesisOverlay } | { ok: false; errors: string[] } {
  const base =
    typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  const candidate = {
    ...base,
    schemaVersion: 1 as const,
    slug: dossier.slug,
    model: modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256,
    promptVersion,
  };
  const parsedSchema = SynthesisOverlaySchema.safeParse(candidate);
  if (!parsedSchema.success) {
    return {
      ok: false,
      errors: parsedSchema.error.issues.map(
        (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
      ),
    };
  }
  const semanticVerdict = verifySynthesisOverlay(parsedSchema.data, buildAllowedSets(dossier));
  const extraErrors = checkDossierSpecificOverlay(parsedSchema.data, dossier, requireAllSections);
  const allErrors = [...(semanticVerdict.ok ? [] : semanticVerdict.errors), ...extraErrors];
  return allErrors.length > 0
    ? { ok: false, errors: allErrors }
    : { ok: true, overlay: parsedSchema.data };
}

function estimateCompiledDossierBytes(dossier: Dossier, overlay: SynthesisOverlay): number {
  const clone = structuredClone(dossier);
  applyOverlayToDossier(clone, overlay);
  return Buffer.byteLength(JSON.stringify(clone), "utf8");
}

/** @internal exported for tests */
export function validateDossierCandidate(
  parsed: unknown,
  dossier: Dossier,
  modelSpec: string,
  evidenceSha256: string,
  attestedYears?: ReadonlySet<number>,
  maxCompiledBytes = SIMULATED_DOSSIER_MAX_BYTES,
  requireAllSections = true,
  promptVersion = PROMPT_VERSION,
):
  | { ok: true; overlay: SynthesisOverlay; compiledBytes: number }
  | { ok: false; errors: string[] } {
  const baseVerdict = validateParsedOverlay(
    parsed,
    dossier,
    modelSpec,
    evidenceSha256,
    requireAllSections,
    promptVersion,
  );
  if (!baseVerdict.ok) return baseVerdict;

  const errors: string[] = [];
  if (attestedYears) {
    const grounding = auditCandidateGrounding(stripOverlayMeta(baseVerdict.overlay), attestedYears);
    if (!grounding.ok) {
      errors.push(
        `ungrounded years (${grounding.ungroundedYears.join(", ")}) not attested in supplied evidence packet`,
      );
    }
  }
  const compiledBytes = estimateCompiledDossierBytes(dossier, baseVerdict.overlay);
  if (compiledBytes > maxCompiledBytes) {
    errors.push(
      `compiled dossier JSON is ${compiledBytes} bytes (> ${maxCompiledBytes} byte limit for <= 65 KB cap) — tighten verbose fields`,
    );
  }
  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, overlay: baseVerdict.overlay, compiledBytes };
}

function resolveSynthesisRepairFallback(
  primaryModel: string,
  activeModel: string,
  fallbackModels?: readonly string[],
  fallbackModelSpec?: string,
): string | readonly string[] | undefined {
  if (!fallbackModels || fallbackModels.length === 0) return fallbackModelSpec;
  const extra = fallbackModelSpec && fallbackModelSpec !== "none" ? [fallbackModelSpec] : [];
  return [...new Set([primaryModel, ...fallbackModels, ...extra])].filter((m) => m !== activeModel);
}

async function runValidatedPass(opts: {
  dossier: Dossier;
  evidenceSha256: string;
  attestedYears?: ReadonlySet<number> | undefined;
  modelSpec: string;
  fallbackModels?: readonly string[] | undefined;
  fallbackModelSpec?: string | undefined;
  systemPrompt: string;
  initialPrompt: string;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  state: TelemetryState;
  modelLabel?: string;
  retries?: number | undefined;
  timeoutMs?: number | undefined;
}): Promise<
  | { ok: true; overlay: SynthesisOverlay; callUsd: number; repaired: boolean }
  | { ok: false; error: string }
> {
  const isPool = Boolean(opts.fallbackModels && opts.fallbackModels.length > 0);
  const retries = isPool ? 0 : opts.retries;
  let userPrompt = opts.initialPrompt;
  let lastErrors: string[] = [];
  let callUsd = 0;
  let activeModel = opts.modelSpec;
  let fallback: string | readonly string[] | undefined = isPool
    ? opts.fallbackModels
    : opts.fallbackModelSpec;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const completion = await completeOverlayJson(
      {
        modelSpec: activeModel,
        systemPrompt: opts.systemPrompt,
        userPrompt,
        maxTokens: SYNTH_MAX_TOKENS,
        reasoningEffort: opts.reasoningEffort ?? "low",
        timeoutMs: opts.timeoutMs ?? SYNTH_TIMEOUT_MS,
        ...(retries !== undefined ? { retries } : {}),
        ...(isPool ? { retryDelayMs: 0 } : {}),
      },
      opts.dossier.slug,
      fallback,
    );
    callUsd += recordUsage(opts.state, completion.usage, completion.modelSpec);
    const label = opts.modelLabel ?? completion.modelSpec;
    const verdict = validateDossierCandidate(
      completion.parsed,
      opts.dossier,
      label,
      opts.evidenceSha256,
      opts.attestedYears,
    );
    if (verdict.ok) {
      logCallCost(opts.dossier.slug, completion.usage, callUsd, attempt > 0);
      return { ok: true, overlay: verdict.overlay, callUsd, repaired: attempt > 0 };
    }
    lastErrors = verdict.errors;
    if (attempt === 0) {
      activeModel = completion.modelSpec;
      fallback = resolveSynthesisRepairFallback(
        opts.modelSpec,
        activeModel,
        opts.fallbackModels,
        opts.fallbackModelSpec,
      );
      userPrompt = buildRepairPrompt(opts.initialPrompt, completion.parsed, verdict.errors);
    }
  }
  return { ok: false, error: lastErrors.join("; ") };
}

interface PendingSynthesis {
  dossier: Dossier;
  pack: EvidencePack;
  evidenceSha256: string;
  attestedYears: Set<number>;
  baseBytes: number;
}

async function runOptionalRefinementPass(opts: {
  tag: string;
  item: PendingSynthesis;
  current: SynthesisOverlay;
  modelSpec: string;
  fallbackModels?: readonly string[] | undefined;
  fallbackModelSpec?: string | undefined;
  systemPrompt: string;
  initialPrompt: string;
  modelLabel: string;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  state: TelemetryState;
}): Promise<SynthesisOverlay> {
  try {
    const res = await runValidatedPass({
      dossier: opts.item.dossier,
      evidenceSha256: opts.item.evidenceSha256,
      attestedYears: opts.item.attestedYears,
      modelSpec: opts.modelSpec,
      fallbackModels: opts.fallbackModels,
      fallbackModelSpec: opts.fallbackModelSpec,
      systemPrompt: opts.systemPrompt,
      initialPrompt: opts.initialPrompt,
      reasoningEffort: opts.reasoningEffort,
      state: opts.state,
      modelLabel: opts.modelLabel,
      retries: 0,
      timeoutMs: 135_000,
    });
    if (res.ok) return res.overlay;
    console.warn(
      `[${opts.tag} fallback] ${opts.item.dossier.slug}: keeping prior pass (${res.error.slice(0, 140)})`,
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.warn(
      `[${opts.tag} fallback] ${opts.item.dossier.slug}: keeping prior pass (${msg.slice(0, 140)})`,
    );
  }
  return opts.current;
}

async function synthesizeSingleDossier(
  vault: Vault,
  item: PendingSynthesis,
  opts: {
    modelSpec: string;
    fallbackModels?: readonly string[] | undefined;
    fallbackModelSpec?: string | undefined;
    state: TelemetryState;
    reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
    critiqueModelSpec?: string | undefined;
    customCritiqueModel?: boolean | undefined;
  },
): Promise<SynthesisOverlay> {
  const pass1 = await runValidatedPass({
    dossier: item.dossier,
    evidenceSha256: item.evidenceSha256,
    attestedYears: item.attestedYears,
    modelSpec: opts.modelSpec,
    fallbackModels: opts.fallbackModels,
    fallbackModelSpec: opts.fallbackModelSpec,
    systemPrompt: SYSTEM_PROMPT,
    initialPrompt: buildUserPrompt(item.pack, item.baseBytes),
    reasoningEffort: opts.reasoningEffort,
    state: opts.state,
  });
  if (!pass1.ok) throw new Error(pass1.error);

  let finalOverlay = pass1.overlay;
  const pass1Model = pass1.overlay.model;
  const critiqueFallbackModels = opts.customCritiqueModel ? undefined : opts.fallbackModels;
  const hasDeepWiki =
    item.pack.extraWikiSections.length > 0 ||
    item.pack.deepWikiSections.length >= 6 ||
    item.pack.voices.length > 0;

  if (opts.critiqueModelSpec && hasDeepWiki) {
    finalOverlay = await runOptionalRefinementPass({
      tag: "deepen",
      item,
      current: finalOverlay,
      modelSpec: opts.critiqueModelSpec,
      fallbackModels: critiqueFallbackModels,
      fallbackModelSpec: opts.fallbackModelSpec,
      systemPrompt: DEEPEN_PROMPT,
      initialPrompt: buildDeepenPrompt(item.pack, finalOverlay),
      modelLabel: `${pass1Model}+deepen(${opts.critiqueModelSpec})`,
      reasoningEffort: opts.reasoningEffort,
      state: opts.state,
    });
  }

  if (opts.critiqueModelSpec) {
    finalOverlay = await runOptionalRefinementPass({
      tag: "copyedit",
      item,
      current: finalOverlay,
      modelSpec: opts.critiqueModelSpec,
      fallbackModels: critiqueFallbackModels,
      fallbackModelSpec: opts.fallbackModelSpec,
      systemPrompt: CRITIQUE_PROMPT,
      initialPrompt: buildCritiquePrompt(item.pack, finalOverlay),
      modelLabel: `${pass1Model}+${opts.critiqueModelSpec}`,
      reasoningEffort: opts.reasoningEffort,
      state: opts.state,
    });
  }

  await vault.putSynthesis(finalOverlay);
  return finalOverlay;
}

async function collectPendingSyntheses(
  vault: Vault,
  targets: readonly Dossier[],
  force?: boolean,
  replaceBanned?: boolean,
): Promise<{ pending: PendingSynthesis[]; skippedSlugs: string[] }> {
  const pending: PendingSynthesis[] = [];
  const skippedSlugs: string[] = [];
  for (const dossier of targets) {
    const { pack, evidenceSha256, attestedYears } = await buildEvidencePack(dossier, vault);
    const existing = await vault.getSynthesis(dossier.slug);
    const isBanned = Boolean(replaceBanned) && Boolean(existing && isBannedModel(existing.model));
    const cacheHit =
      !force &&
      !isBanned &&
      existing?.evidenceSha256 === evidenceSha256 &&
      existing.promptVersion === PROMPT_VERSION;
    if (cacheHit) skippedSlugs.push(dossier.slug);
    else {
      const baseBytes = Buffer.byteLength(JSON.stringify(dossier), "utf8");
      pending.push({ dossier, pack, evidenceSha256, attestedYears, baseBytes });
    }
  }
  return { pending, skippedSlugs };
}

function resolveCritiqueModel(opts?: {
  critiqueModelSpec?: string | undefined;
  noCritique?: boolean | undefined;
}): string | undefined {
  if (opts?.noCritique) return undefined;
  const parsed = parseProviderModel(opts?.critiqueModelSpec ?? DEFAULT_CRITIQUE_MODEL);
  return `${parsed.route}/${parsed.model}`;
}

export interface SynthesizeDossiersOptions {
  modelSpec?: string | undefined;
  modelPool?: readonly string[] | undefined;
  fallbackModelSpec?: string | undefined;
  critiqueModelSpec?: string | undefined;
  noCritique?: boolean | undefined;
  fillContrasts?: boolean | undefined;
  batchAnthropic?: boolean | undefined;
  batchId?: string | undefined;
  batchSubmitOnly?: boolean | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  maxUsd?: number | undefined;
  slugs?: readonly string[] | undefined;
  concurrency?: number | undefined;
  force?: boolean | undefined;
  replaceBanned?: boolean | undefined;
  dryRun?: boolean | undefined;
}

const CONTRAST_FILL_SYSTEM_PROMPT = [
  "You are a comparative historian writing concise, plain-spoken historiographical contrasts for Palimpsest.",
  "Given non-English Wikipedia article summaries and an existing dossier headline, explain in 1-2 concrete sentences (16-300 chars) how each regional language tradition frames, periodizes, or emphasizes this history differently from standard English accounts.",
  "- Explain real differences in historical emphasis, institutional memory, actors, or terminology — NEVER spelling/transliteration trivia.",
  "- Keep English prose cleanly separated from non-Latin scripts with spaces or parentheses — NEVER glue CJK or Arabic letters onto Latin characters.",
  "- STRICTLY FORBIDDEN: clichés ('not merely', 'not just', 'not only', 'rich tapestry', 'testament to', 'beacon of', 'vibrant hub', 'pivotal role', 'indelible mark', 'complex interplay', 'delve into', 'stands as a', 'golden age of art and', 'shaping the course of history', 'it is worth noting'), 'what is now', meta-leaks ('the dossier', 'this dossier', 'evidence packet', 'Wikipedia states', 'as an AI', 'according to the provided JSON'), or ending on 'c.'/'ca.'.",
  "Return strictly ONE raw JSON object:",
  '{ "historiographicalNote"?: string (>=20 chars, ONLY if requested), "multilingualContrasts": [ { "lang": string, "englishContrast": string (16-300 chars) } ] }',
].join("\n");

const ContrastFillSchema = z.object({
  historiographicalNote: z.string().min(20).max(600).optional(),
  multilingualContrasts: z.array(
    z.object({
      lang: z.string().min(2).max(8),
      englishContrast: z.string().min(16).max(360),
    }),
  ),
});

type ContrastFillPayload = z.infer<typeof ContrastFillSchema>;

interface PendingContrastFill {
  dossier: Dossier;
  existing: SynthesisOverlay;
  missingLangs: string[];
  needsHistNote: boolean;
  prompt: string;
}

function validateContrastFill(
  parsed: unknown,
  missingLangs: readonly string[],
  needsHistNote: boolean,
): { ok: true; payload: ContrastFillPayload } | { ok: false; errors: string[] } {
  const res = ContrastFillSchema.safeParse(parsed);
  if (!res.success) {
    return {
      ok: false,
      errors: res.error.issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`),
    };
  }
  const errors: string[] = [];
  if (
    needsHistNote &&
    (!res.data.historiographicalNote || res.data.historiographicalNote.trim().length < 20)
  ) {
    errors.push("historiographicalNote (>=20 chars) is required.");
  }
  const targetSet = new Set(missingLangs);
  const seen = new Set<string>();
  for (const item of res.data.multilingualContrasts) {
    if (!targetSet.has(item.lang)) {
      errors.push(`Unexpected lang "${item.lang}" (expected: ${missingLangs.join(", ")})`);
    } else if (seen.has(item.lang)) {
      errors.push(`Duplicate lang "${item.lang}"`);
    }
    seen.add(item.lang);
  }
  for (const lang of missingLangs) {
    if (!seen.has(lang)) errors.push(`Missing required contrast for lang "${lang}".`);
  }
  const texts = [
    ...(res.data.historiographicalNote ? [res.data.historiographicalNote] : []),
    ...res.data.multilingualContrasts.map((c) => c.englishContrast),
  ];
  checkProse(texts, "contrast-fill", errors, true);
  checkProseStringsHygiene(texts, errors);
  checkExtraProseHygiene(texts, "contrast-fill", errors);
  return errors.length > 0 ? { ok: false, errors } : { ok: true, payload: res.data };
}

/** @internal exported for tests */
export function mergeContrastFillOverlay(
  existing: SynthesisOverlay,
  dossier: Dossier,
  fill: ContrastFillPayload,
): SynthesisOverlay {
  const allowedLangs = (dossier.multilingualPerspectives ?? [])
    .filter((m) => m.summary.trim().length >= 40)
    .map((m) => m.lang);
  const allowedSet = new Set(allowedLangs);
  const mergedMap = new Map<string, string>();
  for (const item of existing.multilingualContrasts ?? []) {
    if (allowedSet.has(item.lang) && item.englishContrast.trim().length >= 16) {
      mergedMap.set(item.lang, item.englishContrast.trim());
    }
  }
  for (const item of fill.multilingualContrasts) {
    if (allowedSet.has(item.lang)) {
      mergedMap.set(item.lang, scrubMetaLeakProse(item.englishContrast.trim()));
    }
  }
  const orderedContrasts = allowedLangs.flatMap((lang) => {
    const contrast = mergedMap.get(lang);
    return contrast ? [{ lang, englishContrast: contrast }] : [];
  });
  const merged: SynthesisOverlay = {
    ...existing,
    ...(fill.historiographicalNote &&
    (!existing.historiographicalNote || existing.historiographicalNote.trim().length < 20)
      ? { historiographicalNote: scrubMetaLeakProse(fill.historiographicalNote.trim()) }
      : {}),
    multilingualContrasts: orderedContrasts,
  };
  const verdict = verifySynthesisOverlay(merged, buildAllowedSets(dossier));
  if (!verdict.ok) {
    throw new Error(
      `Merged contrast overlay failed verification for "${dossier.slug}": ${verdict.errors.join("; ")}`,
    );
  }
  return merged;
}

async function collectPendingContrastFills(
  vault: Vault,
  targets: readonly Dossier[],
  force?: boolean,
): Promise<{ pending: PendingContrastFill[]; skippedSlugs: string[] }> {
  const pending: PendingContrastFill[] = [];
  const skippedSlugs: string[] = [];
  for (const dossier of targets) {
    const existing = await vault.getSynthesis(dossier.slug);
    if (!existing) {
      skippedSlugs.push(dossier.slug);
      continue;
    }
    const mlPack = await buildMultilingualPack(dossier, vault);
    const existingMap = new Map(
      (existing.multilingualContrasts ?? []).map((c) => [c.lang, c.englishContrast.trim()]),
    );
    const missingItems = force
      ? mlPack
      : mlPack.filter((m) => {
          const val = existingMap.get(m.lang);
          return !val || val.length < 16;
        });
    const needsHistNote =
      !existing.historiographicalNote || existing.historiographicalNote.trim().length < 20;
    if (missingItems.length === 0 && !needsHistNote) {
      skippedSlugs.push(dossier.slug);
      continue;
    }
    const prompt = [
      `Fill missing historiographical contrasts for "${dossier.slug}" (${dossier.title}, ${dossier.eraLabel}).`,
      `Headline: ${existing.historianIntro.headline}`,
      ...(existing.historiographicalNote
        ? [`Existing historiographicalNote: ${existing.historiographicalNote}`]
        : [
            "historiographicalNote is MISSING — generate a concise historiographicalNote (>=20 chars) comparing these traditions.",
          ]),
      ...(existing.multilingualContrasts?.length
        ? [
            `Existing contrasts (match tone, do not repeat): ${JSON.stringify(existing.multilingualContrasts)}`,
          ]
        : []),
      `Missing languages to contrast (${missingItems.map((m) => m.lang).join(", ")}):`,
      JSON.stringify(missingItems),
    ].join("\n\n");
    pending.push({
      dossier,
      existing,
      missingLangs: missingItems.map((m) => m.lang),
      needsHistNote,
      prompt,
    });
  }
  return { pending, skippedSlugs };
}

function handleDryRunOrEmpty(
  opts: SynthesizeDossiersOptions,
  tag: string,
  pendingLabels: readonly string[],
  skippedCount: number,
): { synthesized: number; skipped: number; failed: string[] } | null {
  if (opts.dryRun) {
    console.log(
      `[dry-run] ${tag}: pending=${pendingLabels.length} (${pendingLabels.join(", ") || "none"}) skipped=${skippedCount}`,
    );
    return { synthesized: 0, skipped: skippedCount, failed: [] };
  }
  return pendingLabels.length === 0 ? { synthesized: 0, skipped: skippedCount, failed: [] } : null;
}

async function synthesizeContrastGaps(
  vault: Vault,
  targets: readonly Dossier[],
  opts: SynthesizeDossiersOptions,
  selector: ReturnType<typeof createModelSelector>,
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const { pending, skippedSlugs } = await collectPendingContrastFills(vault, targets, opts.force);
  const early = handleDryRunOrEmpty(
    opts,
    `fill-contrasts model=${selector.summary}`,
    pending.map((p) => `${p.dossier.slug}[${p.missingLangs.join(",")}]`),
    skippedSlugs.length,
  );
  if (early) return early;
  const concurrency = resolveBoundedConcurrency(opts.concurrency);
  const maxUsd = opts.maxUsd ?? 2.0;
  const state = createTelemetryState();
  console.log(
    `Contrast-closure pass -> ${selector.summary}: running ${pending.length} (skipped=${skippedSlugs.length}), concurrency=${concurrency}, budget cap=$${maxUsd.toFixed(2)}`,
  );
  await runBoundedConcurrency(
    pending,
    concurrency,
    maxUsd,
    state,
    async (item) => {
      const picked = selector.pick();
      let prompt = item.prompt;
      let activeModel = picked.modelSpec;
      let fallback: string | readonly string[] | undefined = picked.fallbackModels;
      let lastErrors: string[] = [];
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const completion = await completeOverlayJson(
          {
            modelSpec: activeModel,
            systemPrompt: CONTRAST_FILL_SYSTEM_PROMPT,
            userPrompt: prompt,
            maxTokens: 2400,
            reasoningEffort: opts.reasoningEffort ?? "low",
            timeoutMs: 120_000,
            retries: 0,
            retryDelayMs: 0,
          },
          item.dossier.slug,
          fallback,
        );
        const callUsd = recordUsage(state, completion.usage, completion.modelSpec);
        const verdict = validateContrastFill(
          completion.parsed,
          item.missingLangs,
          item.needsHistNote,
        );
        if (verdict.ok) {
          const merged = mergeContrastFillOverlay(item.existing, item.dossier, verdict.payload);
          await vault.putSynthesis(merged);
          logCallCost(item.dossier.slug, completion.usage, callUsd, attempt > 0);
          console.log(
            `  + ${item.dossier.slug} (+${item.missingLangs.join(",")}${item.needsHistNote ? "+histNote" : ""}, ${completion.modelSpec})`,
          );
          return;
        }
        lastErrors = verdict.errors;
        if (attempt === 0) {
          activeModel = completion.modelSpec;
          fallback = resolveSynthesisRepairFallback(
            picked.modelSpec,
            activeModel,
            picked.fallbackModels,
            opts.fallbackModelSpec,
          );
          prompt = buildRepairPrompt(item.prompt, completion.parsed, verdict.errors);
        }
      }
      throw new Error(lastErrors.join("; "));
    },
    (item) => item.dossier.slug,
    selector.isOpencodePool,
  );
  console.log(
    `Contrast-closure complete: synthesized=${state.synthesized}, skipped=${skippedSlugs.length}, failed=${state.failed.length}, estUsd=$${state.totalUsd.toFixed(4)}`,
  );
  return { synthesized: state.synthesized, skipped: skippedSlugs.length, failed: state.failed };
}

function resolveBoundedConcurrency(raw?: number): number {
  if (raw === undefined || !Number.isFinite(raw)) return 4;
  return Math.max(1, Math.min(8, Math.trunc(raw)));
}

async function runFullDossierSynthesis(
  vault: Vault,
  targets: readonly Dossier[],
  opts: SynthesizeDossiersOptions,
  selector: ReturnType<typeof createModelSelector>,
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const critiqueSpec = resolveCritiqueModel(opts);
  const { pending, skippedSlugs } = await collectPendingSyntheses(
    vault,
    targets,
    opts.force,
    opts.replaceBanned,
  );
  const modelTag = `${selector.summary}${critiqueSpec ? `+${critiqueSpec}` : ""}`;
  const early = handleDryRunOrEmpty(
    opts,
    `model=${modelTag} prompt=${PROMPT_VERSION}`,
    pending.map((p) => p.dossier.slug),
    skippedSlugs.length,
  );
  if (early) return early;

  const concurrency = resolveBoundedConcurrency(opts.concurrency);
  const maxUsd = opts.maxUsd ?? 2.0;
  const state = createTelemetryState();
  const skipWarmup = selector.isOpencodePool;
  console.log(
    `Dossier synthesis [${PROMPT_VERSION}] -> ${modelTag}: running ${pending.length} (skipped=${skippedSlugs.length}), ${skipWarmup ? `concurrency=${concurrency}` : `warmup #1 solo then concurrency=${concurrency}`}, budget cap=$${maxUsd.toFixed(2)}`,
  );

  await runBoundedConcurrency(
    pending,
    concurrency,
    maxUsd,
    state,
    async (item) => {
      const picked = selector.pick();
      const overlay = await synthesizeSingleDossier(vault, item, {
        modelSpec: picked.modelSpec,
        fallbackModels: picked.fallbackModels,
        fallbackModelSpec: opts.fallbackModelSpec,
        state,
        reasoningEffort: opts.reasoningEffort,
        critiqueModelSpec: critiqueSpec,
        customCritiqueModel: Boolean(opts.critiqueModelSpec),
      });
      console.log(
        `  + ${item.dossier.slug} (${overlay.model}, ${collectUniqueSources(overlay)} sources)`,
      );
    },
    (item) => item.dossier.slug,
    skipWarmup,
  );

  const cachePct =
    state.promptTokens > 0 ? ((state.cachedTokens / state.promptTokens) * 100).toFixed(1) : "0.0";
  console.log(
    `Dossier synthesis complete: synthesized=${state.synthesized}, skipped=${skippedSlugs.length}, failed=${state.failed.length}, promptTokens=${state.promptTokens} (cached=${state.cachedTokens}, ${cachePct}%), completionTokens=${state.completionTokens}, estUsd=$${state.totalUsd.toFixed(4)}`,
  );

  return { synthesized: state.synthesized, skipped: skippedSlugs.length, failed: state.failed };
}

interface BatchFailureRecord {
  item: PendingSynthesis;
  systemPrompt: string;
  basePrompt: string;
  previousData: unknown;
  errors: string[];
  hadPriorValidPass: boolean;
}

async function processBatchStageResults(opts: {
  stageLabel: string;
  vault: Vault;
  itemsBySlug: ReadonlyMap<string, PendingSynthesis>;
  promptsBySlug: ReadonlyMap<string, { systemPrompt: string; basePrompt: string }>;
  results: readonly BatchResultItem[];
  modelSpec: string;
  validOverlays: Map<string, SynthesisOverlay>;
  failures: BatchFailureRecord[];
  priorValidSlugs?: ReadonlySet<string>;
}): Promise<{ passed: number; failed: number }> {
  let passed = 0;
  let failed = 0;
  for (const res of opts.results) {
    const item = opts.itemsBySlug.get(res.customId);
    const promptMeta = opts.promptsBySlug.get(res.customId);
    if (!item || !promptMeta) continue;
    const hadPrior = Boolean(opts.priorValidSlugs?.has(item.dossier.slug));
    if (!res.ok) {
      failed += 1;
      const err = res.error ?? "batch item failed";
      opts.failures.push({
        item,
        systemPrompt: promptMeta.systemPrompt,
        basePrompt: promptMeta.basePrompt,
        previousData: null,
        errors: [err],
        hadPriorValidPass: hadPrior,
      });
      console.warn(`  ! [${opts.stageLabel}] ${item.dossier.slug}: ${err.slice(0, 180)}`);
      continue;
    }

    const verdict = validateDossierCandidate(
      res.data,
      item.dossier,
      opts.modelSpec,
      item.evidenceSha256,
      item.attestedYears,
    );
    if (verdict.ok) {
      await opts.vault.putSynthesis(verdict.overlay);
      opts.validOverlays.set(item.dossier.slug, verdict.overlay);
      passed += 1;
      const sizeKb = (verdict.compiledBytes / 1024).toFixed(1);
      const softWarn =
        verdict.compiledBytes > SIMULATED_DOSSIER_SOFT_BYTES ? " [>62KB soft warn]" : "";
      console.log(
        `  + [${opts.stageLabel}] ${item.dossier.slug} (${sizeKb} KB, ${collectUniqueSources(verdict.overlay)} sources)${softWarn}`,
      );
      continue;
    }

    failed += 1;
    opts.failures.push({
      item,
      systemPrompt: promptMeta.systemPrompt,
      basePrompt: promptMeta.basePrompt,
      previousData: res.data,
      errors: verdict.errors,
      hadPriorValidPass: hadPrior,
    });
    console.warn(
      `  ! [${opts.stageLabel}] ${item.dossier.slug} validation failed: ${verdict.errors.join("; ").slice(0, 220)}`,
    );
  }
  return { passed, failed };
}

function resolveAnthropicBatchConfig(opts: SynthesizeDossiersOptions): {
  modelSpec: string;
  maxUsd: number;
} {
  const rawModel = opts.modelSpec ?? DEFAULT_ANTHROPIC_BATCH_MODEL;
  const parsed = parseProviderModel(rawModel);
  if (parsed.route !== "anthropic" && parsed.route !== "moonshot") {
    throw new Error(
      `Dossier batch requires an anthropic/* or moonshot/* model (got "${rawModel}")`,
    );
  }
  const maxUsd = opts.maxUsd ?? MAX_ANTHROPIC_BATCH_USD;
  if (!Number.isFinite(maxUsd) || maxUsd <= 0 || maxUsd > MAX_ANTHROPIC_BATCH_USD) {
    throw new Error(
      `Dossier batch requires 0 < maxUsd <= $${MAX_ANTHROPIC_BATCH_USD.toFixed(2)} (got ${maxUsd})`,
    );
  }
  return { modelSpec: `${parsed.route}/${parsed.model}`, maxUsd };
}

async function runBatchPass2Stage(opts: {
  vault: Vault;
  pending: readonly PendingSynthesis[];
  itemsBySlug: ReadonlyMap<string, PendingSynthesis>;
  validOverlays: Map<string, SynthesisOverlay>;
  modelSpec: string;
  maxUsd: number;
  totals: BatchUsageTotals;
  batchIds: string[];
}): Promise<{ passed: number; failed: number; failures: BatchFailureRecord[] }> {
  const remaining = opts.maxUsd - opts.totals.usd;
  if (opts.validOverlays.size === 0 || remaining <= 0.02) {
    return { passed: 0, failed: 0, failures: [] };
  }
  const prompts = new Map<string, { systemPrompt: string; basePrompt: string }>();
  const requests: AnthropicBatchRequestItem[] = [];
  for (const item of opts.pending) {
    const draft = opts.validOverlays.get(item.dossier.slug);
    if (!draft) continue;
    const basePrompt = buildDeepenCritiquePrompt(item.pack, draft, item.baseBytes);
    prompts.set(item.dossier.slug, { systemPrompt: DEEPEN_CRITIQUE_PROMPT, basePrompt });
    requests.push({
      customId: item.dossier.slug,
      model: opts.modelSpec,
      systemPrompt: DEEPEN_CRITIQUE_PROMPT,
      userPrompt: basePrompt,
      maxTokens: SYNTH_MAX_TOKENS,
      temperature: 0.3,
    });
  }
  const preflight = opts.modelSpec.startsWith("moonshot/")
    ? estimateMoonshotBatchWorstCaseUsd(requests)
    : estimateBatchWorstCaseUsd(requests);
  if (preflight > remaining) {
    console.warn(
      `[pass2] Skipping Pass 2: worst-case preflight ($${preflight.toFixed(4)}) exceeds remaining budget ($${remaining.toFixed(4)}).`,
    );
    return { passed: 0, failed: 0, failures: [] };
  }
  console.log(
    `Pass 2 (deepen+polish): submitting ${requests.length} items, remainingUsd=$${remaining.toFixed(4)}, preflight<=$${preflight.toFixed(4)}`,
  );
  const p2 = await executeAnthropicBatchStage(
    "pass2",
    requests,
    remaining,
    opts.modelSpec,
    opts.totals,
  );
  if (p2.batchId) opts.batchIds.push(`pass2:${p2.batchId}`);
  const failures: BatchFailureRecord[] = [];
  const stats = await processBatchStageResults({
    stageLabel: "pass2",
    vault: opts.vault,
    itemsBySlug: opts.itemsBySlug,
    promptsBySlug: prompts,
    results: p2.results,
    modelSpec: opts.modelSpec,
    validOverlays: opts.validOverlays,
    failures,
    priorValidSlugs: new Set(opts.validOverlays.keys()),
  });
  return { ...stats, failures };
}

async function runBatchRepairStage(opts: {
  vault: Vault;
  repairQueue: readonly BatchFailureRecord[];
  itemsBySlug: ReadonlyMap<string, PendingSynthesis>;
  validOverlays: Map<string, SynthesisOverlay>;
  modelSpec: string;
  maxUsd: number;
  totals: BatchUsageTotals;
  batchIds: string[];
}): Promise<{ passed: number; failed: number; unresolvedErrors: Map<string, string> }> {
  const unresolvedErrors = new Map<string, string>();
  if (opts.repairQueue.length === 0) return { passed: 0, failed: 0, unresolvedErrors };

  const remaining = opts.maxUsd - opts.totals.usd;
  if (remaining <= 0.005) {
    for (const f of opts.repairQueue) {
      if (!opts.validOverlays.has(f.item.dossier.slug)) {
        unresolvedErrors.set(f.item.dossier.slug, f.errors.join("; "));
      }
    }
    console.warn(
      `[repair] Skipping repair batch for ${opts.repairQueue.length} items: insufficient remaining budget ($${remaining.toFixed(4)})`,
    );
    return { passed: 0, failed: opts.repairQueue.length, unresolvedErrors };
  }

  const prompts = new Map<string, { systemPrompt: string; basePrompt: string }>();
  const requests: AnthropicBatchRequestItem[] = opts.repairQueue.map((f) => {
    const repairPrompt = buildRepairPrompt(f.basePrompt, f.previousData, f.errors);
    prompts.set(f.item.dossier.slug, { systemPrompt: f.systemPrompt, basePrompt: repairPrompt });
    return {
      customId: f.item.dossier.slug,
      model: opts.modelSpec,
      systemPrompt: f.systemPrompt,
      userPrompt: repairPrompt,
      maxTokens: SYNTH_MAX_TOKENS,
      temperature: 0.25,
    };
  });
  console.log(
    `Targeted Repair Pass: submitting ${requests.length} items, remainingUsd=$${remaining.toFixed(4)}`,
  );
  const rep = await executeAnthropicBatchStage(
    "repair",
    requests,
    remaining,
    opts.modelSpec,
    opts.totals,
  );
  if (rep.batchId) opts.batchIds.push(`repair:${rep.batchId}`);
  const finalFailures: BatchFailureRecord[] = [];
  const stats = await processBatchStageResults({
    stageLabel: "repair",
    vault: opts.vault,
    itemsBySlug: opts.itemsBySlug,
    promptsBySlug: prompts,
    results: rep.results,
    modelSpec: opts.modelSpec,
    validOverlays: opts.validOverlays,
    failures: finalFailures,
    priorValidSlugs: new Set(opts.validOverlays.keys()),
  });
  for (const f of finalFailures) {
    if (!opts.validOverlays.has(f.item.dossier.slug)) {
      unresolvedErrors.set(f.item.dossier.slug, f.errors.join("; "));
    }
  }
  return { ...stats, unresolvedErrors };
}

async function runDossierAnthropicBatch(
  vault: Vault,
  targets: readonly Dossier[],
  opts: SynthesizeDossiersOptions,
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const { modelSpec, maxUsd } = resolveAnthropicBatchConfig(opts);
  const { pending, skippedSlugs } = await collectPendingSyntheses(
    vault,
    targets,
    opts.force,
    opts.replaceBanned,
  );
  const early = handleDryRunOrEmpty(
    opts,
    `${modelSpec.startsWith("moonshot/") ? "moonshot-batch" : "anthropic-batch"} model=${modelSpec} prompt=${PROMPT_VERSION} maxUsd=$${maxUsd.toFixed(2)}`,
    pending.map((p) => p.dossier.slug),
    skippedSlugs.length,
  );
  if (early) return early;

  const itemsBySlug = new Map(pending.map((p) => [p.dossier.slug, p]));
  const totals = createBatchUsageTotals();
  const batchIds: string[] = [];
  const validOverlays = new Map<string, SynthesisOverlay>();

  const pass1Prompts = new Map<string, { systemPrompt: string; basePrompt: string }>();
  const pass1Requests: AnthropicBatchRequestItem[] = pending.map((item) => {
    const basePrompt = buildUserPrompt(item.pack, item.baseBytes);
    pass1Prompts.set(item.dossier.slug, { systemPrompt: SYSTEM_PROMPT, basePrompt });
    return {
      customId: item.dossier.slug,
      model: modelSpec,
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: basePrompt,
      maxTokens: SYNTH_MAX_TOKENS,
      temperature: 0.35,
    };
  });

  console.log(
    `Dossier Anthropic Batch [${PROMPT_VERSION}] -> ${modelSpec}: Pass 1 pending=${pending.length} (skipped=${skippedSlugs.length}), maxUsd=$${maxUsd.toFixed(2)}`,
  );
  const p1 = await executeAnthropicBatchStage(
    "pass1",
    pass1Requests,
    maxUsd,
    modelSpec,
    totals,
    opts.batchId,
    opts.batchSubmitOnly,
  );
  if (p1.batchId) batchIds.push(`pass1:${p1.batchId}`);
  if (p1.submittedOnly) {
    return { synthesized: 0, skipped: skippedSlugs.length, failed: [] };
  }

  const pass1Failures: BatchFailureRecord[] = [];
  const p1Stats = await processBatchStageResults({
    stageLabel: "pass1",
    vault,
    itemsBySlug,
    promptsBySlug: pass1Prompts,
    results: p1.results,
    modelSpec,
    validOverlays,
    failures: pass1Failures,
  });

  const p2Res = opts.noCritique
    ? { passed: 0, failed: 0, failures: [] }
    : await runBatchPass2Stage({
        vault,
        pending,
        itemsBySlug,
        validOverlays,
        modelSpec,
        maxUsd,
        totals,
        batchIds,
      });

  const repairQueue = [...pass1Failures, ...p2Res.failures];
  const repRes = await runBatchRepairStage({
    vault,
    repairQueue,
    itemsBySlug,
    validOverlays,
    modelSpec,
    maxUsd,
    totals,
    batchIds,
  });

  const failedList = [...repRes.unresolvedErrors.entries()].map(([slug, err]) => `${slug}: ${err}`);
  console.log(
    [
      `Anthropic Dossier Batch complete [${PROMPT_VERSION}] -> ${modelSpec}:`,
      `  batchIds=${batchIds.join(", ") || "none"}`,
      `  pass1=${p1Stats.passed}/${pending.length} (fail=${p1Stats.failed}) · pass2=${p2Res.passed} (fail=${p2Res.failed}) · repair=${repRes.passed}/${repairQueue.length} (fail=${repRes.failed})`,
      `  synthesized=${validOverlays.size} · skipped=${skippedSlugs.length} · unresolvedFailed=${failedList.length}`,
      `  tokens: freshIn=${totals.freshIn}, cacheWrite=${totals.cacheWrite}, cacheRead=${totals.cacheRead}, out=${totals.out}`,
      `  exactUsd=$${totals.usd.toFixed(6)} (cap=$${maxUsd.toFixed(2)})`,
    ].join("\n"),
  );

  return { synthesized: validOverlays.size, skipped: skippedSlugs.length, failed: failedList };
}

/**
 * Synthesize missing or stale dossier briefings via multi-pass LLMs and pin valid overlays in Vault.
 */
export async function synthesizeDossiers(
  vault: Vault,
  dossiers: readonly Dossier[],
  opts?: SynthesizeDossiersOptions,
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const targets = selectTargetDossiers(dossiers, opts?.slugs);
  if (opts?.batchAnthropic) {
    return runDossierAnthropicBatch(vault, targets, opts);
  }
  const selector = createModelSelector(opts ?? {}, DEFAULT_SYNTHESIS_MODEL);
  for (const spec of selector.primaryModels) parseProviderModel(spec);
  if (opts?.fallbackModelSpec && opts.fallbackModelSpec !== "none") {
    parseProviderModel(opts.fallbackModelSpec);
  }
  if (opts?.fillContrasts) {
    return synthesizeContrastGaps(vault, targets, opts, selector);
  }
  return runFullDossierSynthesis(vault, targets, opts ?? {}, selector);
}
