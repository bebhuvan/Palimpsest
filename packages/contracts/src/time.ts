import { z } from "zod";

/**
 * Years use historical numbering: 1 BCE is -1, 1 CE is 1, and there is no year zero.
 * Sources that count astronomically (0 = 1 BCE) convert at the source boundary.
 */
export const HISTORY_START = -3500;
export const HISTORY_END = 2025;

export const YearSchema = z
  .number()
  .int()
  .refine((year) => year !== 0, "there is no year zero")
  .refine((year) => year >= HISTORY_START && year <= HISTORY_END, "year outside the history span");
export type Year = z.infer<typeof YearSchema>;

/** Years from `from` to `to`, skipping the missing year zero. */
export function yearsBetween(from: Year, to: Year): number {
  const span = to - from;
  return from < 0 && to > 0 ? span - 1 : span;
}

export function addYears(year: Year, delta: number): number {
  const shifted = year + delta;
  if (year < 0 && shifted >= 0) return shifted + 1;
  if (year > 0 && shifted <= 0) return shifted - 1;
  return shifted;
}

/**
 * What a dated statement marks, named after the Wikidata property it was read from (a death is
 * P570, a publication P577), so a page can say "died 24 May" instead of a bare date.
 */
export const DATE_ROLES = [
  "born",
  "died",
  "happened",
  "began",
  "ended",
  "founded",
  "published",
] as const;
export const DateRoleSchema = z.enum(DATE_ROLES);
export type DateRole = z.infer<typeof DateRoleSchema>;

const DATE_PRECISIONS = ["millennium", "century", "decade", "year", "month", "day"] as const;
const CALENDARS = ["gregorian", "julian"] as const;
const DATE_QUALIFIERS = ["circa", "disputed", "before", "after"] as const;

/**
 * A date as the evidence states it. `precision` is never widened: a date known to the
 * decade renders as a decade, never as the decade's first year.
 */
export const HistoricalDateSchema = z
  .object({
    year: YearSchema,
    precision: z.enum(DATE_PRECISIONS),
    month: z.number().int().min(1).max(12).optional(),
    day: z.number().int().min(1).max(31).optional(),
    calendar: z.enum(CALENDARS),
    qualifier: z.enum(DATE_QUALIFIERS).optional(),
    /**
     * Year bounds when the evidence gives them (Wikidata earliest/latest date): Plato's
     * birth is stored at decade precision but bounded to 428–427 BCE, and the bounds are
     * the sharper truth.
     */
    between: z
      .object({ earliest: YearSchema, latest: YearSchema })
      .refine((range) => range.earliest < range.latest, "earliest must precede latest")
      .optional(),
  })
  .refine(
    (date) =>
      (date.precision === "month" || date.precision === "day") === (date.month !== undefined),
    {
      message: "month is present exactly when precision is month or day",
    },
  )
  .refine((date) => (date.precision === "day") === (date.day !== undefined), {
    message: "day is present exactly when precision is day",
  });
export type HistoricalDate = z.infer<typeof HistoricalDateSchema>;

export const DateSpanSchema = z
  .object({ start: HistoricalDateSchema.optional(), end: HistoricalDateSchema.optional() })
  .refine(
    (span) => span.start !== undefined || span.end !== undefined,
    "an empty span says nothing",
  )
  .refine(
    (span) =>
      span.start === undefined || span.end === undefined || span.start.year <= span.end.year,
    "span ends before it starts",
  );
export type DateSpan = z.infer<typeof DateSpanSchema>;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function formatYear(year: Year): string {
  return year < 0 ? `${-year} BCE` : `${year}`;
}

/** Reader-facing rendering that states exactly the precision the evidence carries. */
export function formatHistoricalDate(date: HistoricalDate): string {
  const text = date.between
    ? formatYearRange(date.between.earliest, date.between.latest)
    : formatAtPrecision(date);
  const calendar =
    date.calendar === "julian" && date.month !== undefined && !date.between ? " (Julian)" : "";
  switch (date.qualifier) {
    case "circa":
      return `c. ${text}${calendar}`;
    case "before":
      return `before ${text}${calendar}`;
    case "after":
      return `after ${text}${calendar}`;
    case "disputed":
      return `${text}${calendar} (disputed)`;
    case undefined:
      return `${text}${calendar}`;
  }
}

function formatYearRange(earliest: Year, latest: Year): string {
  if (earliest < 0 && latest < 0) return `${-earliest}–${-latest} BCE`;
  if (earliest < 0) return `${-earliest} BCE–${latest} CE`;
  return `${earliest}–${latest}`;
}

function formatAtPrecision(date: HistoricalDate): string {
  const era = date.year < 0 ? " BCE" : "";
  const magnitude = Math.abs(date.year);
  switch (date.precision) {
    case "millennium":
      return `${ordinal(Math.ceil(magnitude / 1000))} millennium${era}`;
    case "century":
      return `${ordinal(Math.ceil(magnitude / 100))} century${era}`;
    case "decade":
      return `${Math.floor(magnitude / 10) * 10}s${era}`;
    case "year":
      return formatYear(date.year);
    case "month":
      return `${monthName(date)} ${formatYear(date.year)}`;
    case "day":
      return `${date.day} ${monthName(date)} ${formatYear(date.year)}`;
  }
}

function monthName(date: HistoricalDate): string {
  const name = date.month === undefined ? undefined : MONTHS[date.month - 1];
  if (name === undefined) throw new Error(`date at ${date.precision} precision has no month`);
  return name;
}

function ordinal(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  const suffix = ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}
