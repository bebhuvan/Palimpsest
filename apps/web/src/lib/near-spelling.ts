/** Names spelled almost like a search that found nothing: "Samarkhand" offers Samarkand. */

const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const words = (text: string) => fold(text).match(/[\p{L}\p{N}]{3,}/gu) ?? [];

/** Edits needed to turn one word into the other, giving up once past `max`. */
function edits(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const swap = (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      next.push(Math.min(swap, (row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1));
    }
    if (Math.min(...next) > max) return max + 1;
    row = next;
  }
  return row[b.length] ?? max + 1;
}

export function nearNames<T extends { name: string }>(
  query: string,
  items: readonly T[],
  limit = 5,
): T[] {
  const asked = words(query).filter((w) => w.length >= 4);
  if (asked.length === 0) return [];
  const scored = items.flatMap((item) => {
    const have = words(item.name);
    let hits = 0;
    let cost = 0;
    for (const w of asked) {
      const max = w.length >= 7 ? 2 : 1;
      const best = Math.min(max + 1, ...have.map((h) => edits(w, h, max)));
      if (best > max) continue;
      hits += 1;
      cost += best;
    }
    return hits === 0 ? [] : [{ item, score: hits * 10 - cost - have.length * 0.1 }];
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item);
}
