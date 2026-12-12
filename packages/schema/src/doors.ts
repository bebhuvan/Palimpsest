import type { EntitySummary } from "./atlas.ts";
import type { WikiLink } from "./provenance.ts";

export type TextSegment =
  | { kind: "text"; text: string }
  | { kind: "door"; text: string; slug: string }
  | { kind: "wiki"; text: string; url: string };

const WORD_CHAR = /[\p{L}\p{N}]/u;
const SKIP_INLINE_WIKI_LABELS = new Set(["world history encyclopedia"]);
const WIKILINK_BRACKET_RE = /\[\[([^[\]|]+?)(?:\|([^[\]]+?))?\]\]/g;

type CandidateTarget = { kind: "door"; slug: string } | { kind: "wiki"; url: string };

interface CandidateTerm {
  lower: string;
  key: string;
  priority: 1 | 2;
  target: CandidateTarget;
}

function isWordBoundary(text: string, idx: number): boolean {
  const ch = text[idx];
  return ch === undefined || !WORD_CHAR.test(ch);
}

function pushDoorTerms(out: CandidateTerm[], doors: readonly EntitySummary[]): void {
  for (const door of doors) {
    const names = [door.name, ...(door.aliases ?? [])];
    for (const raw of names) {
      const clean = raw.trim();
      if (clean.length >= 4) {
        out.push({
          lower: clean.toLowerCase(),
          key: door.slug,
          priority: 1,
          target: { kind: "door", slug: door.slug },
        });
      }
    }
  }
}

function pushWikiTerms(out: CandidateTerm[], wikiLinks: readonly WikiLink[]): void {
  for (const link of wikiLinks) {
    const clean = link.label.trim();
    const lower = clean.toLowerCase();
    if (clean.length < 4 || SKIP_INLINE_WIKI_LABELS.has(lower)) continue;
    out.push({
      lower,
      key: `wiki:${link.url}`,
      priority: 2,
      target: { kind: "wiki", url: link.url },
    });
  }
}

function collectCandidates(
  doors: readonly EntitySummary[],
  wikiLinks: readonly WikiLink[],
): CandidateTerm[] {
  const terms: CandidateTerm[] = [];
  pushDoorTerms(terms, doors);
  pushWikiTerms(terms, wikiLinks);
  return terms.sort((a, b) => a.priority - b.priority || b.lower.length - a.lower.length);
}

function findBoundaryHit(lowerText: string, lowerTerm: string, fromIdx: number): number {
  let pos = fromIdx;
  while (pos < lowerText.length) {
    const idx = lowerText.indexOf(lowerTerm, pos);
    if (idx < 0) return -1;
    if (isWordBoundary(lowerText, idx - 1) && isWordBoundary(lowerText, idx + lowerTerm.length)) {
      return idx;
    }
    pos = idx + 1;
  }
  return -1;
}

interface BestHit {
  start: number;
  end: number;
  term: CandidateTerm;
}

function isBetterHit(candidate: BestHit, best: BestHit | undefined): boolean {
  if (!best) return true;
  if (candidate.start !== best.start) return candidate.start < best.start;
  if (candidate.term.priority !== best.term.priority) {
    return candidate.term.priority < best.term.priority;
  }
  return candidate.end - candidate.start > best.end - best.start;
}

function findNextMatch(
  lowerText: string,
  terms: readonly CandidateTerm[],
  linked: ReadonlySet<string>,
  fromIdx: number,
): BestHit | undefined {
  let best: BestHit | undefined;
  for (const term of terms) {
    if (linked.has(term.key)) continue;
    const idx = findBoundaryHit(lowerText, term.lower, fromIdx);
    if (idx < 0) continue;
    const hit: BestHit = { start: idx, end: idx + term.lower.length, term };
    if (isBetterHit(hit, best)) best = hit;
  }
  return best;
}

function toSegment(slice: string, target: CandidateTarget): TextSegment {
  return target.kind === "door"
    ? { kind: "door", text: slice, slug: target.slug }
    : { kind: "wiki", text: slice, url: target.url };
}

function segmentPlainSpan(
  text: string,
  terms: readonly CandidateTerm[],
  alreadyLinked: Set<string>,
): TextSegment[] {
  if (text.length === 0) return [];
  if (terms.length === 0) return [{ kind: "text", text }];
  const lowerText = text.toLowerCase();
  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const hit = findNextMatch(lowerText, terms, alreadyLinked, cursor);
    if (!hit) break;
    if (hit.start > cursor) {
      segments.push({ kind: "text", text: text.slice(cursor, hit.start) });
    }
    alreadyLinked.add(hit.term.key);
    segments.push(toSegment(text.slice(hit.start, hit.end), hit.term.target));
    cursor = hit.end;
  }
  if (cursor < text.length) segments.push({ kind: "text", text: text.slice(cursor) });
  return segments;
}

function resolveExplicitBracket(
  rawTarget: string,
  display: string,
  terms: readonly CandidateTerm[],
  alreadyLinked: Set<string>,
): TextSegment {
  const keys = [rawTarget.trim().toLowerCase(), display.trim().toLowerCase()];
  for (const key of keys) {
    const match = terms.find((t) => t.lower === key);
    if (match && !alreadyLinked.has(match.key)) {
      alreadyLinked.add(match.key);
      return toSegment(display, match.target);
    }
  }
  return { kind: "text", text: display };
}

/**
 * Split narrative prose into plain spans, first-occurrence internal entity doors (priority 1),
 * and verified inline Wikipedia/archive links (priority 2), unwrapping optional `[[Target|text]]` syntax.
 */
export function segmentTextWithDoors(
  text: string,
  doors: readonly EntitySummary[],
  alreadyLinked = new Set<string>(),
  wikiLinks: readonly WikiLink[] = [],
): TextSegment[] {
  if (text.length === 0) return [{ kind: "text", text }];
  const terms = collectCandidates(doors, wikiLinks);
  if (!text.includes("[[")) {
    const segs = segmentPlainSpan(text, terms, alreadyLinked);
    return segs.length > 0 ? segs : [{ kind: "text", text }];
  }

  const out: TextSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(WIKILINK_BRACKET_RE)) {
    const start = match.index ?? 0;
    if (start > cursor) {
      out.push(...segmentPlainSpan(text.slice(cursor, start), terms, alreadyLinked));
    }
    const target = match[1] ?? "";
    const display = (match[2] ?? target).trim();
    if (display) out.push(resolveExplicitBracket(target, display, terms, alreadyLinked));
    cursor = start + match[0].length;
  }
  if (cursor < text.length) {
    out.push(...segmentPlainSpan(text.slice(cursor), terms, alreadyLinked));
  }
  return out.length > 0 ? out : [{ kind: "text", text }];
}
