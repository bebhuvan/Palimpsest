import { createHash } from "node:crypto";
import {
  type CausalStep,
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
import {
  completeJsonObject,
  DEFAULT_SYNTHESIS_MODEL,
  parseProviderModel,
  parseWikidataEntity,
  parseWikipediaBundle,
  summarizeWikidataEntity,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import {
  checkDossierV5Prose,
  createTelemetryState,
  logCallCost,
  recordUsage,
  runBoundedConcurrency,
  type TelemetryState,
} from "./llm-batch.ts";

export const PROMPT_VERSION = "v6.1";
const DEFAULT_CRITIQUE_MODEL = "opencode-go/hy4-flash-free";
const SYNTH_TIMEOUT_MS = 180_000;
const SYNTH_MAX_TOKENS = 9600;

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
  "- Open directly with a real human problem, turning point, or concrete detail. STRICTLY NEVER open with tour-guide stage directions like 'Stand at...', 'Stand on...', 'Stand in...', 'Walk down...', 'Walk the...', 'Climb the...', 'Step into...', 'Fly over...', or 'Imagine...'.",
  "- Do not repeat geographic crutches like 'what is now X' more than once in the entire dossier; name historical regions naturally (e.g., the Bolivian altiplano, southern Peru, the Atacama desert).",
  "- Use concrete details that explain HOW life actually worked—not raw uncontextualized surveyor decimals (never dump '6.75 by 38.72 metres' without explaining what the space did). Round dimensions naturally when exact decimals add nothing.",
  "- Whenever you name a technical term, site, or art tradition (e.g., sukakollu, khipu, Southern Andean Iconographic Series), briefly show what it looked like or did in plain English—never name-drop jargon without explaining it.",
  "- Give balanced, substantive coverage to EVERY main subject in the title using deepWikiSections (for a dual-subject dossier like 'A & B', cover both A and B with real depth—sites, architecture, governance, trade, and tension between them).",
  "- STRICT MATERIAL FIDELITY: before describing any museum object, check its exact medium and date in museumWorks. Never invent craft verbs that contradict the material. Describe museum objects naturally in plain English—NEVER stuff verbatim museum catalog titles (like 'Wari Stone Cup with Four Faces') into historical narrative sentences.",
  "- Be direct and honest about coercion, labor, warfare, sacrifice, and inequality without lecturing or ranking cruelty.",
  "- Write headlines a reader grasps immediately—clear and compelling, never cryptic three-noun riddles.",
  "- In causalChain, write 2-4 smooth, plain sentences per step showing what happened and what followed. STRICTLY NEVER use labels like 'Trigger:', 'Mechanism:', 'Shockwave:', or 'Echo:'.",
  "- STRICTLY BANNED AI PATTERNS: never use 'not merely X; it was Y', 'not just X, but Y', 'not only X, but Y', 'rich tapestry', 'testament to', 'beacon of', 'vibrant hub', 'pivotal role', 'indelible mark', 'complex interplay', 'delve into', 'stands as a', 'golden age of art and', 'shaping the course of history', 'it is worth noting', comparative apologia ('more brutal than'), or parenthetical citations ('Smith (2012)', 'et al.').",
  "- Never break voice with meta-commentary ('as an AI', 'Wikipedia states', 'evidence packet', 'the dossier', 'this dossier', 'nearby archive', 'the archive records', 'provides physical evidence', 'according to the provided JSON'). Name the actual chronicle, site, letter, or excavation directly.",
  "- Keep all English prose cleanly separated from non-Latin scripts with spaces or parentheses — NEVER glue CJK or Arabic letters directly onto Latin characters.",
  "- End every sentence cleanly on words and punctuation (never end with 'c.' or 'ca.').",
  "",
  "GROUNDING & INTERACTIVE LINKS:",
  "- Naturally weave 2-4 exact names from peekDoorNames verbatim into historianIntro.paragraphs ONLY when they fit smoothly in ordinary English prose.",
  "- Every citation ID in every citations array MUST appear verbatim in allowedSources.",
  "- Emit at most ONE item per lang in multilingualContrasts (matching allowed multilingual langs; explain real differences in historical emphasis, NOT spelling/transliteration trivia).",
  "- Use ONLY exact arcIds from connections (no duplicates) and exact entityIds from entities (no duplicates, shortBlurb >=16 chars, longBlurb >=32 chars).",
  `- Valid discipline values for causalChain & deepInsights: ${INSIGHT_DISCIPLINES.join(", ")}.`,
  "- Do NOT include schemaVersion, slug, model, synthesizedAt, evidenceSha256, or promptVersion.",
  "",
  "Return strictly ONE raw JSON object matching this shape:",
  "{",
  '  "historianIntro": { "headline": string (>=12 chars), "paragraphs": string[] (3-4 rich, flowing paragraphs, 320-660 chars each), "watchFor": string[] (3-5 crisp, concrete clues, >=16 chars each), "citations": string[] },',
  '  "historiographicalNote": string (>=20 chars; REQUIRED if multilingual has >=2 entries),',
  '  "multilingualContrasts": [ { "lang": string, "englishContrast": string (>=16 chars) } ],',
  '  "facetBriefings": [ { "facet": string (exact from populatedFacets; 2-4 unique facets), "headline": string (>=8 chars), "summary": string (2-4 concrete sentences, 160-480 chars, NOT repeating historianIntro), "citations": string[] } ],',
  '  "causalChain": [ { "step": 1..5, "discipline": InsightDiscipline, "title": string (4-115 chars), "detail": string (140-620 chars in flowing sentences, ZERO Trigger:/Mechanism:/Shockwave:/Echo: labels), "citations": string[] } ] (4-5 steps when evidence supports it, min 3),',
  '  "deepInsights": [ { "discipline": InsightDiscipline (UNIQUE), "headline": string (8-145 chars), "mechanism": string (12-280 chars), "insight": string (380-1300 chars; a real mini-essay grounded in deepWikiSections), "citations": string[] } ] (3-4 items when evidence supports it),',
  '  "mythVsEvidence": [ { "myth": string (12-250 chars), "evidence": string (140-760 chars), "citations": string[] } ] (1-2 items),',
  '  "archivalSilences": string (180-820 chars; how these facts survive AND whose voices are missing),',
  '  "connectionInsights": [ { "arcId": string, "summary": string (80-360 chars), "citations": string[] } ],',
  '  "entityBlurbs": [ { "entityId": string, "shortBlurb": string (>=16 chars), "longBlurb": string (120-480 chars), "citations": string[] } ]',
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
  "1. Check extraWikiSections and deepWikiSections for major sites, engineering methods, institutions, borderland encounters, conflicts, or archaeological findings that the draft glossed over—and fold the strongest ones into historianIntro (3-4 rich paragraphs), facetBriefings (2-4 concrete sentences each), causalChain (4-5 steps), deepInsights (3-4 rich mini-essays up to ~1,200 chars each), mythVsEvidence, and entityBlurbs.",
  "2. NEVER invent facts not grounded in the supplied evidence, and NEVER pad with vague generalizations. Only expand where real evidence exists.",
  "3. ELIMINATE CROSS-SECTION REPETITION: if the intro already explains how something worked, make facetBriefings and deepInsights explore DIFFERENT concrete evidence (e.g., architecture, metallurgy, frontier politics, dating disputes, daily labor) rather than repeating the same point.",
  "4. Keep language plain, clear, and direct. Never stuff verbatim museum catalog titles into narrative sentences, never dump raw uncontextualized surveyor decimals, and never use tour-guide openers.",
  "5. Strictly preserve: allowedSources citation IDs, exact arcIds, exact entityIds, exact multilingual lang codes, 2-4 natural verbatim peekDoorNames in historianIntro.paragraphs, and all schema length limits.",
  "Return ONLY the deepened JSON object matching the exact same schema.",
].join("\n");

const CRITIQUE_PROMPT = [
  "You are a senior magazine copy-editor doing the final voice and accuracy polish on a deepened historical dossier JSON so it reads cleanly, simply, and unmistakably human.",
  "Do NOT add new invented claims; polish EVERY field for clarity, rhythm, and accuracy:",
  "1. Rewrite any stiff, overly dense, repetitive, or machine-sounding sentences into plain, flowing English that reads smoothly out loud.",
  "2. Remove any tour-guide openers ('Stand at/in/on...', 'Walk down...', 'Climb the...', 'Step into...', 'Imagine...'), any repeated crutches ('what is now X' more than once), any Trigger:/Mechanism:/Shockwave:/Echo: shorthand, and any 'not merely/just/only...; it was...' AI contrasts.",
  "3. Replace raw uncontextualized surveyor decimals (like '6.75 by 38.72 metres') with plain explanations of scale and purpose, and replace any awkward verbatim museum catalog titles inside narrative prose with natural English descriptions.",
  "4. Fact-check every material, date, and place against museumWorks and allowedSources—fix any invented craft verbs or dangling modifiers.",
  "5. Preserve the depth and concrete facts from the deepened draft; do NOT shrink rich explanations back into vague summaries. Strictly preserve all citation IDs, arcIds, entityIds, multilingual lang codes, 2-4 natural verbatim peekDoorNames in historianIntro.paragraphs, and schema length limits.",
  "Return ONLY the polished JSON object matching the exact same schema.",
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

const SKIP_WIKI_SECTION_RE =
  /^(?:see also|references|bibliography|further reading|external links|notes|citations|sources|gallery|important authors)$/i;

async function collectWikiSectionsForTitle(
  vault: Vault,
  title: string,
  candidates: DeepSectionDigest[],
): Promise<void> {
  const wpHit = await vault.get("wikipedia", `en:${title}`);
  if (wpHit.status !== "hit") return;
  const wp = parseWikipediaBundle(wpHit.bytes, "en");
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

async function collectWikidataFactsForQid(
  vault: Vault,
  qid: Qid,
  factsOut: DeepWikidataFact[],
  wikiTitlesOut: string[],
  labelCache: Map<Qid, string>,
): Promise<void> {
  const wdHit = await vault.get("wikidata", qid);
  if (wdHit.status !== "hit") return;
  const wd = summarizeWikidataEntity(parseWikidataEntity(wdHit.bytes));
  if (wd.sitelinks.enwiki) wikiTitlesOut.push(wd.sitelinks.enwiki);
  const topic = wd.label ?? qid;
  if (wd.label) labelCache.set(qid, wd.label);
  if (wd.wikisourceTitle && factsOut.length < 24) {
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
    if (!qids?.[0] || factsOut.length >= 24) continue;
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

  const wikidataFacts: DeepWikidataFact[] = [];
  for (const qid of primaryQids.slice(0, 6)) {
    await collectWikidataFactsForQid(vault, qid, wikidataFacts, wikiTitles, labelCache);
  }

  const primaryTitles = [...new Set(wikiTitles)];
  if (primaryTitles.length < 2) {
    const fallbackQids = collectFallbackDoorQids(dossier, new Set(primaryQids));
    for (const qid of fallbackQids.slice(0, 4)) {
      await collectWikidataFactsForQid(vault, qid, wikidataFacts, wikiTitles, labelCache);
    }
  }

  const candidates: DeepSectionDigest[] = [];
  for (const title of [...new Set(wikiTitles)].slice(0, 6)) {
    await collectWikiSectionsForTitle(vault, title, candidates);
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
    wikidataFacts,
  };
}

async function buildMultilingualPack(dossier: Dossier, vault: Vault) {
  const out = [];
  for (const m of dossier.multilingualPerspectives ?? []) {
    if (m.summary.trim().length < 40) continue;
    let sectionExcerpt: string | undefined;
    const hit = await vault.get("wikipedia", `${m.lang}:${m.nativeTitle}`);
    if (hit.status === "hit") {
      const sec = parseWikipediaBundle(hit.bytes, m.lang).sections[0];
      const para = sec?.paragraphs[0]?.slice(0, 520).trim();
      if (para && para.length >= 40) sectionExcerpt = `${sec?.heading}: ${para}`;
    }
    out.push({
      lang: m.lang,
      langLabel: m.langLabel,
      nativeTitle: m.nativeTitle,
      summary: m.summary.slice(0, 420),
      ...(sectionExcerpt ? { sectionExcerpt } : {}),
      citationId: m.citationId,
    });
  }
  return out;
}

async function buildEvidencePack(dossier: Dossier, vault: Vault) {
  const { deepWikiSections, extraWikiSections, wikidataFacts } = await collectDeepContext(
    vault,
    dossier,
  );
  const multilingual = await buildMultilingualPack(dossier, vault);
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
    entities: dossier.entities.map((e) => ({
      id: e.id,
      kind: e.kind,
      facet: e.facet,
      name: e.name,
      subtitle: e.subtitle,
      shortBlurb: e.shortBlurb,
      longBlurb: e.longBlurb,
      citations: e.citations,
    })),
    museumWorks,
    voices: dossier.voices.map((v) => ({
      author: v.author,
      dateline: v.dateline,
      title: v.title,
      excerptPreview: v.excerpt.slice(0, 950),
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
    })),
    multilingual,
    deepWikiSections,
    extraWikiSections,
    wikidataFacts,
    peekDoorNames: collectPriorityDoorNames(dossier),
  };

  const evidenceSha256 = createHash("sha256")
    .update(JSON.stringify({ promptVersion: PROMPT_VERSION, pack }))
    .digest("hex");
  return { pack, evidenceSha256 };
}

type EvidencePack = Awaited<ReturnType<typeof buildEvidencePack>>["pack"];

function buildAllowedSets(dossier: Dossier) {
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

function collectUniqueSources(overlay: SynthesisOverlay): number {
  const ids = new Set<string>(overlay.historianIntro.citations);
  addAllCitations(ids, overlay.connectionInsights);
  addAllCitations(ids, overlay.entityBlurbs);
  addAllCitations(ids, overlay.facetBriefings ?? []);
  addAllCitations(ids, overlay.causalChain ?? []);
  addAllCitations(ids, overlay.deepInsights ?? []);
  addAllCitations(ids, overlay.mythVsEvidence ?? []);
  return ids.size;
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

function applyOverlayToDossier(dossier: Dossier, overlay: SynthesisOverlay): void {
  dossier.historianIntro = {
    headline: overlay.historianIntro.headline,
    paragraphs: [...overlay.historianIntro.paragraphs],
    watchFor: [...overlay.historianIntro.watchFor],
    citations: [...overlay.historianIntro.citations],
  };
  if (overlay.historiographicalNote !== undefined) {
    dossier.historiographicalNote = overlay.historiographicalNote;
  }
  if (overlay.archivalSilences !== undefined) {
    dossier.archivalSilences = overlay.archivalSilences;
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

function selectTargetDossiers(dossiers: readonly Dossier[], slugs?: readonly string[]): Dossier[] {
  if (!slugs || slugs.length === 0) return [...dossiers];
  const bySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const selected: Dossier[] = [];
  const seen = new Set<string>();
  for (const raw of slugs) {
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

function buildUserPrompt(pack: EvidencePack): string {
  const { extraWikiSections: _reserve, ...corePack } = pack;
  return [
    `Synthesize the comparative interdisciplinary dossier "${pack.slug}" (${pack.title}, ${pack.eraLabel}).`,
    "Ground every claim in the evidence pack below:",
    JSON.stringify(corePack),
  ].join("\n\n");
}

const TOUR_GUIDE_OPENER_RE =
  /^(?:Stand|Walk|Climb|Step|Fly|Ride|Sit|Enter|Imagine|Picture)\s+(?:at|in|on|into|onto|down|up|over|through|across|beside|the|a|an|yourself)\b/i;

function buildRefinementEvidenceBase(pack: EvidencePack) {
  return {
    slug: pack.slug,
    title: pack.title,
    eraLabel: pack.eraLabel,
    allowedSources: pack.allowedSources,
    populatedFacets: pack.populatedFacets,
    peekDoorNames: pack.peekDoorNames,
    connections: pack.connections.map((c) => ({
      id: c.id,
      label: c.label,
      from: c.from,
      to: c.to,
    })),
    museumWorks: pack.museumWorks,
    multilingual: pack.multilingual,
    voices: pack.voices,
  };
}

function buildDeepenPrompt(pack: EvidencePack, draft: SynthesisOverlay): string {
  const draftContent = stripOverlayMeta(draft);
  const deepEvidence = {
    ...buildRefinementEvidenceBase(pack),
    extraWikiSections: pack.extraWikiSections,
    ...(pack.extraWikiSections.length === 0
      ? { deepWikiSections: pack.deepWikiSections.slice(0, 6) }
      : {}),
    archivalTable: pack.archivalTable,
  };
  return [
    `Deepen the draft dossier "${pack.slug}" wherever real evidence in extraWikiSections, voices, and museumWorks permits—without fluff, invention, or cross-section repetition. Keep all arcId values strictly from connections[].id.`,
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

function buildRepairPrompt(
  contextPrompt: string,
  previousResponse: unknown,
  errors: readonly string[],
): string {
  return [
    contextPrompt,
    "Your previous JSON output failed validation with these exact errors:",
    errors.map((err) => `- ${err}`).join("\n"),
    `Allowed InsightDiscipline enum values (use ONLY these exact strings): ${INSIGHT_DISCIPLINES.join(", ")}`,
    `Previous JSON output:\n${JSON.stringify(previousResponse).slice(0, 16000)}`,
    "Return strictly ONE corrected JSON object fixing every error above.",
  ].join("\n\n");
}

function checkIntroProseGates(overlay: SynthesisOverlay, dossier: Dossier, errors: string[]): void {
  const artifactTitles = dossier.entities
    .filter((e) => e.kind === "artifact" && e.name.length > 18)
    .map((e) => e.name);
  const introText = overlay.historianIntro.paragraphs.join("\n");
  const whatIsNowHits = introText.match(/\bwhat is now\b/gi)?.length ?? 0;
  if (whatIsNowHits >= 2) {
    errors.push(
      `historianIntro: repeated geographic crutch "what is now" (${whatIsNowHits}x) — use it at most once and name regions naturally.`,
    );
  }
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

function checkDossierSpecificOverlay(overlay: SynthesisOverlay, dossier: Dossier): string[] {
  const errors = checkDossierV5Prose(overlay);
  checkIntroProseGates(overlay, dossier, errors);
  const allowedLangs = new Set(
    (dossier.multilingualPerspectives ?? [])
      .filter((m) => m.summary.trim().length >= 40)
      .map((m) => m.lang),
  );
  for (const c of overlay.multilingualContrasts ?? []) {
    if (!allowedLangs.has(c.lang)) {
      errors.push(
        `Unknown multilingualContrast lang "${c.lang}" (allowed: ${[...allowedLangs].join(", ") || "none"})`,
      );
    }
  }
  return errors;
}

function validateParsedOverlay(
  parsed: unknown,
  dossier: Dossier,
  modelSpec: string,
  evidenceSha256: string,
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
    promptVersion: PROMPT_VERSION,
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
  const extraErrors = checkDossierSpecificOverlay(parsedSchema.data, dossier);
  const allErrors = [...(semanticVerdict.ok ? [] : semanticVerdict.errors), ...extraErrors];
  return allErrors.length > 0
    ? { ok: false, errors: allErrors }
    : { ok: true, overlay: parsedSchema.data };
}

async function runValidatedPass(opts: {
  dossier: Dossier;
  evidenceSha256: string;
  modelSpec: string;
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
  let userPrompt = opts.initialPrompt;
  let lastErrors: string[] = [];
  let callUsd = 0;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const completion = await completeJsonObject({
      modelSpec: opts.modelSpec,
      systemPrompt: opts.systemPrompt,
      userPrompt,
      maxTokens: SYNTH_MAX_TOKENS,
      reasoningEffort: opts.reasoningEffort ?? "low",
      timeoutMs: opts.timeoutMs ?? SYNTH_TIMEOUT_MS,
      ...(opts.retries !== undefined ? { retries: opts.retries } : {}),
    });
    callUsd += recordUsage(opts.state, completion.usage, completion.modelSpec);
    const label = opts.modelLabel ?? completion.modelSpec;
    const verdict = validateParsedOverlay(
      completion.parsed,
      opts.dossier,
      label,
      opts.evidenceSha256,
    );
    if (verdict.ok) {
      logCallCost(opts.dossier.slug, completion.usage, callUsd, attempt > 0);
      return { ok: true, overlay: verdict.overlay, callUsd, repaired: attempt > 0 };
    }
    lastErrors = verdict.errors;
    if (attempt === 0) {
      userPrompt = buildRepairPrompt(opts.initialPrompt, completion.parsed, verdict.errors);
    }
  }
  return { ok: false, error: lastErrors.join("; ") };
}

interface PendingSynthesis {
  dossier: Dossier;
  pack: EvidencePack;
  evidenceSha256: string;
}

async function runOptionalRefinementPass(opts: {
  tag: string;
  item: PendingSynthesis;
  current: SynthesisOverlay;
  modelSpec: string;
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
      modelSpec: opts.modelSpec,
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
  modelSpec: string,
  state: TelemetryState,
  reasoningEffort?: "low" | "medium" | "high" | "max",
  critiqueModelSpec?: string,
): Promise<SynthesisOverlay> {
  const pass1 = await runValidatedPass({
    dossier: item.dossier,
    evidenceSha256: item.evidenceSha256,
    modelSpec,
    systemPrompt: SYSTEM_PROMPT,
    initialPrompt: buildUserPrompt(item.pack),
    reasoningEffort,
    state,
  });
  if (!pass1.ok) throw new Error(pass1.error);

  let finalOverlay = pass1.overlay;
  const hasDeepWiki =
    item.pack.extraWikiSections.length > 0 ||
    item.pack.deepWikiSections.length >= 6 ||
    item.pack.voices.length > 0;

  if (critiqueModelSpec && hasDeepWiki) {
    finalOverlay = await runOptionalRefinementPass({
      tag: "deepen",
      item,
      current: finalOverlay,
      modelSpec: critiqueModelSpec,
      systemPrompt: DEEPEN_PROMPT,
      initialPrompt: buildDeepenPrompt(item.pack, finalOverlay),
      modelLabel: `${modelSpec}+deepen(${critiqueModelSpec})`,
      reasoningEffort,
      state,
    });
  }

  if (critiqueModelSpec) {
    finalOverlay = await runOptionalRefinementPass({
      tag: "copyedit",
      item,
      current: finalOverlay,
      modelSpec: critiqueModelSpec,
      systemPrompt: CRITIQUE_PROMPT,
      initialPrompt: buildCritiquePrompt(item.pack, finalOverlay),
      modelLabel: `${modelSpec}+${critiqueModelSpec}`,
      reasoningEffort,
      state,
    });
  }

  await vault.putSynthesis(finalOverlay);
  return finalOverlay;
}

async function collectPendingSyntheses(
  vault: Vault,
  targets: readonly Dossier[],
  force?: boolean,
): Promise<{ pending: PendingSynthesis[]; skippedSlugs: string[] }> {
  const pending: PendingSynthesis[] = [];
  const skippedSlugs: string[] = [];
  for (const dossier of targets) {
    const { pack, evidenceSha256 } = await buildEvidencePack(dossier, vault);
    const existing = await vault.getSynthesis(dossier.slug);
    const cacheHit =
      !force &&
      existing?.evidenceSha256 === evidenceSha256 &&
      existing.promptVersion === PROMPT_VERSION;
    if (cacheHit) skippedSlugs.push(dossier.slug);
    else pending.push({ dossier, pack, evidenceSha256 });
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
  critiqueModelSpec?: string | undefined;
  noCritique?: boolean | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  maxUsd?: number | undefined;
  slugs?: readonly string[] | undefined;
  concurrency?: number | undefined;
  force?: boolean | undefined;
  dryRun?: boolean | undefined;
}

/**
 * Synthesize missing or stale dossier briefings via multi-pass LLMs and pin valid overlays in Vault.
 */
export async function synthesizeDossiers(
  vault: Vault,
  dossiers: readonly Dossier[],
  opts?: SynthesizeDossiersOptions,
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const resolved = parseProviderModel(opts?.modelSpec ?? DEFAULT_SYNTHESIS_MODEL);
  const modelSpec = `${resolved.route}/${resolved.model}`;
  const critiqueSpec = resolveCritiqueModel(opts);
  const targets = selectTargetDossiers(dossiers, opts?.slugs);
  const { pending, skippedSlugs } = await collectPendingSyntheses(vault, targets, opts?.force);

  if (opts?.dryRun) {
    const pendingSlugs = pending.map((p) => p.dossier.slug);
    console.log(
      `[dry-run] model=${modelSpec}${critiqueSpec ? `+${critiqueSpec}` : ""} prompt=${PROMPT_VERSION} synthesize=${pendingSlugs.length} (${pendingSlugs.join(", ") || "none"}) skipped=${skippedSlugs.length}`,
    );
    return { synthesized: 0, skipped: skippedSlugs.length, failed: [] };
  }
  if (pending.length === 0) return { synthesized: 0, skipped: skippedSlugs.length, failed: [] };

  const rawConcurrency = opts?.concurrency ?? 4;
  const concurrency = Number.isFinite(rawConcurrency)
    ? Math.max(1, Math.min(8, Math.trunc(rawConcurrency)))
    : 4;
  const maxUsd = opts?.maxUsd ?? 2.0;
  const state = createTelemetryState();
  const skipWarmup = resolved.route === "opencode-go";
  console.log(
    `Dossier synthesis [${PROMPT_VERSION}] -> ${modelSpec}${critiqueSpec ? `+${critiqueSpec}` : ""}: running ${pending.length} (skipped=${skippedSlugs.length}), ${skipWarmup ? `concurrency=${concurrency}` : `warmup #1 solo then concurrency=${concurrency}`}, budget cap=$${maxUsd.toFixed(2)}`,
  );

  await runBoundedConcurrency(
    pending,
    concurrency,
    maxUsd,
    state,
    async (item) => {
      const overlay = await synthesizeSingleDossier(
        vault,
        item,
        modelSpec,
        state,
        opts?.reasoningEffort,
        critiqueSpec,
      );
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
