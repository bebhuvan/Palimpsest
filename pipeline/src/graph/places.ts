// Place-briefing build inputs (P2 ⑱): 50 era-quota seats over the corpus's
// place band + forced reader-visible doors, the dated evidence at each place
// (WDQS, acquisition-time only per I6), and each briefing's moment (a
// deterministic fame-weighted peak rule). Committed build input like the
// corpus, not a sixth family (I4). Rulers: no reachable source yet — the
// audit reports that dark everywhere.
import { renameSync } from "node:fs";
import { slugify } from "../compose/year";
import { type EraWindow, eraPartitions } from "../publish/tiles";
import {
  type Fetcher,
  isoYearToRepoYear,
  isWikimediaJunk,
  qidFromUri,
  retryFetch,
  type SparqlRow,
  wdqsFetcher,
} from "./acquire";

export const BRIEFING_INPUTS_FORMAT = "palimpsest-briefing-inputs-v1";
/** Era quotas summing to 50 briefings across the four tile eras (⑱'s title). */
export const SEAT_PLAN: Record<string, number> = {
  ancient: 13,
  medieval: 13,
  "early-modern": 12,
  modern: 12,
};
export const PEOPLE_CAP = 24;
export const EVENTS_CAP = 24;
const PERSON_MIN_SITELINKS = 100;
const EVENT_MIN_SITELINKS = 10;
const CANDIDATE_POOL = 150;
// Blazegraph StackOverflowErrors on wide UNION and 500s heavy joins (verified
// 2026-09-01); the per-relation shapes each run in 1–4s. Facts batch bigger.
const FACTS_BATCH = 50;
const JOINS_BATCH = 10;

export type { EraWindow };

export interface PlaceFacts {
  qid: string;
  label: string;
  sitelinks: number;
  enwikiTitle?: string;
  lon?: number;
  lat?: number;
  inception?: number;
  dissolution?: number;
}
export interface PersonJoin {
  qid: string;
  name: string;
  sitelinks: number;
  enwikiTitle?: string;
  born?: number;
  died?: number;
  relations: Array<"born" | "died" | "worked">;
  domains: string[];
}
export interface EventJoin {
  qid: string;
  name: string;
  sitelinks: number;
  kind: "conflict" | "work" | "structure";
  enwikiTitle?: string;
  start?: number;
  end?: number;
}
export interface PlaceBriefingInput extends PlaceFacts {
  slug: string;
  era: string;
  moment: number;
  momentBasis: "joins-peak" | "era-start";
  people: PersonJoin[];
  events: EventJoin[];
  truncated: { people: number; events: number };
}
export interface BriefingInputs {
  format: string;
  frozenAt: string;
  seats: Record<string, number>;
  forced: Array<{ slug: string; qid: string; why: string }>;
  places: PlaceBriefingInput[];
}
export interface ForcedSeat {
  slug: string;
  qid: string;
  why: string;
  /** Era override: a door briefed outside its founding era; eats that quota. */
  era?: string;
}

/** Closed occupation→domain map (§5.1), every QID label verified live at ⑱
 * (memory's Q47054/Q201658 were "riddle"/"film genre" — verify, always).
 * Unmapped occupations map nowhere; multi-domain people order by priority. */
const byDomain = (domain: string, qids: string[]) => qids.map((q) => [q, domain] as const);
const OCCUPATION_DOMAINS: Record<string, string> = Object.fromEntries([
  ...byDomain("rulers", ["Q116", "Q82955", "Q47064", "Q16533", "Q131524"]),
  ...byDomain("clergy", ["Q177826", "Q42603", "Q29182"]),
  ...byDomain("thinkers", ["Q901", "Q170790", "Q39631", "Q201788", "Q4964182"]),
  ...byDomain("thinkers", ["Q205375", "Q593644", "Q864503", "Q1930187"]),
  ...byDomain("artists", ["Q36180", "Q49757", "Q1028181", "Q36834"]),
  ...byDomain("artists", ["Q42973", "Q483501", "Q639669", "Q488205"]),
]);
const DOMAIN_PRIORITY = ["rulers", "clergy", "thinkers", "artists"];
const ALL_DOMAINS = new Set(DOMAIN_PRIORITY);

export function occupationDomains(occQids: string[]): string[] {
  const domains = new Set<string>();
  for (const qid of occQids) {
    const domain = OCCUPATION_DOMAINS[qid];
    if (domain) domains.add(domain);
  }
  return DOMAIN_PRIORITY.filter((d) => domains.has(d));
}

export function eraOfInception(year: number | undefined, eras: EraWindow[]): string | null {
  if (year === undefined) return null;
  const clamped = Math.min(Math.max(year, eras[0]!.startYear), eras.at(-1)!.endYear);
  return eras.find((e) => clamped >= e.startYear && clamped <= e.endYear)?.id ?? null;
}

const qidNumber = (qid: string): number => Number(qid.slice(1));

/** Seat selection: era by inception (forced seats may declare theirs), seats
 * by sitelinks rank, forced doors consuming their era's quota. Undated places
 * never take a seat — a shortfall is reported here and is fatal in acquire,
 * never backfilled. */
export function selectPlaces(
  pool: PlaceFacts[],
  opts: { eras: EraWindow[]; seats: Record<string, number>; forced: ForcedSeat[] },
): {
  chosen: Array<PlaceFacts & { slug: string; era: string }>;
  filled: Record<string, number>;
  shortfall: Record<string, number>;
  undated: PlaceFacts[];
} {
  const byQid = new Map(pool.map((f) => [f.qid, f]));
  const chosen: Array<PlaceFacts & { slug: string; era: string }> = opts.forced.map((seat) => {
    const row = byQid.get(seat.qid);
    if (!row)
      throw new Error(
        `forced seat ${seat.qid} (${seat.slug}) returned no facts — refusing (fail-closed)`,
      );
    const era = seat.era ?? eraOfInception(row.inception, opts.eras);
    if (!era)
      throw new Error(
        `forced seat ${seat.qid} (${seat.slug}) has no era — declare one on the seat`,
      );
    if (!opts.eras.some((e) => e.id === era)) {
      throw new Error(`forced seat ${seat.qid} (${seat.slug}) declares unknown era "${era}"`);
    }
    return { ...row, slug: seat.slug, era };
  });
  const forcedQids = new Set(opts.forced.map((f) => f.qid));
  const undated: PlaceFacts[] = [];
  const byEra = new Map<string, PlaceFacts[]>();
  for (const row of pool) {
    if (forcedQids.has(row.qid)) continue;
    const era = eraOfInception(row.inception, opts.eras);
    if (!era) undated.push(row);
    else byEra.set(era, [...(byEra.get(era) ?? []), row]);
  }
  const filled: Record<string, number> = {};
  const shortfall: Record<string, number> = {};
  for (const era of opts.eras) {
    const quota = opts.seats[era.id] ?? 0;
    const forcedHere = chosen.filter((c) => c.era === era.id).length;
    if (forcedHere > quota)
      throw new Error(`forced seats (${forcedHere}) overfill the ${era.id} quota (${quota})`);
    const ranked = (byEra.get(era.id) ?? []).sort(
      (a, b) => b.sitelinks - a.sitelinks || qidNumber(a.qid) - qidNumber(b.qid),
    );
    const take = ranked.slice(0, quota - forcedHere);
    chosen.push(...take.map((f) => ({ ...f, slug: slugify(f.label), era: era.id })));
    filled[era.id] = forcedHere + take.length;
    shortfall[era.id] = quota - filled[era.id]!;
  }
  const slugs = new Set<string>();
  for (const place of chosen) {
    if (slugs.has(place.slug)) {
      throw new Error(`slug collision: ${place.slug} (two places cannot share a door)`);
    }
    slugs.add(place.slug);
  }
  return { chosen, filled, shortfall, undated };
}

/**
 * The moment rule (evidence-first): over the FULL founding span, the year
 * maximizing alive people + fame-weighted conflicts (active sitelinks ÷ 100);
 * ties → earliest; year 0 never. The era is WHERE THE PEAK LANDS. No dated
 * joins → the provisional founding-era start, flagged honestly.
 */
export function momentForPlace(
  place: { inception?: number; dissolution?: number; era: string },
  people: Array<{ born?: number; died?: number }>,
  events: EventJoin[],
  eras: EraWindow[],
): { moment: number; basis: "joins-peak" | "era-start"; era: string } {
  const provisional = eras.find((e) => e.id === place.era);
  if (!provisional) throw new Error(`moment: unknown era "${place.era}"`);
  const spanLo = place.inception ?? eras[0]!.startYear;
  const spanHi = place.dissolution ?? eras[eras.length - 1]!.endYear;
  const fallbackLo = Math.max(provisional.startYear, place.inception ?? provisional.startYear);
  const marks = [
    ...people.flatMap((p) => [p.born, p.died]),
    ...events.flatMap((e) => [e.start, e.end]),
  ];
  const candidates = new Set<number>(marks.filter((y) => y !== undefined));
  let best: { year: number; score: number } | null = null;
  for (const year of [...candidates].sort((a, b) => a - b)) {
    if (year === 0 || year < spanLo || year > spanHi) continue;
    const alive = people.filter(
      (p) => (p.born ?? -Infinity) <= year && year <= (p.died ?? Infinity),
    ).length;
    const weight = events
      .filter((e) =>
        e.kind === "conflict"
          ? (e.start ?? -Infinity) <= year && year <= (e.end ?? Infinity)
          : e.start === year,
      )
      .reduce((sum, e) => sum + e.sitelinks / 100, 0);
    const score = alive + weight;
    if (!best || score > best.score) best = { year, score };
  }
  if (!best || best.score <= 0) return { moment: fallbackLo, basis: "era-start", era: place.era };
  const peakEra = eras.find((e) => best!.year >= e.startYear && best!.year <= e.endYear);
  return { moment: best.year, basis: "joins-peak", era: peakEra?.id ?? provisional.id };
}

// Structural integrity of a committed inputs file. Richness lives in the gap report.
export function briefingProblems(inputs: BriefingInputs, eras: EraWindow[]): string[] {
  const problems: string[] = [];
  if (inputs.format !== BRIEFING_INPUTS_FORMAT) {
    problems.push(`expected format ${BRIEFING_INPUTS_FORMAT}, got ${String(inputs.format)}`);
  }
  const seatCount = Object.values(inputs.seats).reduce((a, b) => a + b, 0);
  if (inputs.places.length !== seatCount)
    problems.push(`places (${inputs.places.length}) do not fill the seat plan (${seatCount})`);
  for (const seat of inputs.forced) {
    if (!inputs.places.some((p) => p.slug === seat.slug && p.qid === seat.qid))
      problems.push(`forced seat ${seat.qid} (${seat.slug}) is absent from places`);
  }
  const eraIds = new Set(eras.map((e) => e.id));
  const seen = new Set<string>();
  const slugs = new Set<string>();
  let previous = -1;
  for (const place of inputs.places) {
    const tag = `${place.qid} (${place.slug})`;
    if (!Number.isInteger(place.sitelinks) || place.sitelinks < 0)
      problems.push(`${tag}: sitelinks ${place.sitelinks} is not a real count`);
    if (
      (place.lon !== undefined && !Number.isFinite(place.lon)) ||
      (place.lat !== undefined && !Number.isFinite(place.lat))
    )
      problems.push(`${tag}: coords are present but not finite numbers`);
    if (!eraIds.has(place.era))
      problems.push(`${tag}: era "${place.era}" is outside the partition`);
    const era = eras.find((e) => e.id === place.era);
    if (era && (place.moment < era.startYear || place.moment > era.endYear))
      problems.push(`${tag}: moment ${place.moment} outside its era ${place.era}`);
    if (!Number.isInteger(place.moment) || place.moment === 0)
      problems.push(`${tag}: moment ${place.moment} is not a real year`);
    if (place.momentBasis !== "joins-peak" && place.momentBasis !== "era-start")
      problems.push(`${tag}: momentBasis "${String(place.momentBasis)}" is not a known basis`);
    else if (
      place.momentBasis === "joins-peak" &&
      place.people.length === 0 &&
      place.events.length === 0
    ) {
      problems.push(`${tag}: claims joins-peak with no evidence rows`);
    }
    if (place.people.length > PEOPLE_CAP) problems.push(`${tag}: people rows exceed the cap`);
    if (place.events.length > EVENTS_CAP) problems.push(`${tag}: event rows exceed the cap`);
    if (place.truncated.people > 0 && place.people.length !== PEOPLE_CAP)
      problems.push(
        `${tag}: people truncation lie (${place.truncated.people} beyond ${place.people.length} rows)`,
      );
    if (place.truncated.events > 0 && place.events.length !== EVENTS_CAP)
      problems.push(
        `${tag}: event truncation lie (${place.truncated.events} beyond ${place.events.length} rows)`,
      );
    for (const person of place.people) {
      if (!/^Q\d+$/.test(person.qid)) problems.push(`${tag}: person ${person.qid} is not a QID`);
      if (!Number.isInteger(person.sitelinks) || person.sitelinks < 0)
        problems.push(`${tag}: person ${person.qid} carries impossible sitelinks`);
      if (person.relations.length === 0)
        problems.push(`${tag}: person ${person.qid} has no relation`);
      for (const relation of person.relations) {
        if (relation !== "born" && relation !== "died" && relation !== "worked")
          problems.push(`${tag}: person ${person.qid} carries unknown relation ${relation}`);
      }
      if (person.born !== undefined && person.died !== undefined && person.born > person.died)
        problems.push(`${tag}: ${person.qid} dies ${person.died} before birth ${person.born}`);
      for (const domain of person.domains) {
        if (!ALL_DOMAINS.has(domain))
          problems.push(`${tag}: person ${person.qid} carries unknown domain ${domain}`);
      }
    }
    for (const event of place.events) {
      if (!/^Q\d+$/.test(event.qid)) problems.push(`${tag}: event ${event.qid} is not a QID`);
      if (!Number.isInteger(event.sitelinks) || event.sitelinks < 0)
        problems.push(`${tag}: event ${event.qid} carries impossible sitelinks`);
      if (event.kind !== "conflict" && event.kind !== "work" && event.kind !== "structure")
        problems.push(`${tag}: event ${event.qid} carries unknown kind ${event.kind}`);
      if (event.start !== undefined && event.end !== undefined && event.start > event.end)
        problems.push(`${tag}: event ${event.qid} ends ${event.end} before start ${event.start}`);
    }
    if (slugs.has(place.slug)) problems.push(`duplicate slug ${place.slug}`);
    slugs.add(place.slug);
    if (seen.has(place.qid)) problems.push(`duplicate place ${tag}`);
    seen.add(place.qid);
    const n = qidNumber(place.qid);
    if (!Number.isFinite(n)) problems.push(`${tag}: not a QID`);
    else if (n < previous) problems.push(`${tag}: breaks canonical order`);
    else previous = n;
  }
  return problems;
}

export interface GapRow {
  slug: string;
  era: string;
  moment: number;
  momentBasis: "joins-peak" | "era-start";
  coords: boolean;
  people: number;
  domains: string[];
  conflicts: number;
  works: number;
  deltaCandidates: number;
  briefable: boolean;
}
export interface GapReport {
  places: number;
  withCoords: number;
  briefable: number;
  perPlace: GapRow[];
  belowFloor: { coords: string[]; people: string[]; conflicts: string[]; delta: string[] };
  /** Achieved vs planned seats per era — the peak rule reassigned eras to
   * where evidence lives; drift is expected, REPORTED, never hidden. */
  eraMix: Array<{ era: string; target: number; achieved: number; briefable: number }>;
}

/** The honest-gap audit: what each briefing has, what stays dark. "Briefable"
 * = coords + ≥5 people + ≥1 conflict + ≥3 delta-window candidates; the lede
 * is next slice's prose lane; rulers are dark everywhere (no source yet). */
export function gapReport(inputs: BriefingInputs, eras: EraWindow[]): GapReport {
  const belowFloor: GapReport["belowFloor"] = { coords: [], people: [], conflicts: [], delta: [] };
  const perPlace: GapRow[] = inputs.places.map((place) => {
    const windowLo = place.moment - 50;
    const near = (year?: number) => year !== undefined && year >= windowLo && year <= place.moment;
    const domains = [...new Set(place.people.flatMap((p) => p.domains))].sort();
    const deltaCandidates =
      place.events.filter((e) => near(e.start)).length +
      place.people.filter((p) => near(p.born) || near(p.died)).length;
    const row: GapRow = {
      slug: place.slug,
      era: place.era,
      moment: place.moment,
      momentBasis: place.momentBasis,
      coords: Number.isFinite(place.lon) && Number.isFinite(place.lat),
      people: place.people.length,
      domains,
      conflicts: place.events.filter((e) => e.kind === "conflict").length,
      works: place.events.filter((e) => e.kind !== "conflict").length,
      deltaCandidates,
      briefable: false,
    };
    row.briefable = row.coords && row.people >= 5 && row.conflicts >= 1 && row.deltaCandidates >= 3;
    if (!row.coords) belowFloor.coords.push(row.slug);
    if (row.people < 5) belowFloor.people.push(row.slug);
    if (row.conflicts < 1) belowFloor.conflicts.push(row.slug);
    if (row.deltaCandidates < 3) belowFloor.delta.push(row.slug);
    return row;
  });
  const eraMix = eras.map((era) => {
    const rows = perPlace.filter((r) => r.era === era.id);
    return {
      era: era.id,
      target: inputs.seats[era.id] ?? 0,
      achieved: rows.length,
      briefable: rows.filter((r) => r.briefable).length,
    };
  });
  return {
    places: inputs.places.length,
    withCoords: perPlace.filter((r) => r.coords).length,
    briefable: perPlace.filter((r) => r.briefable).length,
    perPlace,
    belowFloor,
    eraMix: eraMix.filter((m) => m.target > 0 || m.achieved > 0),
  };
}

// ---- WDQS (acquisition-time only) --------------------------------------------

// P625 is a WKT literal now ("Point(lon lat)"); wikibase:geo* is gone (verified 2026-09-01).
const FACTS_QUERY = `SELECT DISTINCT ?item ?label ?sl ?enwiki ?coord ?inc ?dis WHERE { VALUES ?item { __VALUES__ }
?item wikibase:sitelinks ?sl . ?item rdfs:label ?label . FILTER(LANG(?label) = "en")
OPTIONAL { ?enw schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enwiki }
OPTIONAL { ?item wdt:P625 ?coord . } OPTIONAL { ?item wdt:P571 ?i . BIND(YEAR(?i) AS ?inc) } OPTIONAL { ?item wdt:P576 ?d . BIND(YEAR(?d) AS ?dis) }
}`;
const WKT_POINT = /^Point\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/;
// Blazegraph throws StackOverflowError on the UNION+GROUP BY shape the first
// draft used (verified 2026-09-01); the per-relation shapes below each run in
// 1–4s. One relation query per presence kind, one per event class; occupations
// arrive as a light second pass over the capped person set.
const PEOPLE_RELATIONS = [
  { prop: "P19", relation: "born" },
  { prop: "P20", relation: "died" },
  { prop: "P937", relation: "worked" },
] as const;
const peopleQuery = (
  prop: string,
): string => `SELECT ?item ?pl ?label ?sl ?enwiki ?born ?died WHERE { VALUES ?pl { __VALUES__ }
?item wdt:${prop} ?pl . ?item wikibase:sitelinks ?sl . FILTER(?sl >= ${PERSON_MIN_SITELINKS})
?item rdfs:label ?label . FILTER(LANG(?label) = "en")
OPTIONAL { ?enw schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enwiki }
OPTIONAL { ?item wdt:P569 ?b . BIND(YEAR(?b) AS ?born) } OPTIONAL { ?item wdt:P570 ?dd . BIND(YEAR(?dd) AS ?died) }
}`;
const CONFLICT_ROOTS = ["Q198", "Q178561", "Q645883"];
const WORK_ROOTS = ["Q571", "Q7725634", "Q4006"];
const STRUCTURE_ROOTS = ["Q811979", "Q839954"];
const EVENT_CLASSES = [
  { kind: "conflict", roots: CONFLICT_ROOTS, startProps: ["P580", "P585"], endProps: ["P582"] },
  { kind: "work", roots: WORK_ROOTS, startProps: ["P577", "P571"], endProps: [] },
  { kind: "structure", roots: STRUCTURE_ROOTS, startProps: ["P571"], endProps: ["P576"] },
] as const;
const eventsQuery = (
  prop: string,
  roots: readonly string[],
  startProps: readonly string[],
  endProps: readonly string[],
): string => {
  const optional = (slot: string, props: readonly string[]) =>
    props
      .map(
        (p, i) =>
          `OPTIONAL { ?item wdt:${p} ?${slot}${i} . BIND(YEAR(?${slot}${i}) AS ?${slot}Raw${i}) }`,
      )
      .join("\n") +
    (props.length > 0
      ? `\nBIND(COALESCE(${props.map((_, i) => `?${slot}Raw${i}`).join(", ")}) AS ?${slot})`
      : "");
  return `SELECT DISTINCT ?item ?pl ?label ?sl ?enwiki ?start ?end WHERE { VALUES ?pl { __VALUES__ }
?item wdt:P31/wdt:P279* ?root . VALUES ?root { ${roots.map((r) => `wd:${r}`).join(" ")} }
?item wdt:${prop} ?pl . ?item wikibase:sitelinks ?sl . FILTER(?sl >= ${EVENT_MIN_SITELINKS})
?item rdfs:label ?label . FILTER(LANG(?label) = "en")
OPTIONAL { ?enw schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enwiki }
${optional("start", startProps)}
${optional("end", endProps)}
}`;
};
const OCCUPATIONS_QUERY = `SELECT ?item ?occ WHERE { VALUES ?item { __VALUES__ } ?item wdt:P106 ?occ . }`;

function year(row: SparqlRow, key: string): number | undefined {
  const raw = row[key]?.value;
  return raw !== undefined ? isoYearToRepoYear(Number(raw)) : undefined;
}

const wiki = (row: SparqlRow) => (row.enwiki?.value ? { enwikiTitle: row.enwiki.value } : {});

function joinQuery(template: string, qids: string[]): string {
  return template.replace("__VALUES__", qids.map((q) => `wd:${q}`).join(" "));
}

/** Acquire facts + joins and write the committed inputs. Nothing is written
 * unless the run completed AND passes its integrity problems — a failed walk
 * leaves the previous committed bytes untouched. */
export async function acquireBriefingInputs(opts: {
  outputPath: string;
  /** Place-band rows of the committed corpus (structural: what seating reads). */
  candidates: Array<{
    qid: string;
    label: string;
    kind: string;
    sitelinks: number;
    enwikiTitle?: string;
  }>;
  forced: ForcedSeat[];
  userAgent: string;
  seats?: Record<string, number>;
  eras?: EraWindow[];
  fetchWdqs?: Fetcher;
  now?: string;
  log?: (line: string) => void;
}): Promise<BriefingInputs> {
  if (!opts.userAgent.trim())
    throw new Error("a descriptive User-Agent is required by the Wikidata Query Service");
  const log = opts.log ?? (() => {});
  const eras = opts.eras ?? eraPartitions();
  const seats = opts.seats ?? SEAT_PLAN;
  const fetcher: Fetcher = opts.fetchWdqs ?? retryFetch(wdqsFetcher(opts.userAgent));
  const pool: PlaceFacts[] = opts.candidates
    .filter((c) => c.kind === "place")
    .sort((a, b) => b.sitelinks - a.sitelinks || qidNumber(a.qid) - qidNumber(b.qid))
    .slice(0, CANDIDATE_POOL)
    .map((c) => ({
      qid: c.qid,
      label: c.label,
      sitelinks: c.sitelinks,
      enwikiTitle: c.enwikiTitle,
    }));
  const poolQids = [...new Set([...pool.map((p) => p.qid), ...opts.forced.map((f) => f.qid)])];

  const facts = new Map<string, PlaceFacts>();
  for (let i = 0; i < poolQids.length; i += FACTS_BATCH) {
    const batch = poolQids.slice(i, i + FACTS_BATCH);
    for (const row of await fetcher(joinQuery(FACTS_QUERY, batch))) {
      const qid = qidFromUri(row.item?.value);
      const label = row.label?.value;
      const sitelinks = Number(row.sl?.value);
      if (!qid || !label || !Number.isInteger(sitelinks)) continue;
      if (isWikimediaJunk(qid, label, row.enwiki?.value)) continue;
      const point = WKT_POINT.exec(row.coord?.value ?? "");
      facts.set(qid, {
        qid,
        label,
        sitelinks,
        ...wiki(row),
        ...(point ? { lon: Number(point[1]), lat: Number(point[2]) } : {}),
        ...(row.inc?.value !== undefined ? { inception: year(row, "inc") } : {}),
        ...(row.dis?.value !== undefined ? { dissolution: year(row, "dis") } : {}),
      });
    }
  }
  log(`facts: ${facts.size}/${poolQids.length} candidate places carried facts`);
  const counts = (o: Record<string, number>) =>
    Object.entries(o)
      .map(([e, n]) => `${e} ${n}`)
      .join(", ");
  const selection = selectPlaces([...facts.values()], { eras, seats, forced: opts.forced });
  const shortfall = Object.entries(selection.shortfall).filter(([, n]) => n > 0);
  // The integrity gate makes an unfilled seat plan fatal anyway — say so here,
  // before the joins walk burns an hour of WDQS.
  if (shortfall.length > 0)
    throw new Error(
      `selection shortfall: seats left empty (${shortfall.map(([e, n]) => `${e} −${n}`).join(", ")}) — no partial inputs are written`,
    );
  const notes =
    selection.undated.length > 0 ? [`${selection.undated.length} undated unseated`] : [];
  log(
    `selection: ${selection.chosen.length} seats (${counts(selection.filled)})${notes.length ? `, ${notes.join(", ")}` : ""}`,
  );

  const chosenQids = selection.chosen.map((c) => c.qid);
  const peopleByPlace = new Map<string, PersonJoin[]>();
  const eventsByPlace = new Map<string, EventJoin[]>();
  for (let i = 0; i < chosenQids.length; i += JOINS_BATCH) {
    const batch = chosenQids.slice(i, i + JOINS_BATCH);
    log(
      `joins ${batch.length} places (${i / JOINS_BATCH + 1}/${Math.ceil(chosenQids.length / JOINS_BATCH)})`,
    );
    for (const { prop, relation } of PEOPLE_RELATIONS) {
      for (const row of await fetcher(joinQuery(peopleQuery(prop), batch))) {
        const qid = qidFromUri(row.item?.value);
        const placeQid = qidFromUri(row.pl?.value);
        const name = row.label?.value;
        if (!qid || !placeQid || !name) continue;
        if (isWikimediaJunk(qid, name, row.enwiki?.value)) continue;
        const list = peopleByPlace.get(placeQid) ?? [];
        const existing = list.find((p) => p.qid === qid);
        if (existing) {
          if (!existing.relations.includes(relation)) existing.relations.push(relation);
        } else {
          list.push({
            qid,
            name,
            sitelinks: Number(row.sl?.value ?? 0),
            ...wiki(row),
            ...(row.born?.value !== undefined ? { born: year(row, "born") } : {}),
            ...(row.died?.value !== undefined ? { died: year(row, "died") } : {}),
            relations: [relation],
            domains: [],
          });
        }
        peopleByPlace.set(placeQid, list);
      }
    }
    for (const { kind, roots, startProps, endProps } of EVENT_CLASSES) {
      const prop = kind === "conflict" ? "P276" : "P1071";
      for (const row of await fetcher(
        joinQuery(eventsQuery(prop, roots, startProps, endProps), batch),
      )) {
        const qid = qidFromUri(row.item?.value);
        const placeQid = qidFromUri(row.pl?.value);
        const name = row.label?.value;
        if (!qid || !placeQid || !name) continue;
        if (isWikimediaJunk(qid, name, row.enwiki?.value)) continue;
        const list = eventsByPlace.get(placeQid) ?? [];
        if (!list.some((e) => e.qid === qid)) {
          list.push({
            qid,
            name,
            sitelinks: Number(row.sl?.value ?? 0),
            kind,
            ...wiki(row),
            ...(row.start?.value !== undefined ? { start: year(row, "start") } : {}),
            ...(row.end?.value !== undefined ? { end: year(row, "end") } : {}),
          });
        }
        eventsByPlace.set(placeQid, list);
      }
    }
  }

  // Occupations enrich only the capped set — a light second pass, not a join above.
  const cappedQids = [...peopleByPlace.values()].flatMap((rows) =>
    [...rows]
      .sort((a, b) => b.sitelinks - a.sitelinks || qidNumber(a.qid) - qidNumber(b.qid))
      .slice(0, PEOPLE_CAP)
      .map((r) => r.qid),
  );
  const occupations = new Map<string, string[]>();
  for (let i = 0; i < cappedQids.length; i += 100) {
    for (const row of await fetcher(joinQuery(OCCUPATIONS_QUERY, cappedQids.slice(i, i + 100)))) {
      const qid = qidFromUri(row.item?.value);
      const occ = row.occ?.value?.replace(/.*\//, "");
      if (!qid || !occ) continue;
      const list = occupations.get(qid) ?? [];
      if (!list.includes(occ)) list.push(occ);
      occupations.set(qid, list);
    }
  }
  for (const rows of peopleByPlace.values())
    for (const person of rows)
      person.domains = occupationDomains(occupations.get(person.qid) ?? []);

  const cap = <T extends { sitelinks: number; qid: string }>(rows: T[], limit: number) => {
    const sorted = [...rows].sort(
      (a, b) => b.sitelinks - a.sitelinks || qidNumber(a.qid) - qidNumber(b.qid),
    );
    return { kept: sorted.slice(0, limit), truncated: Math.max(0, rows.length - limit) };
  };
  const places: PlaceBriefingInput[] = selection.chosen.map((chosenPlace) => {
    const people = cap(peopleByPlace.get(chosenPlace.qid) ?? [], PEOPLE_CAP);
    const events = cap(eventsByPlace.get(chosenPlace.qid) ?? [], EVENTS_CAP);
    const { moment, basis, era } = momentForPlace(chosenPlace, people.kept, events.kept, eras);
    return {
      ...chosenPlace,
      era,
      moment,
      momentBasis: basis,
      people: people.kept,
      events: events.kept,
      truncated: { people: people.truncated, events: events.truncated },
    };
  });
  places.sort((a, b) => qidNumber(a.qid) - qidNumber(b.qid));
  const mix: Record<string, number> = {};
  for (const place of places) mix[place.era] = (mix[place.era] ?? 0) + 1;
  log(`era mix after evidence: ${counts(mix)} (seat plan: ${counts(seats)})`);
  const inputs: BriefingInputs = {
    format: BRIEFING_INPUTS_FORMAT,
    frozenAt: opts.now ?? new Date().toISOString(),
    seats,
    forced: opts.forced.map(({ slug, qid, why }) => ({ slug, qid, why })),
    places,
  };
  const problems = briefingProblems(inputs, eras);
  if (problems.length > 0)
    throw new Error(`acquired briefing inputs are dishonest: ${problems.join("; ")}`);
  // Temp + rename: a crash never leaves committed bytes broken.
  await Bun.write(`${opts.outputPath}.tmp`, `${JSON.stringify(inputs, null, 2)}\n`);
  renameSync(`${opts.outputPath}.tmp`, opts.outputPath);
  log(
    `written: ${opts.outputPath} (${places.length} places) — review the diff, it is a committed build input`,
  );
  return inputs;
}
