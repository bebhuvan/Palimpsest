import { createHash } from "node:crypto";
import {
  type Dossier,
  type DossierFacet,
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

export const PROMPT_VERSION = "v3.0";

const SYSTEM_PROMPT = [
  "You are a cosmopolitan comparative historian writing grounded exhibition briefings for Atlas of When.",
  "Write with concrete material, sensory, and geographic detail. Trace connections across borders and challenge isolated civilizational silos.",
  "Weave specific mechanisms, institutions, primary texts, museum works, and cross-regional encounters from deepWikiSections, wikidataFacts, museumWorks, voices, and archival sources when present—never inventing unsourced facts.",
  'Never include AI or encyclopedia meta-commentary (e.g., "as an AI", "as a language model", "Wikipedia states", "Wikipedia says", "Wikipedia notes", "Wikipedia article", or "according to the provided JSON/evidence"). In comparative notes, say "Chinese historiography emphasizes...", "Arabic accounts highlight...", "Spanish framing stresses...".',
  "Naturally weave at least 2–3 exact names from peekDoorNames verbatim into historianIntro paragraphs so inline entity doors link cleanly.",
  "Every citation ID in every citations array MUST be an exact id string present in allowedSources.",
  "Return strictly ONE JSON object (no markdown fences or commentary) matching this shape:",
  "{",
  '  "historianIntro": {',
  '    "headline": string (>= 12 chars),',
  '    "paragraphs": string[] (2-3 crisp paragraphs, each >= 40 chars),',
  '    "watchFor": string[] (3-4 sharp insights, each >= 16 chars),',
  '    "citations": string[] (>= 1 exact id from allowedSources)',
  "  },",
  '  "historiographicalNote": string (>= 20 chars; 1-2 crisp sentences contrasting perspectives across regions/traditions; REQUIRED whenever multilingual has >= 2 entries),',
  '  "multilingualContrasts": [',
  '    { "lang": string (exact lang code from multilingual), "englishContrast": string (>= 16 chars; 1-2 crisp English sentences explaining what that language edition emphasizes or adds, grounded strictly in its provided summary—never inventing unseen claims) }',
  "  ],",
  '  "facetBriefings": [',
  '    { "facet": string (exact facet from populatedFacets; cover 2-4 populated facets, no duplicates), "headline": string (>= 8 chars), "summary": string (>= 32 chars; crisp curatorial angle for that tab), "citations": string[] (>= 1 exact id from allowedSources) }',
  "  ],",
  '  "connectionInsights": [',
  '    { "arcId": string (exact id from connections), "summary": string (>= 20 chars), "citations": string[] (>= 1 exact id from allowedSources) }',
  "  ],",
  '  "entityBlurbs": [',
  '    { "entityId": string (exact id from entities), "shortBlurb": string (>= 16 chars), "longBlurb": string (>= 32 chars), "citations": string[] (>= 1 exact id from allowedSources) }',
  "  ]",
  "}",
  "If multilingual is non-empty, include exactly ONE multilingualContrasts item per lang in multilingual (using only exact lang codes from multilingual); if multilingual is empty, omit multilingualContrasts or return [].",
  "Use ONLY exact arcIds from connections (no duplicates) and ONLY exact entityIds from entities (no duplicates).",
  "Do NOT include schemaVersion, slug, model, synthesizedAt, evidenceSha256, or promptVersion.",
].join("\n");

interface DeepSectionDigest {
  topic: string;
  heading: string;
  excerpt: string;
}

interface DeepWikidataFact {
  topic: string;
  relation: string;
  value: string;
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
  out: DeepSectionDigest[],
  budget: { chars: number },
): Promise<void> {
  if (out.length >= 5 || budget.chars <= 0) return;
  const wpHit = await vault.get("wikipedia", `en:${title}`);
  if (wpHit.status !== "hit") return;
  const wp = parseWikipediaBundle(wpHit.bytes, "en");
  for (const sec of wp.sections.slice(0, 2)) {
    if (out.length >= 5 || budget.chars <= 0) break;
    const raw = sec.paragraphs[0] ?? "";
    const excerpt = raw.slice(0, Math.min(420, budget.chars)).trim();
    if (excerpt.length < 40) continue;
    out.push({ topic: wp.title, heading: sec.heading, excerpt });
    budget.chars -= excerpt.length;
  }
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
  if (wd.wikisourceTitle && factsOut.length < 12) {
    factsOut.push({ topic, relation: "wikisource", value: wd.wikisourceTitle });
  }
  const rels: ReadonlyArray<[string, readonly Qid[] | undefined]> = [
    ["capital", wd.capitalQids],
    ["language", wd.languageQids],
    ["religion", wd.religionQids],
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
    if (!qids?.[0] || factsOut.length >= 12) continue;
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

async function collectDeepContext(
  vault: Vault,
  dossier: Dossier,
): Promise<{ deepWikiSections: DeepSectionDigest[]; wikidataFacts: DeepWikidataFact[] }> {
  const qids = collectDossierQids(dossier);
  const wikiTitles = collectDossierWikiTitles(dossier);
  const labelCache = new Map<Qid, string>();

  const wikidataFacts: DeepWikidataFact[] = [];
  for (const qid of qids.slice(0, 6)) {
    await collectWikidataFactsForQid(vault, qid, wikidataFacts, wikiTitles, labelCache);
  }

  const deepWikiSections: DeepSectionDigest[] = [];
  const budget = { chars: 2600 };
  for (const title of [...new Set(wikiTitles)]) {
    if (deepWikiSections.length >= 5 || budget.chars <= 0) break;
    await collectWikiSectionsForTitle(vault, title, deepWikiSections, budget);
  }

  return { deepWikiSections, wikidataFacts };
}

async function buildEvidencePack(dossier: Dossier, vault: Vault) {
  const { deepWikiSections, wikidataFacts } = await collectDeepContext(vault, dossier);
  const multilingual = (dossier.multilingualPerspectives ?? [])
    .filter((m) => m.summary.trim().length >= 40)
    .map((m) => ({
      lang: m.lang,
      langLabel: m.langLabel,
      nativeTitle: m.nativeTitle,
      summary: m.summary.slice(0, 320),
      citationId: m.citationId,
    }));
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
    allowedSources: dossier.sources.map((s) => ({
      id: s.id,
      source: s.source,
      title: s.title,
    })),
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
      excerptPreview: v.excerpt.slice(0, 380),
      citationId: v.citationId,
    })),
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

function buildAllowedSets(dossier: Dossier): {
  sourceIds: ReadonlySet<string>;
  arcIds: ReadonlySet<string>;
  entityIds: ReadonlySet<string>;
} {
  return {
    sourceIds: new Set(dossier.sources.map((s) => s.id)),
    arcIds: new Set(dossier.connections.map((c) => c.id)),
    entityIds: new Set(dossier.entities.map((e) => e.id)),
  };
}

function collectUniqueSources(overlay: SynthesisOverlay): number {
  const ids = new Set<string>(overlay.historianIntro.citations);
  for (const conn of overlay.connectionInsights) {
    for (const id of conn.citations) ids.add(id);
  }
  for (const ent of overlay.entityBlurbs) {
    for (const id of ent.citations) ids.add(id);
  }
  for (const briefing of overlay.facetBriefings ?? []) {
    for (const id of briefing.citations) ids.add(id);
  }
  return ids.size;
}

function applyFacetBriefings(dossier: Dossier, overlay: SynthesisOverlay): void {
  const briefings = overlay.facetBriefings;
  if (!briefings || briefings.length === 0) return;
  const record: Partial<
    Record<DossierFacet, { headline: string; summary: string; citations: string[] }>
  > = {};
  for (const b of briefings) {
    record[b.facet] = {
      headline: b.headline,
      summary: b.summary,
      citations: [...b.citations],
    };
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
    if (!overlay) continue;
    if (overlay.slug !== dossier.slug) {
      console.warn(
        `Skipping synthesis overlay for "${dossier.slug}": mismatched slug "${overlay.slug}"`,
      );
      continue;
    }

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
    if (!dossier) {
      throw new Error(`Unknown dossier slug "${slug}"`);
    }
    if (!seen.has(slug)) {
      seen.add(slug);
      selected.push(dossier);
    }
  }
  return selected;
}

function buildUserPrompt(pack: EvidencePack): string {
  return [
    `Synthesize the comparative historian briefing for dossier "${pack.slug}" (${pack.title}, ${pack.eraLabel}).`,
    "Ground every claim in the evidence pack below:",
    JSON.stringify(pack),
  ].join("\n\n");
}

function buildRepairPrompt(
  pack: EvidencePack,
  previousResponse: unknown,
  errors: readonly string[],
): string {
  return [
    buildUserPrompt(pack),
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
  if (allErrors.length > 0) {
    return { ok: false, errors: allErrors };
  }
  return { ok: true, overlay: parsedSchema.data };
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
): Promise<{ ok: true; overlay: SynthesisOverlay } | { ok: false; error: string }> {
  let userPrompt = buildUserPrompt(item.pack);
  let lastErrors: string[] = [];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const completion = await completeJsonObject({
      modelSpec,
      systemPrompt: SYSTEM_PROMPT,
      userPrompt,
    });
    const verdict = validateParsedOverlay(
      completion.parsed,
      item.dossier,
      completion.modelSpec,
      item.evidenceSha256,
    );
    if (verdict.ok) {
      await vault.putSynthesis(verdict.overlay);
      return { ok: true, overlay: verdict.overlay };
    }
    lastErrors = verdict.errors;
    if (attempt === 0) {
      userPrompt = buildRepairPrompt(item.pack, completion.parsed, verdict.errors);
    }
  }

  return { ok: false, error: lastErrors.join("; ") };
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
        if (item !== undefined) {
          await worker(item);
        }
      }
    }),
  );
}

/**
 * Synthesize missing or stale dossier briefings via an LLM provider and pin valid overlays in Vault.
 */
export async function synthesizeDossiers(
  vault: Vault,
  dossiers: readonly Dossier[],
  opts?: {
    modelSpec?: string | undefined;
    slugs?: readonly string[] | undefined;
    concurrency?: number | undefined;
    force?: boolean | undefined;
    dryRun?: boolean | undefined;
  },
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const resolved = parseProviderModel(opts?.modelSpec ?? DEFAULT_SYNTHESIS_MODEL);
  const modelSpec = `${resolved.route}/${resolved.model}`;
  const targets = selectTargetDossiers(dossiers, opts?.slugs);

  const pending: PendingSynthesis[] = [];
  const skippedSlugs: string[] = [];

  for (const dossier of targets) {
    const { pack, evidenceSha256 } = await buildEvidencePack(dossier, vault);
    const existing = await vault.getSynthesis(dossier.slug);
    const cacheHit =
      !opts?.force &&
      existing?.evidenceSha256 === evidenceSha256 &&
      existing.promptVersion === PROMPT_VERSION;
    if (cacheHit) {
      skippedSlugs.push(dossier.slug);
    } else {
      pending.push({ dossier, pack, evidenceSha256 });
    }
  }

  if (opts?.dryRun) {
    const pendingSlugs = pending.map((p) => p.dossier.slug);
    console.log(
      `[dry-run] model=${modelSpec} prompt=${PROMPT_VERSION} synthesize=${pendingSlugs.length} (${pendingSlugs.join(", ") || "none"}) skipped=${skippedSlugs.length} (${skippedSlugs.join(", ") || "none"})`,
    );
    return { synthesized: 0, skipped: skippedSlugs.length, failed: [] };
  }

  if (pending.length === 0) {
    return { synthesized: 0, skipped: skippedSlugs.length, failed: [] };
  }

  const rawConcurrency = opts?.concurrency ?? 4;
  const concurrency = Number.isFinite(rawConcurrency)
    ? Math.max(1, Math.min(8, Math.trunc(rawConcurrency)))
    : 4;

  let synthesized = 0;
  let completed = 0;
  const failed: string[] = [];

  await runBoundedPool(pending, concurrency, async (item) => {
    try {
      const outcome = await synthesizeSingleDossier(vault, item, modelSpec);
      completed += 1;
      if (outcome.ok) {
        synthesized += 1;
        console.log(
          `[${completed}/${pending.length}] Synthesized ${item.dossier.slug} (${modelSpec}, ${collectUniqueSources(outcome.overlay)} sources)`,
        );
      } else {
        const message = `${item.dossier.slug}: ${outcome.error}`;
        failed.push(message);
        console.error(`[${completed}/${pending.length}] Failed ${message}`);
      }
    } catch (error) {
      completed += 1;
      const reason = error instanceof Error ? error.message : String(error);
      const message = `${item.dossier.slug}: ${reason}`;
      failed.push(message);
      console.error(`[${completed}/${pending.length}] Failed ${message}`);
    }
  });

  return { synthesized, skipped: skippedSlugs.length, failed };
}
