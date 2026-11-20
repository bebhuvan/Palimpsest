import type { EntitySummary } from "./atlas.ts";

export type TextSegment =
  | { kind: "text"; text: string }
  | { kind: "door"; text: string; slug: string };

const WORD_CHAR = /[\p{L}\p{N}]/u;

interface DoorTerm {
  term: string;
  slug: string;
}

function isWordBoundary(text: string, idx: number): boolean {
  const ch = text[idx];
  return ch === undefined || !WORD_CHAR.test(ch);
}

function collectTerms(doors: readonly EntitySummary[]): DoorTerm[] {
  const terms: DoorTerm[] = [];
  for (const door of doors) {
    terms.push({ term: door.name, slug: door.slug });
    for (const alias of door.aliases ?? []) {
      terms.push({ term: alias, slug: door.slug });
    }
  }
  return terms.filter((t) => t.term.length >= 4).sort((a, b) => b.term.length - a.term.length);
}

function findTermAtBoundary(text: string, term: string, fromIdx: number): number {
  let searchAt = fromIdx;
  while (searchAt < text.length) {
    const idx = text.indexOf(term, searchAt);
    if (idx < 0) return -1;
    if (isWordBoundary(text, idx - 1) && isWordBoundary(text, idx + term.length)) return idx;
    searchAt = idx + 1;
  }
  return -1;
}

function findNextMatch(
  text: string,
  terms: readonly DoorTerm[],
  linked: Set<string>,
  fromIdx: number,
): { start: number; end: number; slug: string } | undefined {
  let best: { start: number; end: number; slug: string } | undefined;
  for (const { term, slug } of terms) {
    if (linked.has(slug)) continue;
    const idx = findTermAtBoundary(text, term, fromIdx);
    if (idx < 0) continue;
    const end = idx + term.length;
    if (!best || idx < best.start || (idx === best.start && term.length > best.end - best.start)) {
      best = { start: idx, end, slug };
    }
  }
  return best;
}

/** Split narrative prose into plain spans and first-occurrence whole-word interactive entity doors. */
export function segmentTextWithDoors(
  text: string,
  doors: readonly EntitySummary[],
  alreadyLinked = new Set<string>(),
): TextSegment[] {
  if (doors.length === 0 || text.length === 0) return [{ kind: "text", text }];
  const terms = collectTerms(doors);
  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const hit = findNextMatch(text, terms, alreadyLinked, cursor);
    if (!hit) break;
    if (hit.start > cursor) {
      segments.push({ kind: "text", text: text.slice(cursor, hit.start) });
    }
    alreadyLinked.add(hit.slug);
    segments.push({ kind: "door", text: text.slice(hit.start, hit.end), slug: hit.slug });
    cursor = hit.end;
  }

  if (cursor < text.length) segments.push({ kind: "text", text: text.slice(cursor) });
  return segments.length > 0 ? segments : [{ kind: "text", text }];
}
