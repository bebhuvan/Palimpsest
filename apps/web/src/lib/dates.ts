import type { HistoricalDate, Year } from "@palimpsest/contracts";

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

/**
 * Render a date exactly as the evidence states it (§6.7): the precision is never widened —
 * a decade is not printed as its first year, a century not as a year. Julian dates are marked.
 */
export function formatDate(date: HistoricalDate): string {
  const text = date.between
    ? formatRange(date.between.earliest, date.between.latest)
    : formatAtPrecision(date);
  const calendar = date.calendar === "julian" ? " (Julian)" : "";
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

function formatYear(year: Year): string {
  return year < 0 ? `${-year} BCE` : `${year}`;
}

function formatRange(earliest: Year, latest: Year): string {
  if (earliest < 0 && latest < 0) return `${-earliest}–${-latest} BCE`;
  if (earliest < 0) return `${-earliest} BCE–${latest} CE`;
  return `${earliest}–${latest}`;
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
