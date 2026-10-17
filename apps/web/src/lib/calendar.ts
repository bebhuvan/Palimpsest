import { type DateRole, REGIONS, type Region } from "@palimpsest/contracts";
import { datedLine, type Mark, markOf, type RegisterEntry } from "./records";

/**
 * One record on the year axis, as the design port of `strip_items`: enough to draw the mark,
 * the calendar column and the narrow month list. `dated` is the reader-facing date line with
 * the year removed, so a month cell can say "Began May" without repeating "1543".
 */
export interface CalendarItem {
  record: string;
  mark: Mark;
  text: string;
  month: number;
  day?: number;
  role?: DateRole;
  dated: string;
}

/** The design's desktop measure; the strip draws in this space and scales down with it. */
const CALENDAR_WIDTH = 1124;

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Zero-based position on the year axis: 1 January sits at 0, 31 December at 364. */
export function dayOfYear(month: number, day: number): number {
  return MONTH_DAYS.slice(0, month - 1).reduce((total, days) => total + days, 0) + day - 1;
}

/** A day's position on the calendar axis, laid across a (non-leap) 365-day year. */
export function axisX(month: number, day: number, width = CALENDAR_WIDTH): number {
  return (width * dayOfYear(month, day)) / 365;
}

/**
 * Format rounding keeps mockup and app identical: Python's `:.0f` sends half values to the
 * even neighbour, while `Math.round` sends them up, which would nudge marks half a pixel.
 */
export function roundHalfEven(value: number): number {
  const below = Math.floor(value);
  if (value - below < 0.5) return below;
  if (value - below > 0.5) return below + 1;
  return below % 2 === 0 ? below : below + 1;
}

/** The glyph shapes, as fractions of their radius, exactly as the design script sizes them. */
const MARK_SCALE: Record<Mark, number> = { person: 2, place: 1.62, event: 2.36, work: 2.3 };
const MARK_RADIUS = 3.1;
const AXIS_Y = 14.5;

export interface DayMarkGeometry {
  mark: Mark;
  /** The glyph's top-left corner and side, positioned for a centred mark on the axis. */
  x: number;
  y: number;
  size: number;
}

export function dayMark(month: number, day: number, mark: Mark): DayMarkGeometry {
  const size = MARK_SCALE[mark] * MARK_RADIUS;
  const x = axisX(month, day);
  return {
    mark,
    x: roundHalfEven(x - size / 2),
    y: roundHalfEven(AXIS_Y - size / 2),
    size: roundHalfEven(size),
  };
}

export interface MonthBarGeometry {
  mark: Mark;
  x: number;
  y: number;
  width: number;
}

export function monthBar(month: number, mark: Mark): MonthBarGeometry {
  return {
    mark,
    x: roundHalfEven(axisX(month, 1) + 2),
    y: 13,
    width: roundHalfEven(axisX(month, 28) - axisX(month, 1) - 4),
  };
}

/**
 * A calendar cell's time label: "21" or "month only", with the role word set lower-case after
 * a middot when the date is one the reader wants explained (began, ended, died, born).
 */
const ROLE_LABELS: Partial<Record<DateRole, string>> = {
  began: "began",
  ended: "ended",
  died: "died",
  born: "born",
};

export function whenLabel(item: { day?: number; role?: DateRole }): string {
  const day = item.day === undefined ? "month only" : String(item.day);
  const role = item.role === undefined ? undefined : ROLE_LABELS[item.role];
  return role === undefined ? day : `${day} · ${role}`;
}

/**
 * Offer a break point in very long names (Székesfehérvár) for narrow calendar columns: after
 * the first vowel past the middle, followed by a consonant. The literal U+00AD is emitted, not
 * an entity, so the renderer treats it as data like any other character.
 */
const VOWELS = new Set("aeiouyáéíóúàèìòùäëïöüőű");

export function softHyphens(text: string, longest = 12): string {
  return text
    .split(" ")
    .map((word) => {
      if (word.length <= longest) return word;
      for (let i = Math.floor(word.length / 2) - 1; i < word.length - 3; i++) {
        const here = word[i];
        const next = word[i + 1];
        if (here === undefined || next === undefined) break;
        if (VOWELS.has(here.toLowerCase()) && !VOWELS.has(next.toLowerCase())) {
          return `${word.slice(0, i + 1)}\u00AD${word.slice(i + 1)}`;
        }
      }
      return word;
    })
    .join(" ");
}

/** Records of this year dated to the day or the month, register order preserved. */
export function calendarItems(
  register: readonly RegisterEntry[],
  year: number,
): readonly CalendarItem[] {
  return register.flatMap((entry) => {
    const date = entry.date;
    if (date === undefined || date.year !== year) return [];
    if (date.precision !== "day" && date.precision !== "month") return [];
    const month = date.month;
    // The contract puts a month on every date of month or day precision, so this is a type
    // narrowing, not a silent repair.
    if (month === undefined) return [];
    const item: CalendarItem = {
      record: entry.record,
      mark: markOf(entry.kind),
      text: entry.heading,
      month,
      dated: datedLineWithoutYear(entry, year),
    };
    if (date.day !== undefined) item.day = date.day;
    if (entry.dateRole !== undefined) item.role = entry.dateRole;
    return [item];
  });
}

function datedLineWithoutYear(entry: RegisterEntry, year: number): string {
  return datedLine(entry).replace(` ${year}`, "");
}

/** Records of this year dated only to the year as a whole, for the fig-note list. */
export function yearOnly(register: readonly RegisterEntry[], year: number): RegisterEntry[] {
  return register.filter(
    (entry) =>
      entry.date !== undefined && entry.date.year === year && entry.date.precision === "year",
  );
}

export interface RegionRowCount {
  region: Region;
  count: number;
}

/**
 * Register entries by region, every region keeping its row so silence is visible, plus the
 * entries that carry no region (outside the eight-region fairness grid) and the scale's max.
 */
export function regionLedger(register: readonly RegisterEntry[]): {
  rows: readonly RegionRowCount[];
  uncounted: number;
  max: number;
} {
  const counts = {} as Record<Region, number>;
  for (const region of REGIONS) counts[region] = 0;
  let uncounted = 0;
  for (const entry of register) {
    const { region } = entry;
    if (region === undefined) uncounted += 1;
    else counts[region] += 1;
  }
  const rows = REGIONS.map((region) => ({ region, count: counts[region] }));
  const max = Math.max(...rows.map((row) => row.count));
  return { rows, uncounted, max };
}
