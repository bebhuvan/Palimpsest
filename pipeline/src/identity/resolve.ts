// Identity decision engine (P1 ⑭): pure, offline. Turns candidate Wikidata
// items for one door into a decision — auto_accept only when a single honest
// candidate survives the filters; ambiguity proposes; emptiness is none. The
// queue is a data file; `identity decide` merges owner choices into the
// committed decisions file. No model, no guessing: identity is structure.
import type { EntityDecisionFile } from "../compose/entity";

export interface Candidate {
  qid: string;
  label: string;
  description?: string;
  /** Wikidata search match type ("exact", "label", "alias", …). */
  matchType?: string;
}

export type Decision = "auto_accept" | "propose" | "none";

export interface CandidateDecision {
  decision: Decision;
  chosen?: Candidate;
  /** The candidates that survived filtering, ranked, for the queue. */
  kept: Candidate[];
  reason: string;
}

/** Description fragments that mark a search hit as not-a-record (dab pages,
 * Wikimedia maintenance items). Dropping these is filtering, not accommodation:
 * they are definitionally not the entity. */
const NOT_AN_ENTITY = [
  /wikimedia (disambiguation|list|template|category)/i,
  /disambiguation page/i,
  /wikimedia/i,
  /wikipedia/i,
];

function isRecordCandidate(c: Candidate): boolean {
  if (!c.description) return true;
  return !NOT_AN_ENTITY.some((re) => re.test(c.description ?? ""));
}

/** Rank: exact label match first, then the strongest match type. */
function rank(c: Candidate, label: string): number {
  const exact = c.label.trim().localeCompare(label.trim(), "en", { sensitivity: "base" }) === 0;
  const matchBonus = c.matchType === "exact" ? 2 : c.matchType === "label" ? 1 : 0;
  return (exact ? 4 : 0) + matchBonus;
}

/**
 * Decide from search candidates for one door. Auto-accept is a deterministic
 * identifier-level match: after filtering, exactly one candidate remains.
 * Anything else proposes (or is none) — the queue, then the owner.
 */
export function decideFromCandidates(candidates: Candidate[], label: string): CandidateDecision {
  const kept = candidates.filter(isRecordCandidate).sort((a, b) => rank(b, label) - rank(a, label));
  if (kept.length === 0) {
    return { decision: "none", kept, reason: "no record-shaped candidate survived filtering" };
  }
  if (kept.length === 1) {
    const only = kept[0]!;
    if (rank(only, label) >= 1) {
      return {
        decision: "auto_accept",
        chosen: only,
        kept,
        // ⑭ calibration: match-type agreement, not label agreement — say so.
        reason: "sole surviving candidate with match-type agreement (⑭ calibration)",
      };
    }
    return {
      decision: "propose",
      kept,
      reason: "sole survivor shares nothing with the label — fuzzy search noise",
    };
  }
  // Multiple survivors: auto-accept only if the top candidate uniquely carries
  // an exact label match and no other survivor is also exact.
  const top = kept[0]!;
  if (rank(top, label) >= 4 && rank(kept[1]!, label) < 4) {
    return {
      decision: "auto_accept",
      chosen: top,
      kept,
      reason: "unique exact-label match among survivors",
    };
  }
  return {
    decision: "propose",
    kept,
    reason: `${kept.length} candidates survive; disambiguation required`,
  };
}

export const IDENTITY_QUEUE_FORMAT = "palimpsest-identity-queue-v1";

export interface QueueEntry {
  slug: string;
  name: string;
  kind: string;
  status: "propose" | "none";
  reason: string;
  candidates: Candidate[];
}

export interface QueueFile {
  format: string;
  generatedAt: string;
  entries: QueueEntry[];
}

/** Merge an owner decision into the committed decisions file (pure). A null
 * qid RETIRES the identity (strips every identity field) while keeping the
 * editorial fields — retiring a bad auto-accept must not be a silent no-op. */
export function applyDecision(
  file: EntityDecisionFile,
  slug: string,
  decision: {
    qid: string | null;
    wikipediaTitle?: string;
    resolvedVia?: "label" | "owner" | "p1584";
  },
): EntityDecisionFile {
  const existing = file.overrides[slug];
  if (decision.qid === null) {
    if (!existing || existing.qid === undefined) return file;
    const { qid, resolvedVia, wikipediaTitle, pleiadesId, ...editorial } = existing;
    void qid;
    void resolvedVia;
    void wikipediaTitle;
    void pleiadesId;
    return { ...file, overrides: { ...file.overrides, [slug]: editorial } };
  }
  const entry = { ...existing };
  entry.qid = decision.qid;
  entry.resolvedVia = decision.resolvedVia ?? "owner";
  if (decision.wikipediaTitle) entry.wikipediaTitle = decision.wikipediaTitle;
  return { ...file, overrides: { ...file.overrides, [slug]: entry } };
}
