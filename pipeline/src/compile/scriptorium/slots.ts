import type { EvidencePack } from "../synthesis.ts";

/**
 * Slots built by code, not by the writer (BUILD_PLAN §10.2 part 3, invariant I2, §10.7 finding 4).
 *
 * - Contact test: a curated link or a contemporary reaches the writer only when the evidence
 *   itself names both sides. Otherwise the writer never sees it, because the K1b runs showed
 *   that a same-time pairing (Ghazna and the Chola ports) gets written up as contact and then
 *   dropped, or worse, kept.
 * - Meanwhile: the same-time pairings become plain lines written here, so the reader still
 *   learns what was happening elsewhere without a model implying a link.
 * - Computed numbers: reign lengths and the span, worked out once here, so the writer can say
 *   "he ruled for 22 years" without doing arithmetic it might get wrong.
 */

type Link = EvidencePack["connections"][number];
type Contemporary = EvidencePack["contemporaries"][number];

const GENERIC_WORDS = new Set([
  "great",
  "houses",
  "workshops",
  "mines",
  "coast",
  "frontier",
  "canyon",
  "fisheries",
  "dockyard",
  "route",
  "deccan",
  "bottom",
  "american",
  "upper",
  "lower",
]);

/** Place words on one end of a link: "Boma & Antwerp" → boma, antwerp. */
function endWords(end: string): string[] {
  return (end.match(/\p{Lu}[\p{L}'’-]{3,}/gu) ?? [])
    .map((w) => w.toLowerCase())
    .filter((w) => !GENERIC_WORDS.has(w));
}

/** True when one evidence text names a place from each end of the link. */
export function linkIsContact(link: Link, evidenceTexts: readonly string[]): boolean {
  const from = endWords(link.from);
  const to = endWords(link.to);
  if (from.length === 0 || to.length === 0) return false;
  return evidenceTexts.some((t) => {
    const lower = t.toLowerCase();
    return from.some((w) => lower.includes(w)) && to.some((w) => lower.includes(w));
  });
}

/** True when the evidence (not the contemporary's own blurb) names the person. */
export function contemporaryIsContact(c: Contemporary, evidenceText: string): boolean {
  const lower = evidenceText.toLowerCase();
  const full = c.name.toLowerCase();
  if (lower.includes(full)) return true;
  const surname = full.split(/\s+/).filter((w) => w.length >= 5);
  return surname.length > 1 && surname.every((w) => lower.includes(w));
}

function formatYear(y: number): string {
  return y < 0 ? `${-y} BCE` : `${y}`;
}

/**
 * Years between two dates; there is no year 0, so a span across it is one shorter.
 * @internal exported for tests
 */
export function yearsBetween(a: number, b: number): number {
  return b - a - (a < 0 && b > 0 ? 1 : 0);
}

function life(c: Contemporary): string {
  const b = c.birthYear;
  const d = c.deathYear;
  if (b !== undefined && d !== undefined) return ` (${formatYear(b)}–${formatYear(d)})`;
  return d !== undefined ? ` (died ${formatYear(d)})` : "";
}

/** Lines for the reader about what was happening elsewhere, with no claim of contact. */
export function meanwhileLines(
  links: readonly Link[],
  contemporaries: readonly Contemporary[],
): string[] {
  return [
    ...contemporaries.map((c) => `Meanwhile in ${c.place}: ${c.name}, ${c.role}${life(c)}.`),
    ...links.map(
      (l) => `Meanwhile, ${l.to} (${l.kind}); no known record ties it to ${l.from} in these years.`,
    ),
  ];
}

/** Durations the writer may quote, each with the dates it was worked out from. */
export function computedNumbers(pack: EvidencePack): string[] {
  const out: string[] = [];
  const [start, end] = pack.yearSpan;
  if (end > start) {
    out.push(
      `This dossier covers ${formatYear(start)} to ${formatYear(end)}, a span of ${yearsBetween(start, end)} years.`,
    );
  }
  for (const r of pack.dynastyTree) {
    const s = r.startYear;
    const e = r.endYear;
    if (s === undefined || e === undefined || e <= s) continue;
    out.push(
      `${r.name}: ${r.reignLabel}, about ${yearsBetween(s, e)} years (${formatYear(s)} to ${formatYear(e)}).`,
    );
  }
  return out;
}
