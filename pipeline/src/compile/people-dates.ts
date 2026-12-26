import { formatYear, type HistoricalDate, type Year, YearSchema } from "@palimpsest/schema";
import { TOLD_LIVES } from "./catalogs/people-lives.ts";

/** A date as a life's dates need it: a year, a century, or nothing finer than an age. */
type Reading =
  | { kind: "year"; text: string; era: string }
  | { kind: "century"; n: number; era: string };

const eraOf = (year: Year) => (year < 0 ? "BCE" : "CE");

function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
}

function read(date: HistoricalDate | undefined): Reading | null {
  if (!date || date.precision === "millennium") return null;
  const era = eraOf(date.year);
  const n = Math.abs(date.year);
  // A spread of years ("350 to 550") says more about our doubt than about the year inside it.
  if (date.precision === "century" || (date.between && spread(date.between) > 60))
    return { kind: "century", n: Math.ceil(n / 100), era };
  const vague =
    date.qualifier === "circa" ||
    date.qualifier === "disputed" ||
    date.precision === "decade" ||
    date.between;
  const edge =
    date.qualifier === "before" || date.qualifier === "after" ? `${date.qualifier} ` : "";
  return { kind: "year", text: `${edge}${vague && !edge ? "c. " : ""}${n}`, era };
}

const spread = ({ earliest, latest }: { earliest: Year; latest: Year }) => latest - earliest;

function centuries(from: Reading & { kind: "century" }, to: Reading & { kind: "century" }): string {
  if (from.era !== to.era)
    return `${ordinal(from.n)} century ${from.era}–${ordinal(to.n)} century ${to.era}`;
  const span = from.n === to.n ? ordinal(to.n) : `${ordinal(from.n)}–${ordinal(to.n)}`;
  return `${span} century ${to.era}`;
}

/**
 * A life as the other records write it: "1405–1468 CE", "c. 544–c. 496 BCE", "6th–5th century BCE".
 * Days and months stay in the facts. Where only one end is known to the year, only that end is
 * given, because "14th century–1429" reads as a hundred years of certainty nobody has.
 */
export function lifeDates(
  birth: HistoricalDate | undefined,
  death: HistoricalDate | undefined,
  focalYear: Year,
): string {
  const from = read(birth);
  const to = read(death);
  if (from?.kind === "year" && to?.kind === "year")
    return `${from.text}${from.era === to.era ? "" : ` ${from.era}`}–${to.text} ${to.era}`;
  if (to?.kind === "year") return `d. ${to.text} ${to.era}`;
  if (from?.kind === "year") return `b. ${from.text} ${from.era}`;
  if (from && to) return centuries(from, to);
  const only = to ?? from;
  if (only) return centuries(only, only);
  return `fl. c. ${formatYear(focalYear)}`;
}

/** "Emperor of Japan (660 BCE–585 BCE)" without its years, which the page gives once, in one place. */
export function withoutYears(text: string): string {
  return text.replace(/\s*\([^()]*\d[^()]*\)/g, "").trim();
}

export interface LifeEnds {
  birth: HistoricalDate | undefined;
  death: HistoricalDate | undefined;
}

type Fact = { label: string; value: string };

/** The two ends of a life as the profile's own words date them, and its Born and Died lines to match. */
export function asTold(
  slug: string,
  known: LifeEnds,
  facts: readonly Fact[],
): LifeEnds & { facts: Fact[] } {
  const told = TOLD_LIVES[slug] ?? {};
  const end = (say: (typeof told)["born"], was: HistoricalDate | undefined) => {
    if (say === undefined) return was;
    if (say === null) return undefined;
    const [year, sure] = say;
    return {
      year: YearSchema.parse(year),
      precision: sure === "century" ? sure : "year",
      calendar: "julian",
      ...(sure && sure !== "century" ? { qualifier: sure } : {}),
    } satisfies HistoricalDate;
  };
  const birth = end(told.born, known.birth);
  const death = end(told.died, known.death);
  const line = (fact: Fact): Fact[] => {
    const [say, date] =
      fact.label === "Born" ? [told.born, birth] : fact.label === "Died" ? [told.died, death] : [];
    if (say === undefined) return [fact];
    const read = date && lifeDates(date, undefined, date.year);
    return read ? [{ ...fact, value: read.replace(/^b\. /, "") }] : [];
  };
  return { birth, death, facts: facts.flatMap(line) };
}
