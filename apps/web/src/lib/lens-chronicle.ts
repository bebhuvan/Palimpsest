import {
  type ConnectionArc,
  type Coords,
  classifyRegionFromCoords,
  conflictYears,
  haversineKm,
  type MapLens,
  type Year,
  yearsBetween,
  yearToWarpedSlider,
} from "@palimpsest/schema";
import { LANDMARKS } from "./landmarks.ts";
import {
  GREAT_REALM_KM2,
  inView,
  type MapView,
  type ReadingData,
  type ReadingItem,
  sentence,
  titleBesideYear,
} from "./lens-reading.ts";
import { yearLabel } from "./time-bar.ts";

/**
 * Everything a lens has on record for the part of the world in view, from the first entry to the
 * last. The list under a reading shows all of it; the play button stops at a chosen few.
 */
export interface ChronicleEntry {
  year: Year;
  item: ReadingItem;
  /** The two ends of a route, which is drawn from the first to the second. */
  ends: readonly [Coords, Coords] | null;
  /** How strongly it asks for one of the stops on the play button's journey. */
  weight: number;
}

type Source = Pick<ReadingItem, "kind" | "key" | "title" | "line" | "coords">;

function entry(
  year: Year,
  source: Source,
  weight: number,
  ends: ChronicleEntry["ends"] = null,
): ChronicleEntry {
  return {
    year,
    item: {
      ...source,
      id: `${source.kind}:${source.key}`,
      title: titleBesideYear(source.title, year),
      line: sentence(source.line),
      when: yearLabel(year),
      now: true,
    },
    ends,
    weight,
  };
}

/** What lasted longer weighs more: 0 for a single year, 1 for a decade, 2 for a century. */
const lasting = ([from, to]: readonly [Year, Year]) => Math.log10(yearsBetween(from, to) + 1);

/** A route opens with its span, unless its own name gives a year inside it ("1823 Free-Press Appeal"). */
function routeYear(a: ConnectionArc): Year {
  const named = Number(/\b1\d{3}\b/.exec(a.label)?.[0]);
  return named > a.yearSpan[0] && named <= a.yearSpan[1] ? named : a.yearSpan[0];
}

function entriesFor(lens: MapLens, data: ReadingData, view: MapView | null): ChronicleEntry[] {
  switch (lens) {
    case "shocks":
      return data.conflicts.map((c) =>
        entry(
          c.year,
          { kind: "conflict", key: c.slug, title: c.name, line: c.outcome, coords: c.coords },
          lasting(conflictYears(c)) + (c.kind === "battle" || c.kind === "siege" ? 0 : 1),
        ),
      );
    case "beliefs":
      return data.beliefs.map((b) =>
        entry(
          b.yearSpan[0],
          { kind: "belief", key: b.slug, title: b.name, line: b.legacy, coords: b.coords },
          lasting(b.yearSpan),
        ),
      );
    case "craft":
      return data.discoveries.map((d) =>
        entry(
          d.year,
          {
            kind: "discovery",
            key: d.slug,
            title: d.name,
            line: d.breakthrough,
            coords: d.coords,
          },
          1,
        ),
      );
    case "voices":
      return [
        ...data.voices.map((v) =>
          entry(
            v.year,
            {
              kind: "voice" as const,
              key: v.slug,
              title: v.name,
              line: v.work === v.name ? v.author : `${v.author}. ${v.work}`,
              coords: v.coords,
            },
            2,
          ),
        ),
        ...data.letters.map((l) =>
          entry(
            l.year,
            {
              kind: "letter" as const,
              key: l.id,
              title: l.recipient ? `${l.sender} to ${l.recipient}` : l.sender,
              line: `“${l.incipit}”`,
              coords: l.origin.coords,
            },
            1,
          ),
        ),
      ];
    case "peoples":
      // Every realm of a region is worth its line; for the whole world only the great ones are.
      return data.realms
        .filter((r) => view !== null || r.maxAreaKm2 >= GREAT_REALM_KM2)
        .map((r) =>
          entry(
            r.from,
            {
              kind: "realm",
              key: r.name,
              title: r.name,
              line:
                r.to >= 2000
                  ? "It is still on the map today"
                  : `It stays on the map for ${yearsBetween(r.from, r.to).toLocaleString("en")} years, until ${yearLabel(r.to)}`,
              coords: r.coords,
            },
            Math.log10(Math.max(1, r.maxAreaKm2)),
          ),
        );
    case "routes":
      return data.arcs
        .filter((a) => a.lenses.includes("routes"))
        .map((a) =>
          entry(
            routeYear(a),
            { kind: "arc", key: a.id, title: a.label, line: a.summary, coords: a.to.coords },
            haversineKm(a.from.coords, a.to.coords) / 4000,
            [a.from.coords, a.to.coords],
          ),
        );
  }
}

export function chronicle(
  lens: MapLens,
  data: ReadingData,
  view: MapView | null,
): ChronicleEntry[] {
  return entriesFor(lens, data, view)
    .filter((e) => (e.ends ?? [e.item.coords]).some((c) => inView(view, c)))
    .sort((a, b) => a.year - b.year);
}

/** One stop is found for each stretch this long on the warped scale of 1,000. */
const STRETCH = 24;
/** A short record, such as one region's, is played whole. */
const WHOLE = 40;
/** A region the journey has just been to waits its turn, unless nothing else happened then. */
const RECENT = 3;

/** The stops of a journey through a chronicle: its landmarks, and the best of the time between. */
export function journey(entries: readonly ChronicleEntry[]): ChronicleEntry[] {
  const region = (e: ChronicleEntry) => classifyRegionFromCoords(e.item.coords);
  const stretch = (e: ChronicleEntry) => Math.floor(yearToWarpedSlider(e.year) / STRETCH);
  const landmarks = entries.filter((e) => entries.length <= WHOLE || LANDMARKS.has(e.item.key));
  const filled = new Set(landmarks.map(stretch));
  const stops: ChronicleEntry[] = [];
  const groups = new Map<number, ChronicleEntry[]>();
  for (const e of entries) {
    const group = groups.get(stretch(e));
    if (group) group.push(e);
    else groups.set(stretch(e), [e]);
  }
  for (const [key, group] of groups) {
    if (filled.has(key)) {
      stops.push(...group.filter((e) => landmarks.includes(e)));
      continue;
    }
    const recent = stops.slice(-RECENT).map(region);
    const score = (e: ChronicleEntry) => e.weight - (recent.includes(region(e)) ? 2 : 0);
    stops.push(group.reduce((a, b) => (score(a) >= score(b) ? a : b)));
  }
  return stops;
}
