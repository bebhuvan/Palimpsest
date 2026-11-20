import { z } from "zod";

/** Historical year numbering: 1 BCE is -1, 1 CE is 1, with no year zero. */
export const HISTORY_START = -3500;
export const HISTORY_END = 2025;

export const YearSchema = z
  .number()
  .int()
  .refine((year) => year !== 0, "there is no year zero")
  .refine((year) => year >= HISTORY_START && year <= HISTORY_END, "year outside history span");
export type Year = z.infer<typeof YearSchema>;

export type EraTileId = "ancient" | "medieval" | "early-modern" | "modern";

export function eraTileIdForYear(year: Year): EraTileId {
  if (year < 500) return "ancient";
  if (year < 1500) return "medieval";
  if (year < 1800) return "early-modern";
  return "modern";
}

/** Elapsed years from `from` to `to`, accounting for the absent year zero. */
export function yearsBetween(from: Year, to: Year): number {
  const span = to - from;
  return from < 0 && to > 0 ? span - 1 : span;
}

export function addYears(year: Year, delta: number): Year {
  let shifted = year + delta;
  if (year < 0 && shifted >= 0) shifted += 1;
  else if (year > 0 && shifted <= 0) shifted -= 1;
  return YearSchema.parse(Math.max(HISTORY_START, Math.min(HISTORY_END, shifted)));
}

const DATE_PRECISIONS = ["millennium", "century", "decade", "year", "month", "day"] as const;
const CALENDARS = ["gregorian", "julian"] as const;
const DATE_QUALIFIERS = ["circa", "disputed", "before", "after"] as const;

export const HistoricalDateSchema = z
  .object({
    year: YearSchema,
    precision: z.enum(DATE_PRECISIONS),
    month: z.number().int().min(1).max(12).optional(),
    day: z.number().int().min(1).max(31).optional(),
    calendar: z.enum(CALENDARS),
    qualifier: z.enum(DATE_QUALIFIERS).optional(),
    between: z
      .object({ earliest: YearSchema, latest: YearSchema })
      .refine((range) => range.earliest < range.latest, "earliest must precede latest")
      .optional(),
  })
  .refine(
    (date) =>
      (date.precision === "month" || date.precision === "day") === (date.month !== undefined),
    { message: "month is present exactly when precision is month or day" },
  )
  .refine((date) => (date.precision === "day") === (date.day !== undefined), {
    message: "day is present exactly when precision is day",
  });
export type HistoricalDate = z.infer<typeof HistoricalDateSchema>;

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
  return year < 0 ? `${-year} BCE` : `${year} CE`;
}

export function formatYearSpan(start: Year, end: Year): string {
  if (start === end) return formatYear(start);
  if (start < 0 && end < 0) return `${-start}–${-end} BCE`;
  if (start < 0) return `${-start} BCE–${end} CE`;
  return `${start}–${end} CE`;
}

export function formatHistoricalDate(date: HistoricalDate): string {
  const text = date.between
    ? formatYearSpan(date.between.earliest, date.between.latest)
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
