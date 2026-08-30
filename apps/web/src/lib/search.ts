// Search matching (P1 ⑮): pure ranking over the checksum-verified index the
// overlay loads. No library, deterministic — small enough that the code-split
// overlay stays inside the shell budget (I9).
import type { SearchEntry, SearchIndex, SearchSection } from "@palimpsest/contracts";

/** Display names for the overlay's result groups, in the index's section order. */
export const SECTION_LABELS: Record<SearchSection, string> = {
  record: "Records",
  year: "Years",
  place: "Places",
};

export interface MatchedEntry {
  entry: SearchEntry;
  /** 0 = title starts with the whole query, 1 = title contains it, 2 = the
   * detail carried the match. Lower sorts first. */
  score: number;
}

/** The overlay's result cap, shared by the matcher and the truncation notice. */
export const SEARCH_LIMIT = 24;

/** Every whitespace-separated token must appear in the title or the detail;
 * the whole-query prefix match ranks first. */
export function matchEntries(
  index: SearchIndex,
  query: string,
  limit: number = SEARCH_LIMIT,
): MatchedEntry[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const whole = query.trim().toLowerCase();
  const scored: (MatchedEntry & { order: number })[] = [];
  for (let i = 0; i < index.entries.length; i += 1) {
    const entry = index.entries[i]!;
    const title = entry.title.toLowerCase();
    const detail = entry.detail.toLowerCase();
    if (!tokens.every((token) => title.includes(token) || detail.includes(token))) continue;
    const score = title.startsWith(whole) ? 0 : title.includes(whole) ? 1 : 2;
    scored.push({ entry, score, order: i });
  }
  scored.sort((a, b) => a.score - b.score || a.order - b.order);
  return scored.slice(0, limit).map(({ entry, score }) => ({ entry, score }));
}
