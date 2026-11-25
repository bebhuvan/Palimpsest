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
const VALID_VOICE_END_RE = /[.!?…"”'\]]$/;
const BROKEN_IPA_LEAD_RE = /^(?:[a-z\u0250-\u02af][^[\]\n]{0,60}\]|[\])])/u;
const BROKEN_CIRCA_END_RE = /(?:^|[\s([])(?:around\s+c\.|ca\.|c\.)\s*$/;
const CITATION_TAG_RE = /\[(?:cita requerida|citation needed)\]/i;
const WIKIQUOTE_BOX_RE = /\(more on wikiquote\)/i;
const LENS_META_LEAK_RE =
  /\b(?:evidence\s+packet|source\s+packet|source\s+dossier|the\s+packet|nearby\s+archive|the\s+archive\s+records|provides\s+physical\s+evidence|supports\s+the\s+account\s+of)\b/i;
const TOUR_GUIDE_OPENER_RE =
  /^(?:Stand|Walk|Climb|Step|Fly|Ride|Sit|Enter|Imagine|Picture)\s+(?:at|in|on|into|onto|down|up|over|through|across|beside|the|a|an|yourself)\b/i;
const WORD_CHAR_RE = /[\p{L}\p{N}]/u;
const EXPLORE_MAX_BYTES = 280 * 1024;
const PALIMPSEST_INDEX_MAX_BYTES = 250 * 1024;
const ARCHIVES_MAX_BYTES = 360 * 1024;
const ARCHIVE_SHARD_MAX_BYTES = 260 * 1024;
const DOSSIER_MAX_BYTES = 65 * 1024;
const POLITY_BRIEF_MAX_BYTES = 56 * 1024;
const NOTE_SHARD_MAX_BYTES = 260 * 1024;
const CATALOG_DOTS_MAX_BYTES = 260 * 1024;
const MUSEUM_GAP_MAX_YEARS = 150;
const GLUED_NON_LATIN_RE =
  /[A-Za-z][\u4e00-\u9fff\u0600-\u06ff]|[\u4e00-\u9fff\u0600-\u06ff][A-Za-z]/;
const WOMEN_ENTITY_RE =
  /\b(?:she |her |queen |empress |princess |woman |female |poetess |abbess |sultana |begum |rani |lady |consort )\b/i;
const WOMEN_VOICE_RE =
  /\b(?:sappho|ban zhao|anna komnene|hildegard|christine de pizan|montagu|gouges|wheatley|ramabai|rokeya|sakhawat|lili|merian|shelley|lovelace|toru dutt|wollstonecraft|sugimoto|nightingale|sarojini naidu|sojourner truth|harriet jacobs|begum|queen|empress|lady)\b/i;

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
    checkEnglishSynthesisProse(item.englishContrast, `${loc}.englishContrast`, defects);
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
    if (WOMEN_VOICE_RE.test(`${voice.author} ${voice.title} ${voice.editorialContext}`)) {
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
      checkEnglishSynthesisProse(step.title, `${prefix}.causalChain[${step.step}].title`, defects);
      checkEnglishSynthesisProse(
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
      checkEnglishSynthesisProse(
        item.headline,
        `${prefix}.deepInsights[${item.discipline}].headline`,
        defects,
      );
      checkEnglishSynthesisProse(
        item.mechanism,
        `${prefix}.deepInsights[${item.discipline}].mechanism`,
        defects,
      );
      checkEnglishSynthesisProse(
        item.insight,
        `${prefix}.deepInsights[${item.discipline}].insight`,
        defects,
      );
    }
  }
  if (Array.isArray(dossier.mythVsEvidence) && dossier.mythVsEvidence.length > 0) {
    stats.dossiersWithMythCheck += 1;
    for (const [i, item] of dossier.mythVsEvidence.entries()) {
      checkEnglishSynthesisProse(item.myth, `${prefix}.mythVsEvidence[${i}].myth`, defects);
      checkEnglishSynthesisProse(item.evidence, `${prefix}.mythVsEvidence[${i}].evidence`, defects);
    }
  }
  if (typeof dossier.archivalSilences === "string") {
    stats.dossiersWithSilences += 1;
    checkEnglishSynthesisProse(dossier.archivalSilences, `${prefix}.archivalSilences`, defects);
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
  checkEnglishSynthesisProse(
    dossier.historianIntro.headline,
    `${prefix}.historianIntro.headline`,
    defects,
  );
  for (const [i, p] of dossier.historianIntro.paragraphs.entries()) {
    checkEnglishSynthesisProse(p, `${prefix}.historianIntro.paragraphs[${i}]`, defects);
  }
  for (const [i, w] of dossier.historianIntro.watchFor.entries()) {
    checkEnglishSynthesisProse(w, `${prefix}.historianIntro.watchFor[${i}]`, defects);
  }
  checkEnglishSynthesisProse(
    dossier.historiographicalNote,
    `${prefix}.historiographicalNote`,
    defects,
  );
  for (const [facet, briefing] of Object.entries(dossier.facetBriefings ?? {})) {
    if (!briefing) continue;
    checkEnglishSynthesisProse(
      briefing.headline,
      `${prefix}.facetBriefings.${facet}.headline`,
      defects,
    );
    checkEnglishSynthesisProse(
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

function checkEntities(entities, entitySlugs, defects, stats) {
  for (const entity of entities) {
    const prefix = `entity:${entity.slug}`;
    recordEntityTelemetry(entity, stats);
    checkTextHygiene(entity.shortBlurb, `${prefix}.shortBlurb`, defects);
    for (const [i, para] of entity.paragraphs.entries()) {
      checkTextHygiene(para, `${prefix}.paragraphs[${i}]`, defects);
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
  const check = checkEnglishSynthesisProse;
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

function checkPolityBrief(polity, defects, stats) {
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
  if (Array.isArray(brief.graphLinks) && brief.graphLinks.length > 0) {
    stats.polityBriefsWithGraphLinks += 1;
  }

  const checkFn = brief.synthesisMeta ? checkEnglishSynthesisProse : checkTextHygiene;
  const loc = `polity-brief:${brief.slug}`;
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
}

function checkPolitiesIndex(entitySlugs, dossierSlugs, dossiers, defects, stats) {
  const politiesPath = join(API_DIR, "polities-index.json");
  if (!existsSync(politiesPath)) return;
  const politySlugs = new Set();
  for (const polity of readJson(politiesPath)) {
    if (polity.slug) politySlugs.add(polity.slug);
    checkTextHygiene(polity.summary, `polity:${polity.name}`, defects);
    if (polity.dossierSlug && !dossierSlugs.has(polity.dossierSlug)) {
      defects.push(`[graph] polity "${polity.name}" links missing dossier "${polity.dossierSlug}"`);
    }
    if (polity.entitySlug && !entitySlugs.has(polity.entitySlug)) {
      defects.push(`[graph] polity "${polity.name}" links missing entity "${polity.entitySlug}"`);
    }
    checkPolityBrief(polity, defects, stats);
  }
  for (const d of dossiers) {
    if (d.hostPolitySlug && !politySlugs.has(d.hostPolitySlug)) {
      defects.push(
        `[graph] dossier "${d.slug}" links missing hostPolitySlug "${d.hostPolitySlug}"`,
      );
    }
  }
}

function checkCitiesAndPolities(entitySlugs, dossierSlugs, dossiers, defects, stats) {
  const citiesPath = join(API_DIR, "cities.json");
  if (existsSync(citiesPath)) {
    const cities = readJson(citiesPath);
    stats.citiesTotal = cities.length;
    for (const city of cities) {
      if (!city.blurb) continue;
      stats.citiesEnriched += 1;
      checkTextHygiene(city.blurb, `city:${city.name}.blurb`, defects);
      checkTextHygiene(city.signatureDetail, `city:${city.name}.signatureDetail`, defects);
    }
  }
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
    `Polity briefs: ${stats.polityBriefsTotal} total · ${stats.polityBriefsWiki} wiki-linked · ${stats.polityBriefsSynthesized} synthesized · ${stats.polityBriefsWithAlmanac} almanacs · ${stats.polityBriefsWithDeepLenses} deep-lenses · ${stats.polityBriefsWithGraphLinks} graph-links · ${stats.citiesEnriched}/${stats.citiesTotal} cities enriched · max=${kb(stats.maxPolityBriefBytes)} (<=56 KB)`,
  );
  console.log(
    `Payloads: atlas-index=${kb(stats.atlasIndexBytes)} (<=250 KB) · archives=${kb(stats.archivesIndexBytes)} (<=360 KB) · archiveShards=${stats.archiveShardsCount} (max=${kb(stats.maxArchiveShardBytes)} <=260 KB) · discoveryShards=${stats.discoveriesShardsCount} (${stats.discoveriesTotal} dots, max=${kb(stats.maxDiscoveriesShardBytes)} <=260 KB) · maxDossier=${kb(stats.maxDossierBytes)} (<=65 KB) · noteShards=${stats.noteShardsCount} (${stats.dotNotesTotal} notes, max=${kb(stats.maxNoteShardBytes)} <=260 KB) · explore.html=${kb(stats.exploreHtmlBytes)} (<=280 KB)`,
  );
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
    citiesTotal: 0,
    citiesEnriched: 0,
    maxPolityBriefBytes: 0,
    atlasIndexBytes: null,
    archivesIndexBytes: null,
    archiveShardsCount: 0,
    maxArchiveShardBytes: 0,
    discoveriesShardsCount: 0,
    discoveriesTotal: 0,
    maxDiscoveriesShardBytes: 0,
    maxDossierBytes: 0,
    noteShardsCount: 0,
    dotNotesTotal: 0,
    maxNoteShardBytes: 0,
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
  checkMuseumCoherence(dossiersBySlug, archives, defects, stats);
  checkEntities(entities, entitySlugs, defects, stats);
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
