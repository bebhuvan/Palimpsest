/** Reads the date labels records carry ("c. 484–425 BCE", "r. 1479–1458 BCE") as spans of years. */
import { HISTORY_END, type Year, YearSchema, yearsBetween } from "@palimpsest/schema";

export interface DatedSpan {
  from: Year;
  to: Year;
  /** "life" only when the label gives birth and death; a reign or a floruit is "active". */
  kind: "life" | "active";
  circa: boolean;
}

const toYear = (n: number): Year | null => {
  const parsed = YearSchema.safeParse(n);
  return parsed.success ? parsed.data : null;
};

/** "6th c. BCE" and "14th–18th century CE" as the first and last year of those centuries. */
function centurySpan(text: string, bce: boolean): [number, number] | null {
  const ordinals = [...text.matchAll(/(\d{1,2})(?:st|nd|rd|th)\b/g)].map((m) => Number(m[1]));
  if (ordinals.length === 0 || !/\bc(?:\.|ent)/i.test(text)) return null;
  const first = ordinals[0] as number;
  const last = ordinals.at(-1) as number;
  return bce ? [-first * 100, -((last - 1) * 100 + 1)] : [(first - 1) * 100 + 1, last * 100];
}

/** Two years joined by a dash; each may carry its own era ("63 BCE–14 CE"). */
function yearRange(text: string): [number, number] | null {
  const m =
    /(\d{1,4})\s*(BCE|CE)?\s*[–-]\s*(?:c\.|after|before)?\s*(\d{1,4})\s*(BCE|CE)?(?!\d|st|nd|rd|th)/.exec(
      text,
    );
  if (!m) return null;
  const lastEra = m[4] ?? "CE";
  const firstEra = m[2] ?? lastEra;
  const to = Number(m[3]) * (lastEra === "BCE" ? -1 : 1);
  return [Number(m[1]) * (firstEra === "BCE" ? -1 : 1), to];
}

/** One year standing alone. "b. 1931" is a life still going; any other birth or death alone is no span. */
function singleYear(text: string, bce: boolean, circa: boolean): DatedSpan | null {
  const digits = /(?:^|\D)(\d{3,4})(?!\d)/.exec(text)?.[1];
  const year = digits ? toYear(Number(digits) * (bce ? -1 : 1)) : null;
  if (year === null) return null;
  if (/^b\.\s/.test(text) && year > 1925) {
    return { from: year, to: HISTORY_END, kind: "life", circa };
  }
  return /^[bd]\.\s/.test(text) ? null : { from: year, to: year, kind: "active", circa };
}

/** The span a label names, or null when it names no year this can read with certainty. */
export function readDateLabel(label: string): DatedSpan | null {
  // What follows in brackets qualifies the date ("(reigned 1509–1529)") and is not the date itself.
  const text = label.replace(/\([^)]*\)/g, "").trim();
  const bce = /\bBCE\b/.test(text);
  const circa = /\bc\.\s*\d/.test(text);
  const century = centurySpan(text, bce);
  const range = century ?? yearRange(text.replace(/\b\d{1,2}[–-]\d{1,2}\s+(?=\p{Lu}\p{Ll})/u, ""));
  if (!range) return singleYear(text, bce, circa);
  const from = toYear(range[0]);
  const to = toYear(range[1]);
  if (from === null || to === null || from > to) return null;
  const named = /^(?:r\.|reigned|fl\.|active|b\.|d\.)/i.test(text);
  // Under about twenty years an unlabelled span is far likelier a career than a whole life.
  const length = yearsBetween(from, to);
  const life = !named && !century && length > 20 && length <= 110;
  const vague = circa || century !== null || /after|before/.test(text);
  return { from, to, kind: life ? "life" : "active", circa: vague };
}

/** Whole years lived by `year`, or null outside the life. A birthday later in the year can take one off. */
export function ageAt(span: DatedSpan, year: Year): number | null {
  if (span.kind !== "life" || year < span.from || year > span.to) return null;
  return yearsBetween(span.from, year);
}

/** Years two spans share, 0 when they never met. */
export function overlapYears(a: DatedSpan, b: DatedSpan): number {
  const from = Math.max(a.from, b.from);
  const to = Math.min(a.to, b.to);
  return from < to ? yearsBetween(from, to) : 0;
}
