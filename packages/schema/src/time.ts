import { z } from "zod";

/** Historical year numbering: 1 BCE is -1, 1 CE is 1, with no year zero. */
export const HISTORY_START = -3400;
export const HISTORY_END = 2024;
export const SLIDER_MAX = 1000;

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

/** Elapsed historical years from `from` to `to`, accounting for the absent year zero. */
export function yearsBetween(from: Year, to: Year): number {
  const span = to - from;
  if (from < 0 && to > 0) return span - 1;
  if (from > 0 && to < 0) return span + 1;
  return span;
}

export function addYears(year: Year, delta: number): Year {
  if (delta === 0) return year;
  let shifted = year + delta;
  if (year < 0 && shifted >= 0) shifted += 1;
  else if (year > 0 && shifted <= 0) shifted -= 1;
  return YearSchema.parse(Math.max(HISTORY_START, Math.min(HISTORY_END, shifted)));
}

export function isYearInSpan(year: Year, span: readonly [Year, Year], padYears = 0): boolean {
  return year >= span[0] - padYears && year <= span[1] + padYears;
}

const SLIDER_KNOTS: readonly (readonly [Year, number])[] = [
  [-3400, 0],
  [-500, 260],
  [500, 440],
  [1400, 640],
  [1800, 840],
  [2024, SLIDER_MAX],
] as const;

/** Map a historical year into `[0, SLIDER_MAX]` with higher precision in denser recent centuries. */
export function yearToWarpedSlider(year: Year): number {
  for (let i = 0; i < SLIDER_KNOTS.length - 1; i += 1) {
    const a = SLIDER_KNOTS[i];
    const b = SLIDER_KNOTS[i + 1];
    if (!a || !b || year > b[0]) continue;
    const t = yearsBetween(a[0], year) / yearsBetween(a[0], b[0]);
    return a[1] + t * (b[1] - a[1]);
  }
  return SLIDER_MAX;
}

/** Invert a `[0, SLIDER_MAX]` warped slider position back into a valid historical `Year`. */
export function warpedSliderToYear(pos: number): Year {
  const clamped = Math.max(0, Math.min(SLIDER_MAX, pos));
  for (let i = 0; i < SLIDER_KNOTS.length - 1; i += 1) {
    const a = SLIDER_KNOTS[i];
    const b = SLIDER_KNOTS[i + 1];
    if (!a || !b || clamped > b[1]) continue;
    const t = (clamped - a[1]) / (b[1] - a[1]);
    return addYears(a[0], Math.round(yearsBetween(a[0], b[0]) * t));
  }
  return HISTORY_END;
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

/**
 * ISO 8601 has a year zero (1 BCE = 0000, 2 BCE = -0001) and wants at least four digits;
 * our years skip zero, so BCE years shift by one.
 */
export function isoYear(year: Year): string {
  const astronomical = year < 0 ? year + 1 : year;
  const digits = String(Math.abs(astronomical)).padStart(4, "0");
  return astronomical < 0 ? `-${digits}` : digits;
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
      return magnitude < 10 ? `1–9${era || " CE"}` : `${Math.floor(magnitude / 10) * 10}s${era}`;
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

/**
 * The years that have their own side-by-side page at /world/{slug}: wide steps while records are
 * few, closer ones as they thicken. Shared by the site (pages) and the pipeline (sitemap).
 */
export const WORLD_YEARS: readonly Year[] = [
  -3000, -2500, -2000, -1500, -1200, -1000, -800, -600, -500, -400, -300, -200, -100, 1, 100, 200,
  300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1450, 1500, 1550, 1600, 1650,
  1700, 1750, 1800, 1825, 1850, 1875, 1900, 1920, 1940, 1960, 1980, 2000,
];

export function worldYearSlug(year: Year): string {
  return year < 0 ? `${-year}-bce` : String(year);
}

/** The page year closest to any year, so every date on the site can open its side-by-side page. */
export function nearestWorldYear(year: Year): Year {
  return WORLD_YEARS.reduce((best, y) => (Math.abs(y - year) < Math.abs(best - year) ? y : best));
}

/** The stretch of years a side-by-side page speaks for: halfway to the page on either side. */
export function worldYearWindow(year: Year): [Year, Year] {
  const i = WORLD_YEARS.indexOf(year);
  const prev = WORLD_YEARS[i - 1] ?? year;
  const next = WORLD_YEARS[i + 1] ?? year;
  const half = (a: Year, b: Year) => Math.floor(yearsBetween(a, b) / 2);
  return [addYears(year, -half(prev, year)), addYears(year, half(year, next))];
}
