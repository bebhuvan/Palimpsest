// Place-dossier compiler (SP4 pilot): deterministic structure around
// model-written prose. The lane writes each chapter's narrative cell under
// sentence-scope I7 gates (prose/dossier); this module owns what is never
// model output — the chapter order (the closed set's order), the cell's
// published shape bounds, and the internal doors, attached at verified
// character offsets (I7: models never write URLs). Output is schema-parsed
// before return (I6); a failed bound refuses the chapter, never trims it.

import type { DossierChapterId, DossierProse, PlaceDossier } from "@palimpsest/contracts";
import { DOSSIER_CHAPTERS } from "@palimpsest/contracts";
import { PlaceDossierSchema } from "@palimpsest/contracts/schemas";
import { placeChapterShapeReasons } from "@palimpsest/llm";

/** A published record the dossier prose may open: display name + door. */
export interface LinkableName {
  name: string;
  door: string;
}

/** One chapter cell as the lane wrote it (the run file's shape). */
export interface DossierChapterInput {
  id: DossierChapterId;
  overview: string;
  shortAnswer: string;
  paragraphs: string[];
  revision: string;
  evidenceChecksum: string;
}

export interface DossierProvenance {
  generatedAt: string;
  promptVersion: string;
  model: string;
  /** The adopted run's full-sample audit rate (I8, as audited). */
  fusedPer100: number;
}

/** Minimum linkable-name length: two-letter matches ("Wu") spray noise without
 * ever being unambiguous in prose. */
const MIN_LINK_NAME = 3;
const WORD_CHAR = /[\p{L}\p{N}]/u;

/**
 * Attach internal doors at verified character offsets (I7). Deterministic:
 * longest name first, so "Constantine XI Palaiologos" wins the span before
 * "Constantine"; word-boundary guarded, so "Orban" never matches inside
 * "Orbanes"; one link per name per field (every named thing is a door; the
 * prose does not turn into link soup); overlapping spans are refused. The
 * output's text is the input's exact bytes — offsets are into it.
 */
export function attachProseLinks(text: string, names: LinkableName[]): DossierProse {
  const candidates = [...names]
    .filter((entry) => entry.name.length >= MIN_LINK_NAME)
    .sort((a, b) => b.name.length - a.name.length || a.name.localeCompare(b.name));
  const claimed: Array<{ start: number; end: number; door: string; name: string }> = [];
  for (const candidate of candidates) {
    let from = 0;
    while (true) {
      const at = text.indexOf(candidate.name, from);
      if (at === -1) break;
      from = at + 1;
      const end = at + candidate.name.length;
      if (WORD_CHAR.test(text.slice(at - 1, at)) || WORD_CHAR.test(text.slice(end, end + 1))) {
        continue;
      }
      if (claimed.some((span) => at < span.end && end > span.start)) continue;
      claimed.push({ start: at, end, door: candidate.door, name: candidate.name });
      break; // one door per name per field
    }
  }
  claimed.sort((a, b) => a.start - b.start);
  return {
    text,
    links: claimed.map((span) => ({
      text: span.name,
      offset: span.start,
      door: span.door,
    })),
  };
}

/**
 * Compile one place's narrative dossier from the lane's chapter cells. The
 * canonical chapter order is the closed set's; a chapter outside it, a
 * duplicate, a cell that misses V1's published shape bounds, or an empty
 * dossier throws (fail-closed — the caller skips the place or drops the
 * chapter, never pads it).
 */
export function compilePlaceDossier(opts: {
  chapters: DossierChapterInput[];
  linkables: LinkableName[];
  provenance: DossierProvenance;
}): PlaceDossier {
  const seen = new Set<string>();
  for (const chapter of opts.chapters) {
    if (!(DOSSIER_CHAPTERS as readonly string[]).includes(chapter.id)) {
      throw new Error(`dossier: chapter ${chapter.id} is outside the closed set`);
    }
    if (seen.has(chapter.id)) {
      throw new Error(`dossier: chapter ${chapter.id} appears twice — one cell per chapter`);
    }
    seen.add(chapter.id);
    const reasons = placeChapterShapeReasons(chapter);
    if (reasons.length > 0) {
      throw new Error(`dossier chapter ${chapter.id}: ${reasons.join("; ")}`);
    }
  }
  if (opts.chapters.length === 0) {
    throw new Error("dossier: no chapters to compile — an empty dossier is not published");
  }
  const order = new Map(DOSSIER_CHAPTERS.map((id, index) => [id, index]));
  const chapters = [...opts.chapters]
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .map((chapter) => ({
      id: chapter.id,
      revision: chapter.revision,
      evidenceChecksum: chapter.evidenceChecksum,
      cell: {
        overview: attachProseLinks(chapter.overview, opts.linkables),
        shortAnswer: attachProseLinks(chapter.shortAnswer, opts.linkables),
        paragraphs: chapter.paragraphs.map((paragraph) =>
          attachProseLinks(paragraph, opts.linkables),
        ),
      },
    }));
  return PlaceDossierSchema.parse({ ...opts.provenance, chapters });
}
