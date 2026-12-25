import type { HistoricalConflict } from "./enrichment.ts";
import type { PolityBrief } from "./polity.ts";

const GENERIC_POLITY_WORDS = new Set([
  "the",
  "of",
  "and",
  "great",
  "empire",
  "kingdom",
  "dynasty",
  "republic",
  "sultanate",
  "caliphate",
  "state",
  "states",
  "principality",
  "duchy",
  "confederacy",
  "khanate",
  "shogunate",
  "union",
  "federation",
  "imperial",
  "royal",
  "grand",
]);

/** A name without accents, asides, case or punctuation, for comparing with another. */
export function plainWords(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function polityStems(name: string): string[] {
  const words = plainWords(name)
    .split(" ")
    .filter((w) => w.length >= 3 && !GENERIC_POLITY_WORDS.has(w));
  if (words.length > 0) return words;
  const fallback = plainWords(name);
  return fallback ? [fallback] : [];
}

function conflictMatchesPolity(conflict: HistoricalConflict, stems: readonly string[]): boolean {
  if (stems.length === 0) return false;
  const wikiText = (conflict.wikiLinks ?? []).map((w) => w.label).join(" ");
  const haystack = `${conflict.belligerents} ${wikiText} ${conflict.blurb} ${conflict.name}`;
  return stems.some((stem) =>
    new RegExp(`\\b${escapeRegExp(stem)}[a-z]{0,2}\\b`, "i").test(haystack),
  );
}

function titleTokens(title: string): Set<string> {
  return new Set(
    plainWords(title)
      .split(" ")
      .filter((t) => t.length >= 3 && t !== "the" && t !== "and"),
  );
}

/** True where two titles name one event in other words. */
export function titlesSimilar(a: string, b: string): boolean {
  const normA = plainWords(a);
  const normB = plainWords(b);
  if (!normA || !normB) return false;
  if (normA === normB || normA.includes(normB) || normB.includes(normA)) return true;

  const setA = titleTokens(a);
  const setB = titleTokens(b);
  if (setA.size === 0 || setB.size === 0) return false;
  let shared = 0;
  for (const tok of setA) {
    if (setB.has(tok)) shared += 1;
  }
  return shared / Math.min(setA.size, setB.size) >= 0.5;
}

/** The conflicts of a realm's own years that name it, less those its own account already tells. */
export function warsNaming(
  brief: PolityBrief,
  conflicts: readonly HistoricalConflict[],
): HistoricalConflict[] {
  const stems = polityStems(brief.name);
  const told: { title: string; year: number }[] = [...(brief.almanac?.warsAndShocks ?? [])];
  return conflicts.filter((c) => {
    if (c.year < brief.from - 2 || c.year > brief.to + 2) return false;
    if (!conflictMatchesPolity(c, stems)) return false;
    if (told.some((w) => Math.abs(w.year - c.year) <= 2 && titlesSimilar(w.title, c.name)))
      return false;
    told.push({ title: c.name, year: c.year });
    return true;
  });
}
