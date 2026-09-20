// Place compiler (BUILD_PLAN §5.1, ⑬): the editorial pack carries approved
// PROSE and selection; the compiler owns STRUCTURE — grouping, strip order,
// the provenance note, ids, validation, the artifact. Output is schema-parsed
// before return (I6). Gates: the I2 prose floor, the I1 note/blurb floors,
// moment honesty — every span, reign, war and delta entry must hold AT the
// moment — and internal door resolution (I3).

import type { DoorRef, PlaceMomentSidebar } from "@palimpsest/contracts";
import { PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";
import { wordCount } from "@palimpsest/llm";
import { formatRepoYear, presenceLine } from "./entity";

/** I2: prose words required above the first item list (lede carries it here). */
export const PLACE_LEDE_FLOOR_WORDS = 150;

/** The compiled strip's provenance line (⑲) — deterministic, never timestamps. */
export const DELTA_COMPILED_NOTE =
  "compiled from dated Wikidata joins (fixtures/places/briefing-inputs.json) with the editorial strip carried where richer — pure assembly, §5.1 Q2";

/** The strip's window: the half-century before the moment (the ⑱ audit's
 * delta-candidate window; §5.1's "previous band" at band grain). */
export const placeDeltaSince = (moment: number): number => {
  if (moment === 0) throw new Error("delta: year 0 does not exist (no year zero, as recorded)");
  return moment - 50;
};

/** One dated join eligible for the strip (the briefing input's event rows). */
export interface DeltaEvidenceEvent {
  qid: string;
  name: string;
  kind: "conflict" | "work" | "structure";
  start?: number;
  end?: number;
}

const deltaText = (
  ev: DeltaEvidenceEvent,
  kind: "war-begun" | "war-ended" | "work-completed",
  moment: number,
): string => {
  if (kind === "war-ended")
    return `${ev.name} ends at this place, dated ${ev.end} by the pinned sources.`;
  if (kind === "work-completed")
    return `${ev.name} reaches completion here, dated ${ev.start} by the pinned sources.`;
  // The span must hold AT the moment: a future-dated end is not shown.
  const span = ev.end !== undefined && ev.end !== ev.start && ev.end <= moment ? `–${ev.end}` : "";
  return `${ev.name} opens at this place, dated ${ev.start}${span} by the pinned sources.`;
};

/**
 * The delta-strip compiler (§5.1 Q2, P2 ⑲): pure assembly from dated joins.
 * Events map into the closed kind set — a conflict opening in the window is
 * war-begun, one carried over from before it that ends here is war-ended, a
 * work/structure dated to the window is work-completed. People never speak on
 * the strip (births and deaths are presence, not change; no closed kind fits).
 * Editorial entries win their (year, kind) slot; output is year-ordered,
 * editorial sequence preserved within a year.
 */
export function compilePlaceDeltaStrip(opts: {
  moment: number;
  /** Default: the half-century window (placeDeltaSince). */
  since?: number;
  editorial: PlaceMomentSidebar["delta"]["entries"];
  events: DeltaEvidenceEvent[];
  /** Resolve an event's QID to a published record door; unresolved ships
   * honestly doorless (I3: never invent a target). */
  doorOf?: (qid: string) => string | undefined;
}): PlaceMomentSidebar["delta"] {
  const since = opts.since ?? placeDeltaSince(opts.moment);
  if (since >= opts.moment)
    throw new Error(`delta: since ${since} must be before the moment ${opts.moment}`);
  for (const entry of opts.editorial) {
    if (entry.year <= since || entry.year > opts.moment || entry.year === 0)
      throw new Error(
        `delta entry ${entry.door ?? "(no door)"}: year ${entry.year} outside the since-window (${since}, ${opts.moment}]`,
      );
  }
  const carried = new Set(opts.editorial.map((e) => `${e.year}|${e.kind}`));
  const ranked = [...opts.events].sort(
    (a, b) => Number(a.qid.slice(1)) - Number(b.qid.slice(1)) || (a.name < b.name ? -1 : 1),
  );
  const assembled: PlaceMomentSidebar["delta"]["entries"] = [];
  for (const ev of ranked) {
    const open =
      ev.start !== undefined && ev.start > since && ev.start <= opts.moment && ev.start !== 0;
    const closed =
      ev.kind === "conflict" &&
      ev.end !== undefined &&
      ev.end > since &&
      ev.end <= opts.moment &&
      ev.end !== 0 &&
      ev.start !== undefined &&
      ev.start <= since;
    if (!open && !closed) continue;
    const kind = open ? (ev.kind === "conflict" ? "war-begun" : "work-completed") : "war-ended";
    const year = (open ? ev.start : ev.end) as number;
    if (carried.has(`${year}|${kind}`)) continue;
    const text = deltaText(ev, kind, opts.moment);
    if (text.length <= 40)
      throw new Error(
        `delta ${ev.qid}: assembled text below the prose floor (I1): "${text}" — the join is too thin to speak here`,
      );
    const door = opts.doorOf?.(ev.qid);
    assembled.push({ year, kind, text, ...(door ? { door } : {}) });
  }
  return {
    since,
    note: DELTA_COMPILED_NOTE,
    entries: [...opts.editorial, ...assembled].sort((a, b) => a.year - b.year),
  };
}

/**
 * Wars-in-progress evidence view (㉒): conflicts whose pinned window spans the
 * year. A missing P582 end is an unknown, never "ongoing" — the 1261
 * reconquest must not claim 1453. Parties stay dark: windows, not combatants.
 */
export interface WarSpan {
  name: string;
  begun: number;
  end: number;
  door?: string;
}
export function compileWarsInProgress(opts: {
  year: number;
  events: DeltaEvidenceEvent[];
  doorOf?: (qid: string) => string | undefined;
}): WarSpan[] {
  if (opts.year === 0) throw new Error("wars: year 0 does not exist (no year zero, as recorded)");
  const spans: WarSpan[] = [];
  for (const ev of [...opts.events].sort(
    (a, b) => Number(a.qid.slice(1)) - Number(b.qid.slice(1)),
  )) {
    if (ev.kind !== "conflict" || !ev.start || !ev.end) continue; // year 0 is not a date
    if (ev.start > ev.end)
      throw new Error(`wars ${ev.qid}: begins ${ev.start} after it ends ${ev.end}`);
    if (ev.start <= opts.year && opts.year <= ev.end) {
      const door = opts.doorOf?.(ev.qid);
      spans.push({ name: ev.name, begun: ev.start, end: ev.end, ...(door ? { door } : {}) });
    }
  }
  return spans;
}

/** The editorial strip must not contradict a same-door pinned window.
 * Same-door is the only key: 11 of the seat's 24 conflicts share one name. */
export function warStripContradictions(
  wars: PlaceMomentSidebar["wars"],
  spans: WarSpan[],
): string[] {
  const problems: string[] = [];
  for (const war of wars) {
    const same = spans.find((s2) => s2.door === war.door);
    if (same && same.begun !== war.begun)
      problems.push(
        `${war.door}: editorial begun ${war.begun} contradicts the pinned window ${same.begun}–${same.end}`,
      );
  }
  return problems;
}

// ---- Cross-place sections (§5.4, P4 ㉖) --------------------------------------
// "Nearby, in time and space" and "elsewhere at this moment": the other seats'
// dated evidence, assembled exactly like the strip — windows chosen against the
// measured 50-seat coverage (13 shipping briefings), never tuned per place.

/** Nearby: within this radius of the briefing's place… */
export const NEARBY_RADIUS_KM = 800;
/** …and this many years of its moment. */
export const NEARBY_WINDOW_YEARS = 25;
/** Elsewhere: at least this far away (the band between the two floors stays
 * dark on purpose — a place is near or it is elsewhere, never vaguely both). */
export const ELSEWHERE_MIN_KM = 1000;
/** Elsewhere point anchors must sit within this many years of the moment;
 * events whose pinned window SPANS the moment qualify at any anchor. */
export const ELSEWHERE_WINDOW_YEARS = 5;
/** Both sections cap here: serendipity, not a query result (§2.2). */
export const CROSS_SECTION_CAP = 6;

/** I1 floor for an assembled cross line (same bar as the strip's). */
const CROSS_TEXT_FLOOR = 40;

export const NEARBY_SECTION_NOTE =
  `other seated places within ${NEARBY_RADIUS_KM} km whose pinned evidence falls within ` +
  `${NEARBY_WINDOW_YEARS} years of this moment — pure assembly from the briefing joins (§5.4)`;
export const ELSEWHERE_SECTION_NOTE =
  `seated places at least ${ELSEWHERE_MIN_KM} km away whose pinned evidence crosses this ` +
  `moment — pure assembly from the briefing joins (§5.4)`;

/** Great-circle distance in km (haversine; deterministic, no locale). */
export function greatCircleKm(
  a: { lon: number; lat: number },
  b: { lon: number; lat: number },
): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Thousands-separated integer km — bytes are checksummed, so no toLocaleString. */
export function formatKm(km: number): string {
  return String(Math.round(km)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

interface CrossAnchor {
  year: number;
  /** For underway spans: the pinned end (the gate honors the span). */
  end?: number;
  /** underway < opens < born < died: the boldest honest claim wins a tie. */
  rank: number;
  qid: string;
  text: string;
}

function crossAnchors(
  seat: CompiledSidebarSeat,
  km: number,
  moment: number,
  nearby: boolean,
): CrossAnchor[] {
  const window = nearby ? NEARBY_WINDOW_YEARS : ELSEWHERE_WINDOW_YEARS;
  const place = seat.label;
  const kmText = formatKm(km);
  const anchors: CrossAnchor[] = [];
  for (const ev of seat.events) {
    if (ev.start !== undefined && ev.start !== 0 && Math.abs(ev.start - moment) <= window) {
      anchors.push({
        year: ev.start,
        rank: 1,
        qid: ev.qid,
        text: `${ev.name} opens at ${place} in ${formatRepoYear(ev.start)}, ${kmText} km away, per the pinned joins.`,
      });
    }
    if (
      !nearby &&
      ev.start !== undefined &&
      ev.start !== 0 &&
      ev.end !== undefined &&
      ev.end !== 0 &&
      ev.start <= moment &&
      moment <= ev.end
    ) {
      anchors.push({
        year: ev.start,
        end: ev.end,
        rank: 0,
        qid: ev.qid,
        text: `${ev.name} is underway at ${place}, dated ${formatRepoYear(ev.start)}–${formatRepoYear(ev.end)} by the pinned joins — ${kmText} km from here.`,
      });
    }
  }
  for (const p of seat.people) {
    // The place-verb must match the row's own relation: "born at"/"dies at"
    // are join claims, and a worked tie never earns them — two true records
    // must not fuse into one false sentence ("born at Rome").
    if (p.born !== undefined && p.born !== 0 && Math.abs(p.born - moment) <= window) {
      const fy = formatRepoYear(p.born);
      anchors.push({
        year: p.born,
        rank: 2,
        qid: p.qid,
        text: p.relations.includes("born")
          ? `${p.name} is born at ${place} in ${fy}, ${kmText} km away, per the pinned joins.`
          : `${p.name} is born in ${fy} — the pinned joins tie them to ${place}, ${kmText} km away.`,
      });
    }
    if (p.died !== undefined && p.died !== 0 && Math.abs(p.died - moment) <= window) {
      const fy = formatRepoYear(p.died);
      anchors.push({
        year: p.died,
        rank: 3,
        qid: p.qid,
        text: p.relations.includes("died")
          ? `${p.name} dies at ${place} in ${fy}, ${kmText} km away, per the pinned joins.`
          : `${p.name} dies in ${fy} — the pinned joins tie them to ${place}, ${kmText} km away.`,
      });
    }
  }
  return anchors.sort(
    (a, b) =>
      Math.abs(a.year - moment) - Math.abs(b.year - moment) ||
      a.rank - b.rank ||
      Number(a.qid.slice(1)) - Number(b.qid.slice(1)) ||
      a.year - b.year,
  );
}

/**
 * The §5.4 cross-place compiler (P4 ㉖): one honest item per other seat per
 * section — the anchor closest in time wins (ties: boldest claim, then qid) —
 * ranked by time distance then distance, capped. Doors resolve through
 * `doorOf`; an unresolved seat or evidence row ships doorless (I3), a seat
 * with no qualifying anchor is simply absent, and a section with no items
 * ships honestly empty. Coordinates come in on the seats themselves.
 */
export function compileNearbyElsewhere(opts: {
  seat: CompiledSidebarSeat;
  allSeats: CompiledSidebarSeat[];
  doorOf: (qid: string) => string | undefined;
}): { nearby: PlaceMomentSidebar["nearby"]; elsewhere: PlaceMomentSidebar["elsewhere"] } {
  if (opts.seat.moment === 0)
    throw new Error("cross sections: year 0 does not exist (no year zero, as recorded)");
  const build = (nearby: boolean): PlaceMomentSidebar["nearby"] => {
    const empty = { note: nearby ? NEARBY_SECTION_NOTE : ELSEWHERE_SECTION_NOTE, items: [] };
    const selfLon = opts.seat.lon;
    const selfLat = opts.seat.lat;
    if (selfLon === undefined || selfLat === undefined) return empty;
    const selfPos = { lon: selfLon, lat: selfLat };
    const ranked: Array<{ item: PlaceMomentSidebar["nearby"]["items"][number]; key: string }> = [];
    for (const other of opts.allSeats) {
      if (other.slug === opts.seat.slug) continue;
      if (other.lon === undefined || other.lat === undefined) continue;
      const km = Math.round(greatCircleKm(selfPos, { lon: other.lon, lat: other.lat }));
      if (nearby ? km > NEARBY_RADIUS_KM : km < ELSEWHERE_MIN_KM) continue;
      const anchors = crossAnchors(other, km, opts.seat.moment, nearby);
      const anchor = anchors.find((a) => a.text.length > CROSS_TEXT_FLOOR);
      if (!anchor) continue; // a thin or absent join is absent, never dressed up
      const door = opts.doorOf(other.qid);
      const evDoor = opts.doorOf(anchor.qid);
      ranked.push({
        item: {
          place: { name: other.label, ...(door ? { door } : {}) },
          km,
          year: anchor.year,
          text: anchor.text,
          ...(anchor.end !== undefined ? { end: anchor.end } : {}),
          ...(evDoor ? { door: evDoor } : {}),
        },
        key: `${anchor.qid}|${anchor.rank}`,
      });
    }
    ranked.sort(
      (a, b) =>
        Math.abs(a.item.year - opts.seat.moment) - Math.abs(b.item.year - opts.seat.moment) ||
        a.item.km - b.item.km ||
        (a.key < b.key ? -1 : 1),
    );
    return {
      note: nearby ? NEARBY_SECTION_NOTE : ELSEWHERE_SECTION_NOTE,
      items: ranked.slice(0, CROSS_SECTION_CAP).map((r) => r.item),
    };
  };
  return { nearby: build(true), elsewhere: build(false) };
}

function gateCrossSections(pack: PlaceProsePack, year: number): void {
  const check = (section: PlaceProsePack["nearby"], name: string, nearby: boolean): void => {
    const seen = new Set<string>();
    for (const item of section.items) {
      if (item.place.door === pack.place.door)
        throw new Error(`${name}: ${item.place.name} cannot be its own ${name} (self-reference)`);
      if (item.year === 0)
        throw new Error(`${name} ${item.place.door ?? item.place.name}: year 0 does not exist`);
      if (item.text.length <= CROSS_TEXT_FLOOR)
        throw new Error(
          `${name} ${item.place.door ?? item.place.name}: text below the prose floor (I1)`,
        );
      // An elsewhere item may sit outside the ±5 point window while its
      // pinned span holds at the moment (compiler and gate must agree).
      const pointWindow = nearby ? NEARBY_WINDOW_YEARS : ELSEWHERE_WINDOW_YEARS;
      const inWindow =
        !nearby && item.end !== undefined
          ? item.year <= year && year <= item.end
          : Math.abs(item.year - year) <= pointWindow;
      const inBand = nearby ? item.km <= NEARBY_RADIUS_KM : item.km >= ELSEWHERE_MIN_KM;
      if (!inWindow || !inBand)
        throw new Error(
          `${name} ${item.place.door ?? item.place.name}: ${item.km} km / ${item.year} is outside the ${name} window (${year}±${pointWindow}y)`,
        );
      const key = `${item.place.door ?? item.place.name}|${item.year}|${item.text}`;
      if (seen.has(key)) throw new Error(`${name}: duplicate item ${key}`);
      seen.add(key);
    }
  };
  check(pack.nearby, "nearby", true);
  check(pack.elsewhere, "elsewhere", false);
}

export interface PlaceProsePack {
  place: DoorRef;
  moment: { year: number; label: string };
  lede: { text: string; subjects: DoorRef[] };
  polityArc: PlaceMomentSidebar["polityArc"];
  rulers: PlaceMomentSidebar["rulers"];
  wars: PlaceMomentSidebar["wars"];
  /** The strip's entries with their compiled provenance note; order is
   * compiled from the pack's sequence. */
  delta: { since: number; entries: PlaceMomentSidebar["delta"]["entries"]; note: string };
  /** Domains in their editorial (narrative) order — carried, like starring. */
  constellation: {
    domains: string[];
    people: PlaceMomentSidebar["constellation"]["people"];
    links: PlaceMomentSidebar["constellation"]["links"];
  };
  /** §5.4 cross-place sections (P4 ㉖) — compiled or editorial-carried. */
  nearby: PlaceMomentSidebar["nearby"];
  elsewhere: PlaceMomentSidebar["elsewhere"];
  /** The place's narrative dossier (SP4) when an audit-passing run exists. */
  dossier?: PlaceMomentSidebar["dossier"];
}

// ---- The compiler -----------------------------------------------------------

export function compilePlaceSidebar(
  pack: PlaceProsePack,
  opts?: { compiled?: boolean },
): PlaceMomentSidebar {
  const year = pack.moment.year;
  if (year === 0) throw new Error("moment: year 0 does not exist (no year zero, as recorded)");
  gateLede(pack);
  gatePolityArcs(pack.polityArc, year);
  gateRulers(pack.rulers, year);
  gateWars(pack.wars, year);
  gateDelta(pack.delta, year, opts?.compiled === true);
  gateConstellation(pack);
  gateCrossSections(pack, year);

  // People grouped contiguously by the declared domain order, editorial
  // sequence preserved within each domain; pack order never leaks.
  const domainRank = new Map(pack.constellation.domains.map((d, i) => [d, i]));
  const people = [...pack.constellation.people].sort(
    (a, b) => domainRank.get(a.domain)! - domainRank.get(b.domain)!,
  );
  // The strip reads as time: year-ascending, editorial sequence kept within a year.
  const entries = [...pack.delta.entries].sort((a, b) => a.year - b.year);

  return PlaceMomentSidebarSchema.parse({
    place: pack.place,
    moment: pack.moment,
    lede: pack.lede,
    polityArc: pack.polityArc,
    rulers: pack.rulers,
    wars: pack.wars,
    delta: { since: pack.delta.since, note: pack.delta.note, entries },
    constellation: { domains: pack.constellation.domains, people, links: pack.constellation.links },
    nearby: pack.nearby,
    elsewhere: pack.elsewhere,
    ...(pack.dossier ? { dossier: pack.dossier } : {}),
  });
}

// ---- Gates ------------------------------------------------------------------

function gateLede(pack: PlaceProsePack): void {
  const words = wordCount(pack.lede.text);
  if (words < PLACE_LEDE_FLOOR_WORDS) {
    throw new Error(
      `I2: lede carries ${words} words, below the ${PLACE_LEDE_FLOOR_WORDS}-word prose floor above the first item list`,
    );
  }
  if (/assembl/i.test(pack.lede.text) || /\d+ records/.test(pack.lede.text)) {
    throw new Error("lede: must name subjects, never 'assembles N records'");
  }
  if (pack.lede.subjects.length < 1) throw new Error("lede: must name its subjects");
}

function gatePolityArcs(arcs: PlaceProsePack["polityArc"], year: number): void {
  for (const arc of arcs) {
    const [from, to] = arc.span;
    if (from >= year) {
      throw new Error(`polity arc ${arc.door}: span ${arc.span.join("–")} does not reach ${year}`);
    }
    if (to !== null && to < year) {
      throw new Error(
        `polity arc ${arc.door}: span ${arc.span.join("–")} ends before the moment ${year}`,
      );
    }
    if (to === year && !new RegExp(`end|fall|${year}`).test(`${arc.note} ${arc.name}`)) {
      throw new Error(
        `polity arc ${arc.door}: span ends at this moment (${year}) — the note must own the ending, not dress it up`,
      );
    }
    if (arc.note.length <= 10) throw new Error(`polity arc ${arc.door}: note required (I1)`);
  }
}

function gateRulers(rulers: PlaceProsePack["rulers"], year: number): void {
  for (const ruler of rulers) {
    const [from, to] = ruler.reign;
    if (from >= to) {
      throw new Error(`ruler ${ruler.door}: reign ${ruler.reign.join("–")} is not a range`);
    }
    if (year < from || year > to) {
      throw new Error(
        `ruler ${ruler.door}: reign ${ruler.reign.join("–")} does not cross the moment ${year}`,
      );
    }
    if (ruler.note.length <= 10) throw new Error(`ruler ${ruler.door}: note required (I1)`);
  }
}

function gateWars(wars: PlaceProsePack["wars"], year: number): void {
  for (const war of wars) {
    if (war.begun > year) {
      throw new Error(`war ${war.door}: begun ${war.begun}, after the moment ${year}`);
    }
    if (war.status.length < 4) throw new Error(`war ${war.door}: status required (I1)`);
  }
}

function gateDelta(delta: PlaceProsePack["delta"], year: number, compiled: boolean): void {
  if (delta.since >= year) {
    throw new Error(`delta: since ${delta.since} must be before the moment ${year}`);
  }
  if (!compiled && delta.entries.length < 1)
    throw new Error("delta: an offered strip must carry entries");
  for (const entry of delta.entries) {
    if (entry.year <= delta.since || entry.year > year) {
      throw new Error(
        `delta entry ${entry.door ?? "(no door)"}: year ${entry.year} outside the since-window (${delta.since}, ${year}]`,
      );
    }
    if (entry.text.length <= 40)
      throw new Error(`delta entry ${entry.door ?? "(no door)"}: text below the prose floor (I1)`);
  }
}

function gateConstellation(pack: PlaceProsePack): void {
  const { domains, people, links } = pack.constellation;
  if (new Set(domains).size !== domains.length) {
    throw new Error("constellation: duplicate domains in the declared list");
  }
  const declared = new Set(domains);
  const doors = new Set<string>();
  for (const person of people) {
    if (!declared.has(person.domain)) {
      throw new Error(
        `constellation ${person.door}: domain "${person.domain}" is not in the declared domain list — refusing to let the person vanish from the grouping`,
      );
    }
    if (doors.has(person.door)) {
      throw new Error(`constellation: duplicate person door ${person.door}`);
    }
    if (person.door === pack.place.door) {
      throw new Error(
        `constellation ${person.door}: a person door may not double as the place door`,
      );
    }
    doors.add(person.door);
    if (person.blurb.length <= 30) {
      throw new Error(`constellation ${person.door}: blurb below the floor (I1)`);
    }
  }
  for (const domain of domains) {
    if (!people.some((person) => person.domain === domain)) {
      throw new Error(
        `constellation: declared domain "${domain}" has no people — an empty header is a bare label (I1)`,
      );
    }
  }
  const arcDoors = new Set(pack.polityArc.map((arc) => arc.door));
  for (const person of people) {
    if (arcDoors.has(person.door)) {
      throw new Error(
        `constellation ${person.door}: a polity arc's door may not double as a person door`,
      );
    }
  }
  for (const link of links) {
    const [a, b] = link.between;
    if (a === b) {
      throw new Error(`constellation link [${a}, ${b}]: endpoints must be distinct people`);
    }
    for (const endpoint of [a, b]) {
      if (!doors.has(endpoint)) {
        throw new Error(
          `constellation link endpoint ${endpoint} resolves to no one on this page (I3)`,
        );
      }
    }
    if (link.note.length <= 15)
      throw new Error(`constellation link [${a}, ${b}]: note required (I1)`);
  }
}

/** The assembled blurb floor: every constellation line must clear I1 with
 * room, so thin joins carry an explicit dark tail instead of a bare label. */
const BLURB_FLOOR = 31;

function personBlurb(p: CompiledSidebarSeat["people"][number], standing?: string): string {
  // A record's standing line (owner-curated or an adopted lane summary) is
  // richer than the assembled presence join; when one exists it IS the blurb
  // (the renderer supplies the sentence's full stop).
  if (standing) return standing.replace(/\.$/, "");
  const text = `${p.name}: ${presenceLine(p)}`;
  return text.length >= BLURB_FLOOR ? text : `${text} — the evidence carries no more`;
}

function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((word) => [...word][0]?.toUpperCase() ?? "")
    .join("")
    .replace(/[^\p{L}]/gu, "");
  return (letters || name.slice(0, 2).toUpperCase()).slice(0, 4);
}

/** The domain list is evidence-ordered (priority first), "unrecorded" last —
 * a person the occupation joins map to no domain stays visible, honestly dark. */
const DOMAIN_PRIORITY = ["rulers", "clergy", "thinkers", "artists"];
const domainOrder = (a: string, b: string): number => {
  const rank = (d: string) =>
    DOMAIN_PRIORITY.includes(d) ? DOMAIN_PRIORITY.indexOf(d) : DOMAIN_PRIORITY.length;
  return rank(a) - rank(b) || (a < b ? -1 : 1);
};

/**
 * The compiled-briefing assembly (P3 ship pass): one seated place's sidebar
 * from its pinned evidence and a gated fresh lede. Honest collapses: no arc
 * or ruler evidence means those sections ship empty; a constellation person
 * without a published record door drops out (never a guessed door — I3);
 * links stay empty, the joins carry no relationships; a lede that names none
 * of the doored people is refused rather than shipped unlinked.
 */
export interface CompiledSidebarSeat {
  slug: string;
  qid: string;
  label: string;
  moment: number;
  /** Pinned seat coordinates (briefing inputs). Optional in the type because
   * the loader's honesty gate, not the type, guarantees them; a seat without
   * coords contributes no cross-place items and measures no distances. */
  lon?: number;
  lat?: number;
  people: Array<{
    qid: string;
    name: string;
    born?: number;
    died?: number;
    relations: Array<"born" | "died" | "worked">;
    domains: string[];
  }>;
  events: DeltaEvidenceEvent[];
}
export function assembleCompiledSidebar(opts: {
  seat: CompiledSidebarSeat;
  /** The other briefing seats: the §5.4 sections measure this seat against all of them. */
  allSeats: CompiledSidebarSeat[];
  lede: string;
  doorOf: (qid: string) => string | undefined;
  /** Record door → standing line (SP3): a person's adopted/curated summary
   * outranks the assembled presence join in the constellation. */
  standingByDoor?: Map<string, string>;
  /** The place's narrative dossier (SP4) when an audit-passing run adopted one. */
  dossier?: PlaceMomentSidebar["dossier"];
}): PlaceMomentSidebar {
  const seat = opts.seat;
  const doored = seat.people
    .map((p) => ({ p, door: opts.doorOf(p.qid) }))
    .filter((x): x is typeof x & { door: string } => Boolean(x.door))
    .sort(
      (a, b) =>
        Number(a.p.qid.slice(1)) - Number(b.p.qid.slice(1)) || (a.p.name < b.p.name ? -1 : 1),
    );
  const subjects = doored
    .filter(({ p }) => opts.lede.includes(p.name))
    .map(({ p, door }) => ({ name: p.name, door }));
  if (subjects.length === 0)
    throw new Error(
      `assemble ${seat.slug}: the gated lede names none of the doored people — refusing an unlinked lede (I3)`,
    );
  const assignedDomains = doored.map(({ p }) => p.domains[0] ?? "unrecorded");
  const domains = [...new Set(assignedDomains)].sort(domainOrder);
  const people = doored.map(({ p, door }, i) => ({
    name: p.name,
    door,
    domain: assignedDomains[i] as string,
    presence: [...p.relations],
    blurb: personBlurb(p, opts.standingByDoor?.get(door)),
    initials: initialsOf(p.name),
  }));
  const delta = compilePlaceDeltaStrip({
    moment: seat.moment,
    editorial: [],
    events: seat.events,
    doorOf: opts.doorOf,
  });
  const cross = compileNearbyElsewhere({
    seat,
    allSeats: opts.allSeats,
    doorOf: opts.doorOf,
  });
  return compilePlaceSidebar(
    {
      place: { name: seat.label, door: seat.slug },
      moment: { year: seat.moment, label: formatRepoYear(seat.moment) },
      lede: { text: opts.lede, subjects },
      polityArc: [],
      rulers: [],
      wars: [],
      delta: { since: delta.since, entries: delta.entries, note: delta.note },
      constellation: { domains, people, links: [] },
      nearby: cross.nearby,
      elsewhere: cross.elsewhere,
      ...(opts.dossier ? { dossier: opts.dossier } : {}),
    },
    { compiled: true },
  );
}
