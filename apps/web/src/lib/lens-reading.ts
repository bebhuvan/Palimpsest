import {
  addYears,
  arcMidpointAndZoom,
  type ConnectionArc,
  type Coords,
  classifyRegionFromCoords,
  conflictYears,
  type HistoricalBeliefSite,
  type HistoricalCity,
  type HistoricalConflict,
  type HistoricalDiscovery,
  type HistoricalVoice,
  haversineKm,
  interpolateCityPopulation,
  isYearInSpan,
  type MapLens,
  type OriginTrailSummary,
  type PolityIndexEntry,
  type PostmarkDispatch,
  REGION_LABELS,
  type Year,
  yearsBetween,
} from "@palimpsest/schema";
import { bareTitle } from "./dossier-view.ts";
import { ARC_KIND_LABEL } from "./glaze.ts";
import { yearLabel } from "./time-bar.ts";

/**
 * What a lens has to say about the year and the place on screen. Every sentence here is worked out
 * from the dated, placed records the map draws, so the words and the dots can never disagree.
 */

/** The part of the world the reader has zoomed to; null when the whole globe is in view. */
export interface MapView {
  center: Coords;
  radiusKm: number;
}

type ReadingKind =
  | "conflict"
  | "belief"
  | "voice"
  | "letter"
  | "discovery"
  | "arc"
  | "city"
  | "realm"
  | "trail";

export interface ReadingItem {
  /** Unique within a reading: `kind:key`. */
  id: string;
  kind: ReadingKind;
  /** What opens it: a slug, an arc or letter id, a realm's name. */
  key: string;
  title: string;
  /** Its date set against the year being read ("began 4 years earlier"). */
  when: string;
  /** Why it matters, in the record's own words. */
  line: string;
  coords: Coords;
  /** False for something shortly before or after the year, drawn faint on the map. */
  now: boolean;
}

export interface ReadingTurn {
  year: Year;
  title: string;
}

/** A thing from an origin trail that lies between two of its stops in the year being read. */
export interface CargoLeg {
  slug: string;
  stepIdx: number;
  label: string;
  line: string;
  from: Coords;
  to: Coords;
}

export interface LensReading {
  /** "South Asia" when the reader has zoomed in, otherwise null for the whole world. */
  place: string | null;
  lead: string;
  items: ReadingItem[];
  cargo: CargoLeg[];
  previous: ReadingTurn | null;
  next: ReadingTurn | null;
}

export interface ReadingData {
  arcs: readonly ConnectionArc[];
  trails: readonly OriginTrailSummary[];
  conflicts: readonly HistoricalConflict[];
  beliefs: readonly HistoricalBeliefSite[];
  voices: readonly HistoricalVoice[];
  letters: readonly PostmarkDispatch[];
  discoveries: readonly HistoricalDiscovery[];
  realms: readonly PolityIndexEntry[];
  cities: readonly HistoricalCity[];
}

const MAX_ITEMS = 4;
const MAX_CARGO = 3;
/** Realms smaller than this at their height do not count as a turning point of their own. */
export const GREAT_REALM_KM2 = 1_000_000;

/** How many years either side of `year` still count as "around" it: the record thins as it ages. */
export function nearYears(year: Year): number {
  if (year < -1000) return 150;
  if (year < 500) return 75;
  return year < 1450 ? 50 : 25;
}

const UNITS =
  "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
/** Numbers in words up to ninety-nine, because they so often open a sentence here. */
function countWord(n: number): string {
  if (n >= 100) return n.toLocaleString("en");
  if (n < 20) return UNITS[n] ?? String(n);
  const tens = TENS[Math.floor(n / 10) - 2] ?? "";
  return n % 10 === 0 ? tens : `${tens}-${UNITS[n % 10]}`;
}
export const sentence = (s: string) => (/[.!?”]$/.test(s) ? s : `${s}.`);
/** A route's end may be named as a chain ("Seville → Goa"); a sentence wants its first place. */
const placeName = (s: string) => s.split(" → ")[0] ?? s;
const plural = (n: number, one: string, many = `${one}s`) =>
  `${countWord(n)} ${n === 1 ? one : many}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const years = (n: number) => `${n.toLocaleString("en")} ${n === 1 ? "year" : "years"}`;

function listWords(parts: readonly string[]): string {
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** Years from `year` to the nearer end of `span`; negative before it, 0 inside it. */
function offset(year: Year, span: readonly [Year, Year]): number {
  if (year < span[0]) return yearsBetween(year, span[0]);
  return year > span[1] ? -yearsBetween(span[1], year) : 0;
}

/** Where a dated span stands against the year being read. */
function spanWhen(year: Year, span: readonly [Year, Year]): string {
  const gap = offset(year, span);
  if (gap > 0) return `${years(gap)} later`;
  if (gap < 0) return `${years(-gap)} earlier`;
  if (span[0] === year) return "this year";
  return `since ${yearLabel(span[0])}`;
}

export function inView(view: MapView | null, coords: Coords): boolean {
  return view === null || haversineKm(view.center, coords) <= view.radiusKm;
}

function turns(year: Year, dated: readonly ReadingTurn[]): Pick<LensReading, "previous" | "next"> {
  let previous: ReadingTurn | null = null;
  let next: ReadingTurn | null = null;
  for (const d of dated) {
    if (d.year < year && (previous === null || d.year > previous.year)) previous = d;
    if (d.year > year && (next === null || d.year < next.year)) next = d;
  }
  return { previous, next };
}

type Dated = Pick<HistoricalConflict, "slug" | "name" | "year" | "yearSpan" | "coords">;

function recordItem(
  kind: ReadingKind,
  r: Dated,
  year: Year,
  line: string,
  when?: string,
): ReadingItem {
  return {
    id: `${kind}:${r.slug}`,
    kind,
    key: r.slug,
    title: r.name,
    when: when ?? spanWhen(year, r.yearSpan),
    line: sentence(line),
    coords: r.coords,
    now: isYearInSpan(year, r.yearSpan),
  };
}

/** Records nearest the year first; ties go to the one dated closest to it. */
function byNearness<T extends Dated>(year: Year, list: readonly T[]): T[] {
  return [...list].sort(
    (a, b) =>
      Math.abs(offset(year, a.yearSpan)) - Math.abs(offset(year, b.yearSpan)) ||
      Math.abs(a.year - year) - Math.abs(b.year - year),
  );
}

interface Body {
  lead: string;
  items: ReadingItem[];
  cargo?: CargoLeg[];
  /** Every dated moment this lens knows here, from which the years before and after are chosen. */
  moments: readonly ReadingTurn[];
}

/** Nothing in this year: say so, and say how far the reader is from the nearest thing. */
function emptyLead(what: string, year: Year, moments: readonly ReadingTurn[]): string {
  const turn = turns(year, moments);
  const parts: string[] = [];
  if (turn.previous)
    parts.push(`the last before it is ${turn.previous.title} (${yearLabel(turn.previous.year)})`);
  if (turn.next) parts.push(`the next is ${turn.next.title} (${yearLabel(turn.next.year)})`);
  const rest = parts.length > 0 ? `; ${listWords(parts)}` : "";
  return `The atlas has no ${what} here for ${yearLabel(year)}${rest}.`;
}

const SHOCK_WORDS: Record<HistoricalConflict["kind"], [string, string]> = {
  war: ["war", "wars"],
  rebellion: ["rebellion", "rebellions"],
  siege: ["siege", "sieges"],
  battle: ["battle", "battles"],
  plague: ["epidemic", "epidemics"],
  famine: ["famine", "famines"],
  disaster: ["natural disaster", "natural disasters"],
};
/** Hunger, sickness and disaster lead the list: they are the part of war and weather maps leave out. */
const SHOCK_ORDER = [
  "plague",
  "famine",
  "disaster",
  "war",
  "rebellion",
  "siege",
  "battle",
] as const;

function readShocks(year: Year, shocks: readonly HistoricalConflict[]): Body {
  const records = shocks.map((c) => ({ ...c, yearSpan: conflictYears(c) }));
  const moments = records.map((c) => ({ year: c.year, title: c.name }));
  const near = nearYears(year);
  const now = records.filter((c) => isYearInSpan(year, c.yearSpan));
  const around = records.filter((c) => isYearInSpan(year, c.yearSpan, near));
  const tally = SHOCK_ORDER.flatMap((kind) => {
    const n = now.filter((c) => c.kind === kind).length;
    return n > 0 ? [plural(n, ...SHOCK_WORDS[kind])] : [];
  });
  const lead =
    around.length === 0
      ? emptyLead("war, epidemic or disaster", year, moments)
      : `${now.length === 0 ? `Nothing on this map falls in ${yearLabel(year)} itself.` : `The atlas marks ${listWords(tally)} in ${yearLabel(year)}.`} ${
          around.length > now.length
            ? `${capital(countWord(around.length - now.length))} more ${around.length - now.length === 1 ? "lies" : "lie"} within ${near} years, drawn faint.`
            : ""
        }`.trim();
  const rank = (c: HistoricalConflict) => SHOCK_ORDER.indexOf(c.kind);
  const picked = [
    ...now.sort((a, b) => rank(a) - rank(b)),
    ...byNearness(
      year,
      around.filter((c) => !isYearInSpan(year, c.yearSpan)),
    ),
  ];
  return {
    lead,
    items: picked.slice(0, MAX_ITEMS).map((c) => recordItem("conflict", c, year, c.outcome)),
    moments,
  };
}

function readBeliefs(year: Year, records: readonly HistoricalBeliefSite[]): Body {
  const moments = records.map((b) => ({ year: b.yearSpan[0], title: b.name }));
  const alive = records.filter((b) => isYearInSpan(year, b.yearSpan));
  const byStart = [...alive].sort((a, b) => b.yearSpan[0] - a.yearSpan[0]);
  const newest = byStart[0];
  const oldest = byStart[byStart.length - 1];
  if (!newest || !oldest)
    return { lead: emptyLead("holy place, school or script", year, moments), items: [], moments };
  const age = (b: HistoricalBeliefSite) => yearsBetween(b.yearSpan[0], year);
  const lead =
    newest === oldest
      ? `One place of faith or learning on this map was alive in ${yearLabel(year)}.`
      : `${capital(countWord(alive.length))} places of faith and learning were alive in ${yearLabel(year)}. The oldest, ${oldest.name}, goes back ${years(age(oldest))}; the newest, ${newest.name}, ${age(newest) === 0 ? "begins this year" : `only ${years(age(newest))}`}.`;
  const soonGone = alive
    .filter((b) => yearsBetween(year, b.yearSpan[1]) <= 100 && b.yearSpan[1] < 2000)
    .sort((a, b) => a.yearSpan[1] - b.yearSpan[1])
    .slice(0, 2);
  const picked = new Map<string, ReadingItem>();
  const add = (b: HistoricalBeliefSite, when?: string) => {
    if (picked.size < MAX_ITEMS && !picked.has(b.slug))
      picked.set(b.slug, recordItem("belief", b, year, b.legacy, when));
  };
  for (const b of byStart.slice(0, MAX_ITEMS - soonGone.length - 1)) add(b);
  for (const b of soonGone) add(b, `until ${yearLabel(b.yearSpan[1])}`);
  add(oldest);
  return { lead, items: [...picked.values()], moments };
}

const CRAFT_GROUPS: readonly [string, readonly HistoricalDiscovery["kind"][]][] = [
  ["in science, mathematics and medicine", ["science", "math", "medicine"]],
  ["in writing and thought", ["literature", "philosophy", "maverick"]],
  ["in art", ["art"]],
  ["in invention", ["invention"]],
];

function readCraft(year: Year, records: readonly HistoricalDiscovery[]): Body {
  const moments = records.map((d) => ({ year: d.year, title: d.name }));
  const now = records.filter((d) => isYearInSpan(year, d.yearSpan));
  if (now.length === 0)
    return { lead: emptyLead("work of science or art", year, moments), items: [], moments };
  const groups = CRAFT_GROUPS.flatMap(([words, kinds]) => {
    const n = now.filter((d) => kinds.includes(d.kind)).length;
    return n > 0 ? [{ n, words }] : [];
  }).sort((a, b) => b.n - a.n);
  const regions = new Set(now.map((d) => d.region)).size;
  const spread = regions > 1 ? ` across ${countWord(regions)} regions of the world` : "";
  const lead = `${capital(plural(now.length, "tradition"))} of making and thinking ${now.length === 1 ? "was" : "were"} alive in ${yearLabel(year)}${spread}: ${listWords(groups.map((g) => `${countWord(g.n)} ${g.words}`))}.`;
  // The dated breakthrough nearest the year, not the longest-lived tradition, is the news.
  const picked = [...now]
    .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))
    .slice(0, MAX_ITEMS);
  return {
    lead,
    items: picked.map((d) =>
      recordItem("discovery", d, year, d.breakthrough, spanWhen(year, [d.year, d.year])),
    ),
    moments,
  };
}

function readVoices(
  year: Year,
  records: readonly HistoricalVoice[],
  letters: readonly PostmarkDispatch[],
): Body {
  const near = nearYears(year);
  const moments = [
    ...records.map((v) => ({ year: v.year, title: v.name })),
    ...letters.map((l) => ({ year: l.year, title: `a letter from ${l.origin.name}` })),
  ];
  const texts = records.filter((v) => isYearInSpan(year, v.yearSpan, near));
  const post = letters.filter((l) => isYearInSpan(year, [l.year, l.year], near));
  const items = [
    ...byNearness(year, texts).map((v) => ({
      gap: Math.abs(offset(year, v.yearSpan)),
      item: recordItem("voice", v, year, v.work === v.name ? v.author : `${v.author}. ${v.work}`),
    })),
    ...post.map((l) => ({
      gap: Math.abs(yearsBetween(l.year, year)),
      item: {
        id: `letter:${l.id}`,
        kind: "letter" as const,
        key: l.id,
        title: l.recipient ? `${l.sender} to ${l.recipient}` : l.sender,
        when: spanWhen(year, [l.year, l.year]),
        line: `“${l.incipit}”`,
        coords: l.origin.coords,
        now: l.year === year,
      },
    })),
  ].sort((a, b) => a.gap - b.gap);
  if (items.length === 0)
    return { lead: emptyLead("surviving voice", year, moments), items: [], moments };
  const now = items.filter((i) => i.item.now).length;
  const near0 = items.length - now;
  const lead = [
    now === 0
      ? `No voice on this map speaks from ${yearLabel(year)} itself.`
      : `${capital(plural(now, "voice"))} on this map ${now === 1 ? "speaks" : "speak"} from ${yearLabel(year)}.`,
    near0 > 0
      ? `${capital(countWord(near0))} more ${near0 === 1 ? "comes" : "come"} from within ${near} years, drawn faint.`
      : "",
  ]
    .join(" ")
    .trim();
  return { lead, items: items.slice(0, MAX_ITEMS).map((i) => i.item), moments };
}

const arcKm = (a: ConnectionArc) => haversineKm(a.from.coords, a.to.coords);

function readRoutes(year: Year, arcs: readonly ConnectionArc[], cargo: CargoLeg[]): Body {
  const moments = arcs.map((a) => ({ year: a.yearSpan[0], title: a.label }));
  const now = arcs.filter((a) => isYearInSpan(year, a.yearSpan));
  const longest = [...now].sort((a, b) => arcKm(b) - arcKm(a))[0];
  if (!longest) return { lead: emptyLead("route", year, moments), items: [], cargo, moments };
  const kinds = new Map<string, number>();
  for (const a of now) {
    const word = ARC_KIND_LABEL[a.kind].toLowerCase();
    kinds.set(word, (kinds.get(word) ?? 0) + 1);
  }
  const common = [...kinds].sort((a, b) => b[1] - a[1])[0];
  const km = Math.round(arcKm(longest) / 100) * 100;
  const lead =
    now.length === 1
      ? `One route on this map was open in ${yearLabel(year)}, about ${km.toLocaleString("en")} km from ${placeName(longest.from.name)} to ${placeName(longest.to.name)}.`
      : `${capital(countWord(now.length))} routes were open in ${yearLabel(year)}${common && common[1] > 1 ? `, ${countWord(common[1])} of them for ${common[0]}` : ""}. The longest ran from ${placeName(longest.from.name)} to ${placeName(longest.to.name)}, about ${km.toLocaleString("en")} km as the crow flies.`;
  // A route dated to a few years says more about this year than one open for five centuries.
  const picked = [...now].sort(
    (a, b) => a.yearSpan[1] - a.yearSpan[0] - (b.yearSpan[1] - b.yearSpan[0]),
  );
  return {
    lead,
    cargo,
    items: picked.slice(0, MAX_ITEMS).map((a) => ({
      id: `arc:${a.id}`,
      kind: "arc",
      key: a.id,
      title: a.label,
      when: spanWhen(year, a.yearSpan),
      line: sentence(a.summary),
      coords: arcMidpointAndZoom(a.from.coords, a.to.coords).coords,
      now: true,
    })),
    moments,
  };
}

/** The everyday things between two stops of their origin trail in this year, latest movers first. */
function cargoOnTheWay(
  year: Year,
  trails: readonly OriginTrailSummary[],
  view: MapView | null = null,
): CargoLeg[] {
  const legs: (CargoLeg & { gap: number })[] = [];
  for (const t of trails) {
    if (!t.lenses.includes("routes") || !t.stopMarks || !t.stopCoords) continue;
    const stops = t.stopMarks.flatMap((m, stepIdx) => {
      const coords = t.stopCoords?.[stepIdx];
      return coords ? [{ ...m, stepIdx, coords }] : [];
    });
    stops.sort((a, b) => a.year - b.year);
    const i = stops.findIndex((s, k) => s.year <= year && (stops[k + 1]?.year ?? year) > year);
    const from = stops[i];
    const to = stops[i + 1];
    if (!from || !to || (!inView(view, from.coords) && !inView(view, to.coords))) continue;
    legs.push({
      slug: t.slug,
      stepIdx: from.stepIdx,
      label: t.everydayItem,
      line: `${from.place}, ${yearLabel(from.year)}; next ${to.place}, ${yearLabel(to.year)}`,
      from: from.coords,
      to: to.coords,
      gap: Math.min(yearsBetween(from.year, year), yearsBetween(year, to.year)),
    });
  }
  return legs
    .sort((a, b) => a.gap - b.gap)
    .slice(0, MAX_CARGO)
    .map(({ gap: _gap, ...leg }) => leg);
}

/** "600,000", "1.2 million": estimates, so never more than two figures. */
function people(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")} million`;
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return (Math.round(n / unit) * unit).toLocaleString("en");
}

function cityItem(city: HistoricalCity, pop: number, year: Year): ReadingItem {
  const before = year > -3300 ? interpolateCityPopulation(city, addYears(year, -100)) : null;
  const change =
    before === null
      ? ""
      : pop > before * 1.1
        ? `, up from ${people(before)} a century before`
        : pop < before * 0.9
          ? `, down from ${people(before)} a century before`
          : ", much as it was a century before";
  return {
    id: `city:${city.name}:${city.country}`,
    kind: "city",
    key: `${city.name}:${city.country}`,
    title: city.name,
    when: "city",
    line: `About ${people(pop)} people${change}.`,
    coords: city.coords,
    now: true,
  };
}

function realmItem(r: PolityIndexEntry, when: string, line: string): ReadingItem {
  return {
    id: `realm:${r.id}`,
    kind: "realm",
    key: r.name,
    title: r.name,
    when,
    line,
    coords: r.coords,
    now: true,
  };
}

/** "Two are under 25 years old and three will be gone within 25": what is changing, not only what is there. */
function realmLead(count: number, risen: number, falling: number, year: Year): string {
  if (count === 0) return "";
  const near = nearYears(year);
  const changes = [
    ...(risen > 0
      ? [`${countWord(risen)} ${risen === 1 ? "is" : "are"} new in the last ${near} years`]
      : []),
    ...(falling > 0 ? [`${countWord(falling)} will be gone within ${near} years`] : []),
  ];
  const tail = changes.length > 0 ? `; ${listWords(changes)}` : "";
  return `${capital(plural(count, "realm"))} ${count === 1 ? "stands" : "stand"} on this map in ${yearLabel(year)}${tail}.`;
}

function readPeoples(
  year: Year,
  realms: readonly PolityIndexEntry[],
  cities: readonly HistoricalCity[],
): Body {
  const near = nearYears(year);
  const big = [...realms].sort((a, b) => b.maxAreaKm2 - a.maxAreaKm2);
  const great = big.filter((r) => r.maxAreaKm2 >= GREAT_REALM_KM2);
  const moments = great.map((r) => ({ year: r.from, title: `${r.name} begins` }));
  const now = big.filter((r) => isYearInSpan(year, [r.from, r.to]));
  const risen = now.filter((r) => yearsBetween(r.from, year) <= near);
  const falling = now.filter((r) => yearsBetween(year, r.to) <= near && r.to < 2000);
  const sized = cities
    .flatMap((c) => {
      const pop = interpolateCityPopulation(c, year);
      return pop === null ? [] : [{ c, pop }];
    })
    .sort((a, b) => b.pop - a.pop);
  const top = sized[0];
  if (now.length === 0 && !top)
    return { lead: emptyLead("realm or city", year, moments), items: [], moments };
  const cityLead = top
    ? `The largest city is ${top.c.name}, with about ${people(top.pop)} people.`
    : "";
  const left = (r: PolityIndexEntry) => years(yearsBetween(year, r.to));
  const changing = [
    ...risen
      .slice(0, 2)
      .map((r) =>
        realmItem(
          r,
          r.from === year ? "begins this year" : `since ${yearLabel(r.from)}`,
          r.to >= 2000
            ? "Still standing today."
            : `It will last until ${yearLabel(r.to)}, another ${left(r)}.`,
        ),
      ),
    ...falling
      .filter((r) => !risen.slice(0, 2).includes(r))
      .slice(0, 1)
      .map((r) =>
        realmItem(
          r,
          r.to === year ? "ends this year" : `until ${yearLabel(r.to)}`,
          `It has stood since ${yearLabel(r.from)}${r.to === year ? "" : ` and has ${left(r)} left`}.`,
        ),
      ),
  ];
  return {
    lead: `${realmLead(now.length, risen.length, falling.length, year)} ${cityLead}`.trim(),
    items: [
      ...changing,
      ...sized.slice(0, MAX_ITEMS - changing.length).map((s) => cityItem(s.c, s.pop, year)),
    ],
    moments,
  };
}

function readFor(lens: MapLens, year: Year, data: ReadingData, view: MapView | null): Body {
  const here = <T extends { coords: Coords }>(list: readonly T[]) =>
    view === null ? list : list.filter((r) => inView(view, r.coords));
  switch (lens) {
    case "shocks":
      return readShocks(year, here(data.conflicts));
    case "beliefs":
      return readBeliefs(year, here(data.beliefs));
    case "craft":
      return readCraft(year, here(data.discoveries));
    case "voices":
      return readVoices(
        year,
        here(data.voices),
        data.letters.filter((l) => inView(view, l.origin.coords)),
      );
    case "peoples":
      return readPeoples(year, here(data.realms), here(data.cities));
    case "routes":
      return readRoutes(
        year,
        data.arcs.filter(
          (a) =>
            a.lenses.includes("routes") &&
            (inView(view, a.from.coords) || inView(view, a.to.coords)),
        ),
        cargoOnTheWay(year, data.trails, view),
      );
  }
}

/** Nothing in view: look twice as far out, and again, until there is something to point the reader to. */
function furtherOut(
  lens: MapLens,
  year: Year,
  data: ReadingData,
  view: MapView,
): ReadingItem | null {
  for (let radiusKm = view.radiusKm * 2; radiusKm < 20_000; radiusKm *= 2) {
    const { items } = readFor(lens, year, data, { ...view, radiusKm });
    const near = items.sort(
      (a, b) => haversineKm(view.center, a.coords) - haversineKm(view.center, b.coords),
    )[0];
    if (near) return near;
  }
  return null;
}

/** A title set beside its year, which does not open or close with the same year again. */
export const titleBesideYear = (title: string, year: Year) =>
  bareTitle(title).replace(`${Math.abs(year)} `, "");

/** The part of the world in view, by name; null for the whole of it. */
export const placeInView = (view: MapView | null) =>
  view === null ? null : REGION_LABELS[classifyRegionFromCoords(view.center)];

/** The account a lens gives of `year`, for the whole world or the part of it in view. */
export function readLens(
  lens: MapLens,
  year: Year,
  data: ReadingData,
  view: MapView | null,
): LensReading {
  const body = readFor(lens, year, data, view);
  let { lead, items } = body;
  const outside = view !== null && items.length === 0 ? furtherOut(lens, year, data, view) : null;
  if (view !== null && outside) {
    const km = Math.max(100, Math.round(haversineKm(view.center, outside.coords) / 100) * 100);
    lead = `${lead} Further out, about ${km.toLocaleString("en")} km away, is ${outside.title}.`;
    items = [outside];
  }
  const plain = (t: ReadingTurn | null) => t && { ...t, title: titleBesideYear(t.title, t.year) };
  // The years before and after lead somewhere new, never to an entry already in the list.
  const listed = new Set(items.map((i) => i.title));
  const { previous, next } = turns(
    year,
    body.moments.filter((m) => !listed.has(m.title)),
  );
  return {
    lead,
    items,
    cargo: body.cargo ?? [],
    previous: plain(previous),
    next: plain(next),
    place: placeInView(view),
  };
}
