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
