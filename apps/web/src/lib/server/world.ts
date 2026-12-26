/**
 * Builds the side-by-side years at build time from the compiled indexes. Nothing here is written by
 * hand or by a model: every line is a record's own name, date and note, chosen by date and place.
 */
import { readFileSync } from "node:fs";
import {
  AtlasIndexSchema,
  bareTitle,
  type DossierSummary,
  type EntityRecord,
  EntitySummariesSchema,
  type EntitySummary,
  formatYear,
  formatYearSpan,
  GlobalArcsSchema,
  HistoricalBeliefSitesSchema,
  HistoricalCitiesSchema,
  HistoricalConflictsSchema,
  HistoricalDiscoveriesSchema,
  HistoricalVoicesSchema,
  haversineKm,
  isComparisonArc,
  isYearInSpan,
  nearestWorldYear,
  PolitiesIndexSchema,
  type PolityIndexEntry,
  WORLD_REGIONS,
  WORLD_YEARS,
  type WorldRegion,
  worldYearWindow,
  type Year,
  yearsBetween,
} from "@palimpsest/schema";
import { ageAt, type DatedSpan, overlapYears, readDateLabel } from "#lib/lifespan.ts";
import { polityHref } from "#lib/polity-href.ts";
import { round3 } from "#lib/search-href.ts";
import type {
  Contemporary,
  RecordYears,
  WorldCity,
  WorldContact,
  WorldItem,
  WorldRegionRow,
  WorldYearPage,
} from "#lib/world-view.ts";
import { findApiFile } from "./entries.ts";

/** A dated happening or making from any of the map layers, reduced to what a line needs. */
interface Dated {
  name: string;
  year: Year;
  region: WorldRegion;
  note: string;
  href: string;
}

interface Person {
  entity: EntitySummary;
  span: DatedSpan;
}

const readJson = (name: string): unknown => JSON.parse(readFileSync(findApiFile(name), "utf8"));

/** Reads a file once per build; every prerendered page asks for the same few. */
function once<T>(load: () => T): () => T {
  let value: { v: T } | null = null;
  return () => {
    value ??= { v: load() };
    return value.v;
  };
}

const entities = once(() => EntitySummariesSchema.parse(readJson("entities-index.json")));
/** People of the Age: listed with everyone else, but not yet drawn on for "alive in this year". */
const profiles = once(() => EntitySummariesSchema.parse(readJson("people-index.json")));
const dossiers = once(() => AtlasIndexSchema.parse(readJson("atlas-index.json")).dossiers);
const polities = once(() => PolitiesIndexSchema.parse(readJson("polities-index.json")));
const cities = once(() => HistoricalCitiesSchema.parse(readJson("cities.json")));
const arcs = once(() => GlobalArcsSchema.parse(readJson("global-arcs.json")));

const people = once((): Person[] =>
  entities().flatMap((entity) => {
    if (entity.kind !== "person") return [];
    const span = readDateLabel(entity.dateLabel);
    // "14th–18th century" names a court or an office, not somebody who could be met in a given year.
    return span && yearsBetween(span.from, span.to) <= 110 ? [{ entity, span }] : [];
  }),
);

const wordsOf = (name: string) =>
  new Set(
    name
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      .match(/\p{L}{4,}/gu) ?? [],
  );
const GENERIC = new Set([
  "battle",
  "siege",
  "fall",
  "revolt",
  "rebellion",
  "great",
  "first",
  "second",
]);

/** "Fall of Constantinople" from the war layer and "Fall of Constantinople (1453)" are one event. */
function sameEvent(a: Dated, b: Dated): boolean {
  if (Math.abs(a.year - b.year) > 2) return false;
  const theirs = wordsOf(b.name);
  return [...wordsOf(a.name)].some((w) => !GENERIC.has(w) && theirs.has(w));
}

const globeHref = (coords: readonly [number, number], year: Year) =>
  `/atlas?ground=${round3(coords[1])},${round3(coords[0])}&year=${year}`;

const events = once((): Dated[] => {
  const records = entities().flatMap((e): Dated[] => {
    if (e.kind !== "event") return [];
    const span = readDateLabel(e.dateLabel);
    // A record that runs for generations is a condition of the age, not something that happened then.
    if (!span || yearsBetween(span.from, span.to) > 30) return [];
    return [
      {
        name: bareTitle(e.name),
        year: span.from,
        region: e.region,
        note: e.shortBlurb,
        href: `/entity/${e.slug}`,
      },
    ];
  });
  const wars = ["ancient", "medieval-early-modern", "modern"].flatMap((era) =>
    HistoricalConflictsSchema.parse(readJson(`conflicts/${era}.json`)),
  );
  // A record has its own page, so it wins over the map layer's note on the same event.
  for (const w of wars) {
    const d: Dated = {
      name: w.name,
      year: w.year,
      region: w.region,
      note: w.outcome,
      href: globeHref(w.coords, w.year),
    };
    if (!records.some((r) => sameEvent(r, d))) records.push(d);
  }
  return records;
});

const makings = once((): Dated[] => [
  ...["stem", "humanities"].flatMap((shard) =>
    HistoricalDiscoveriesSchema.parse(readJson(`discoveries/${shard}.json`)).map((d) => ({
      name: d.name,
      year: d.year,
      region: d.region,
      note: d.breakthrough,
      href: globeHref(d.coords, d.year),
    })),
  ),
  ...HistoricalBeliefSitesSchema.parse(readJson("beliefs.json")).map((b) => ({
    name: b.name,
    year: b.year,
    region: b.region,
    note: b.legacy,
    href: globeHref(b.coords, b.year),
  })),
  ...HistoricalVoicesSchema.parse(readJson("voices.json")).map((v) => ({
    name: v.name,
    year: v.year,
    region: v.region,
    note: v.author,
    href: globeHref(v.coords, v.year),
  })),
]);

const near = (year: Year) => (a: { year: Year }, b: { year: Year }) =>
  Math.abs(a.year - year) - Math.abs(b.year - year) || a.year - b.year;

/** The nearest few to the year, then set in order of time. */
function pickDated(
  list: readonly Dated[],
  region: WorldRegion,
  year: Year,
  window: [Year, Year],
  max: number,
): WorldItem[] {
  const regional = list.filter((d) => d.region === region).sort(near(year));
  const inWindow = regional.filter((d) => isYearInSpan(d.year, window));
  // With nothing in these years, the nearest thing within a few generations still says something, dated.
  const nearest = regional[0] && Math.abs(regional[0].year - year) <= 150 ? [regional[0]] : [];
  return (inWindow.length > 0 ? inWindow : nearest)
    .slice(0, max)
    .sort((a, b) => a.year - b.year)
    .map((d) => ({
      title: d.name,
      href: d.href,
      when: formatYear(d.year),
      note: d.note,
      ...(inWindow.length === 0 ? { outside: true } : {}),
    }));
}

const ruling = (p: PolityIndexEntry, year: Year) =>
  Boolean(p.slug) && p.from <= year && p.to >= year;
const byArea = (a: PolityIndexEntry, b: PolityIndexEntry) => b.maxAreaKm2 - a.maxAreaKm2;
const realmItem = (p: PolityIndexEntry): WorldItem => ({
  title: p.name,
  href: polityHref(p.slug ?? ""),
  when: formatYearSpan(p.from, p.to),
});

function storyItem(d: DossierSummary): WorldItem {
  return {
    title: bareTitle(d.title),
    href: `/dossier/${d.slug}`,
    when: formatYear(d.focalYear),
    note: d.subtitle,
  };
}

/** People of a region alive in the year, those whose own story lies nearest first. */
function alive(year: Year, region: WorldRegion): Person[] {
  return people()
    .filter(
      ({ entity, span }) => entity.region === region && isYearInSpan(year, [span.from, span.to]),
    )
    .filter(({ span }) => (ageAt(span, year) ?? 18) >= 5)
    .sort((a, b) => Math.abs(a.entity.focalYear - year) - Math.abs(b.entity.focalYear - year));
}

function personItem({ entity, span }: Person, year: Year): WorldItem {
  const age = ageAt(span, year);
  return {
    title: entity.name,
    href: `/entity/${entity.slug}`,
    when:
      age === null
        ? entity.dateLabel.replace(/\s*\([^)]*\)/, "")
        : `aged ${span.circa ? "about " : ""}${age}`,
    note: entity.subtitle,
  };
}

function regionRow(region: WorldRegion, year: Year, window: [Year, Year]): WorldRegionRow {
  const realms = polities()
    .filter((p) => p.region === region && ruling(p, year))
    .sort(byArea);
  const regional = dossiers()
    .filter((d) => d.region === region)
    .sort((a, b) => Math.abs(a.focalYear - year) - Math.abs(b.focalYear - year));
  const inWindow = regional.filter((d) => isYearInSpan(d.focalYear, window)).slice(0, 2);
  const nearest = regional[0];
  return {
    region,
    realms: realms.slice(0, 4).map(realmItem),
    moreRealms: Math.max(0, realms.length - 4),
    people: alive(year, region)
      .slice(0, 4)
      .map((p) => personItem(p, year)),
    happened: pickDated(events(), region, year, window, 3),
    made: pickDated(makings(), region, year, window, 3),
    stories: inWindow.map(storyItem),
    nearestStory: inWindow.length === 0 && nearest ? storyItem(nearest) : null,
  };
}

/** Long-distance links open in the year, one per story, taking a different kind each time round. */
function contactsIn(year: Year, window: [Year, Year]): WorldContact[] {
  const middle = (span: readonly [Year, Year]) => (span[0] + span[1]) / 2;
  const open = arcs()
    .filter((a) => !isComparisonArc(a))
    .filter((a) => a.yearSpan[0] <= window[1] && a.yearSpan[1] >= window[0])
    .filter((a) => yearsBetween(a.yearSpan[0], a.yearSpan[1]) <= 150)
    .filter((a) => haversineKm(a.from.coords, a.to.coords) > 1200)
    .sort((a, b) => Math.abs(middle(a.yearSpan) - year) - Math.abs(middle(b.yearSpan) - year));
  const picked: typeof open = [];
  for (let round = 0; round < 3; round += 1) {
    const kinds = new Set<string>();
    for (const arc of open) {
      if (picked.length >= 8) break;
      if (
        kinds.has(arc.kind) ||
        picked.some((p) => p.id === arc.id || (p.dossierSlug && p.dossierSlug === arc.dossierSlug))
      )
        continue;
      kinds.add(arc.kind);
      picked.push(arc);
    }
  }
  return picked
    .sort((a, b) => a.yearSpan[0] - b.yearSpan[0])
    .map((a) => ({
      id: a.id,
      kind: a.kind,
      label: a.label,
      summary: a.summary,
      span: formatYearSpan(a.yearSpan[0], a.yearSpan[1]),
      from: a.from,
      to: a.to,
      href: a.dossierSlug ? `/dossier/${a.dossierSlug}` : null,
    }));
}

/** The largest cities by the estimate nearest the year, never one more than a lifetime away. */
function largestCities(year: Year): WorldCity[] {
  return cities()
    .flatMap((c): WorldCity[] => {
      if (c.endedYear !== undefined && c.endedYear < year) return [];
      const sample = [...c.samples].sort(
        (a, b) => Math.abs(a[0] - year) - Math.abs(b[0] - year),
      )[0];
      if (!sample || Math.abs(sample[0] - year) > 60) return [];
      const href = c.dossierSlug ? `/dossier/${c.dossierSlug}` : globeHref(c.coords, year);
      return [{ name: c.name, population: sample[1], sampleYear: sample[0], href }];
    })
    .sort((a, b) => b.population - a.population)
    .slice(0, 10);
}

export function buildWorldYear(year: Year): WorldYearPage {
  const i = WORLD_YEARS.indexOf(year);
  const prev = WORLD_YEARS[i - 1] ?? null;
  const next = WORLD_YEARS[i + 1] ?? null;
  const window = worldYearWindow(year);
  const slugged = polities().filter((p) => p.slug);
  const ages = WORLD_REGIONS.flatMap((region) => {
    const first = alive(year, region).find((p) => (ageAt(p.span, year) ?? 0) >= 12);
    const age = first ? ageAt(first.span, year) : null;
    return first && age !== null
      ? [
          {
            name: first.entity.name,
            href: `/entity/${first.entity.slug}`,
            age,
            circa: first.span.circa,
            gap: Math.abs(first.entity.focalYear - year),
          },
        ]
      : [];
  })
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 5)
    .sort((a, b) => b.age - a.age)
    .map(({ gap: _gap, ...rest }) => rest);
  return {
    year,
    window,
    prev,
    next,
    ages,
    rows: WORLD_REGIONS.map((r) => regionRow(r, year, window)),
    contacts: contactsIn(year, window),
    cities: largestCities(year),
    risen:
      prev === null
        ? []
        : slugged
            .filter((p) => p.from > prev && p.from <= year && p.to >= year)
            .sort(byArea)
            .slice(0, 6)
            .map(realmItem),
    fallen:
      prev === null
        ? []
        : slugged
            .filter((p) => p.from <= prev && p.to >= prev && p.to < year)
            .sort(byArea)
            .slice(0, 6)
            .map(realmItem),
  };
}

/** One person from each other region whose life ran longest beside this one. */
function besideLife(slug: string, region: WorldRegion, life: DatedSpan): Contemporary[] {
  return WORLD_REGIONS.filter((r) => r !== region).flatMap((r) => {
    const best = people()
      .filter(
        ({ entity, span }) => entity.region === r && entity.slug !== slug && span.kind === "life",
      )
      .map((p) => ({ ...p, shared: overlapYears(life, p.span) }))
      .filter((p) => p.shared >= 10)
      .sort((a, b) => b.shared - a.shared)[0];
    return best ? [contemporary(best, best.shared)] : [];
  });
}

/** For a thing or an event: one person from each region alive in its year. */
function aliveThen(year: Year, slug: string): Contemporary[] {
  return WORLD_REGIONS.flatMap((r) => {
    const best = alive(year, r).find(
      ({ entity, span }) => entity.slug !== slug && (ageAt(span, year) ?? 0) >= 12,
    );
    return best ? [contemporary(best, ageAt(best.span, year))] : [];
  });
}

function contemporary({ entity, span }: Person, shared: number | null): Contemporary {
  return {
    name: entity.name,
    href: `/entity/${entity.slug}`,
    subtitle: entity.subtitle,
    region: entity.region,
    from: span.from,
    to: span.to,
    circa: span.circa,
    shared,
  };
}

/** What else belongs to a record's years: who shared them, and what happened in its own region. */
export function buildRecordYears(entity: EntityRecord): RecordYears {
  const span = readDateLabel(entity.dateLabel);
  const life = entity.kind === "person" && span?.kind === "life" ? span : null;
  // The focal year is the year of the story a record appears in, which can fall outside its own dates.
  const inside = !span || isYearInSpan(entity.focalYear, [span.from, span.to]);
  const year = inside ? entity.focalYear : span.from;
  const moments = life
    ? events()
        .filter((e) => e.region === entity.region && isYearInSpan(e.year, [life.from, life.to]))
        .filter((e) => (ageAt(life, e.year) ?? 0) >= 5)
        .sort((a, b) => a.year - b.year)
        .slice(0, 8)
        .map((e) => ({
          title: e.name,
          href: e.href,
          when: formatYear(e.year),
          note: e.note,
          year: e.year,
          age: ageAt(life, e.year) ?? 0,
        }))
    : [];
  return {
    year,
    worldYear: nearestWorldYear(year),
    life: life ? { from: life.from, to: life.to, circa: life.circa } : null,
    contemporaries: life
      ? besideLife(entity.slug, entity.region, life)
      : aliveThen(year, entity.slug),
    moments,
  };
}

/** Everyone and everything with a page of its own, slim enough to list on one page. */
export function listRecords() {
  return [...entities(), ...profiles()].map((e) => {
    const span = readDateLabel(e.dateLabel);
    return {
      slug: e.slug,
      name: e.name,
      kind: e.kind,
      region: e.region,
      picture: e.thumbUrl,
      dates: e.dateLabel.replace(/\s*\([^)]*\)/g, ""),
      subtitle: e.kind === "person" ? e.subtitle : "",
      from: span?.from ?? e.focalYear,
      to: span?.to ?? e.focalYear,
      life: span?.kind === "life",
    };
  });
}
