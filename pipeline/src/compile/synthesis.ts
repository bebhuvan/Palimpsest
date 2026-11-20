import { createHash } from "node:crypto";
import {
  type Dossier,
  type SynthesisOverlay,
  SynthesisOverlaySchema,
  verifySynthesisOverlay,
} from "@atlas/schema";
import {
  completeJsonObject,
  DEFAULT_SYNTHESIS_MODEL,
  parseProviderModel,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

export const PROMPT_VERSION = "v1.0";

const SYSTEM_PROMPT = [
  "You are a cosmopolitan comparative historian writing grounded exhibition briefings for Atlas of When.",
  "Write with concrete material, sensory, and geographic detail. Trace connections across borders and challenge isolated civilizational silos.",
  'Never include AI meta-commentary (e.g., "as an AI", "as a language model", "Wikipedia states", or "according to the provided JSON").',
  "Naturally mention names from peekDoorNames verbatim where appropriate so inline entity doors link cleanly.",
  "Every citation ID in every citations array MUST be an exact id string present in allowedSources.",
  "Return strictly ONE JSON object (no markdown fences or commentary) matching this shape:",
  "{",
  '  "historianIntro": {',
  '    "headline": string (>= 12 chars),',
  '    "paragraphs": string[] (2-3 crisp paragraphs, each >= 40 chars),',
  '    "watchFor": string[] (2-4 sharp insights, each >= 16 chars),',
  '    "citations": string[] (>= 1 exact id from allowedSources)',
  "  },",
  '  "connectionInsights": [',
  '    { "arcId": string (exact id from connections), "summary": string (>= 20 chars), "citations": string[] (>= 1 exact id from allowedSources) }',
  "  ],",
  '  "entityBlurbs": [',
  '    { "entityId": string (exact id from entities), "shortBlurb": string (>= 16 chars), "longBlurb": string (>= 32 chars), "citations": string[] (>= 1 exact id from allowedSources) }',
  "  ]",
  "}",
  "Use ONLY exact arcIds from connections (no duplicates; may cover all or a subset) and ONLY exact entityIds from entities (no duplicates; may cover all or a subset).",
  "Do NOT include schemaVersion, slug, model, synthesizedAt, evidenceSha256, or promptVersion.",
].join("\n");

function buildEvidencePack(dossier: Dossier) {
  const pack = {
    slug: dossier.slug,
    title: dossier.title,
    subtitle: dossier.subtitle,
    eraLabel: dossier.eraLabel,
    focalYear: dossier.focalYear,
    yearSpan: dossier.yearSpan,
    region: dossier.region,
    kind: dossier.kind,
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
    multilingual: (dossier.multilingualPerspectives ?? []).map((m) => ({
      lang: m.lang,
      nativeTitle: m.nativeTitle,
      summary: m.summary.slice(0, 260),
      citationId: m.citationId,
    })),
    peekDoorNames: [...new Set((dossier.peekDoors ?? []).map((d) => d.name))],
  };

  const evidenceSha256 = createHash("sha256")
    .update(JSON.stringify({ promptVersion: PROMPT_VERSION, pack }))
    .digest("hex");

  return { pack, evidenceSha256 };
}

type EvidencePack = ReturnType<typeof buildEvidencePack>["pack"];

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
  return ids.size;
}

function applyOverlayToDossier(dossier: Dossier, overlay: SynthesisOverlay): void {
  dossier.historianIntro = {
    headline: overlay.historianIntro.headline,
    paragraphs: [...overlay.historianIntro.paragraphs],
    watchFor: [...overlay.historianIntro.watchFor],
    citations: [...overlay.historianIntro.citations],
  };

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
  if (!semanticVerdict.ok) {
    return { ok: false, errors: semanticVerdict.errors };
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
    const { pack, evidenceSha256 } = buildEvidencePack(dossier);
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
