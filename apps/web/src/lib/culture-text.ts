/* Two kinds of "excerpt" are not the work at all: a scanner's library notice ("This is a digital
   copy of a book…") and OCR that came out as noise. The page shows no excerpt rather than either;
   the pipeline should stop collecting them (reported to the data side). */
const SCAN_NOTICE = /^\W*(?:google\s+)?this is a digital copy of a book|digitized by google/i;
const OCR_NOISE = /[\^|{}<>\\%]/g;

/** The excerpt if it reads as the work's own text, else null. */
export function readableExcerpt(text: string | undefined): string | null {
  const t = text?.trim();
  if (!t || SCAN_NOTICE.test(t)) return null;
  return (t.match(OCR_NOISE)?.length ?? 0) > 3 ? null : t;
}

/* A reading note that only explains why no note could be written ("cannot support a grounded
   reading note…") is the writer's working, not something about the work; the page leaves it out. */
const NOTE_REFUSAL =
  /cannot (?:support|be produced|be extracted)|offers no grounded|without inventing/i;

/** The reading note if it says something about the work, else null. */
export function readableNote(text: string | undefined): string | null {
  const t = text?.trim();
  return !t || NOTE_REFUSAL.test(t) ? null : t;
}

/* "Original title: Дон Кихот" is the title in whichever Wikisource holds the copy, often a
   translation's (a Russian Cervantes, a Gujarati Tulsidas), so it is not shown as a description. */
const EDITION_TITLE = /^original title:/i;

/** The description if it describes the work, else null. */
export function readableDescription(text: string | undefined): string | null {
  const t = text?.trim();
  return !t || EDITION_TITLE.test(t) ? null : t;
}

/** The names a title goes by: the title without "The" or a volume, and any name in brackets. */
function titleKeys(title: string): string[] {
  const plain = (s: string) =>
    s
      .toLowerCase()
      .replace(/,?\s*vol(?:ume)?\.?\s*[\divxlc]+\.?$/i, "")
      .replace(/^(?:the|a|an)\s+/, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const bracketed = [...title.matchAll(/\(([^)]+)\)/g)].map((m) => m[1] ?? "");
  return [title.replace(/\([^)]*\)/g, ""), ...bracketed].map(plain).filter((k) => k.length > 3);
}

/** The words that name a maker ("Tun Sri Lanang (tr. John Leyden)" → tun, lanang, john, leyden). */
function makerWords(creator: string): Set<string> {
  const words = creator.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
  return new Set(
    words.filter((w) => !/^(?:anonymous|unknown|the|and|court|atelier|workshop)$/.test(w)),
  );
}

interface Distinguishable {
  title: string;
  creator: string;
  imageUrl?: string | undefined;
  imageThumbUrl?: string | undefined;
}

/**
 * Each work once: the collections hold some works twice (two translations of the Malay Annals,
 * one Mughal painting catalogued under two titles with the same picture). A work repeats one
 * already kept when it shows the same picture, or goes by one of its names and shares a word of
 * its maker's name (so two anonymous "Portrait of a Man" both stay). Keeps the first, so callers
 * pass works best first.
 */
export function distinctWorks<T extends Distinguishable>(works: readonly T[]): T[] {
  const kept: { keys: string[]; makers: Set<string>; image: string }[] = [];
  return works.filter((w) => {
    const keys = titleKeys(w.title);
    const makers = makerWords(w.creator);
    const image = w.imageUrl ?? w.imageThumbUrl ?? "";
    const repeat = kept.some(
      (k) =>
        (image !== "" && k.image === image) ||
        (keys.some((key) => k.keys.includes(key)) && [...makers].some((m) => k.makers.has(m))),
    );
    if (!repeat) kept.push({ keys, makers, image });
    return !repeat;
  });
}
