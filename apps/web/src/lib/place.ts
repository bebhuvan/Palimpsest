// The click sidebar's place skeleton (P1 ⑫). A clicked map feature carries only
// its pinned tile properties (name, type, fromYear, toYear, wikidata) — this
// module turns those into the honest skeleton: strict parsing that reports an
// unreadable feature instead of guessing (I6), no-year-zero calendar wording,
// and the I1 dated-join note. Ordering is the owner's ⑫ decision: most specific
// (shortest span) first, so a click in a dense overlap tells the local story
// before the empires stacked on top of it.

import { formatYear } from "./timeline";

export interface PolitySkeleton {
  name: string;
  fromYear: number;
  toYear: number;
  wikidata: string | null;
}

/**
 * Parse one clicked feature's properties, fail-closed: anything but a polity
 * with a usable name, integer validity years in order, and an optional Q-shaped
 * wikidata id returns null — the sidebar reports it unreadable, never guessed.
 */
export function parsePolity(props: Record<string, unknown>): PolitySkeleton | null {
  const name = props.name;
  if (typeof name !== "string" || name.trim() === "") return null;
  if (props.type !== "POLITY") return null;
  const fromYear = props.fromYear;
  const toYear = props.toYear;
  if (!Number.isInteger(fromYear) || !Number.isInteger(toYear)) return null;
  if ((fromYear as number) > (toYear as number)) return null;
  const wikidata = props.wikidata;
  return {
    name,
    fromYear: fromYear as number,
    toYear: toYear as number,
    wikidata: typeof wikidata === "string" && wikidata.startsWith("Q") ? wikidata : null,
  };
}

/** A row's identity — dedupe key and the panel's per-section key. */
export function polityKey(p: PolitySkeleton): string {
  return `${p.name}|${p.fromYear}|${p.toYear}|${p.wikidata ?? ""}`;
}

/** A click can return one feature per vector tile it spans; identical rows collapse. */
export function dedupePolities(polities: PolitySkeleton[]): PolitySkeleton[] {
  const seen = new Set<string>();
  const out: PolitySkeleton[] = [];
  for (const p of polities) {
    const key = polityKey(p);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

/** Most specific (shortest span) first; ties break deterministically. */
export function orderPolities(polities: PolitySkeleton[]): PolitySkeleton[] {
  return [...polities].sort((a, b) => {
    const bySpan = a.toYear - a.fromYear - (b.toYear - b.fromYear);
    if (bySpan !== 0) return bySpan;
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    if (a.fromYear !== b.fromYear) return a.fromYear - b.fromYear;
    if ((a.wikidata ?? "") !== (b.wikidata ?? "")) {
      return (a.wikidata ?? "") < (b.wikidata ?? "") ? -1 : 1;
    }
    return 0;
  });
}

/**
 * The whole click: parse → dedupe → order, with the unreadable count kept
 * honest. Unreadable is counted pre-dedupe: it is unreachable from real tiles
 * (the pipeline drops non-POLITY rows at ingest), so it is defense-in-depth.
 */
export function clickedPolities(propsList: Array<Record<string, unknown>>): {
  polities: PolitySkeleton[];
  unreadable: number;
} {
  const parsed: PolitySkeleton[] = [];
  let unreadable = 0;
  for (const props of propsList) {
    const polity = parsePolity(props);
    if (polity) parsed.push(polity);
    else unreadable++;
  }
  return { polities: orderPolities(dedupePolities(parsed)), unreadable };
}

/** formatYear, except a recorded zero is reported as the source wrote it. */
export function formatSpanBound(year: number): string {
  if (year === 0) return "0 (as recorded)";
  return formatYear(year);
}

/**
 * The I1 dated-join note: what the archive claims of this polity, tied to the
 * scrubber year. The tile layer only renders features whose validity interval
 * covers the selected year, so the sidebar can disagree with the map only after
 * the visitor scrubs away from the click — which is exactly what it then says.
 */
export function spanNote(p: PolitySkeleton, year: number): string {
  if (year === 0) throw new Error("spanNote: year 0 does not exist");
  const span =
    p.fromYear === p.toYear
      ? `attested ${formatSpanBound(p.fromYear)} only`
      : `attested ${formatSpanBound(p.fromYear)} – ${formatSpanBound(p.toYear)}`;
  const inside = year >= p.fromYear && year <= p.toYear;
  const atYear = `on the map in ${formatYear(year)}`;
  if (inside) return `${span}; ${atYear}`;
  return `${span}; not ${atYear}`;
}
