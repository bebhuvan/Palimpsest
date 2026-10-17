import {
  addYears,
  bandById,
  type Dossier,
  type DossierUnit,
  formatBand,
  formatHistoricalDate,
  formatYear,
  type HistoricalDate,
  REGIONS,
  type Region,
} from "@palimpsest/contracts";
import { roundHalfEven } from "./calendar";
import { REGION_LABELS } from "./display";

/**
 * The design's reign columns (`components.py` `reign_region`/`who_held`): regions in the
 * fairness grid's order, each an SVG of reign bars on one shared axis, crossed by the unit's
 * vermilion mark (a line for a year, a wash for a place-era band). Position math lives here so
 * the Svelte view is a dumb printing of attributes, and the rounding of every number carries
 * over from the approved mockup.
 */

/** The design's desktop measure; the SVG draws in this space and scales down with it. */
const CHART_WIDTH = 545;
const NAME_WIDTH = 208;
const CHART_END = CHART_WIDTH - 6;
/** Rows hang below the axis; the headroom double-serves as the tick-label strip. */
const TOP = 22;
const ROW_HEIGHT = 38;
const BOTTOM_ROW_HEIGHT = 4;
const AXIS_STEP = 25;
/**
 * A reign far outside the unit may not stretch the axis: it can reach at most 60 years past
 * the unit span on each side, so one long dynasty cannot flatten every bar.
 */
const AXIS_CAP_YEARS = 60;
/** A reign whose end is not in the evidence draws a dotted stub this many years from its start. */
const OPEN_STUB_YEARS = 30;

interface Axis {
  lo: number;
  hi: number;
}

/** Python's f-string rounding floored to 25; identical for the negative (BCE) years. */
function floorTo(value: number, step: number): number {
  return Math.floor(value / step) * step;
}

function ceilTo(value: number, step: number): number {
  return Math.ceil(value / step) * step;
}

/** A year's x on the axis, unrounded; printing rounds, so math keeps full precision. */
function at(year: number, axis: Axis): number {
  return NAME_WIDTH + ((CHART_END - NAME_WIDTH) * (year - axis.lo)) / (axis.hi - axis.lo);
}

/**
 * The unit the chart focuses: for a year its single year (spanning [year, year+1) in the
 * half-open sense the "now" check reads), for a place-era its band through end+1 for the
 * same reason.
 */
function unitSpan(unit: DossierUnit): { start: number; end: number } {
  return unit.kind === "year"
    ? { start: unit.year, end: unit.year + 1 }
    : { start: bandById(unit.band).start, end: bandById(unit.band).end + 1 };
}

/**
 * The axis covers the unit span and reaches to every reign, but never more than the cap past
 * the span's edges. Ending at a 25 keeps the tick columns aligned as the Python rounds.
 */
function axisOf(years: readonly number[], span: { start: number; end: number }): Axis {
  const lo = Math.min(
    // floor of the lo cap: a cap of 1543-60 rounds down one step, never past the unit.
    floorTo(Math.max(Math.min(...years), span.start - AXIS_CAP_YEARS), AXIS_STEP),
    floorTo(span.start, AXIS_STEP),
  );
  const hi = Math.max(
    ceilTo(Math.min(Math.max(...years), span.end + AXIS_CAP_YEARS), AXIS_STEP),
    ceilTo(span.end, AXIS_STEP),
  );
  return { lo, hi };
}

/**
 * Ticks run 25 years apart on the shared axis; the first carries the axis start, the last the
 * axis end, so labels anchor against their edge (the design reads left to right without a
 * repeating margin).
 */
function ticks(axis: Axis): ReignTick[] {
  const out: ReignTick[] = [];
  for (let year = axis.lo; year <= axis.hi; year += AXIS_STEP) {
    // Historical numbering has no year zero: a tick there would print a year that never was.
    if (year === 0) continue;
    const x = roundHalfEven(at(year, axis));
    out.push({
      label: formatYear(year),
      px: x,
      anchor: year === axis.lo ? "start" : year === axis.hi ? "end" : "middle",
    });
  }
  return out;
}

/**
 * A drawn row on one region's chart: the text columns (polity, ruler with the reign's
 * precision-honest label), a solid bar when the reign's span closes, a dotted stub when its
 * end is open, and the ink notch that marks a change of hands.
 */
interface ReignBarRow {
  /** The row's baseline; every element hangs its offset from this one number. */
  y: number;
  polity: string;
  ruler: string;
  /** The ruler's record id, when the data names one; the view makes a page-local link. */
  rulerRecord?: string;
  label: string;
  changed: boolean;
  shape?: { cls: "r-bar" | "r-bar now"; px: number; width: number };
  open?: { x1: number; x2: number };
  notch?: { px: number };
}

interface ReignTick {
  label: string;
  px: number;
  anchor: "start" | "middle" | "end";
}

/** The unit's mark across the chart: the year line, or the band wash on a place era. */
type ReignMarker = { kind: "line"; px: number } | { kind: "band"; px: number; width: number };

interface ReignSvg {
  /** Where the rows begin; the tick labels and the year line hang their offsets from it. */
  top: number;
  width: number;
  height: number;
  ticks: ReignTick[];
  marker: ReignMarker;
  aria: string;
  bars: ReignBarRow[];
}

interface ReignGroup {
  region: Region | "elsewhere";
  label: string;
  /** Polities in the group: drawn bars plus the named-but-unruled, as the design counts. */
  count: number;
  bars: ReignBarRow[];
  /** Polities with no drawable ruler line, in input order, listed honestly below the chart. */
  others: string[];
  /** Absent when the group draws nothing; the then-empty axis has nothing to say. */
  svg?: ReignSvg;
}

export interface ReignSection {
  polities: number;
  ruled: number;
  /** The unit's own label for the key's spans ("1543", "1451–1500"). */
  keyLabel: string;
  groups: ReignGroup[];
}

/** One decimal of python's `:.1f`, keeping the mockup's half-even sense through the wash. */
function oneDecimal(value: number): number {
  return roundHalfEven(value * 10) / 10;
}

type RulerRow = Dossier["rulers"][number];

/** A row draws only when a ruler names a reign that sits somewhere on the axis (a start). */
function drawable(row: RulerRow): boolean {
  return row.ruler !== undefined && row.reign?.start !== undefined;
}

/** A reign holds the unit when it overlaps its span (python's `rs <= now <= re_` reads the same). */
function spansUnit(start: number, end: number, span: { start: number; end: number }): boolean {
  return start < span.end && end >= span.start;
}

/**
 * A chart line has room for a year: a day or month in the evidence prints as its year (the
 * register keeps the full date), while a coarser date keeps its own form ("c. 1530s"), so
 * the label narrows what it shows but never claims more than the evidence holds.
 */
function chartDate(date: HistoricalDate): string {
  if (date.precision !== "month" && date.precision !== "day") return formatHistoricalDate(date);
  const { month: _month, day: _day, ...rest } = date;
  return formatHistoricalDate({ ...rest, precision: "year" });
}

/** A closed span joins its two ends with an en dash; an open one says "from". */
function reignLabel(start: HistoricalDate, end: HistoricalDate | undefined): string {
  const begin = chartDate(start);
  return end === undefined ? `from ${begin}` : `${begin}–${chartDate(end)}`;
}

function barRow(
  row: RulerRow,
  index: number,
  axis: Axis,
  span: { start: number; end: number },
): ReignBarRow {
  const reign = row.reign;
  const start = reign?.start;
  const end = reign?.end;
  if (start === undefined || row.ruler === undefined) throw new Error("unreachable drawable row");
  // A reign before the axis clips to its edge; padding of 2 keeps it from vanishing.
  const beginX = at(Math.max(start.year, axis.lo), axis);
  const y = TOP + index * ROW_HEIGHT;
  const base: ReignBarRow = {
    y,
    polity: row.polity.name,
    ruler: row.ruler.name,
    label: reignLabel(start, end),
    changed: row.changedHands,
  };
  if (row.ruler.record !== undefined) base.rulerRecord = row.ruler.record;
  if (end === undefined) {
    base.open = {
      x1: roundHalfEven(beginX),
      x2: roundHalfEven(at(Math.min(addYears(start.year, OPEN_STUB_YEARS), axis.hi), axis)),
    };
  } else {
    const endX = at(Math.min(end.year, axis.hi), axis);
    base.shape = {
      cls: spansUnit(start.year, end.year, span) ? "r-bar now" : "r-bar",
      px: roundHalfEven(beginX),
      width: roundHalfEven(Math.max(2, endX - beginX)),
    };
  }
  // The notch sits over the bar's beginning even when the bar itself clips away, exactly as
  // the design draws the changed-hands ink once per row.
  if (row.changedHands) base.notch = { px: roundHalfEven(beginX - 1.5) };
  return base;
}

/**
 * The whole section: rows grouped by region in the fairness grid's order, beyond those a final
 * Elsewhere group, with the unit's marks and every count the design's head and key expect.
 */
export function reignSection(
  rulers: Dossier["rulers"],
  unit: DossierUnit,
): ReignSection | undefined {
  if (rulers.length === 0) return undefined;
  const span = unitSpan(unit);
  const drawn = rulers.filter(drawable);
  const years = drawn.flatMap((row) =>
    row.reign === undefined
      ? []
      : [row.reign.start?.year, row.reign.end?.year].filter(
          (year): year is number => year !== undefined,
        ),
  );
  const axis = years.length === 0 ? undefined : axisOf(years, span);
  const keyLabel = unit.kind === "year" ? formatYear(unit.year) : formatBand(bandById(unit.band));

  const groups = (
    [
      ...REGIONS.map((region) =>
        groupOf(
          region,
          rulers.filter((row) => row.region === region),
          axis,
          unit,
          keyLabel,
        ),
      ),
      // Rows the fairness grid does not speak for are still standing; say so, last.
      groupOf(
        "elsewhere",
        rulers.filter((row) => row.region === undefined),
        axis,
        unit,
        keyLabel,
      ),
    ] as ReignGroup[]
  ).filter((group) => group.bars.length > 0 || group.others.length > 0);
  if (groups.length === 0) return undefined;
  return { polities: rulers.length, ruled: drawn.length, keyLabel, groups };
}

function groupOf(
  region: Region | "elsewhere",
  rows: readonly RulerRow[],
  axis: Axis | undefined,
  unit: DossierUnit,
  keyLabel: string,
): ReignGroup {
  const span = unitSpan(unit);
  const label = region === "elsewhere" ? "Elsewhere" : REGION_LABELS[region];
  const drawableRows = rows.filter(drawable);
  // Sort by reign start like the design; ties keep input order (a stable sort in both).
  const ordered = [...drawableRows].sort(
    (a, b) =>
      (a.reign?.start?.year ?? Number.MAX_SAFE_INTEGER) -
      (b.reign?.start?.year ?? Number.MAX_SAFE_INTEGER),
  );
  const bars =
    axis === undefined ? [] : ordered.map((row, index) => barRow(row, index, axis, span));
  const others = rows.filter((row) => !drawable(row)).map((row) => row.polity.name);
  const group: ReignGroup = {
    region,
    label,
    count: bars.length + others.length,
    bars,
    others,
  };
  if (axis !== undefined && bars.length > 0) {
    const height = TOP + ROW_HEIGHT * bars.length + BOTTOM_ROW_HEIGHT;
    const marker = markerOf(unit, axis);
    // The aria text reads the region and the unit's own mark, as the design labels each chart.
    group.svg = {
      top: TOP,
      width: CHART_WIDTH,
      height,
      ticks: ticks(axis),
      marker,
      aria:
        region === "elsewhere"
          ? `Reigns elsewhere with ${keyLabel} marked`
          : `Reigns in ${REGION_LABELS[region]} with ${keyLabel} marked`,
      bars,
    };
  }
  return group;
}

function markerOf(unit: DossierUnit, axis: Axis): ReignMarker {
  if (unit.kind === "year") {
    return { kind: "line", px: oneDecimal(at(unit.year, axis)) };
  }
  const band = bandById(unit.band);
  const x = oneDecimal(at(band.start, axis));
  return { kind: "band", px: x, width: oneDecimal(at(band.end + 1, axis) - at(band.start, axis)) };
}
