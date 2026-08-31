// Corpus admission (P2 ⑯): which entities the pipeline tracks, decided once
// and committed as a build input (fixtures/corpus/entity-corpus.json) — the
// plan's "top entities by prominence plus a 15% weirdness quota of curated
// low-prominence high-narrative picks". The acquirer (graph/acquire.ts) owns
// the per-kind prominence cuts; this module is pure bookkeeping: merge
// branches, join the owner's picks, account for the quota honestly — nothing
// backfills a reserved slot, and an unfilled quota is a visible gap, not a
// famous face. Identity is native (candidates carry QIDs); no resolution pass.
import { ENTITY_KINDS, type EntityKind } from "@palimpsest/contracts";

export const CORPUS_FORMAT = "palimpsest-entity-corpus-v1";
export const WEIRD_LIST_FORMAT = "palimpsest-weird-list-v1";

/** One row of the acquired candidate snapshot (graph/acquire.ts): a Wikidata
 * item with its Wikipedia sitelink count (the prominence measure V1's
 * chronicle_subjects.py used) and the kind its band declared. */
export interface CorpusCandidate {
  qid: string;
  label: string;
  kind: EntityKind;
  sitelinks: number;
  enwikiTitle?: string;
  /** Inclusive span years in repo convention (BCE negative, no year zero). */
  startYear?: number;
  endYear?: number;
  /** Set by the acquirer when this row exists ONLY because the weird list
   * asked for it (it sits below every band). */
  weirdFetched?: boolean;
}

/** One owner-curated pick (fixtures/corpus/weird-list.json): a QID plus the
 * reason it earns a seat no rank would give it. */
export interface WeirdPick {
  qid: string;
  why: string;
}

export interface WeirdList {
  format: string;
  note?: string;
  picks: WeirdPick[];
}

export interface CorpusEntity {
  qid: string;
  name: string;
  kind: EntityKind;
  admittedVia: "prominence" | "weird";
  sitelinks: number;
  enwikiTitle?: string;
  startYear?: number;
  endYear?: number;
  /** The owner's reason, carried on every pick (band-cut or weird). */
  why?: string;
}

export interface AdmittedCorpus {
  format: string;
  frozenAt: string;
  target: number;
  quota: { target: number; filled: number; reserved: number };
  entities: CorpusEntity[];
}

/** The reserved weird share of the corpus target (15% per the plan). */
export function weirdQuotaTarget(totalTarget: number): number {
  return Math.round(totalTarget * 0.15);
}

/** Kind precedence for a candidate matching multiple bands — the same
 * specificity order compose/entity.ts uses for mention hints: a wrong fine
 * kind is a false claim, so the most specific context wins. */
export const KIND_PRECEDENCE: Record<EntityKind, number> = {
  epidemic: 1,
  work: 2,
  structure: 3,
  conflict: 4,
  person: 5,
  polity: 6,
  place: 7,
  event: 8,
};

const qidNumber = (qid: string): number => Number(qid.slice(1));

/** The most specific kind among candidates that matched multiple bands — a
 * wrong fine kind is a false claim, so the most specific context wins. */
export function mostSpecificKind(kinds: Set<EntityKind>): EntityKind {
  const ranked = [...kinds].sort((a, b) => KIND_PRECEDENCE[a] - KIND_PRECEDENCE[b]);
  const kind = ranked[0];
  if (!kind) throw new Error("a candidate matched no kind — cannot classify");
  return kind;
}

function mergeBranches(candidates: CorpusCandidate[]): CorpusCandidate[] {
  const byQid = new Map<string, CorpusCandidate & { branches: Set<EntityKind> }>();
  for (const row of candidates) {
    if (!ENTITY_KINDS.includes(row.kind)) {
      throw new Error(`corpus candidates: row ${row.qid} carries unmapped kind "${row.kind}"`);
    }
    const existing = byQid.get(row.qid);
    if (!existing) {
      byQid.set(row.qid, { ...row, branches: new Set([row.kind]) });
      continue;
    }
    existing.branches.add(row.kind);
    existing.sitelinks = Math.max(existing.sitelinks, row.sitelinks);
    if (!existing.label && row.label) existing.label = row.label;
    if (!existing.enwikiTitle && row.enwikiTitle) existing.enwikiTitle = row.enwikiTitle;
    if (existing.startYear === undefined) existing.startYear = row.startYear;
    if (existing.endYear === undefined) existing.endYear = row.endYear;
  }
  return [...byQid.values()].map((row) => ({
    qid: row.qid,
    label: row.label,
    kind: mostSpecificKind(row.branches),
    sitelinks: row.sitelinks,
    ...(row.enwikiTitle ? { enwikiTitle: row.enwikiTitle } : {}),
    ...(row.startYear !== undefined ? { startYear: row.startYear } : {}),
    ...(row.endYear !== undefined ? { endYear: row.endYear } : {}),
    ...(row.weirdFetched ? { weirdFetched: true } : {}),
  }));
}

/**
 * Admit the corpus: every band-cut candidate joins as prominence; the owner's
 * weird picks join against the snapshot — picks the bands already caught are
 * admitted once as prominence (why carried, no quota consumed), the rest
 * occupy reserved seats.
 */
export function admitCorpus(
  candidates: CorpusCandidate[],
  weirdList: WeirdList,
  opts: { target: number; now: string; minProminence?: number },
): AdmittedCorpus {
  if (weirdList.format !== WEIRD_LIST_FORMAT) {
    throw new Error(`weird list: expected format ${WEIRD_LIST_FORMAT}, got ${weirdList.format}`);
  }
  if (opts.target <= 0) throw new Error("corpus target must be positive");

  const quotaTarget = weirdQuotaTarget(opts.target);
  const merged = mergeBranches(candidates);
  const bandRows = merged.filter((row) => !row.weirdFetched).length;
  const floor = opts.target - quotaTarget;
  if (bandRows < (opts.minProminence ?? floor)) {
    throw new Error(
      `corpus: snapshot holds ${bandRows} band-cut candidates, the prominence floor needs ${opts.minProminence ?? floor} — rerun \`corpus acquire\``,
    );
  }

  const picks = weirdList.picks;
  const seenPicks = new Set<string>();
  for (const pick of picks) {
    if (seenPicks.has(pick.qid)) {
      throw new Error(
        `weird list: duplicate pick ${pick.qid} (a committed list with a dup is a typo)`,
      );
    }
    seenPicks.add(pick.qid);
  }
  const byQid = new Map(merged.map((row) => [row.qid, row]));
  for (const pick of picks) {
    if (!byQid.has(pick.qid)) {
      throw new Error(
        `weird pick ${pick.qid} is not in the candidate snapshot — rerun \`corpus acquire\``,
      );
    }
  }

  const entities: CorpusEntity[] = [];
  let filled = 0;
  for (const row of merged) {
    const pick = picks.find((p) => p.qid === row.qid);
    if (row.weirdFetched) {
      // The acquirer fetched this row only because the list asked; the pick
      // above must exist (checked) — anything else is list/snapshot drift.
      if (!pick) {
        throw new Error(
          `corpus: ${row.qid} was weird-fetched but no pick claims it — rerun \`corpus admit\` with the matching weird list`,
        );
      }
      entities.push(toEntity(row, "weird", pick.why));
      filled += 1;
      continue;
    }
    entities.push(toEntity(row, "prominence", pick?.why));
  }

  entities.sort((a, b) => qidNumber(a.qid) - qidNumber(b.qid));
  return {
    format: CORPUS_FORMAT,
    frozenAt: opts.now,
    target: opts.target,
    quota: { target: quotaTarget, filled, reserved: quotaTarget - filled },
    entities,
  };
}

function toEntity(row: CorpusCandidate, via: "prominence" | "weird", why?: string): CorpusEntity {
  const entity: CorpusEntity = {
    qid: row.qid,
    name: row.label,
    kind: row.kind,
    admittedVia: via,
    sitelinks: row.sitelinks,
  };
  if (row.enwikiTitle) entity.enwikiTitle = row.enwikiTitle;
  if (row.startYear !== undefined) entity.startYear = row.startYear;
  if (row.endYear !== undefined) entity.endYear = row.endYear;
  if (why) entity.why = why;
  return entity;
}

/**
 * Every claim a committed corpus file must satisfy for the harness (and CI)
 * to trust it: honest quota accounting, canonical order, closed kinds, a why
 * on every weird seat. Returns human-readable problems; empty means clean.
 */
export function corpusProblems(file: AdmittedCorpus): string[] {
  const problems: string[] = [];
  if (file.format !== CORPUS_FORMAT) {
    problems.push(`expected format ${CORPUS_FORMAT}, got ${String(file.format)}`);
  }
  if (file.target <= 0) problems.push("target must be positive");
  if (file.quota.target !== weirdQuotaTarget(file.target)) {
    problems.push(`quota target ${file.quota.target} is not 15% of corpus target ${file.target}`);
  }
  const weirdRows = file.entities.filter((e) => e.admittedVia === "weird");
  if (file.quota.filled !== weirdRows.length) {
    problems.push(
      `quota accounting lies: filled says ${file.quota.filled}, but ${weirdRows.length} weird rows exist`,
    );
  }
  if (file.quota.filled > file.quota.target) {
    problems.push(
      `quota overfilled: ${file.quota.filled} weird seats against a reservation of ${file.quota.target} — widen the corpus target or prune the list`,
    );
  }
  if (file.quota.reserved !== file.quota.target - file.quota.filled) {
    problems.push("reserved does not equal quota target minus filled");
  }
  const seen = new Set<string>();
  let previous = -1;
  for (const entity of file.entities) {
    if (!ENTITY_KINDS.includes(entity.kind)) {
      problems.push(`${entity.qid}: unknown kind "${entity.kind}"`);
    }
    if (!entity.name) problems.push(`${entity.qid}: empty name`);
    if (entity.admittedVia === "weird" && !entity.why) {
      problems.push(`${entity.qid}: weird seat without an owner why`);
    }
    if (seen.has(entity.qid)) problems.push(`duplicate entity ${entity.qid}`);
    seen.add(entity.qid);
    const n = Number(entity.qid.slice(1));
    if (!Number.isFinite(n)) problems.push(`${entity.qid}: not a QID`);
    else if (n < previous) problems.push(`${entity.qid}: breaks canonical order`);
    else previous = n;
  }
  return problems;
}
