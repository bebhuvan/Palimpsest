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
} from "@atlas/schema";
import {
  completeJsonObject,
  DEFAULT_SYNTHESIS_MODEL,
  parseProviderModel,
  parseWikidataEntity,
  parseWikipediaBundle,
  summarizeWikidataEntity,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

export const PROMPT_VERSION = "v4.0";
const DEFAULT_CRITIQUE_MODEL = "opencode-go/glm-5.3";
const SYNTH_TIMEOUT_MS = 120_000;
const SYNTH_MAX_TOKENS = 5600;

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
  "You are a cosmopolitan comparative historian writing deeply researched, non-obvious exhibition dossiers for Atlas of When.",
  "Write with concrete institutional, material, scientific, economic, ecological, linguistic, and sensory specificity. Never write bland textbook boilerplate (ban phrases like 'important center of trade and culture' or 'golden age of art and science').",
  "Mine deepWikiSections, wikidataFacts, museumWorks, voices, archivalTable, and multilingual perspectives for hidden mechanisms: how credit cleared, how dyes/alloys/instruments worked, what paleo-climate or archaeology reveals, what astrology/astronomy or memory practices drove events, and what women or non-elite workers experienced.",
  'Never include AI or encyclopedia meta-commentary ("as an AI", "Wikipedia states/says/notes/article", "according to the provided JSON/evidence"). Say "Chinese historiography emphasizes...", "Arabic accounts highlight...", etc.',
  "Keep ALL English prose strictly readable English: if quoting a non-Latin term, separate it cleanly with spaces or parentheses — NEVER glue CJK or Arabic script onto English letters.",
  "Naturally weave at least 2–3 exact names from peekDoorNames verbatim into historianIntro.paragraphs so inline entity doors link cleanly.",
  "Every citation ID in every citations array MUST be an exact id string present in allowedSources.",
  `Valid discipline values for causalChain & deepInsights: ${INSIGHT_DISCIPLINES.join(", ")}.`,
  "Return strictly ONE JSON object (no markdown fences or commentary) matching this exact shape and byte limits:",
  "{",
  '  "historianIntro": { "headline": string (>=12 chars), "paragraphs": string[] (2-3 crisp paragraphs, >=40 chars each), "watchFor": string[] (3-4 sharp points, >=16 chars each), "citations": string[] (>=1 allowedSources id) },',
  '  "historiographicalNote": string (>=20 chars; REQUIRED if multilingual has >=2 entries),',
  '  "multilingualContrasts": [ { "lang": string (exact lang from multilingual), "englishContrast": string (>=16 chars; substantive interpretive difference grounded in lead + sectionExcerpt, NOT mere transliteration trivia) } ],',
  '  "facetBriefings": [ { "facet": string (exact facet from populatedFacets; 2-4 facets, unique), "headline": string (>=8 chars), "summary": string (>=32 chars), "citations": string[] } ],',
  '  "causalChain": [ { "step": 1..4, "discipline": InsightDiscipline, "title": string (4-115 chars), "detail": string (16-400 chars; concrete Trigger->Mechanism->Shockwave->Echo), "citations": string[] } ] (3-4 steps),',
  '  "deepInsights": [ { "discipline": InsightDiscipline (UNIQUE across array), "headline": string (8-145 chars), "mechanism": string (12-250 chars), "insight": string (40-800 chars; non-obvious cross-disciplinary synthesis), "citations": string[] } ] (2-3 items),',
  '  "mythVsEvidence": [ { "myth": string (12-250 chars), "evidence": string (24-500 chars), "citations": string[] } ] (1-2 items),',
  '  "archivalSilences": string (24-580 chars; how we know these facts AND whose voice the surviving archive omits),',
  '  "connectionInsights": [ { "arcId": string (exact id from connections), "summary": string (>=20 chars), "citations": string[] } ],',
  '  "entityBlurbs": [ { "entityId": string (exact id from entities), "shortBlurb": string (>=16 chars), "longBlurb": string (>=32 chars), "citations": string[] } ]',
  "}",
  "If multilingual is non-empty, include exactly ONE multilingualContrasts item per lang in multilingual; otherwise omit it or return [].",
  "Use ONLY exact arcIds from connections (no duplicates) and ONLY exact entityIds from entities (no duplicates).",
  "Never leave any entityBlurb shortBlurb (<16 chars), longBlurb (<32 chars), or citations empty.",
  "Do NOT include schemaVersion, slug, model, synthesizedAt, evidenceSha256, or promptVersion.",
].join("\n");

const CRITIQUE_PROMPT = [
  "You are a ruthless senior comparative-history editor refining a draft dossier JSON for Atlas of When.",
  "Upgrade the draft against the evidence digest:",
  "1. Replace any remaining generic textbook phrasing with exact material, fiscal, scientific, ecological, or social mechanisms from the evidence.",
  "2. Sharpen causalChain (3-4 steps), deepInsights (2-3 unique disciplines), mythVsEvidence (1-2 sharp reversals), and archivalSilences (<= 580 chars) so every claim surprises even well-read historians.",
  "3. Verify multilingualContrasts discuss substantive framing/historiography differences (never mere spelling/transliteration) with zero glued non-Latin characters.",
  "4. Strictly preserve: allowedSources citation IDs, exact arcIds, exact entityIds, exact multilingual lang codes, 2-3 verbatim peekDoorNames in historianIntro.paragraphs, and all max length limits (title<=115, detail<=400, headline<=145, mechanism<=250, insight<=800, myth<=250, evidence<=500, archivalSilences<=580).",
  "Return ONLY the upgraded JSON object matching the exact same schema.",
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

async function collectWikiSectionsForTitle(
  vault: Vault,
  title: string,
  candidates: DeepSectionDigest[],
): Promise<void> {
  const wpHit = await vault.get("wikipedia", `en:${title}`);
  if (wpHit.status !== "hit") return;
  const wp = parseWikipediaBundle(wpHit.bytes, "en");
  for (const sec of wp.sections) {
    const raw = sec.paragraphs.slice(0, 2).join(" ").trim();
    if (raw.length < 60) continue;
    const { discipline, score } = classifySectionDiscipline(sec.heading, raw);
    candidates.push({
      topic: wp.title,
      heading: sec.heading,
      ...(discipline ? { discipline } : {}),
      excerpt: raw.slice(0, 650).trim(),
      score,
    });
  }
}

function selectBalancedWikiSections(
  candidates: readonly DeepSectionDigest[],
): Array<Omit<DeepSectionDigest, "score">> {
  const ranked = [...candidates].sort((a, b) => b.score - a.score);
  const picked: Array<Omit<DeepSectionDigest, "score">> = [];
  const seenKeys = new Set<string>();
  const usedDisciplines = new Set<string>();
  let chars = 0;

  const tryAdd = (sec: DeepSectionDigest) => {
    const key = `${sec.topic}::${sec.heading}`;
    if (picked.length >= 10 || chars >= 7500 || seenKeys.has(key)) return;
    seenKeys.add(key);
    if (sec.discipline) usedDisciplines.add(sec.discipline);
    const { score: _score, ...clean } = sec;
    picked.push(clean);
    chars += clean.excerpt.length;
  };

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

function collectDossierQids(dossier: Dossier): Qid[] {
  const qids = new Set<Qid>();
  for (const item of [...dossier.entities, ...(dossier.peekDoors ?? []), ...dossier.dynastyTree]) {
    if (item.qid) qids.add(item.qid);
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

function collectPriorityDoorNames(dossier: Dossier): string[] {
  const names = new Set<string>();
  const primary = [
    ...dossier.entities.map((e) => e.name),
    ...dossier.dynastyTree.map((r) => r.name),
    ...dossier.contemporaries.map((c) => c.name),
  ];
  const doorNames = new Set((dossier.peekDoors ?? []).map((d) => d.name));
  for (const name of primary) {
    if (doorNames.has(name)) names.add(name);
  }
  for (const door of dossier.peekDoors ?? []) {
    if (names.size >= 20) break;
    names.add(door.name);
  }
  return [...names];
}

async function collectDeepContext(vault: Vault, dossier: Dossier) {
  const qids = collectDossierQids(dossier);
  const wikiTitles = collectDossierWikiTitles(dossier);
  const labelCache = new Map<Qid, string>();

  const wikidataFacts: DeepWikidataFact[] = [];
  for (const qid of qids.slice(0, 8)) {
    await collectWikidataFactsForQid(vault, qid, wikidataFacts, wikiTitles, labelCache);
  }

  const candidates: DeepSectionDigest[] = [];
  for (const title of [...new Set(wikiTitles)].slice(0, 8)) {
    await collectWikiSectionsForTitle(vault, title, candidates);
  }
  return { deepWikiSections: selectBalancedWikiSections(candidates), wikidataFacts };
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
  const { deepWikiSections, wikidataFacts } = await collectDeepContext(vault, dossier);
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
      excerptPreview: v.excerpt.slice(0, 650),
      citationId: v.citationId,
    })),
    ...(dossier.archivalTable
      ? {
          archivalTable: {
            title: dossier.archivalTable.title,
            columns: dossier.archivalTable.columns,
            rows: dossier.archivalTable.rows.slice(0, 6),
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

function buildUserPrompt(pack: EvidencePack): string {
  return [
    `Synthesize the comparative interdisciplinary dossier "${pack.slug}" (${pack.title}, ${pack.eraLabel}).`,
    "Ground every claim in the evidence pack below:",
    JSON.stringify(pack),
  ].join("\n\n");
}

function buildCritiquePrompt(pack: EvidencePack, draft: SynthesisOverlay): string {
  const {
    schemaVersion: _sv,
    slug: _sl,
    model: _m,
    synthesizedAt: _at,
    evidenceSha256: _sha,
    promptVersion: _pv,
    ...draftContent
  } = draft;
  const compactEvidence = {
    slug: pack.slug,
    title: pack.title,
    eraLabel: pack.eraLabel,
    allowedSources: pack.allowedSources,
    populatedFacets: pack.populatedFacets,
    peekDoorNames: pack.peekDoorNames,
    multilingual: pack.multilingual,
    deepWikiSections: pack.deepWikiSections.slice(0, 6),
    voices: pack.voices,
    archivalTable: pack.archivalTable,
  };
  return [
    `Refine and deepen the draft dossier "${pack.slug}".`,
    `Draft JSON:\n${JSON.stringify(draftContent)}`,
    `Evidence digest:\n${JSON.stringify(compactEvidence)}`,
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
    `Previous JSON output:\n${JSON.stringify(previousResponse).slice(0, 6000)}`,
    "Return strictly ONE corrected JSON object fixing every error above.",
  ].join("\n\n");
}

function checkDossierSpecificOverlay(overlay: SynthesisOverlay, dossier: Dossier): string[] {
  const errors: string[] = [];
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
  modelLabel?: string;
}): Promise<{ ok: true; overlay: SynthesisOverlay } | { ok: false; error: string }> {
  let userPrompt = opts.initialPrompt;
  let lastErrors: string[] = [];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const completion = await completeJsonObject({
      modelSpec: opts.modelSpec,
      systemPrompt: opts.systemPrompt,
      userPrompt,
      timeoutMs: SYNTH_TIMEOUT_MS,
      maxTokens: SYNTH_MAX_TOKENS,
    });
    const label = opts.modelLabel ?? completion.modelSpec;
    const verdict = validateParsedOverlay(
      completion.parsed,
      opts.dossier,
      label,
      opts.evidenceSha256,
    );
    if (verdict.ok) return { ok: true, overlay: verdict.overlay };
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

async function synthesizeSingleDossier(
  vault: Vault,
  item: PendingSynthesis,
  modelSpec: string,
  critiqueModelSpec?: string,
): Promise<{ ok: true; overlay: SynthesisOverlay } | { ok: false; error: string }> {
  const pass1 = await runValidatedPass({
    dossier: item.dossier,
    evidenceSha256: item.evidenceSha256,
    modelSpec,
    systemPrompt: SYSTEM_PROMPT,
    initialPrompt: buildUserPrompt(item.pack),
  });
  if (!pass1.ok) return pass1;

  let finalOverlay = pass1.overlay;
  if (critiqueModelSpec) {
    try {
      const pass2 = await runValidatedPass({
        dossier: item.dossier,
        evidenceSha256: item.evidenceSha256,
        modelSpec: critiqueModelSpec,
        systemPrompt: CRITIQUE_PROMPT,
        initialPrompt: buildCritiquePrompt(item.pack, pass1.overlay),
        modelLabel: `${modelSpec}+${critiqueModelSpec}`,
      });
      if (pass2.ok) {
        finalOverlay = pass2.overlay;
      } else {
        console.warn(
          `[critique fallback] ${item.dossier.slug}: keeping Pass 1 (${pass2.error.slice(0, 140)})`,
        );
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(
        `[critique fallback] ${item.dossier.slug}: keeping Pass 1 (${msg.slice(0, 140)})`,
      );
    }
  }

  await vault.putSynthesis(finalOverlay);
  return { ok: true, overlay: finalOverlay };
}

async function runBoundedPool<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let cursor = 0;
  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < items.length) {
        const index = cursor;
        cursor += 1;
        const item = items[index];
        if (item !== undefined) await worker(item);
      }
    }),
  );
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

/**
 * Synthesize missing or stale dossier briefings via multi-pass LLMs and pin valid overlays in Vault.
 */
export async function synthesizeDossiers(
  vault: Vault,
  dossiers: readonly Dossier[],
  opts?: {
    modelSpec?: string | undefined;
    critiqueModelSpec?: string | undefined;
    noCritique?: boolean | undefined;
    slugs?: readonly string[] | undefined;
    concurrency?: number | undefined;
    force?: boolean | undefined;
    dryRun?: boolean | undefined;
  },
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
  let synthesized = 0;
  let completed = 0;
  const failed: string[] = [];

  await runBoundedPool(pending, concurrency, async (item) => {
    completed += 1;
    try {
      const outcome = await synthesizeSingleDossier(vault, item, modelSpec, critiqueSpec);
      if (outcome.ok) {
        synthesized += 1;
        console.log(
          `[${completed}/${pending.length}] Synthesized ${item.dossier.slug} (${outcome.overlay.model}, ${collectUniqueSources(outcome.overlay)} sources)`,
        );
      } else {
        const message = `${item.dossier.slug}: ${outcome.error}`;
        failed.push(message);
        console.error(`[${completed}/${pending.length}] Failed ${message}`);
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      const message = `${item.dossier.slug}: ${reason}`;
      failed.push(message);
      console.error(`[${completed}/${pending.length}] Failed ${message}`);
    }
  });

  return { synthesized, skipped: skippedSlugs.length, failed };
}
