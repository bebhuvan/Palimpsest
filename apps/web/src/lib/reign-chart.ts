import {
  bandById,
  type Dossier,
  type DossierUnit,
  formatHistoricalDate,
  formatYear,
  REGIONS,
  type Region,
} from "@palimpsest/contracts";
import { REGION_LABELS } from "./display";

/**
 * A ruler's reign as a horizontal bar on a shared axis. Positions are axis percent, so the
 * renderer places everything with custom properties and the axis never has to be recomputed.
 */
export interface ReignBar {
  polity: string;
  ruler: string;
  rulerRecord?: string;
  title?: string;
  from: number;
  to: number;
  startLabel: string;
  endLabel: string;
  openStart: boolean;
  openEnd: boolean;
  changedHands: boolean;
}

export interface ReignGroup {
  region: Region | "elsewhere";
  label: string;
  bars: ReignBar[];
  unruled: string[];
}

export interface ReignChart {
  axis: { start: number; end: number; ticks: { at: number; label: string }[] };
  focus: { from: number; to: number };
  groups: ReignGroup[];
}

type RulerRow = Dossier["rulers"][number];
type Axis = { start: number; end: number };

/** A year unit brackets one year; a place-era band is [start, end] inclusive, so its span is end+1. */
const UNIT_PAD_YEARS = 40;
const AXIS_NARROW_YEARS = 120;
/** How far a single long reign may stretch the axis past the padded unit span. */
const OVERFLOW_CAP_YEARS = 60;

export function reignChart(rulers: Dossier["rulers"], unit: DossierUnit): ReignChart {
  const unitSpan =
    unit.kind === "year"
      ? { start: unit.year, end: unit.year + 1 }
      : spanOfBand(bandById(unit.band));
  const pad = unit.kind === "year" ? UNIT_PAD_YEARS : (unitSpan.end - unitSpan.start) / 2;
  const axis = paddedAxis(rulers, unitSpan, pad);
  const focus = {
    from: percentAt(unitSpan.start, axis),
    to: percentAt(unitSpan.end, axis),
  };
  const context: AxisContext = { axis, focus };

  const groups: ReignGroup[] = [];
  for (const region of REGIONS) {
    const group = buildGroup(
      region,
      REGION_LABELS[region],
      rulers.filter((row) => row.region === region),
      context,
    );
    if (group !== undefined) groups.push(group);
  }
  const elsewhere = buildGroup(
    "elsewhere",
    "Elsewhere",
    rulers.filter((row) => row.region === undefined),
    context,
  );
  if (elsewhere !== undefined) groups.push(elsewhere);

  return { axis: { ...axis, ticks: ticksOf(axis) }, focus, groups };
}

interface AxisContext {
  axis: Axis;
  focus: { from: number; to: number };
}

/**
 * The unit span padded for context, then stretched to reach any reign but never more than
 * {@link OVERFLOW_CAP_YEARS} past the padded edge, so one long dynasty cannot flatten the rest.
 */
function paddedAxis(
  rulers: Dossier["rulers"],
  unitSpan: { start: number; end: number },
  pad: number,
): Axis {
  let start = unitSpan.start - pad;
  let end = unitSpan.end + pad;
  const starts: number[] = [];
  const ends: number[] = [];
  for (const row of rulers) {
    if (row.reign?.start !== undefined) starts.push(row.reign.start.year);
    if (row.reign?.end !== undefined) ends.push(row.reign.end.year);
  }
  if (starts.length > 0) {
    start = Math.min(
      start,
      Math.max(Math.min(...starts), unitSpan.start - pad - OVERFLOW_CAP_YEARS),
    );
  }
  if (ends.length > 0) {
    end = Math.max(end, Math.min(Math.max(...ends), unitSpan.end + pad + OVERFLOW_CAP_YEARS));
  }
  return { start: Math.floor(start / 10) * 10, end: Math.ceil(end / 10) * 10 };
}

function ticksOf(axis: Axis): { at: number; label: string }[] {
  const span = axis.end - axis.start;
  const step = span <= AXIS_NARROW_YEARS ? 10 : 25;
  const ticks: { at: number; label: string }[] = [];
  for (let year = Math.ceil(axis.start / step) * step; year <= axis.end; year += step) {
    // Years are historical: a tick on the missing year zero would print a year that never was.
    if (year === 0) continue;
    ticks.push({ at: percentAt(year, axis), label: formatYear(year) });
  }
  return ticks;
}

function buildGroup(
  region: Region | "elsewhere",
  label: string,
  rows: RulerRow[],
  context: AxisContext,
): ReignGroup | undefined {
  const bars = rows
    .filter((row) => row.ruler !== undefined)
    .sort(compareRows)
    .map((row) => toBar(row, context));
  const unruled = uniqueSorted(
    rows.filter((row) => row.ruler === undefined).map((row) => row.polity.name),
  );
  if (bars.length === 0 && unruled.length === 0) return undefined;
  return { region, label, bars, unruled };
}

function toBar(row: RulerRow, context: AxisContext): ReignBar {
  const ruler = row.ruler;
  if (ruler === undefined) throw new Error("unruled row cannot become a bar");
  const { axis, focus } = context;
  const start = row.reign?.start;
  const end = row.reign?.end;

  // A row with no reign is drawn over the unit span, open at both ends and labelled unknown.
  const from =
    start === undefined ? (row.reign === undefined ? focus.from : 0) : percentAt(start.year, axis);
  const to =
    end === undefined ? (row.reign === undefined ? focus.to : 100) : percentAt(end.year, axis);

  const bar: ReignBar = {
    polity: row.polity.name,
    ruler: ruler.name,
    from: round2(clampPercent(from)),
    to: round2(clampPercent(to)),
    // Labels carry the evidence's own precision ("c. 1530s"), never a widened year.
    startLabel: start === undefined ? "?" : formatHistoricalDate(start),
    endLabel: end === undefined ? "?" : formatHistoricalDate(end),
    openStart: start === undefined || start.year < axis.start,
    openEnd: end === undefined || end.year > axis.end,
    changedHands: row.changedHands,
  };
  if (ruler.record !== undefined) bar.rulerRecord = ruler.record;
  if (row.title !== undefined) bar.title = row.title;
  return bar;
}

function spanOfBand(band: { start: number; end: number }): { start: number; end: number } {
  return { start: band.start, end: band.end + 1 };
}

function percentAt(year: number, axis: Axis): number {
  return round2(((year - axis.start) / (axis.end - axis.start)) * 100);
}

/** Sort bars by polity, then by reign start, with a row that names no reign coming last. */
function compareRows(a: RulerRow, b: RulerRow): number {
  const byPolity = a.polity.name.localeCompare(b.polity.name);
  if (byPolity !== 0) return byPolity;
  const aStart = a.reign?.start?.year;
  const bStart = b.reign?.start?.year;
  if (aStart === bStart) return 0;
  if (aStart === undefined) return 1;
  if (bStart === undefined) return -1;
  return aStart - bStart;
}

function uniqueSorted(names: string[]): string[] {
  return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
