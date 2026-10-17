import {
  bandById,
  type Chapter,
  type Dossier,
  type DossierUnit,
  type Paragraph,
} from "@palimpsest/contracts";

type Entry = Dossier["register"][number];

/** More than three notes crowd the margin past the paragraph's own height. */
const NOTES_PER_PARAGRAPH = 3;
/** Two dated events are a pair, not a sequence; a timeline earns its space from three. */
const SEQUENCE_MIN = 3;

export function paragraphKey(section: string, index: number): string {
  return `${section}:${index}`;
}

/**
 * Margin notes: each register record a paragraph names is set beside the paragraph that first
 * names it, so the reader meets the face or the date where the name appears. A record noted in
 * In view is not noted again; beyond that each chapter keeps its own count, so a figure two
 * chapters share is met in both, and a chapter's featured specimens never repeat as notes.
 * A place without a picture earns no note: its link is enough.
 */
export function sidenotes(dossier: Dossier): Map<string, Entry[]> {
  const byRecord = new Map(dossier.register.map((entry) => [entry.record, entry]));
  const notes = new Map<string, Entry[]>();
  const visit = (key: string, paragraph: Paragraph, seen: Set<string>) => {
    const here: Entry[] = [];
    const doors = [...paragraph.doors].sort((a, b) => a.start - b.start);
    for (const door of doors) {
      if (here.length >= NOTES_PER_PARAGRAPH) break;
      const entry = byRecord.get(door.record);
      if (entry === undefined || seen.has(door.record)) continue;
      seen.add(door.record);
      if (entry.kind === "place" && entry.image === undefined) continue;
      here.push(entry);
    }
    if (here.length > 0) notes.set(key, here);
  };
  const pageSeen = new Set<string>();
  for (const [index, paragraph] of dossier.inView.entries()) {
    visit(paragraphKey("inview", index), paragraph, pageSeen);
  }
  for (const chapter of dossier.chapters) {
    const seen = new Set([...pageSeen, ...(chapter.featured ?? [])]);
    for (const [index, paragraph] of chapter.paragraphs.entries()) {
      visit(paragraphKey(chapter.dimension, index), paragraph, seen);
    }
  }
  return notes;
}

/**
 * The chapter's events in date order, for its sequence strip: records the chapter names whose
 * dates place them inside the unit finely enough to order. A year page needs month or day
 * precision (a bare "1543" says nothing about order within 1543); a place-era needs the year.
 */
export function chapterSequence(chapter: Chapter, register: Entry[], unit: DossierUnit): Entry[] {
  const named = new Set([
    ...chapter.paragraphs.flatMap((paragraph) => paragraph.doors.map((door) => door.record)),
    ...(chapter.featured ?? []),
  ]);
  const placed = register.filter((entry) => named.has(entry.record) && ordered(entry, unit));
  if (placed.length < SEQUENCE_MIN) return [];
  return placed.sort((a, b) => sortKey(a) - sortKey(b) || a.heading.localeCompare(b.heading));
}

function ordered(entry: Entry, unit: DossierUnit): boolean {
  const date = entry.date;
  if (date === undefined) return false;
  if (unit.kind === "year") return date.year === unit.year && date.month !== undefined;
  const band = bandById(unit.band);
  const fine = date.precision === "year" || date.month !== undefined;
  return fine && date.year >= band.start && date.year <= band.end;
}

function sortKey(entry: Entry): number {
  const date = entry.date;
  if (date === undefined) return Number.POSITIVE_INFINITY;
  return date.year * 400 + (date.month ?? 0) * 32 + (date.day ?? 0);
}

const MONTH =
  "(January|February|March|April|May|June|July|August|September|October|November|December)";
/** "21 February 1543" or "February 21, 1543": a sentence that names a full date. */
const FULL_DATE = new RegExp(`\\b(\\d{1,2} ${MONTH} \\d{3,4}|${MONTH} \\d{1,2}, \\d{3,4})`);
const QUOTE_MIN = 90;
const QUOTE_MAX = 200;
/** Three plain paragraphs in a row is where a page starts to read as a wall. */
const QUOTE_RUN = 3;

/**
 * Pull quotes for long plain runs: in each run of three or more paragraphs with no visual
 * between them, the first sentence that names a full date (90–200 characters, no quotation of
 * its own) is set again in the margin beside a later paragraph of the run whose margin is empty,
 * preferring one at least two paragraphs on (else the nearest later, else the last empty one). Only the chapter's own gated prose is ever quoted.
 * Returns paragraph index → the sentence to set beside it.
 */
export function pullQuotes(
  texts: readonly string[],
  breaks: ReadonlySet<number>,
  marginEmpty: (index: number) => boolean,
): Map<number, string> {
  const quotes = new Map<number, string>();
  let run: number[] = [];
  for (let index = 0; index <= texts.length; index++) {
    if (index < texts.length && !breaks.has(index)) {
      run.push(index);
      continue;
    }
    if (run.length >= QUOTE_RUN) placeQuote(run, texts, marginEmpty, quotes);
    run = [];
  }
  return quotes;
}

function placeQuote(
  run: readonly number[],
  texts: readonly string[],
  marginEmpty: (index: number) => boolean,
  quotes: Map<number, string>,
): void {
  for (const source of run) {
    const sentence = splitSentencesSimple(texts[source] ?? "").find(
      (candidate) =>
        candidate.length >= QUOTE_MIN &&
        candidate.length <= QUOTE_MAX &&
        FULL_DATE.test(candidate) &&
        !candidate.includes("“"),
    );
    if (sentence === undefined) continue;
    const empty = run.filter((index) => index !== source && marginEmpty(index));
    // Two paragraphs on, the quote recalls the sentence; right beside it, it only echoes it.
    const slot =
      empty.find((index) => index > source + 1) ??
      empty.find((index) => index > source) ??
      empty.at(-1);
    if (slot !== undefined) quotes.set(slot, sentence);
    return;
  }
}

/** Sentence ends followed by a capital: enough for choosing a quote, never for gating prose. */
function splitSentencesSimple(text: string): string[] {
  return text.split(/(?<=[.!?])\s+(?=[A-Z])/);
}
