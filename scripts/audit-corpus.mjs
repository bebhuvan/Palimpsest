import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const API_DIR = join(ROOT, "data/api/v1");
const STRICT = process.argv.includes("--strict");

const WORLD_REGIONS = [
  "south-asia",
  "east-asia",
  "southeast-asia-oceania",
  "west-asia-north-africa",
  "africa",
  "central-asia-steppe",
  "europe",
  "americas",
];

const DOSSIER_FACETS = [
  "rulers",
  "daily-life",
  "exchange",
  "beliefs",
  "conflict",
  "earth",
  "craft",
  "voices",
];

const THIRD_PERSON_VOICE_RE = /^In (?:his|her|their|Major)\b/i;
const TRANSLATOR_INTRO_RE = /was not at .* is certain/i;
const VALID_VOICE_END_RE = /[.!?"”'\]]$/;
const BROKEN_IPA_LEAD_RE = /^(?:[a-z\u0250-\u02af][^[\]\n]{0,60}\]|[\])])/u;
const BROKEN_CIRCA_END_RE = /(?:^|[\s([])(?:around\s+c\.|ca\.|c\.)\s*$/;
const CITATION_TAG_RE = /\[(?:cita requerida|citation needed)\]/i;
const WIKIQUOTE_BOX_RE = /\(more on wikiquote\)/i;
const AI_SLOP_RE =
  /\b(?:rich\s+tapestry|testament\s+to|beacon\s+of|vibrant\s+hub|pivotal\s+role|indelible\s+mark|complex\s+interplay|delve\s+into|stands\s+as\s+a|golden\s+age\s+of\s+art\s+and|shaping\s+the\s+course\s+of\s+history|it\s+is\s+worth\s+noting)\b|\bnot\s+(?:merely|just)\b[^.!?\n]{2,90}(?:[;,]\s*(?:it|they|this|that|nor)|(?:\s+but\b))/i;
const ATLAS_OF_WHEN_RE = /\bAtlas\s+of\s+When\b/i;
const YEAR_ZERO_TEXT_RE = /\b(?:0\s*(?:BCE|BC|CE|AD)|year\s+0)\b/i;
const CONTAINER_ATLAS_CANDIDATE_RE = /\b(?:the|this)\s+atlas\b/gi;
const CONTAINER_ATLAS_FORCE_RE =
  /^\s+(?:of\s+When|entry|entries|records?|lifespan|maps|footprint|timeline|window|theme|links|ties|slice)\b/i;
const ATLAS_MOUNTAINS_AFTER_RE = /^\s+(?:mountains?|ranges?|foothills|preacher|and\s+Rif)\b/i;
const ATLAS_MOUNTAINS_CTX_RE =
  /\b(?:Berber|Masmuda|Almohad|Almoravid|Marrakech|Marinid|Mauretania|Maghreb|Tlemcen|Saadi|Rif|mountain)\b/i;
const LENS_META_LEAK_RE =
  /\b(?:evidence\s+packet|source\s+packet|source\s+dossier|the\s+dossier|this\s+dossier|(?:the|this)\s+packet|nearby\s+archive|the\s+archive\s+records|provides\s+physical\s+evidence|supports\s+the\s+account\s+of|(?:the\s+)?palimpsest\s+records|(?:the|any|a|other|these|those)\s+listed\s+(?:[\w'-]+\s+){0,3}(?:contemporar(?:y|ies)|polit(?:y|ies)|powers?|states?|peers?)|listed\s+(?:contemporar(?:y|ies)|contemporaneous\s+polities|overlapping\s+polities)|(?:the|any|a|other|these|those)\s+eligible\s+(?:[\w'-]+\s+){0,2}(?:targets?|contemporar(?:y|ies)|polit(?:y|ies)|powers?|states?|peers?)|eligible\s+(?:targets?|contemporar(?:y|ies)|polit(?:y|ies)|peers?)|(?:the|any|other|these|those)\s+named\s+(?:contemporary\s+)?(?:polit(?:y|ies)|contemporar(?:y|ies)|peers?)|named\s+contemporar(?:y|ies)|(?:none|neither|any)\s+of\s+the\s+named\s+(?:[\w'-]+\s+){0,4}(?:polit(?:y|ies)|powers?|states?|contemporar(?:y|ies)|peers?)|(?:contemporary|neighbouring|neighboring)\s+(?:polit(?:y|ies)|powers?|states?)\s+named\s+here|(?:not|neither)\s+among\s+(?:these|those|the)\s+(?:peers|named\s+contemporar(?:y|ies)|listed\s+contemporar(?:y|ies)|polit(?:y|ies)|states?|targets?|candidates?)|among\s+(?:these|those)\s+peers|(?:absent\s+from|missing\s+from|excluded\s+from|outside)\s+(?:the\s+)?(?:roster|eligible\s+targets?|candidate\s+list|this\s+list|that\s+set|this\s+set)|(?:contemporary\s+)?(?:states?|polit(?:y|ies)|powers?|peers?)\s+under\s+consideration|(?:the|this)\s+excerpt(?:\s+and\s+conflict\s+notes)?|conflict\s+notes|successor\s+states\s+in\s+view|candidate\s+(?:list|polit(?:y|ies)|targets?|set|peers?)|none\s+of\s+(?:them|these)\s+candidates|(?:the|in|from|and|'s)\s+supplied\s+(?:[\w'-]+\s+){0,2}(?:evidence|notes|records?|summary|sources?|account|narrative|text|data|excerpt)|(?:^|[.!?]\s+)supplied\s+(?:historical\s+)?(?:evidence|notes|records?|summary|sources?|account|narrative|text|data|excerpt)|(?:the|this)\s+provided\s+(?:historical\s+)?(?:evidence|notes|records?|account|summary|sources?|text|excerpt)|(?:^|[.!?]\s+)provided\s+(?:historical\s+)?(?:evidence|notes|records?|account|summary|sources?|text|excerpt)|(?:the\s+)?allowed\s+sources|surviving\s+notes|(?:the|these)\s+notes\s+(?:give|identify|record|specify|provide|offer|contain|omit|mention|describe|detail|document|narrate|attest|show|do\s+not\b)|(?:appears?|described?|mentioned?|recorded?)\s+in\s+(?:the|these)\s+notes(?!\s+of\b)|(?:the\s+)?material\s+at\s+hand|(?:absent\s+from|named\s+in)\s+this\s+list|polity\s+on\s+the\s+list)\b/i;
const NO_LINKS_REASON_LEAK_RE =
  /\b(?:(?:attested|documented|recorded|described|covered|named)\s+here|(?:record|records|accounts?|notices?|history|interactions?|evidence)\s+here|here\s+(?:cover|describe|treat|give|chart|detail|chronicle|focus|center)|in\s+these\s+(?:pages|accounts?)|(?:these|those)\s+(?:(?:contemporary|other|nearby|overlapping|available|candidate|listed|named|eligible)\s+){0,2}(?:peers|contemporaries|polities|states)|(?:with|among|against|to|from)\s+the\s+(?:other\s+)?contemporary\s+(?:polities|peers|states)|the\s+available\s+article|(?:the|any|other|these|those)\s+named\s+(?:[\w'-]+\s+){0,4}(?:contemporar(?:y|ies)|polit(?:y|ies)|powers?|states?|peers?)|any\s+(?:of\s+the\s+)?documented\s+polit(?:y|ies)|the\s+documented\s+polities|any\s+of\s+the\s+contemporary\s+polities|chronicles\s+chronicle)\b/i;
const MAX_GRAPH_LINK_SPAN_GAP = 20;
const MONTH_PREFIX_RE =
  /\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi;
const AI_META_RE =
  /\b(?:as an ai|as a language model|i am an ai|wikipedia (?:states|says|notes|articles?)|according to the provided (?:json|evidence|prompt|context)|encyclopedic\s+excerpt)\b/i;
const TOUR_GUIDE_OPENER_RE =
  /^(?:Stand|Walk|Climb|Step|Fly|Ride|Sit|Enter|Imagine|Picture)\s+(?:at|in|on|into|onto|down|up|over|through|across|beside|the|a|an|yourself)\b/i;
const WORD_CHAR_RE = /[\p{L}\p{N}]/u;
const INDEX_HTML_MAX_BYTES = 275 * 1024;
// Raised from 140 KB on 2026-12-24: the page links every dossier and trail in its HTML, for search
// engines and readers without scripts (about 53 KB of links, 25 KB compressed).
const EXPLORE_MAX_BYTES = 170 * 1024;
const PALIMPSEST_INDEX_MAX_BYTES = 140 * 1024;
const BEACONS_INDEX_MAX_BYTES = 250 * 1024;
const TRAILS_INDEX_MAX_BYTES = 250 * 1024;
// Raised from 360 KB on 2026-12-06: Paper Lanterns grew from 88 to 110 volumes (file ~375 KB).
const ARCHIVES_MAX_BYTES = 400 * 1024;
const ARCHIVE_SHARD_MAX_BYTES = 260 * 1024;
const DOSSIER_MAX_BYTES = 65 * 1024;
const POLITY_BRIEF_MAX_BYTES = 56 * 1024;
const NOTE_SHARD_MAX_BYTES = 260 * 1024;
const CATALOG_DOTS_MAX_BYTES = 260 * 1024;
const INSIGHT_SHARD_MAX_BYTES = 260 * 1024;
const CULTURE_DENSITY_MAX_BYTES = 20 * 1024;
const CULTURE_SHARD_MAX_BYTES = 250 * 1024;
const CULTURE_HTML_MAX_BYTES = 250 * 1024;
const BANNED_TIER_D_AUDIT_RE =
  /\b(?:history of british india|history of england from the accession of james|early history of india|oxford history of india|castes and tribes of|tribes and castes of|peoples of india|native races of|savage life|mutiny of the bengal army|sepoy mutiny|indian mutiny|history of the sepoy war|james mill|thomas babington macaulay|vincent a\.?\s*smith|herbert hope risley|edgar thurston|william crooke)\b/i;
const MUSEUM_GAP_MAX_YEARS = 150;
const GLUED_NON_LATIN_RE =
  /[A-Za-z][\u4e00-\u9fff\u0600-\u06ff]|[\u4e00-\u9fff\u0600-\u06ff][A-Za-z]/;
const WOMEN_ENTITY_RE =
  /\b(?:she |her |queen |empress |princess |woman |female |poetess |abbess |sultana |begum |rani |lady |consort )\b/i;
const WOMEN_VOICE_RE =
  /(?<![\p{L}\p{N}_])(?:sappho|ban zhao|anna komnene|hildegard|christine de pizan|montagu|gouges|wheatley|ramabai|rokeya|sakhawat|lili|merian|shelley|lovelace|toru dutt|wollstonecraft|sugimoto|nightingale|sarojini naidu|sojourner truth|harriet jacobs|tu youyou|mwana kupona|akiko yosano|nana asma|murasaki|izumi shikibu|anandabai|rauschenbusch|scidmore|kartini|marie curie|skłodowska-curie|margaret cavendish|jacqueline pascal|mary somerville|rosa luxemburg|eleanor roosevelt|sévigné|abigail adams|maria edgeworth|herzogenberg|nellie bly|zenobia|begum|queen|empress|lady)(?![\p{L}\p{N}_])/iu;

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function loadJsonDir(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => readJson(join(dir, file)));
}

function checkTextHygiene(text, location, defects) {
  if (typeof text !== "string") return;
  const trimmed = text.trim();
  if (trimmed.length === 0) return;
  if (trimmed.includes("ⓘ")) defects.push(`[hygiene] ⓘ symbol in ${location}`);
  if (BROKEN_IPA_LEAD_RE.test(trimmed)) {
    defects.push(
      `[hygiene] broken leading IPA/bracket fragment in ${location}: "${trimmed.slice(0, 48)}"`,
    );
  }
  if (WIKIQUOTE_BOX_RE.test(trimmed)) {
    defects.push(`[hygiene] "(more on Wikiquote)" leak in ${location}`);
  }
  if (CITATION_TAG_RE.test(trimmed)) {
    defects.push(`[hygiene] Wikipedia citation tag leak in ${location}`);
  }
  if (BROKEN_CIRCA_END_RE.test(trimmed)) {
    defects.push(`[hygiene] broken circa split in ${location}: "${trimmed.slice(-40)}"`);
  }
}

function checkEnglishSynthesisProse(text, location, defects) {
  checkTextHygiene(text, location, defects);
  if (typeof text !== "string") return;
  const glued = GLUED_NON_LATIN_RE.exec(text);
  if (glued) {
    defects.push(`[hygiene] glued non-Latin text "${glued[0]}" in ${location}`);
  }
  const leak = LENS_META_LEAK_RE.exec(text) ?? AI_META_RE.exec(text);
  if (leak) {
    defects.push(`[hygiene] meta-prompt leak "${leak[0]}" in ${location}`);
  }
}

function findContainerAtlasLeak(text) {
  for (const match of text.matchAll(CONTAINER_ATLAS_CANDIDATE_RE)) {
    const idx = match.index ?? 0;
    const after = text.slice(idx + match[0].length, idx + match[0].length + 40);
    if (CONTAINER_ATLAS_FORCE_RE.test(after)) return match[0];
    const ctx = text.slice(
      Math.max(0, idx - 120),
      Math.min(text.length, idx + match[0].length + 120),
    );
    if (/\banatomical\b/i.test(ctx)) continue;
    if (ATLAS_MOUNTAINS_AFTER_RE.test(after)) continue;
    if (!/^this\b/i.test(match[0]) && ATLAS_MOUNTAINS_CTX_RE.test(ctx)) continue;
    return match[0];
  }
  return null;
}

function checkSynthesizedCorpusProse(text, location, defects) {
  checkEnglishSynthesisProse(text, location, defects);
  if (typeof text !== "string") return;
  const cliche = AI_SLOP_RE.exec(text);
  if (cliche) defects.push(`[prose] banned cliché "${cliche[0]}" in ${location}`);
  const atlasLeak = ATLAS_OF_WHEN_RE.exec(text)?.[0] ?? findContainerAtlasLeak(text);
  if (atlasLeak) {
    defects.push(`[hygiene] container self-reference "${atlasLeak}" in ${location}`);
  }
  const yearZero = YEAR_ZERO_TEXT_RE.exec(text);
  if (yearZero) {
    defects.push(`[temporal] invalid year-zero phrasing "${yearZero[0]}" in ${location}`);
  }
}

function checkMultilingualList(items, owner, defects, stats, trackContrast = false) {
  for (const item of items ?? []) {
    if (trackContrast) {
      stats.multilingualTotal += 1;
      if (typeof item.englishContrast === "string" && item.englishContrast.trim().length >= 16) {
        stats.multilingualWithContrast += 1;
      }
    }
    const loc = `${owner}.multilingual[${item.lang}]`;
    checkTextHygiene(item.summary, loc, defects);
    checkSynthesizedCorpusProse(item.englishContrast, `${loc}.englishContrast`, defects);
    if (typeof item.summary !== "string" || item.summary.trim().length < 40) {
      defects.push(
        `[multilingual] stub summary (<40 chars) in ${loc}: "${String(item.summary ?? "").trim()}"`,
      );
    }
  }
}

function checkVoices(dossier, defects, stats) {
  if (dossier.voices.length > 0) stats.dossiersWithVoices += 1;
  stats.totalVoices += dossier.voices.length;
  for (const voice of dossier.voices) {
    if (WOMEN_VOICE_RE.test(voice.author)) {
      stats.womenVoices += 1;
    }
    const loc = `dossier:${dossier.slug}.voice[${voice.id}]`;
    const excerpt = String(voice.excerpt ?? "").trim();
    checkTextHygiene(excerpt, loc, defects);
    checkTextHygiene(voice.editorialContext, `${loc}.editorialContext`, defects);
    if (THIRD_PERSON_VOICE_RE.test(excerpt) || TRANSLATOR_INTRO_RE.test(excerpt)) {
      defects.push(`[voice] paraphrase/translator intro in ${loc}: "${excerpt.slice(0, 64)}"`);
    }
    if (!VALID_VOICE_END_RE.test(excerpt)) {
      defects.push(`[voice] mid-clause ending in ${loc}: "...${excerpt.slice(-40)}"`);
    }
  }
}

function hasBoundaryMatch(text, term) {
  if (term.length < 4) return false;
  let pos = 0;
  while (pos < text.length) {
    const idx = text.indexOf(term, pos);
    if (idx < 0) return false;
    const before = text[idx - 1];
    const after = text[idx + term.length];
    const leftOk = before === undefined || !WORD_CHAR_RE.test(before);
    const rightOk = after === undefined || !WORD_CHAR_RE.test(after);
    if (leftOk && rightOk) return true;
    pos = idx + 1;
  }
  return false;
}

function hasPeekDoorHitInIntro(dossier) {
  const doors = dossier.peekDoors ?? [];
  if (doors.length === 0) return false;
  const corpus = [
    dossier.historianIntro.headline,
    ...dossier.historianIntro.paragraphs,
    ...dossier.historianIntro.watchFor,
  ].join("\n");
  for (const door of doors) {
    const terms = [door.name, ...(door.aliases ?? [])];
    if (terms.some((term) => hasBoundaryMatch(corpus, term))) return true;
  }
  return false;
}

function checkDossierInsightFields(dossier, prefix, defects, stats) {
  if (Array.isArray(dossier.causalChain) && dossier.causalChain.length > 0) {
    stats.dossiersWithCausalChain += 1;
    for (const step of dossier.causalChain) {
      checkSynthesizedCorpusProse(step.title, `${prefix}.causalChain[${step.step}].title`, defects);
      checkSynthesizedCorpusProse(
        step.detail,
        `${prefix}.causalChain[${step.step}].detail`,
        defects,
      );
    }
  }
  if (Array.isArray(dossier.deepInsights) && dossier.deepInsights.length > 0) {
    stats.dossiersWithDeepInsights += 1;
    for (const item of dossier.deepInsights) {
      stats.insightDisciplines[item.discipline] =
        (stats.insightDisciplines[item.discipline] ?? 0) + 1;
      checkSynthesizedCorpusProse(
        item.headline,
        `${prefix}.deepInsights[${item.discipline}].headline`,
        defects,
      );
      checkSynthesizedCorpusProse(
        item.mechanism,
        `${prefix}.deepInsights[${item.discipline}].mechanism`,
        defects,
      );
      checkSynthesizedCorpusProse(
        item.insight,
        `${prefix}.deepInsights[${item.discipline}].insight`,
        defects,
      );
    }
  }
  if (Array.isArray(dossier.mythVsEvidence) && dossier.mythVsEvidence.length > 0) {
    stats.dossiersWithMythCheck += 1;
    for (const [i, item] of dossier.mythVsEvidence.entries()) {
      checkSynthesizedCorpusProse(item.myth, `${prefix}.mythVsEvidence[${i}].myth`, defects);
      checkSynthesizedCorpusProse(
        item.evidence,
        `${prefix}.mythVsEvidence[${i}].evidence`,
        defects,
      );
    }
  }
  if (typeof dossier.archivalSilences === "string") {
    stats.dossiersWithSilences += 1;
    checkSynthesizedCorpusProse(dossier.archivalSilences, `${prefix}.archivalSilences`, defects);
  }
}

function checkDossierIntroProse(dossier, prefix, defects) {
  const paragraphs = dossier.historianIntro.paragraphs;
  const whatIsNowHits = paragraphs.join("\n").match(/\bwhat is now\b/gi)?.length ?? 0;
  if (whatIsNowHits >= 2) {
    defects.push(`[prose] repeated "what is now" (${whatIsNowHits}x) in ${prefix}.historianIntro`);
  }
  const artifactTitles = dossier.entities
    .filter((e) => e.kind === "artifact" && e.name.length > 18)
    .map((e) => e.name);
  for (const [i, p] of paragraphs.entries()) {
    const opener = TOUR_GUIDE_OPENER_RE.exec(p.trim());
    if (opener) {
      defects.push(
        `[prose] tour-guide opener "${opener[0]}" in ${prefix}.historianIntro.paragraphs[${i}]`,
      );
    }
    for (const title of artifactTitles) {
      if (p.includes(title)) {
        defects.push(
          `[prose] verbatim artifact catalog title "${title}" in ${prefix}.historianIntro.paragraphs[${i}]`,
        );
      }
    }
  }
}

function checkDossierTextFields(dossier, defects, stats) {
  const prefix = `dossier:${dossier.slug}`;
  checkDossierIntroProse(dossier, prefix, defects);
  checkSynthesizedCorpusProse(
    dossier.historianIntro.headline,
    `${prefix}.historianIntro.headline`,
    defects,
  );
  for (const [i, p] of dossier.historianIntro.paragraphs.entries()) {
    checkSynthesizedCorpusProse(p, `${prefix}.historianIntro.paragraphs[${i}]`, defects);
  }
  for (const [i, w] of dossier.historianIntro.watchFor.entries()) {
    checkSynthesizedCorpusProse(w, `${prefix}.historianIntro.watchFor[${i}]`, defects);
  }
  checkSynthesizedCorpusProse(
    dossier.historiographicalNote,
    `${prefix}.historiographicalNote`,
    defects,
  );
  for (const [facet, briefing] of Object.entries(dossier.facetBriefings ?? {})) {
    if (!briefing) continue;
    checkSynthesizedCorpusProse(
      briefing.headline,
      `${prefix}.facetBriefings.${facet}.headline`,
      defects,
    );
    checkSynthesizedCorpusProse(
      briefing.summary,
      `${prefix}.facetBriefings.${facet}.summary`,
      defects,
    );
  }
  checkDossierInsightFields(dossier, prefix, defects, stats);
  for (const arc of dossier.connections) {
    stats.totalArcs += 1;
    if (arc.dossierSlug) stats.liveArcDoors += 1;
    checkTextHygiene(arc.summary, `${prefix}.connection[${arc.id}]`, defects);
  }
  for (const node of dossier.dynastyTree) {
    checkTextHygiene(node.blurb, `${prefix}.dynastyTree[${node.id}]`, defects);
  }
  for (const person of dossier.contemporaries) {
    checkTextHygiene(person.blurb, `${prefix}.contemporary[${person.id}]`, defects);
  }
  for (const card of dossier.entities) {
    checkTextHygiene(card.shortBlurb, `${prefix}.entity[${card.id}].shortBlurb`, defects);
    checkTextHygiene(card.longBlurb, `${prefix}.entity[${card.id}].longBlurb`, defects);
  }
  for (const q of dossier.furtherReadingQuotes ?? []) {
    checkTextHygiene(q.quote, `${prefix}.furtherReadingQuotes[${q.id}]`, defects);
  }
}

function checkDossierEntityCards(dossier, entitySlugs, activeFacets, defects, stats) {
  const prefix = `dossier:${dossier.slug}`;
  for (const card of dossier.entities) {
    activeFacets.add(card.facet);
    stats.entityCardsTotal += 1;
    if (!card.entitySlug) continue;
    stats.entityCardsLinked += 1;
    if (!entitySlugs.has(card.entitySlug)) {
      defects.push(
        `[graph] broken entitySlug "${card.entitySlug}" on ${prefix}.entity[${card.id}]`,
      );
    }
  }
}

function checkDossierGraphAndFacets(dossier, dossierSlugs, entitySlugs, defects, stats) {
  const prefix = `dossier:${dossier.slug}`;
  if (dossier.dynastyTree.length === 1) {
    defects.push(`[graph] 1-node dynastyTree stub in ${prefix}`);
  }
  for (const card of dossier.relatedCards) {
    const flavor = card.bridgeKind ?? "direct";
    stats.bridgeKinds[flavor] = (stats.bridgeKinds[flavor] ?? 0) + 1;
    if (!dossierSlugs.has(card.slug)) {
      defects.push(`[graph] broken relatedCard "${card.slug}" in ${prefix}`);
    }
  }
  for (const door of dossier.peekDoors ?? []) {
    if (!entitySlugs.has(door.slug)) {
      defects.push(`[graph] broken peekDoor "${door.slug}" in ${prefix}`);
    }
  }
  if (hasPeekDoorHitInIntro(dossier)) stats.dossiersWithIntroDoor += 1;

  const activeFacets = new Set();
  if (dossier.dynastyTree.length >= 2) activeFacets.add("rulers");
  if (dossier.voices.length > 0) activeFacets.add("voices");
  checkDossierEntityCards(dossier, entitySlugs, activeFacets, defects, stats);
  for (const facet of activeFacets) {
    stats.facets[facet] = (stats.facets[facet] ?? 0) + 1;
  }
}

function checkTemporalGap(yearSpan, artifact) {
  if (artifact.provider === "nomisma" && Array.isArray(artifact.yearSpan)) {
    const [aStart, aEnd] = artifact.yearSpan;
    if (aEnd < yearSpan[0]) return yearSpan[0] - aEnd;
    if (aStart > yearSpan[1]) return aStart - yearSpan[1];
    return 0;
  }
  const focalYear = artifact.focalYear;
  if (focalYear < yearSpan[0]) return yearSpan[0] - focalYear;
  if (focalYear > yearSpan[1]) return focalYear - yearSpan[1];
  return 0;
}

function verifyMuseumPair(dossier, artifact, via, seen, dossiersWithMuseum, defects) {
  const pairKey = `${dossier.slug}::${artifact.id}`;
  if (seen.has(pairKey)) return;
  seen.add(pairKey);
  dossiersWithMuseum.add(dossier.slug);
  const gap = checkTemporalGap(dossier.yearSpan, artifact);
  if (gap > MUSEUM_GAP_MAX_YEARS) {
    defects.push(
      `[temporal] museum "${artifact.title}" (${artifact.id}, ${artifact.focalYear}) is ${gap}y outside ${dossier.slug} (${dossier.yearSpan[0]}..${dossier.yearSpan[1]}) via ${via}`,
    );
  }
}

function checkDossierMuseumCards(dossiersBySlug, artifactsById, seen, dossiersWithMuseum, defects) {
  for (const dossier of dossiersBySlug.values()) {
    for (const card of dossier.entities) {
      if (!card.museumMeta) continue;
      dossiersWithMuseum.add(dossier.slug);
      const id = `${card.museumMeta.provider}-${card.museumMeta.accessionOrId}`;
      const artifact = artifactsById.get(id) ?? artifactsById.get(card.id.replace(/^e-/, ""));
      if (artifact) {
        verifyMuseumPair(
          dossier,
          artifact,
          `dossier.entity[${card.id}]`,
          seen,
          dossiersWithMuseum,
          defects,
        );
      }
    }
  }
}

function checkMuseumCoherence(dossiersBySlug, archives, defects, stats) {
  const artifacts = archives?.museumArtifacts ?? [];
  stats.totalMuseums = artifacts.length;
  const artifactsById = new Map(artifacts.map((a) => [a.id, a]));
  const dossiersWithMuseum = new Set();
  const seen = new Set();

  for (const artifact of artifacts) {
    if (!artifact.dossierSlug) continue;
    const dossier = dossiersBySlug.get(artifact.dossierSlug);
    if (!dossier) {
      defects.push(
        `[graph] museum "${artifact.id}" links missing dossier "${artifact.dossierSlug}"`,
      );
      continue;
    }
    verifyMuseumPair(dossier, artifact, "archives.dossierSlug", seen, dossiersWithMuseum, defects);
  }

  checkDossierMuseumCards(dossiersBySlug, artifactsById, seen, dossiersWithMuseum, defects);
  stats.dossiersWithMuseums = dossiersWithMuseum.size;
}

function countEntityWords(entity) {
  const chunks = [
    entity.shortBlurb,
    ...entity.paragraphs,
    ...(entity.sections ?? []).flatMap((s) => s.paragraphs),
  ];
  return chunks.join(" ").trim().split(/\s+/).filter(Boolean).length;
}

function checkEntitySections(entity, entitySlugs, defects, stats) {
  const sections = entity.sections ?? [];
  if (sections.length === 0) return;
  stats.entitiesWithSections += 1;
  const prefix = `entity:${entity.slug}`;
  for (const [i, section] of sections.entries()) {
    for (const [j, para] of section.paragraphs.entries()) {
      checkTextHygiene(para, `${prefix}.sections[${i}].paragraphs[${j}]`, defects);
    }
    for (const link of section.links ?? []) {
      if (link.targetSlug && !entitySlugs.has(link.targetSlug)) {
        defects.push(`[graph] broken section link "${link.targetSlug}" in ${prefix}`);
      }
    }
  }
}

function checkEntityRelations(entity, entitySlugs, defects, stats) {
  const relations = entity.relations ?? [];
  if (relations.length === 0) return;
  stats.entitiesWithRelations += 1;
  const prefix = `entity:${entity.slug}`;
  for (const group of relations) {
    for (const item of group.items) {
      if (item.slug && !entitySlugs.has(item.slug)) {
        defects.push(`[graph] broken relation slug "${item.slug}" in ${prefix}`);
      }
    }
  }
}

function recordEntityTelemetry(entity, stats) {
  stats.entityWordCounts.push(countEntityWords(entity));
  if (entity.kind === "person") {
    stats.personEntities += 1;
    const sample = `${entity.subtitle} ${entity.paragraphs.slice(0, 2).join(" ")}`;
    if (WOMEN_ENTITY_RE.test(sample)) stats.womenEntities += 1;
  }
  if (entity.primaryQuote) stats.entitiesWithQuote += 1;
  if (Array.isArray(entity.gallery) && entity.gallery.length > 0) stats.entitiesWithGallery += 1;
}

function checkEntityCoreProse(text, location, defects) {
  checkSynthesizedCorpusProse(text, location, defects);
}

function checkEntities(entities, entitySlugs, defects, stats) {
  for (const entity of entities) {
    const prefix = `entity:${entity.slug}`;
    recordEntityTelemetry(entity, stats);
    checkEntityCoreProse(entity.shortBlurb, `${prefix}.shortBlurb`, defects);
    for (const [i, para] of entity.paragraphs.entries()) {
      checkEntityCoreProse(para, `${prefix}.paragraphs[${i}]`, defects);
    }
    if (entity.weirdFact) {
      checkEntityCoreProse(entity.weirdFact, `${prefix}.weirdFact`, defects);
    }
    if (entity.primaryQuote) {
      checkTextHygiene(entity.primaryQuote.text, `${prefix}.primaryQuote`, defects);
    }
    for (const rel of entity.relatedEntities) {
      if (!entitySlugs.has(rel.slug)) {
        defects.push(`[graph] broken relatedEntity "${rel.slug}" in ${prefix}`);
      }
    }
    checkEntitySections(entity, entitySlugs, defects, stats);
    checkEntityRelations(entity, entitySlugs, defects, stats);
    checkMultilingualList(entity.multilingual, prefix, defects, stats);
  }
}

function checkPolityDeepLenses(brief, loc, checkFn, defects, stats) {
  const lenses = brief.deepLenses ?? [];
  if (lenses.length === 0) return;
  stats.polityBriefsWithDeepLenses += 1;
  for (const [i, lens] of lenses.entries()) {
    const lensLoc = `${loc}.deepLenses[${i}]`;
    checkFn(lens.title, `${lensLoc}.title`, defects);
    checkFn(lens.summary, `${lensLoc}.summary`, defects);
    checkFn(lens.detail, `${lensLoc}.detail`, defects);
    const combined = `${lens.title} ${lens.summary} ${lens.detail ?? ""}`;
    const leak = LENS_META_LEAK_RE.exec(combined);
    if (leak) defects.push(`[hygiene] meta-prompt leak "${leak[0]}" in ${lensLoc}`);
  }
}

function checkPolityAlmanac(brief, loc, defects, stats) {
  const almanac = brief.almanac;
  if (!almanac) return;
  stats.polityBriefsWithAlmanac += 1;
  const check = checkSynthesizedCorpusProse;
  for (const [i, p] of (almanac.historyExpansion ?? []).entries()) {
    check(p, `${loc}.almanac.historyExpansion[${i}]`, defects);
  }
  for (const [i, r] of (almanac.rulerProfiles ?? []).entries()) {
    check(r.portrait, `${loc}.almanac.rulerProfiles[${i}].portrait`, defects);
    check(r.humanDetail, `${loc}.almanac.rulerProfiles[${i}].humanDetail`, defects);
  }
  for (const [i, w] of (almanac.warsAndShocks ?? []).entries()) {
    check(w.title, `${loc}.almanac.warsAndShocks[${i}].title`, defects);
    check(w.summary, `${loc}.almanac.warsAndShocks[${i}].summary`, defects);
    check(w.outcome, `${loc}.almanac.warsAndShocks[${i}].outcome`, defects);
  }
  for (const key of ["achievements", "disachievements", "strangeTruths"]) {
    for (const [i, entry] of (almanac[key] ?? []).entries()) {
      check(entry.title, `${loc}.almanac.${key}[${i}].title`, defects);
      check(entry.detail, `${loc}.almanac.${key}[${i}].detail`, defects);
    }
  }
  for (const [i, cut] of (almanac.culturalCuts ?? []).entries()) {
    check(cut.title, `${loc}.almanac.culturalCuts[${i}].title`, defects);
    check(cut.essay, `${loc}.almanac.culturalCuts[${i}].essay`, defects);
    check(cut.signatureDetail, `${loc}.almanac.culturalCuts[${i}].signatureDetail`, defects);
  }
}

const WORD_ORDINAL_CENTURIES = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
  thirteenth: 13,
  fourteenth: 14,
  fifteenth: 15,
  sixteenth: 16,
  seventeenth: 17,
  eighteenth: 18,
  nineteenth: 19,
  twentieth: 20,
  "twenty-first": 21,
};

const CENTURY_ORDINAL_PATTERN =
  "(?:\\d{1,2}(?:st|nd|rd|th)|twenty[\\s-]+first|twentieth|nineteenth|eighteenth|seventeenth|sixteenth|fifteenth|fourteenth|thirteenth|twelfth|eleventh|tenth|ninth|eighth|seventh|sixth|fifth|fourth|third|second|first)";

const CENTURY_RANGE_RE = new RegExp(
  `\\b(${CENTURY_ORDINAL_PATTERN})\\s*(?:c\\.|cent\\.|century)?\\s*(BCE|BC)?\\s*[–-]\\s*(${CENTURY_ORDINAL_PATTERN})\\s*(?:c\\.|cent\\.|century|centuries)\\s*(BCE|BC|CE|AD)?`,
  "i",
);

const CENTURY_SINGLE_RE = new RegExp(
  `(?:(early|mid|middle|late)[\\s-]+)?\\b(${CENTURY_ORDINAL_PATTERN})\\s*(?:c\\.|cent\\.|century)\\s*(BCE|BC|CE|AD)?`,
  "i",
);

function parseCenturyOrdinal(raw) {
  if (!raw) return Number.NaN;
  const digit = /^(\d{1,2})(?:st|nd|rd|th)$/i.exec(String(raw).trim());
  if (digit) return Number(digit[1]);
  const key = String(raw).trim().toLowerCase().replace(/\s+/g, "-");
  return WORD_ORDINAL_CENTURIES[key] ?? Number.NaN;
}

function parseCenturyRange(s) {
  const centRange = s.match(CENTURY_RANGE_RE);
  if (!centRange) return null;
  const c1 = parseCenturyOrdinal(centRange[1]);
  const c2 = parseCenturyOrdinal(centRange[3]);
  if (!Number.isFinite(c1) || !Number.isFinite(c2)) return null;
  const endBce = /^BC/i.test(centRange[4] ?? "");
  const startBce = Boolean(centRange[2]) || endBce;
  const y1 = startBce ? -c1 * 100 : (c1 - 1) * 100 + 1;
  const y2 = endBce ? -(c2 - 1) * 100 - 1 : c2 * 100;
  return [Math.min(y1, y2), Math.max(y1, y2)];
}

function parseCenturySpan(s) {
  const ranged = parseCenturyRange(s);
  if (ranged) return ranged;
  const centSingle = s.match(CENTURY_SINGLE_RE);
  if (!centSingle) return null;
  const qual = (centSingle[1] ?? "").toLowerCase();
  const c = parseCenturyOrdinal(centSingle[2]);
  if (!Number.isFinite(c)) return null;
  const isBce = /^BC/i.test(centSingle[3] ?? "");
  let a = isBce ? -c * 100 : (c - 1) * 100 + 1;
  let b = isBce ? -(c - 1) * 100 - 1 : c * 100;
  if (qual === "early") b = a + 39;
  else if (qual === "late") a = b - 39;
  else if (qual === "mid" || qual === "middle") {
    a += 30;
    b -= 30;
  }
  return [a, b];
}

function expandAbbreviatedYears(s, hasBce, hasCe) {
  return s.replace(/\b(\d{3,4})\s*[–-]\s*(\d{1,2})\b/g, (m, full, abbr) => {
    const candidate = Number(`${full.slice(0, full.length - abbr.length)}${abbr}`);
    const fullNum = Number(full);
    const ok =
      hasBce && !hasCe ? candidate < fullNum && fullNum - candidate < 100 : candidate > fullNum;
    return ok ? `${full}–${candidate}` : m;
  });
}

function parseYearLabelSpan(yearLabel) {
  const s = String(yearLabel ?? "").trim();
  if (!s || /\bmillenni(?:um|a)\b/i.test(s)) return null;
  const cent = parseCenturySpan(s);
  if (cent) return cent;
  const cross = s.match(/(\d{1,4})\s*(?:BCE|BC)\s*[–-]\s*(\d{1,4})\s*(?:CE|AD)/i);
  if (cross) return [-Number(cross[1]), Number(cross[2])];
  const hasBce = /\b(?:BCE|BC)\b/i.test(s);
  const hasCe = /\b(?:CE|AD)\b/i.test(s);
  const cleaned = expandAbbreviatedYears(s, hasBce, hasCe).replace(MONTH_PREFIX_RE, "");
  const nums = [...cleaned.matchAll(/\b(\d{1,4})(s)?\b/g)];
  if (nums.length === 0) return null;
  const vals = nums.flatMap((m) => {
    const n = Number(m[1]);
    return m[2] ? [n, n + 9] : [n];
  });
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  return hasBce && !hasCe ? [-hi, -lo] : [lo, hi];
}

function spanGapYears(span, from, to) {
  if (span[1] < from) return from - span[1];
  if (span[0] > to) return span[0] - to;
  return 0;
}

function checkPolityNoLinksReason(brief, loc, hasGraphLinks, defects, stats) {
  if (hasGraphLinks && brief.noDocumentedLinksReason) {
    defects.push(`[graph] ${loc} sets both graphLinks and noDocumentedLinksReason`);
    return;
  }
  if (hasGraphLinks || !brief.noDocumentedLinksReason) return;
  stats.polityBriefsWithNoLinksReason += 1;
  checkSynthesizedCorpusProse(
    brief.noDocumentedLinksReason,
    `${loc}.noDocumentedLinksReason`,
    defects,
  );
  const reasonLeak = NO_LINKS_REASON_LEAK_RE.exec(brief.noDocumentedLinksReason);
  if (reasonLeak) {
    defects.push(
      `[hygiene] container-deixis leak "${reasonLeak[0]}" in ${loc}.noDocumentedLinksReason`,
    );
  }
}

function checkPolityGraphLinksState(brief, loc, hasGraphLinks, polityBySlug, defects, stats) {
  checkPolityNoLinksReason(brief, loc, hasGraphLinks, defects, stats);
  for (const link of brief.graphLinks ?? []) {
    const target = polityBySlug.get(link.targetSlug);
    if (!target) {
      defects.push(`[graph] ${loc} links missing targetSlug "${link.targetSlug}"`);
      continue;
    }
    const sep = spanGapYears([target.from, target.to], brief.from, brief.to);
    const labelSpan = parseYearLabelSpan(link.yearLabel);
    const focalGap = labelSpan ? spanGapYears(labelSpan, brief.from, brief.to) : 0;
    const targetGap = labelSpan ? spanGapYears(labelSpan, target.from, target.to) : 0;
    if (
      sep > MAX_GRAPH_LINK_SPAN_GAP ||
      focalGap > MAX_GRAPH_LINK_SPAN_GAP ||
      targetGap > MAX_GRAPH_LINK_SPAN_GAP
    ) {
      defects.push(
        `[temporal] ${loc}.graphLinks[${link.targetSlug}] ("${link.yearLabel}") exceeds ${MAX_GRAPH_LINK_SPAN_GAP}y span rule (sep=${sep}y, focalGap=${focalGap}y, targetGap=${targetGap}y)`,
      );
    }
  }
}

function checkPolityBrief(polity, polityBySlug, defects, stats) {
  stats.polityBriefsTotal += 1;
  if (!polity.slug) {
    defects.push(`[polity] missing slug on polity-index entry "${polity.name}"`);
    return;
  }
  const briefPath = join(API_DIR, "polities", `${polity.slug}.json`);
  const bytes = checkByteBudget(
    briefPath,
    POLITY_BRIEF_MAX_BYTES,
    `data/api/v1/polities/${polity.slug}.json`,
    defects,
  );
  if (bytes === null) {
    defects.push(`[polity] missing brief file polities/${polity.slug}.json for "${polity.name}"`);
    return;
  }
  stats.maxPolityBriefBytes = Math.max(stats.maxPolityBriefBytes, bytes);
  const brief = readJson(briefPath);
  if (brief.wikipediaUrl) stats.polityBriefsWiki += 1;
  if (brief.synthesisMeta) stats.polityBriefsSynthesized += 1;
  const hasGraphLinks = Array.isArray(brief.graphLinks) && brief.graphLinks.length > 0;
  if (hasGraphLinks) stats.polityBriefsWithGraphLinks += 1;

  const checkFn = brief.synthesisMeta ? checkSynthesizedCorpusProse : checkTextHygiene;
  const loc = `polity-brief:${brief.slug}`;
  checkPolityGraphLinksState(brief, loc, hasGraphLinks, polityBySlug, defects, stats);
  checkFn(brief.headline, `${loc}.headline`, defects);
  checkFn(brief.closerLook, `${loc}.closerLook`, defects);
  checkFn(brief.connectedWorld, `${loc}.connectedWorld`, defects);
  for (const [i, p] of (brief.overview ?? []).entries()) {
    checkFn(p, `${loc}.overview[${i}]`, defects);
  }
  for (const [i, tp] of (brief.turningPoints ?? []).entries()) {
    checkFn(tp.title, `${loc}.turningPoints[${i}].title`, defects);
    checkFn(tp.detail, `${loc}.turningPoints[${i}].detail`, defects);
  }
  checkPolityDeepLenses(brief, loc, checkFn, defects, stats);
  checkPolityAlmanac(brief, loc, defects, stats);
  for (const q of brief.furtherReadingQuotes ?? []) {
    checkTextHygiene(q.quote, `${loc}.furtherReadingQuotes[${q.id}]`, defects);
  }
}

function checkPolitiesIndex(entitySlugs, dossierSlugs, dossiers, defects, stats) {
  const politiesPath = join(API_DIR, "polities-index.json");
  if (!existsSync(politiesPath)) return;
  const polities = readJson(politiesPath);
  const politySlugs = new Set();
  const polityBySlug = new Map();
  for (const polity of polities) {
    if (polity.slug) {
      politySlugs.add(polity.slug);
      polityBySlug.set(polity.slug, polity);
    }
  }
  for (const polity of polities) {
    checkTextHygiene(polity.summary, `polity:${polity.name}`, defects);
    if (polity.dossierSlug && !dossierSlugs.has(polity.dossierSlug)) {
      defects.push(`[graph] polity "${polity.name}" links missing dossier "${polity.dossierSlug}"`);
    }
    if (polity.entitySlug && !entitySlugs.has(polity.entitySlug)) {
      defects.push(`[graph] polity "${polity.name}" links missing entity "${polity.entitySlug}"`);
    }
    checkPolityBrief(polity, polityBySlug, defects, stats);
  }
  for (const d of dossiers) {
    if (d.hostPolitySlug && !politySlugs.has(d.hostPolitySlug)) {
      defects.push(
        `[graph] dossier "${d.slug}" links missing hostPolitySlug "${d.hostPolitySlug}"`,
      );
    }
  }
}

function checkCityDoors(city, entitySlugs, dossierSlugs, defects, stats) {
  if (city.dossierSlug) {
    stats.citiesWithDossierDoor += 1;
    if (!dossierSlugs.has(city.dossierSlug)) {
      defects.push(`[graph] city "${city.name}" links missing dossier "${city.dossierSlug}"`);
    }
  }
  if (city.entitySlug) {
    stats.citiesWithEntityDoor += 1;
    if (!entitySlugs.has(city.entitySlug)) {
      defects.push(`[graph] city "${city.name}" links missing entity "${city.entitySlug}"`);
    }
  }
}

function checkTrailStop(trailSlug, stop, entitySlugs, dossierSlugs, defects, stats) {
  stats.trailStopsTotal += 1;
  if (stop.dossierSlug) {
    stats.trailStopsWithDossier += 1;
    if (!dossierSlugs.has(stop.dossierSlug)) {
      defects.push(
        `[graph] trail "${trailSlug}" stop ${stop.step} links missing dossier "${stop.dossierSlug}"`,
      );
    }
  }
  if (stop.entitySlug) {
    stats.trailStopsWithEntity += 1;
    if (!entitySlugs.has(stop.entitySlug)) {
      defects.push(
        `[graph] trail "${trailSlug}" stop ${stop.step} links missing entity "${stop.entitySlug}"`,
      );
    }
  }
}

function checkTrails(entitySlugs, dossierSlugs, defects, stats) {
  const trailsPath = join(API_DIR, "trails.json");
  if (!existsSync(trailsPath)) return;
  for (const trail of readJson(trailsPath)) {
    for (const stop of trail.stops ?? []) {
      checkTrailStop(trail.slug, stop, entitySlugs, dossierSlugs, defects, stats);
    }
  }
}

function checkPlaceNoteShards(defects) {
  const notesDir = join(API_DIR, "notes");
  if (!existsSync(notesDir)) return;
  for (const file of readdirSync(notesDir).filter(
    (f) => f.startsWith("places-") && f.endsWith(".json"),
  )) {
    const shard = readJson(join(notesDir, file));
    for (const [slug, note] of Object.entries(shard)) {
      const loc = `place:${slug}`;
      checkEnglishSynthesisProse(note.blurb, `${loc}.blurb`, defects);
      checkEnglishSynthesisProse(note.detail, `${loc}.detail`, defects);
      for (const [idx, para] of (note.overview ?? []).entries()) {
        checkEnglishSynthesisProse(para, `${loc}.overview[${idx}]`, defects);
      }
    }
  }
}

function checkCitiesAndPolities(entitySlugs, dossierSlugs, dossiers, defects, stats) {
  const citiesPath = join(API_DIR, "cities.json");
  if (existsSync(citiesPath)) {
    const cities = readJson(citiesPath);
    stats.citiesTotal = cities.length;
    for (const city of cities) {
      checkCityDoors(city, entitySlugs, dossierSlugs, defects, stats);
      if (!city.blurb) continue;
      stats.citiesEnriched += 1;
      checkEnglishSynthesisProse(city.blurb, `city:${city.name}.blurb`, defects);
      checkEnglishSynthesisProse(
        city.signatureDetail,
        `city:${city.name}.signatureDetail`,
        defects,
      );
    }
  }
  checkPlaceNoteShards(defects);
  checkPolitiesIndex(entitySlugs, dossierSlugs, dossiers, defects, stats);
}

function checkByteBudget(path, limitBytes, label, defects) {
  if (!existsSync(path)) return null;
  const bytes = statSync(path).size;
  if (bytes > limitBytes) {
    defects.push(
      `[perf] ${label} is ${(bytes / 1024).toFixed(1)} KB (limit <= ${(limitBytes / 1024).toFixed(0)} KB)`,
    );
  }
  return bytes;
}

function checkJsonDirBudgets(dir, limitBytes, prefix, defects) {
  let maxBytes = 0;
  let filesCount = 0;
  let totalKeys = 0;
  if (!existsSync(dir)) return { maxBytes, filesCount, totalKeys };
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const filePath = join(dir, file);
    const bytes = checkByteBudget(filePath, limitBytes, `${prefix}/${file}`, defects);
    if (bytes === null) continue;
    filesCount += 1;
    if (bytes > maxBytes) maxBytes = bytes;
    if (prefix.endsWith("/notes")) totalKeys += Object.keys(readJson(filePath)).length;
  }
  return { maxBytes, filesCount, totalKeys };
}

function checkSitemapBuildParity(defects) {
  const buildDir = join(ROOT, "apps/web/build");
  const sitemapPath = join(buildDir, "sitemap.xml");
  if (!existsSync(sitemapPath)) return;
  const xml = readFileSync(sitemapPath, "utf8");
  for (const match of xml.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)) {
    const pathname = match[1] === "/" ? "/index" : match[1].replace(/\/+$/, "");
    const htmlPath = join(buildDir, `${pathname.slice(1)}.html`);
    if (!existsSync(htmlPath)) {
      defects.push(
        `[seo] sitemap.xml <loc> "${match[1]}" missing built HTML apps/web/build${pathname}.html`,
      );
    }
  }
}

function checkLiteratureShard(defects, stats) {
  const litPath = join(API_DIR, "archives/literature.json");
  if (!existsSync(litPath)) return;
  const lit = readJson(litPath);
  stats.literatureWorksCount = (lit.works ?? []).length;
  for (const w of lit.works ?? []) {
    checkTextHygiene(w.excerpt, `literature:${w.id}.excerpt`, defects);
    checkTextHygiene(w.editorialHook, `literature:${w.id}.editorialHook`, defects);
  }
}

function checkInsightShards(defects, stats) {
  const insightsDir = join(API_DIR, "insights");
  const insStats = checkJsonDirBudgets(
    insightsDir,
    INSIGHT_SHARD_MAX_BYTES,
    "data/api/v1/insights",
    defects,
  );
  stats.insightShardsCount = insStats.filesCount;
  stats.maxInsightShardBytes = insStats.maxBytes;
  if (!existsSync(insightsDir)) return;
  for (const file of readdirSync(insightsDir).filter((f) => f.endsWith(".json"))) {
    const shard = readJson(join(insightsDir, file));
    for (const src of shard.sources ?? []) {
      if (/^wp-[a-z-]+-article$/i.test(src.id ?? "")) {
        defects.push(`[citation] insights/${file} has colliding generic citation id "${src.id}"`);
      }
    }
    for (const entry of shard.entries ?? []) {
      stats.insightEntriesTotal += 1;
      const loc = `insight:${entry.id}`;
      checkTextHygiene(entry.angle, `${loc}.angle`, defects);
      checkTextHygiene(entry.insight, `${loc}.insight`, defects);
      checkTextHygiene(entry.primaryHook, `${loc}.primaryHook`, defects);
    }
  }
}

function checkConflictShards(defects, stats) {
  const conflictsDir = join(API_DIR, "conflicts");
  const confStats = checkJsonDirBudgets(
    conflictsDir,
    CATALOG_DOTS_MAX_BYTES,
    "data/api/v1/conflicts",
    defects,
  );
  stats.conflictShardsCount = confStats.filesCount;
  stats.maxConflictShardBytes = confStats.maxBytes;
  if (confStats.filesCount < 3) {
    defects.push(
      `[perf] expected >= 3 sharded conflict payloads at data/api/v1/conflicts (found ${confStats.filesCount})`,
    );
  }
  if (!existsSync(conflictsDir)) return;
  for (const file of readdirSync(conflictsDir).filter((f) => f.endsWith(".json"))) {
    for (const c of readJson(join(conflictsDir, file))) {
      stats.conflictsTotal += 1;
      const loc = `conflict:${c.slug}`;
      checkTextHygiene(c.belligerents, `${loc}.belligerents`, defects);
      checkTextHygiene(c.outcome, `${loc}.outcome`, defects);
      checkTextHygiene(c.blurb, `${loc}.blurb`, defects);
      checkTextHygiene(c.detail, `${loc}.detail`, defects);
    }
  }
}

function checkRuntimeAndBuild(defects, stats) {
  const tilesWorkerPath = join(ROOT, "apps/worker/src/tiles.ts");
  if (existsSync(tilesWorkerPath)) {
    const src = readFileSync(tilesWorkerPath, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    if (/\.arrayBuffer\s*\(/.test(src)) {
      defects.push("[worker] apps/worker/src/tiles.ts calls .arrayBuffer() (Worker RAM bomb)");
    }
  }

  stats.atlasIndexBytes = checkByteBudget(
    join(API_DIR, "atlas-index.json"),
    PALIMPSEST_INDEX_MAX_BYTES,
    "data/api/v1/atlas-index.json",
    defects,
  );
  stats.beaconsIndexBytes = checkByteBudget(
    join(API_DIR, "beacons.json"),
    BEACONS_INDEX_MAX_BYTES,
    "data/api/v1/beacons.json",
    defects,
  );
  stats.trailsIndexBytes = checkByteBudget(
    join(API_DIR, "trails-index.json"),
    TRAILS_INDEX_MAX_BYTES,
    "data/api/v1/trails-index.json",
    defects,
  );
  stats.archivesIndexBytes = checkByteBudget(
    join(API_DIR, "archives.json"),
    ARCHIVES_MAX_BYTES,
    "data/api/v1/archives.json",
    defects,
  );
  stats.exploreHtmlBytes = checkByteBudget(
    join(ROOT, "apps/web/build/explore.html"),
    EXPLORE_MAX_BYTES,
    "apps/web/build/explore.html",
    defects,
  );
  stats.indexHtmlBytes = checkByteBudget(
    join(ROOT, "apps/web/build/index.html"),
    INDEX_HTML_MAX_BYTES,
    "apps/web/build/index.html",
    defects,
  );
  stats.maxDossierBytes = checkJsonDirBudgets(
    join(API_DIR, "dossiers"),
    DOSSIER_MAX_BYTES,
    "data/api/v1/dossiers",
    defects,
  ).maxBytes;
  const noteStats = checkJsonDirBudgets(
    join(API_DIR, "notes"),
    NOTE_SHARD_MAX_BYTES,
    "data/api/v1/notes",
    defects,
  );
  stats.noteShardsCount = noteStats.filesCount;
  stats.maxNoteShardBytes = noteStats.maxBytes;
  stats.dotNotesTotal = noteStats.totalKeys;
  const archiveStats = checkJsonDirBudgets(
    join(API_DIR, "archives"),
    ARCHIVE_SHARD_MAX_BYTES,
    "data/api/v1/archives",
    defects,
  );
  stats.archiveShardsCount = archiveStats.filesCount;
  stats.maxArchiveShardBytes = archiveStats.maxBytes;
  checkLiteratureShard(defects, stats);
  checkConflictShards(defects, stats);
  checkInsightShards(defects, stats);
  checkCultureShardsAndBuild(defects, stats);

  const discoveriesDir = join(API_DIR, "discoveries");
  const discStats = checkJsonDirBudgets(
    discoveriesDir,
    CATALOG_DOTS_MAX_BYTES,
    "data/api/v1/discoveries",
    defects,
  );
  stats.discoveriesShardsCount = discStats.filesCount;
  stats.maxDiscoveriesShardBytes = discStats.maxBytes;
  if (discStats.filesCount < 2) {
    defects.push(
      `[perf] expected >= 2 sharded discovery payloads at data/api/v1/discoveries (found ${discStats.filesCount})`,
    );
  }
  if (existsSync(discoveriesDir)) {
    for (const file of readdirSync(discoveriesDir).filter((f) => f.endsWith(".json"))) {
      for (const d of readJson(join(discoveriesDir, file))) {
        stats.discoveriesTotal += 1;
        const loc = `discovery:${d.slug}`;
        checkTextHygiene(d.creator, `${loc}.creator`, defects);
        checkTextHygiene(d.breakthrough, `${loc}.breakthrough`, defects);
        checkTextHygiene(d.blurb, `${loc}.blurb`, defects);
        checkTextHygiene(d.detail, `${loc}.detail`, defects);
      }
    }
  }

  if (existsSync(join(ROOT, "apps/web/static/tiles/relief"))) {
    console.warn(
      "  ! Note: loose apps/web/static/tiles/relief/ folder detected; next npm run seed will pack relief-<hash>.pmtiles.",
    );
  }
  checkSitemapBuildParity(defects);
  checkDeployFileCount(defects);
}

// Workers Paid allows 100,000 static asset files per deploy (20,000 on Free). People of the Age
// added ~5,000 pages; report the count on every audit and fail well before the cap.
const DEPLOY_FILE_CAP = 100_000;
const DEPLOY_FILE_WARN = 80_000;

function countFiles(dir) {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
}

function checkDeployFileCount(defects) {
  const buildDir = join(ROOT, "apps/web/build");
  if (!existsSync(buildDir)) return;
  const files = countFiles(buildDir);
  console.log(
    `  Deploy files: ${files.toLocaleString("en")} of ${DEPLOY_FILE_CAP.toLocaleString("en")} allowed`,
  );
  if (files > DEPLOY_FILE_WARN) {
    defects.push(
      `[budget] ${files} deploy files exceeds the ${DEPLOY_FILE_WARN} warning line (cap ${DEPLOY_FILE_CAP})`,
    );
  }
}

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function pct(part, total) {
  return total === 0 ? "0.0%" : `${((part / total) * 100).toFixed(1)}%`;
}

function printScorecard(dossiersCount, entitiesCount, stats) {
  console.log("=== Palimpsest — Corpus Truth & Performance Scorecard ===");
  console.log(
    `Dossiers: ${dossiersCount} · Entities: ${entitiesCount} · Museum objects: ${stats.totalMuseums}`,
  );
  console.log(
    `Regions (${WORLD_REGIONS.length}): ${WORLD_REGIONS.map((r) => `${r}=${stats.regions[r]}`).join(", ")}`,
  );
  console.log(
    `Facets (${DOSSIER_FACETS.length}): ${DOSSIER_FACETS.map((f) => `${f}=${stats.facets[f]}`).join(", ")}`,
  );
  console.log(
    `Voices: ${stats.dossiersWithVoices}/${dossiersCount} dossiers (${pct(stats.dossiersWithVoices, dossiersCount)}) · ${stats.totalVoices} total`,
  );
  console.log(
    `Museums: ${stats.dossiersWithMuseums}/${dossiersCount} dossiers (${pct(stats.dossiersWithMuseums, dossiersCount)})`,
  );
  console.log(
    `Doors: ${stats.entityCardsLinked}/${stats.entityCardsTotal} EntityCards linked (${pct(stats.entityCardsLinked, stats.entityCardsTotal)}) · ${stats.dossiersWithIntroDoor}/${dossiersCount} dossiers with intro peekDoor hit (${pct(stats.dossiersWithIntroDoor, dossiersCount)})`,
  );
  console.log(
    `Entity depth: median=${median(stats.entityWordCounts)} words · sections=${stats.entitiesWithSections}/${entitiesCount} (${pct(stats.entitiesWithSections, entitiesCount)}) · relations=${stats.entitiesWithRelations}/${entitiesCount} (${pct(stats.entitiesWithRelations, entitiesCount)})`,
  );
  console.log(
    `Comparative synthesis: englishContrast=${stats.multilingualWithContrast}/${stats.multilingualTotal} (${pct(stats.multilingualWithContrast, stats.multilingualTotal)}) · historiographicalNote=${stats.dossiersWithHistNote}/${dossiersCount} · facetBriefings=${stats.dossiersWithFacetBriefings}/${dossiersCount}`,
  );
  const discSummary = Object.entries(stats.insightDisciplines)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  console.log(
    `Insights v4: causalChain=${stats.dossiersWithCausalChain}/${dossiersCount} · deepInsights=${stats.dossiersWithDeepInsights}/${dossiersCount} · mythCheck=${stats.dossiersWithMythCheck}/${dossiersCount} · silences=${stats.dossiersWithSilences}/${dossiersCount}${discSummary ? ` (${discSummary})` : ""}`,
  );
  console.log(
    `Serendipity & diversity: liveArcDoors=${stats.liveArcDoors}/${stats.totalArcs} · bridges(direct=${stats.bridgeKinds.direct ?? 0}, same-sky=${stats.bridgeKinds["same-sky"] ?? 0}, rhyme=${stats.bridgeKinds["unexpected-rhyme"] ?? 0}) · entityQuotes=${stats.entitiesWithQuote}/${entitiesCount} · entityGalleries=${stats.entitiesWithGallery}/${entitiesCount} · womenPeople=${stats.womenEntities}/${stats.personEntities} · womenVoices=${stats.womenVoices}/${stats.totalVoices}`,
  );
  const kb = (b) => (b === null ? "n/a" : `${(b / 1024).toFixed(1)} KB`);
  console.log(
    `Polity briefs: ${stats.polityBriefsTotal} total · ${stats.polityBriefsWiki} wiki-linked · ${stats.polityBriefsSynthesized} synthesized · ${stats.polityBriefsWithAlmanac} almanacs · ${stats.polityBriefsWithDeepLenses} deep-lenses · ${stats.polityBriefsWithGraphLinks} graph-links (${stats.polityBriefsWithNoLinksReason} documented-isolated) · ${stats.citiesEnriched}/${stats.citiesTotal} cities enriched (doors: ${stats.citiesWithDossierDoor} dossier, ${stats.citiesWithEntityDoor} entity) · trailStops=${stats.trailStopsWithDossier}/${stats.trailStopsTotal} dossier, ${stats.trailStopsWithEntity}/${stats.trailStopsTotal} entity · max=${kb(stats.maxPolityBriefBytes)} (<=56 KB)`,
  );
  console.log(
    `Payloads: atlas-index=${kb(stats.atlasIndexBytes)} (<=140 KB) · beacons=${kb(stats.beaconsIndexBytes)} (<=250 KB) · trails-index=${kb(stats.trailsIndexBytes)} (<=250 KB) · archives=${kb(stats.archivesIndexBytes)} (<=400 KB) · archiveShards=${stats.archiveShardsCount} (max=${kb(stats.maxArchiveShardBytes)} <=260 KB, litWorks=${stats.literatureWorksCount}) · conflictShards=${stats.conflictShardsCount} (${stats.conflictsTotal} shocks, max=${kb(stats.maxConflictShardBytes)} <=260 KB) · discoveryShards=${stats.discoveriesShardsCount} (${stats.discoveriesTotal} dots, max=${kb(stats.maxDiscoveriesShardBytes)} <=260 KB) · insightShards=${stats.insightShardsCount} (${stats.insightEntriesTotal} entries, max=${kb(stats.maxInsightShardBytes)} <=260 KB) · culture=${stats.cultureTotalWorks} works (${stats.cultureShardsCount} shards, density=${kb(stats.cultureDensityBytes)} <=20 KB, maxShard=${kb(stats.maxCultureShardBytes)} <=250 KB, html=${kb(stats.cultureHtmlBytes)} <=250 KB) · maxDossier=${kb(stats.maxDossierBytes)} (<=65 KB) · noteShards=${stats.noteShardsCount} (${stats.dotNotesTotal} notes, max=${kb(stats.maxNoteShardBytes)} <=260 KB) · index.html=${kb(stats.indexHtmlBytes)} (<=275 KB) · explore.html=${kb(stats.exploreHtmlBytes)} (<=170 KB)`,
  );
}

function checkCultureShardWorks(shardsDir, defects) {
  if (!existsSync(shardsDir)) return;
  for (const file of readdirSync(shardsDir).filter((f) => f.endsWith(".json"))) {
    const shard = readJson(join(shardsDir, file));
    for (const work of shard.works ?? []) {
      if (BANNED_TIER_D_AUDIT_RE.test(`${work.title} ${work.creator}`)) {
        defects.push(`[culture] banned Tier D work in ${file}: "${work.title}" by ${work.creator}`);
      }
    }
  }
}

function checkCultureBuildHtml(defects, stats) {
  const cultureHtmlPath = join(ROOT, "apps/web/build/culture.html");
  stats.cultureHtmlBytes = checkByteBudget(
    cultureHtmlPath,
    CULTURE_HTML_MAX_BYTES,
    "apps/web/build/culture.html",
    defects,
  );
  if (!existsSync(cultureHtmlPath)) return;
  const html = readFileSync(cultureHtmlPath, "utf8");
  if (/maplibre-gl/i.test(html)) {
    defects.push(
      "[culture] apps/web/build/culture.html references maplibre-gl (must be zero-WebGL)",
    );
  }
  for (const m of html.matchAll(/(?:href|src)="(\/_app\/immutable\/[^"]+\.js)"/g)) {
    // SvelteKit's global route manifest lists lazy asset filenames for every route (including `/`).
    if (/^\/_app\/immutable\/entry\/app\.[^/]+\.js$/.test(m[1])) continue;
    const chunkPath = join(ROOT, "apps/web/build", m[1].slice(1));
    if (existsSync(chunkPath) && /maplibre-gl/i.test(readFileSync(chunkPath, "utf8"))) {
      defects.push(`[culture] preloaded JS chunk ${m[1]} references maplibre-gl`);
    }
  }
}

function checkCultureShardsAndBuild(defects, stats) {
  const densityPath = join(API_DIR, "culture/density.json");
  if (existsSync(densityPath)) {
    stats.cultureDensityBytes = checkByteBudget(
      densityPath,
      CULTURE_DENSITY_MAX_BYTES,
      "data/api/v1/culture/density.json",
      defects,
    );
    const density = readJson(densityPath);
    stats.cultureTotalWorks = density.totalWorks ?? 0;
  } else {
    defects.push("[culture] missing data/api/v1/culture/density.json");
  }
  const shardsDir = join(API_DIR, "culture/shards");
  const shardStats = checkJsonDirBudgets(
    shardsDir,
    CULTURE_SHARD_MAX_BYTES,
    "data/api/v1/culture/shards",
    defects,
  );
  stats.cultureShardsCount = shardStats.filesCount;
  stats.maxCultureShardBytes = shardStats.maxBytes;
  if (shardStats.filesCount < 8) {
    defects.push(
      `[culture] expected 8 era shards under data/api/v1/culture/shards (found ${shardStats.filesCount})`,
    );
  }
  checkCultureShardWorks(shardsDir, defects);
  checkCultureBuildHtml(defects, stats);
}

function createStats() {
  return {
    regions: Object.fromEntries(WORLD_REGIONS.map((r) => [r, 0])),
    facets: Object.fromEntries(DOSSIER_FACETS.map((f) => [f, 0])),
    dossiersWithVoices: 0,
    totalVoices: 0,
    dossiersWithMuseums: 0,
    totalMuseums: 0,
    dossiersWithIntroDoor: 0,
    dossiersWithHistNote: 0,
    dossiersWithFacetBriefings: 0,
    entityCardsTotal: 0,
    entityCardsLinked: 0,
    entityWordCounts: [],
    entitiesWithSections: 0,
    entitiesWithRelations: 0,
    multilingualTotal: 0,
    multilingualWithContrast: 0,
    dossiersWithCausalChain: 0,
    dossiersWithDeepInsights: 0,
    dossiersWithMythCheck: 0,
    dossiersWithSilences: 0,
    insightDisciplines: {},
    totalArcs: 0,
    liveArcDoors: 0,
    bridgeKinds: {},
    personEntities: 0,
    womenEntities: 0,
    womenVoices: 0,
    entitiesWithQuote: 0,
    entitiesWithGallery: 0,
    polityBriefsTotal: 0,
    polityBriefsWiki: 0,
    polityBriefsSynthesized: 0,
    polityBriefsWithAlmanac: 0,
    polityBriefsWithDeepLenses: 0,
    polityBriefsWithGraphLinks: 0,
    polityBriefsWithNoLinksReason: 0,
    citiesTotal: 0,
    citiesEnriched: 0,
    citiesWithDossierDoor: 0,
    citiesWithEntityDoor: 0,
    trailStopsTotal: 0,
    trailStopsWithDossier: 0,
    trailStopsWithEntity: 0,
    maxPolityBriefBytes: 0,
    atlasIndexBytes: null,
    beaconsIndexBytes: null,
    trailsIndexBytes: null,
    archivesIndexBytes: null,
    archiveShardsCount: 0,
    maxArchiveShardBytes: 0,
    literatureWorksCount: 0,
    conflictShardsCount: 0,
    conflictsTotal: 0,
    maxConflictShardBytes: 0,
    discoveriesShardsCount: 0,
    discoveriesTotal: 0,
    maxDiscoveriesShardBytes: 0,
    insightShardsCount: 0,
    insightEntriesTotal: 0,
    maxInsightShardBytes: 0,
    cultureTotalWorks: 0,
    cultureShardsCount: 0,
    cultureDensityBytes: null,
    maxCultureShardBytes: 0,
    cultureHtmlBytes: null,
    maxDossierBytes: 0,
    noteShardsCount: 0,
    dotNotesTotal: 0,
    maxNoteShardBytes: 0,
    indexHtmlBytes: null,
    exploreHtmlBytes: null,
  };
}

function auditDossiers(dossiers, dossierSlugs, entitySlugs, defects, stats) {
  for (const dossier of dossiers) {
    stats.regions[dossier.region] = (stats.regions[dossier.region] ?? 0) + 1;
    if (dossier.historiographicalNote) stats.dossiersWithHistNote += 1;
    if (Object.keys(dossier.facetBriefings ?? {}).length > 0) stats.dossiersWithFacetBriefings += 1;
    checkDossierTextFields(dossier, defects, stats);
    checkVoices(dossier, defects, stats);
    checkMultilingualList(
      dossier.multilingualPerspectives,
      `dossier:${dossier.slug}`,
      defects,
      stats,
      true,
    );
    checkDossierGraphAndFacets(dossier, dossierSlugs, entitySlugs, defects, stats);
  }
}

/** A page that is live must stay: people and search engines already link to it. */
function checkPublishedEntities(entitySlugs, defects) {
  const live = (name) => {
    const file = join(ROOT, "pipeline/src/compile/catalogs", name);
    return existsSync(file) ? Object.keys(readJson(file)) : [];
  };
  // A build without the vault (GitHub's check) has no People of the Age at all.
  const people = readJson(join(API_DIR, "people-index.json")).length > 0;
  const listed = [
    ...live("published-entities.json"),
    ...(people ? live("published-people.json") : []),
  ];
  const gone = listed.filter((slug) => !entitySlugs.has(slug));
  if (gone.length > 0)
    defects.push(
      `[pages] ${gone.length} live /entity pages missing: ${gone.slice(0, 12).join(", ")}`,
    );
}

/** The early sources do not name what killed Cuitláhuac, so no page may state it as fact. */
const CUITLAHUAC_CAUSE_RE =
  /(?:smallpox|epidemic|outbreak)\b[^.]{0,60}(?<!probably )\b(?:killed|kills|ended|removed)\b[^.]{0,20}Cuitl[aá]huac/i;

function checkCuitlahuac(dossiers, defects) {
  for (const record of [...dossiers, ...loadJsonDir(join(API_DIR, "stories"))]) {
    const claim = CUITLAHUAC_CAUSE_RE.exec(JSON.stringify(record));
    if (claim) defects.push(`[claim] "${claim[0]}" stated as fact in ${record.slug}`);
  }
}

function runAudit() {
  if (!existsSync(API_DIR)) {
    console.error(
      `Audit aborted: missing compiled artifacts at ${API_DIR}. Run "npm run seed" first.`,
    );
    process.exit(1);
  }

  const dossiers = loadJsonDir(join(API_DIR, "dossiers"));
  const entities = loadJsonDir(join(API_DIR, "entities"));
  const archivesPath = join(API_DIR, "archives.json");
  const archives = existsSync(archivesPath) ? readJson(archivesPath) : null;

  const dossiersBySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const dossierSlugs = new Set(dossiersBySlug.keys());
  const entitySlugs = new Set(entities.map((e) => e.slug));
  const defects = [];
  const stats = createStats();

  auditDossiers(dossiers, dossierSlugs, entitySlugs, defects, stats);
  checkPublishedEntities(entitySlugs, defects);
  checkCuitlahuac(dossiers, defects);
  checkMuseumCoherence(dossiersBySlug, archives, defects, stats);
  checkEntities(entities, entitySlugs, defects, stats);
  checkTrails(entitySlugs, dossierSlugs, defects, stats);
  checkCitiesAndPolities(entitySlugs, dossierSlugs, dossiers, defects, stats);
  checkRuntimeAndBuild(defects, stats);
  printScorecard(dossiers.length, entities.length, stats);

  if (defects.length > 0) {
    const shown = STRICT ? defects : defects.slice(0, 80);
    console.error(`\nHARD TRUTH DEFECTS (${defects.length}):`);
    for (const msg of shown) console.error(`  - ${msg}`);
    if (!STRICT && defects.length > 80) console.error(`  ... and ${defects.length - 80} more`);
    process.exit(1);
  }

  console.log(`\nAudit PASS (${STRICT ? "strict" : "default"}): 0 hard truth defects.`);
}

runAudit();
