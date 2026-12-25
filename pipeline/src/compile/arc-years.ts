import { type Year, YearSchema } from "@palimpsest/schema";

const YEAR =
  /(?<![\d,.-])(?:(?<year>\d{4})|(?<early>\d{3})(?=(?:[–-]\d{2,4})?\s+B?CE\b))(?:[–-](?<last>\d{2,4}))?(?![\d,]|-?[A-Za-z])(?:\s+(?<era>BCE|CE)\b)?/g;

/**
 * The years a connection's own title gives: "1281 Tamil Temple Charter", "378 CE Entrada to Tikal",
 * "Crisis Corridor (1919–1956)". Without them a connection borrows its dossier's whole period, and a
 * letter posted in 1858 is drawn as traffic from 1831 to 1885. Null when the title gives none, or
 * gives only an end.
 */
export function yearsInTitle(title: string): [Year, Year] | null {
  // "To the 1950 Constitution" names an end and no beginning.
  const first = title.search(/\d{3}/);
  if (first === -1 || /\bto\s$/.test(title.slice(0, first))) return null;
  const years = [...title.matchAll(YEAR)].flatMap(({ groups = {} }) => {
    const start = groups["year"] ?? groups["early"] ?? "";
    const last = groups["last"] ?? start;
    const end = last.length === 2 ? start.slice(0, 2) + last : last;
    return [start, end].map((y) => Number(y) * (groups["era"] === "BCE" ? -1 : 1));
  });
  const from = YearSchema.safeParse(Math.min(...years));
  const to = YearSchema.safeParse(Math.max(...years));
  return from.success && to.success ? [from.data, to.data] : null;
}
