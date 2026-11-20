import { z } from "zod";
import { DossierFacetSchema } from "./lenses.ts";

export const SynthesisMetaSchema = z.object({
  model: z.string().min(1),
  synthesizedAt: z.string().min(1),
  evidenceSha256: z.string().regex(/^[0-9a-f]{64}$/),
  promptVersion: z.string().min(1),
  sourceCount: z.number().int().positive(),
});

export const SynthesisOverlaySchema = z.object({
  schemaVersion: z.literal(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  model: z.string().min(1),
  synthesizedAt: z.string().min(1),
  evidenceSha256: z.string().regex(/^[0-9a-f]{64}$/),
  promptVersion: z.string().min(1),
  historianIntro: z.object({
    headline: z.string().min(12),
    paragraphs: z.array(z.string().min(40)).min(2).max(4),
    watchFor: z.array(z.string().min(16)).min(2).max(5),
    citations: z.array(z.string().min(1)).min(1),
  }),
  historiographicalNote: z.string().min(20).optional(),
  multilingualContrasts: z
    .array(
      z.object({
        lang: z.string().min(2).max(8),
        englishContrast: z.string().min(16),
      }),
    )
    .optional(),
  facetBriefings: z
    .array(
      z.object({
        facet: DossierFacetSchema,
        headline: z.string().min(8),
        summary: z.string().min(32),
        citations: z.array(z.string().min(1)).min(1),
      }),
    )
    .optional(),
  connectionInsights: z
    .array(
      z.object({
        arcId: z.string().min(1),
        summary: z.string().min(20),
        citations: z.array(z.string().min(1)).min(1),
      }),
    )
    .default([]),
  entityBlurbs: z
    .array(
      z.object({
        entityId: z.string().min(1),
        shortBlurb: z.string().min(16),
        longBlurb: z.string().min(32),
        citations: z.array(z.string().min(1)).min(1),
      }),
    )
    .default([]),
});

export type SynthesisOverlay = z.infer<typeof SynthesisOverlaySchema>;

const AI_META_RE =
  /\b(?:as an ai|as a language model|i am an ai|wikipedia (?:states|says|notes|articles?)|according to the provided (?:json|evidence|prompt|context))\b/i;

function checkCitations(
  ids: readonly string[],
  allowed: ReadonlySet<string>,
  label: string,
  errors: string[],
): void {
  for (const id of ids) {
    if (!allowed.has(id)) {
      errors.push(`${label} references unknown source "${id}"`);
    }
  }
}

function checkProse(texts: readonly string[], label: string, errors: string[]): void {
  for (const text of texts) {
    const match = AI_META_RE.exec(text);
    if (match) {
      errors.push(`${label} contains forbidden meta-phrase "${match[0]}"`);
    }
  }
}

function checkUniqueTargets<T extends { citations: readonly string[] }>(
  items: readonly T[],
  keyOf: (item: T) => string,
  allowedIds: ReadonlySet<string>,
  allowedSources: ReadonlySet<string>,
  kind: string,
  errors: string[],
): void {
  const seen = new Set<string>();
  for (const item of items) {
    const id = keyOf(item);
    if (!allowedIds.has(id)) {
      errors.push(`Unknown ${kind} "${id}"`);
    } else if (seen.has(id)) {
      errors.push(`Duplicate ${kind} "${id}"`);
    }
    seen.add(id);
    checkCitations(item.citations, allowedSources, `${kind} "${id}"`, errors);
  }
}

function checkOptionalOverlayFields(
  overlay: SynthesisOverlay,
  allowedSources: ReadonlySet<string>,
  errors: string[],
): void {
  if (overlay.historiographicalNote !== undefined) {
    checkProse([overlay.historiographicalNote], "historiographicalNote", errors);
  }

  const seenLangs = new Set<string>();
  for (const item of overlay.multilingualContrasts ?? []) {
    if (seenLangs.has(item.lang)) {
      errors.push(`Duplicate multilingualContrast lang "${item.lang}"`);
    }
    seenLangs.add(item.lang);
    checkProse([item.englishContrast], `multilingualContrast "${item.lang}"`, errors);
  }

  const seenFacets = new Set<string>();
  for (const briefing of overlay.facetBriefings ?? []) {
    if (seenFacets.has(briefing.facet)) {
      errors.push(`Duplicate facetBriefing "${briefing.facet}"`);
    }
    seenFacets.add(briefing.facet);
    checkCitations(briefing.citations, allowedSources, `facetBriefing "${briefing.facet}"`, errors);
    checkProse([briefing.headline, briefing.summary], `facetBriefing "${briefing.facet}"`, errors);
  }
}

export function verifySynthesisOverlay(
  overlay: SynthesisOverlay,
  allowed: {
    sourceIds: ReadonlySet<string>;
    arcIds: ReadonlySet<string>;
    entityIds: ReadonlySet<string>;
  },
): { ok: true } | { ok: false; errors: string[] } {
  const errors: string[] = [];

  checkCitations(overlay.historianIntro.citations, allowed.sourceIds, "historianIntro", errors);
  checkProse(
    [
      overlay.historianIntro.headline,
      ...overlay.historianIntro.paragraphs,
      ...overlay.historianIntro.watchFor,
    ],
    "historianIntro",
    errors,
  );

  checkOptionalOverlayFields(overlay, allowed.sourceIds, errors);

  checkUniqueTargets(
    overlay.connectionInsights,
    (c) => c.arcId,
    allowed.arcIds,
    allowed.sourceIds,
    "arcId",
    errors,
  );
  for (const conn of overlay.connectionInsights) {
    checkProse([conn.summary], `connection "${conn.arcId}"`, errors);
  }

  checkUniqueTargets(
    overlay.entityBlurbs,
    (e) => e.entityId,
    allowed.entityIds,
    allowed.sourceIds,
    "entityId",
    errors,
  );
  for (const ent of overlay.entityBlurbs) {
    checkProse([ent.shortBlurb, ent.longBlurb], `entity "${ent.entityId}"`, errors);
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}
