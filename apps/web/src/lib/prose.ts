import type { Paragraph } from "@palimpsest/contracts";

/**
 * One paragraph split at its verified door offsets. Doors are the only links in model text
 * (I7); everything outside a door stays plain text so the renderer never interprets it as
 * markup. Offsets are UTF-16 code units, matching the contract's own `.slice` validation, so
 * an astral character before a door shifts both bounds together.
 */
export type Segment =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "door"; readonly record: string; readonly value: string };

export function paragraphSegments(paragraph: Paragraph): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  for (const door of paragraph.doors) {
    if (door.start > cursor) {
      segments.push({ kind: "text", value: paragraph.text.slice(cursor, door.start) });
    }
    segments.push({
      kind: "door",
      record: door.record,
      value: paragraph.text.slice(door.start, door.end),
    });
    cursor = door.end;
  }
  if (cursor < paragraph.text.length) {
    segments.push({ kind: "text", value: paragraph.text.slice(cursor) });
  }
  return segments;
}

/**
 * Readers balk at model paragraphs that run long, so the renderer sets one above this many
 * words as several `<p>` elements split at sentence boundaries. Presentation only: no word is
 * added, removed or reordered, so door offsets (I7) stay true.
 */
export const PARAGRAPH_SPLIT_WORDS = 110;

/** A split may never leave a part shorter than this: two stubs read worse than one long block. */
const MIN_PART_WORDS = 35;

const SENTENCE_ENDS = ".!?";
const CLOSERS = '"”’)]';
const OPENERS = "\"“‘'";

/** Quote and bracket characters that may sit in front of a word without being part of it. */
const ABBREVIATION_PREFIXES = `${OPENERS}([{`;
const ABBREVIATIONS = new Set([
  "c.",
  "ca.",
  "St.",
  "Mr.",
  "Dr.",
  "Gen.",
  "Lt.",
  "Capt.",
  "Sr.",
  "Jr.",
  "vs.",
  "No.",
  "Mt.",
  "Ft.",
]);

type TextSegment = Extract<Segment, { kind: "text" }>;

/** Where a text segment's value begins in the concatenated paragraph text. */
interface Span {
  readonly start: number;
  readonly segment: TextSegment;
}

/** Laid out for boundary checks: the whole paragraph text plus where each text segment sits in it. */
interface Layout {
  readonly concat: string;
  readonly spans: Span[];
}

/** One validated sentence boundary in the concatenated paragraph text. */
interface Boundary {
  readonly dot: number;
  /** Index just after the punctuation and any closing quote or bracket. */
  readonly closer: number;
  /** Index of the first character of the next sentence. */
  readonly next: number;
}

/** A chosen boundary, expressed as slices of the text segment that hosts it. */
interface Cut {
  readonly segment: TextSegment;
  readonly before: string;
  readonly after: string;
  readonly wordsInFirst: number;
}

function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}

function isWhitespace(ch: string): boolean {
  return /\s/.test(ch);
}

/** The word ending at a sentence-ending dot, used to reject abbreviated titles and initials. */
function precedingToken(concat: string, dot: number): string {
  let start = dot;
  while (start > 0 && !isWhitespace(concat.charAt(start - 1))) start--;
  // A quote or bracket before the token belongs to the surrounding prose, not the token:
  // without this, `"St.` and `(Mr.` would read as ordinary words and split the sentence.
  while (start < dot && ABBREVIATION_PREFIXES.includes(concat.charAt(start))) start++;
  return concat.slice(start, dot + 1);
}

/**
 * Titles, single-capital initials and dotted abbreviations ("meet Dr. Rao", "J. Smith", "the U.S.
 * Army", "e.g. Goa") never end a sentence. Refusing a true sentence end after "U.S." only keeps
 * a paragraph whole there, which is the safe way to be wrong.
 */
function isAbbreviation(token: string): boolean {
  return ABBREVIATIONS.has(token) || /^[A-Z]\.$/.test(token) || /^\S+\.\S*\.$/.test(token);
}

function skipClosers(concat: string, index: number): number {
  // charAt past the end returns "" and includes("") is true, so the length bound is required.
  let end = index;
  while (end < concat.length && CLOSERS.includes(concat.charAt(end))) end++;
  return end;
}

/** Whitespace then an uppercase letter, digit or opening quote marks a next sentence; else none. */
function nextSentenceStart(concat: string, closer: number): number | undefined {
  let next = closer;
  if (!isWhitespace(concat.charAt(next))) return undefined;
  while (isWhitespace(concat.charAt(next))) next++;
  const ch = concat.charAt(next);
  const startsSentence = ch !== "" && (OPENERS.includes(ch) || /\d/.test(ch) || /\p{Lu}/u.test(ch));
  return startsSentence ? next : undefined;
}

function findBoundaries(concat: string): Boundary[] {
  const found: Boundary[] = [];
  for (let i = 0; i < concat.length; i++) {
    if (!SENTENCE_ENDS.includes(concat.charAt(i))) continue;
    if (isAbbreviation(precedingToken(concat, i))) continue;
    const closer = skipClosers(concat, i + 1);
    const next = nextSentenceStart(concat, closer);
    if (next === undefined) continue;
    found.push({ dot: i, closer, next });
  }
  return found;
}

/**
 * The paragraph text includes door values so word positions stay true across doors, while a
 * boundary run may only be hosted by one text segment — a cut would never split a door.
 */
function layout(segments: readonly Segment[]): Layout {
  let concat = "";
  const spans: Span[] = [];
  for (const segment of segments) {
    if (segment.kind === "text") spans.push({ start: concat.length, segment });
    concat += segment.value;
  }
  return { concat, spans };
}

function hostingSpan(layout: Layout, boundary: Boundary): Span | undefined {
  let host: Span | undefined;
  for (const span of layout.spans) {
    if (span.start <= boundary.dot && boundary.dot < span.start + span.segment.value.length) {
      host = span;
      break;
    }
  }
  if (!host) return undefined;
  const end = host.start + host.segment.value.length;
  // The next sentence may open on a door: the boundary run then ends exactly at the text
  // segment's edge and the door starts part two whole. Beyond that edge the run would fall
  // inside a door, which a cut must never do.
  return boundary.next <= end ? host : undefined;
}

function chooseCut(layout: Layout, total: number): Cut | undefined {
  let best: Cut | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const boundary of findBoundaries(layout.concat)) {
    const span = hostingSpan(layout, boundary);
    if (!span) continue;
    const wordsInFirst = wordCount(layout.concat.slice(0, boundary.closer));
    if (wordsInFirst < MIN_PART_WORDS || total - wordsInFirst < MIN_PART_WORDS) continue;
    const distance = Math.abs(wordsInFirst - total / 2);
    if (distance >= bestDistance) continue;
    bestDistance = distance;
    best = {
      segment: span.segment,
      before: span.segment.value.slice(0, boundary.closer - span.start),
      after: span.segment.value.slice(boundary.next - span.start),
      wordsInFirst,
    };
  }
  return best;
}

/** Splits the hosting text segment at the cut; everything before it joins part one. */
function cutAt(segments: readonly Segment[], cut: Cut): [Segment[], Segment[]] {
  const first: Segment[] = [];
  const second: Segment[] = [];
  let cutDone = false;
  for (const segment of segments) {
    if (!cutDone && segment === cut.segment) {
      cutDone = true;
      // A sentence that opens on the next segment leaves the "after" side empty; a blank text
      // segment would only add noise to the rendered paragraph.
      if (cut.before !== "") first.push({ kind: "text", value: cut.before });
      if (cut.after !== "") second.push({ kind: "text", value: cut.after });
    } else if (cutDone) {
      second.push(segment);
    } else {
      first.push(segment);
    }
  }
  return [first, second];
}

/**
 * Splits a paragraph's segments at sentence boundaries so each part reads as one `<p>`. The
 * whitespace run at each cut is dropped from both sides, so joining the parts with single
 * spaces rebuilds the original text; door values and order are untouched.
 */
export function splitParagraph(segments: Segment[]): Segment[][] {
  const current = layout(segments);
  const total = wordCount(current.concat);
  if (total <= PARAGRAPH_SPLIT_WORDS) return [segments];
  const cut = chooseCut(current, total);
  if (!cut) return [segments];
  const [first, second] = cutAt(segments, cut);
  return [...splitParagraph(first), ...splitParagraph(second)];
}

/** Where a page's doors lead. Components ask it; the page decides where notes live. */
export interface Doors {
  href(record: string): string | undefined;
}

/**
 * Doors into a unit's register: a name whose record has a register note opens that note on the
 * register page (`registerPath`, or "" on the register page itself, where the note is an anchor
 * away). The compiler opens doors to every candidate's record and most have no note, so a door
 * with nowhere to go renders as plain text. Record pages, when they exist, change only this.
 */
export function registerDoors(records: Iterable<string>, registerPath: string): Doors {
  const known = new Set(records);
  return { href: (record) => (known.has(record) ? `${registerPath}#${record}` : undefined) };
}

/** Outside a page that sets its doors, a name opens nothing. */
export const NO_DOORS: Doors = { href: () => undefined };

/** The context key under which a page shares its doors. */
export const DOORS = Symbol("doors");
