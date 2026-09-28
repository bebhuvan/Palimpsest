import {
  type HistoricalDate,
  type Qid,
  REGIONS,
  type Region,
  type Year,
} from "@palimpsest/contracts";
import { z } from "zod";
import {
  type Coordinates,
  coordinates,
  type Discovered,
  type DiscoveryVia,
  discoverYear,
  extractArticle,
  fetchArticle,
  fetchEntities,
  type HistoricalDateResult,
  type HttpClient,
  parseEntity,
  rankedStatements,
  resolveDate,
  resolveTitles,
  type Statement,
  type WikidataEntity,
} from "../sources";
import type { Vault } from "../vault";
import type { RegionLocator } from "./regions";

/** BUILD_PLAN §6.6: 2.5× the scout's 400-item capacity, so fairness can rebalance the pool. */
export const POOL_LIMIT = 1000;

/** The four language editions the R2 degradation set carries. */
const LANGUAGES = ["en", "zh", "ar", "es"] as const;

const SITELINK_BY_LANGUAGE: Readonly<Record<(typeof LANGUAGES)[number], string>> = {
  en: "enwiki",
  zh: "zhwiki",
  ar: "arwiki",
  es: "eswiki",
};

/** P31 values that mark the unit itself, or its navigation neighbours, not history. */
const NAVIGATION_CLASSES: ReadonlySet<string> = new Set([
  "Q577", // year
  "Q3186692", // calendar year (1616 is typed only as this, measured 2026-09-28)
  "Q29964144", // year BCE
  "Q39911", // decade
  "Q578", // century
  "Q36507", // millennium
  "Q14795564", // calendar day
]);

/** P31 values that make an item a year (the item the articles belong to). */
const YEAR_CLASSES: ReadonlySet<string> = new Set(["Q577", "Q3186692", "Q29964144"]);

const HUMAN_CLASS = "Q5";

/**
 * P31 values that mark a work. For a work, P276 names the collection that holds it today (a
 * Titian portrait hangs in Washington), not where it was made, so following P276 files it in the
 * holding museum's region and hides the European skew. Works are located by creation instead.
 */
const CREATIVE_WORK_CLASSES: ReadonlySet<string> = new Set([
  "Q3305213", // painting
  "Q838948", // work of art
  "Q860861", // sculpture
  "Q7725634", // literary work
  "Q47461344", // written work
  "Q571", // book
  "Q2188189", // musical work
]);

/** A candidate's `via` maps back to the property whose statement is re-read for its date. */
const PROPERTY_BY_VIA: Readonly<Record<DiscoveryVia, string>> = {
  born: "P569",
  died: "P570",
  happened: "P585",
  began: "P580",
  ended: "P582",
  founded: "P571",
  published: "P577",
};

const DECODER = new TextDecoder();

const ArticlePageSchema = z.looseObject({ html: z.string() });

/** One article link as it appears in the text, with its ancestors for the hedge/date nesting. */
export interface Mention {
  lang: string;
  section: string | null;
  text: string;
  start: number;
  end: number;
  /** Every ancestor list item's text, outermost first; [] for a paragraph mention. */
  context: string[];
}

/** The date a `via` property resolved to, or why it could not be seated. */
interface CandidateDate {
  via: DiscoveryVia;
  date: HistoricalDateResult;
}

/** How a candidate was located along the chain in `assignCoordinates`, in chain order. */
export type LocatedBy =
  | "self"
  | "birthplace"
  | "deathplace"
  | "location"
  | "creation"
  | "creator"
  | "territory"
  | "country"
  | "origin"
  | "citizenship";

export interface Candidate {
  qid: Qid;
  label?: string;
  sitelinks: number;
  p31: Qid[];
  via: DiscoveryVia[];
  mentions: Mention[];
  dates: CandidateDate[];
  /** True when the candidate is admitted only by a decade-precision date, not an exact one. */
  approximate?: boolean;
  /** The resolved point, from the candidate or a place it names; absent when the chain runs dry. */
  coordinates?: Coordinates;
  /** Which chain step produced `coordinates`; absent when the candidate has none. */
  locatedBy?: LocatedBy;
  /** True when `coordinates` is the target item's capital's P625 rather than the target's own. */
  viaCapital?: boolean;
}

export interface YearHarvest {
  year: Year;
  yearItem: Qid;
  articles: { lang: string; title: string; revision: number }[];
  candidates: Candidate[];
  dropped: {
    outOfYear: number;
    navigation: number;
    overPoolLimit: Record<string, number>;
    missing: number;
  };
}

interface HarvestDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
  /** Maps a located point to a fairness region; without it every item is unplaced and pooled as one share. */
  locator?: RegionLocator;
}

/**
 * Everything the sources say about one year, as a closed candidate set (BUILD_PLAN §6.6 stage 1):
 * the entities linked from the year's own article in each language, with the list item that
 * mentions them, plus the Wikidata items whose own dates fall in the year. Deterministic, and
 * fail-loud on drift; the scout later selects from this set and never invents structure.
 */
export async function harvestYear(deps: HarvestDeps, year: Year): Promise<YearHarvest> {
  const discovered = await discoverYear({ http: deps.http }, year);
  const yearEntity = await findYearEntity(deps, discovered, year);
  const { articles, mentions } = await collectMentions(deps, yearEntity);
  const pool = buildPool(discovered, mentions);
  const { entities, missing } = await fetchAndRead(deps, pool.qids);
  const built = await buildCandidates(deps, year, discovered, mentions, entities);

  return {
    year,
    yearItem: yearEntity.qid,
    articles,
    candidates: built.candidates,
    dropped: { ...built.dropped, overPoolLimit: built.overPoolLimit, missing },
  };
}

/**
 * The year's own item: P31 is a year and its P585 resolves to exactly `year` at year precision.
 * Only the discovered items carrying `happened` are fetched: the year item is always among them,
 * and no title is ever guessed (en "1" is the number one; "1 BC" redirects to a decade).
 */
async function findYearEntity(
  deps: HarvestDeps,
  discovered: Discovered[],
  year: Year,
): Promise<WikidataEntity> {
  const happened = discovered.filter((entry) => entry.via.includes("happened")).map((e) => e.qid);
  const { entities } = await fetchAndRead(deps, happened);
  for (const entity of entities.values()) {
    if (isYearItem(entity, year)) return entity;
  }
  throw new Error(
    `no Wikidata item for year ${year} was found among its discovered "happened" items`,
  );
}

function isYearItem(entity: WikidataEntity, year: Year): boolean {
  if (!itemQids(entity.claims.P31).some((qid) => YEAR_CLASSES.has(qid))) return false;
  const result = resolveDate(entity.claims.P585 ?? []);
  return result.ok && result.date.year === year && result.date.precision === "year";
}

/** Per language, fetch the year article and turn its links into mentions keyed by QID. */
async function collectMentions(
  deps: HarvestDeps,
  yearEntity: WikidataEntity,
): Promise<{ articles: YearHarvest["articles"]; mentions: Map<Qid, Mention[]> }> {
  const articles: YearHarvest["articles"] = [];
  const mentions = new Map<Qid, Mention[]>();
  for (const lang of LANGUAGES) {
    const title = yearEntity.sitelinks[SITELINK_BY_LANGUAGE[lang]];
    if (title === undefined) continue; // no sitelink: the language is absent, not an error
    const fetched = await fetchArticle(deps, lang, title);
    const html = await readArticleHtml(deps, fetched.pin.key);
    articles.push({ lang, title: fetched.resolvedTitle, revision: Number(fetched.pin.revision) });
    await addArticleMentions(deps, lang, extractArticle(html), mentions);
  }
  return { articles, mentions };
}

interface LinkOccurrence {
  title: string;
  section: string | null;
  text: string;
  start: number;
  end: number;
  context: string[];
}

async function addArticleMentions(
  deps: HarvestDeps,
  lang: string,
  article: ReturnType<typeof extractArticle>,
  mentions: Map<Qid, Mention[]>,
): Promise<void> {
  const occurrences: LinkOccurrence[] = [];
  for (const section of article.sections) {
    for (const paragraph of section.paragraphs) {
      for (const link of paragraph.links) {
        occurrences.push(toOccurrence(section.heading, paragraph.text, link, []));
      }
    }
    section.items.forEach((item, index) => {
      const context = itemContext(section.items, index);
      for (const link of item.links) {
        occurrences.push(toOccurrence(section.heading, item.text, link, context));
      }
    });
  }
  if (occurrences.length === 0) return;
  const resolutions = await resolveTitles(
    { http: deps.http },
    lang,
    occurrences.map((o) => o.title),
  );
  for (const occurrence of occurrences) {
    const resolution = resolutions.get(occurrence.title);
    if (resolution === undefined || resolution.status !== "found") continue;
    const mention: Mention = {
      lang,
      section: occurrence.section,
      text: occurrence.text,
      start: occurrence.start,
      end: occurrence.end,
      context: occurrence.context,
    };
    const list = mentions.get(resolution.qid);
    if (list === undefined) mentions.set(resolution.qid, [mention]);
    else list.push(mention);
  }
}

function toOccurrence(
  section: string | null,
  text: string,
  link: { start: number; end: number; title: string },
  context: string[],
): LinkOccurrence {
  return { title: link.title, section, text, start: link.start, end: link.end, context };
}

/** The text of every ancestor item, outermost first, by walking the extractor's parent chain. */
function itemContext(items: { text: string; parent: number | null }[], index: number): string[] {
  const chain: string[] = [];
  let parent = items[index]?.parent ?? null;
  while (parent !== null) {
    const ancestor = items[parent];
    if (ancestor === undefined) break;
    chain.push(ancestor.text);
    parent = ancestor.parent;
  }
  return chain.reverse();
}

interface Pool {
  qids: Qid[];
}

/**
 * The whole fetch set: every mentioned QID, plus every discovered-only item. The per-region pool
 * budget is applied only after these are located, so all of them must be read here; one batched
 * wbgetentities cost across the wide SPARQL window is acceptable at build time and the vault
 * caches it.
 */
function buildPool(discovered: Discovered[], mentions: Map<Qid, Mention[]>): Pool {
  const mentioned = [...mentions.keys()];
  const mentionedSet = new Set(mentioned);
  const discoveredOnly = discovered
    .map((entry) => entry.qid)
    .filter((qid) => !mentionedSet.has(qid));
  return { qids: [...mentioned, ...discoveredOnly] };
}

/** The share a discovered-only candidate belongs to: a fairness region, or `unplaced`. */
type PoolShare = Region | "unplaced";

function poolRegion(candidate: Candidate, locator: RegionLocator | undefined): PoolShare {
  const point = candidate.coordinates;
  if (point === undefined || locator === undefined) return "unplaced";
  return locator.regionOf(point.latitude, point.longitude) ?? "unplaced";
}

/**
 * Fairness (BUILD_PLAN §7, I15): the discovered-only pool is split per region before it is cut,
 * so a crowded region cannot starve a thin one. The shares are the regions present, plus
 * `unplaced` as its own share; each starts with floor(limit / shares), and a share that cannot
 * fill its quota returns the rest, which is handed out round-robin in REGIONS order. Within a
 * share the highest sitelinks win, then the lowest QID. Returns the kept QIDs and every share's
 * cut, so the report names the starved regions.
 */
export function allocatePoolBudget(
  candidates: readonly Candidate[],
  regionOf: (candidate: Candidate) => Region | "unplaced",
  limit: number,
): { kept: Qid[]; dropped: Record<string, number> } {
  const groups = new Map<PoolShare, Candidate[]>();
  for (const candidate of candidates) {
    const key = regionOf(candidate);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [candidate]);
    else group.push(candidate);
  }
  const shares: PoolShare[] = REGIONS.filter((region) => (groups.get(region)?.length ?? 0) > 0);
  shares.push("unplaced");
  const quota = allocateQuota(shares, groups, limit);
  const kept: Qid[] = [];
  const dropped: Record<string, number> = {};
  for (const share of shares) {
    const group = groups.get(share) ?? [];
    group.sort(comparePoolCandidates);
    const take = Math.min(quota.get(share) ?? 0, group.length);
    for (const candidate of group.slice(0, take)) kept.push(candidate.qid);
    dropped[share] = group.length - take;
  }
  return { kept, dropped };
}

function comparePoolCandidates(a: Candidate, b: Candidate): number {
  return b.sitelinks - a.sitelinks || qidNumber(a.qid) - qidNumber(b.qid);
}

/** The equal floor shares, then the swell of unfilled quotas and the division remainder. */
function allocateQuota(
  shares: readonly PoolShare[],
  groups: ReadonlyMap<PoolShare, Candidate[]>,
  limit: number,
): Map<PoolShare, number> {
  const supply = (share: PoolShare): number => groups.get(share)?.length ?? 0;
  const total = shares.reduce((sum, share) => sum + supply(share), 0);
  const target = Math.min(limit, total);
  const base = Math.floor(limit / shares.length);
  const quota = new Map<PoolShare, number>();
  for (const share of shares) quota.set(share, Math.min(base, supply(share)));
  let allocated = shares.reduce((sum, share) => sum + (quota.get(share) ?? 0), 0);
  let progressed = true;
  while (allocated < target && progressed) {
    progressed = false;
    for (const share of shares) {
      if (allocated >= target) break;
      if ((quota.get(share) ?? 0) >= supply(share)) continue;
      quota.set(share, (quota.get(share) ?? 0) + 1);
      allocated += 1;
      progressed = true;
    }
  }
  return quota;
}

/**
 * Fetch items and read them back from the vault, keyed by the QID asked for. A deleted item
 * is skipped and counted (it names nothing any more); a merged item is read under the QID it
 * now redirects to, which is where the fetcher stored it.
 */
async function fetchAndRead(
  deps: HarvestDeps,
  qids: Qid[],
): Promise<{ entities: Map<Qid, WikidataEntity>; missing: number }> {
  const result = await fetchEntities(deps, qids);
  const missing = new Set(result.missing);
  const entities = new Map<Qid, WikidataEntity>();
  for (const qid of qids) {
    if (missing.has(qid)) continue;
    entities.set(qid, await readEntity(deps, result.redirects[qid] ?? qid));
  }
  return { entities, missing: missing.size };
}

async function readEntity(deps: HarvestDeps, qid: Qid): Promise<WikidataEntity> {
  const stored = await deps.vault.get("wikidata", qid);
  if (stored.status !== "hit") {
    throw new Error(`vault holds no pinned Wikidata entity ${qid} after fetch`);
  }
  const raw: unknown = JSON.parse(DECODER.decode(stored.bytes));
  return parseEntity(raw);
}

async function readArticleHtml(deps: HarvestDeps, key: string): Promise<string> {
  const stored = await deps.vault.get("wikipedia", key);
  if (stored.status !== "hit") {
    throw new Error(`vault holds no pinned Wikipedia page ${key} after fetch`);
  }
  const raw: unknown = JSON.parse(DECODER.decode(stored.bytes));
  const page = ArticlePageSchema.safeParse(raw);
  if (!page.success)
    throw new Error(`Wikipedia page ${key} carries no html: ${page.error.message}`);
  return page.data.html;
}

interface BuiltCandidates {
  candidates: Candidate[];
  dropped: { outOfYear: number; navigation: number };
  overPoolLimit: Record<string, number>;
}

async function buildCandidates(
  deps: HarvestDeps,
  year: Year,
  discovered: Discovered[],
  mentions: Map<Qid, Mention[]>,
  entities: Map<Qid, WikidataEntity>,
): Promise<BuiltCandidates> {
  const discoveredByQid = new Map(discovered.map((entry) => [entry.qid, entry]));
  const raw: { candidate: Candidate; entity: WikidataEntity }[] = [];
  for (const [qid, entity] of entities) {
    raw.push({
      candidate: toCandidate(qid, entity, discoveredByQid, mentions.get(qid) ?? []),
      entity,
    });
  }
  // Everything is located before the cut: the per-region budget needs each item's region, and
  // navigation or out-of-year items still occupy a share until the budget has allocated it.
  await assignCoordinates(deps, raw);

  const mentioned: { candidate: Candidate; entity: WikidataEntity }[] = [];
  const discoveredOnly: { candidate: Candidate; entity: WikidataEntity }[] = [];
  for (const entry of raw) {
    if (mentions.has(entry.candidate.qid)) mentioned.push(entry);
    else discoveredOnly.push(entry);
  }
  const budget = allocatePoolBudget(
    discoveredOnly.map((entry) => entry.candidate),
    (candidate) => poolRegion(candidate, deps.locator),
    POOL_LIMIT,
  );
  const kept = new Set(budget.kept);

  const survivors: { candidate: Candidate; entity: WikidataEntity }[] = [];
  let navigation = 0;
  let outOfYear = 0;
  const considered = [
    ...mentioned,
    ...discoveredOnly.filter((entry) => kept.has(entry.candidate.qid)),
  ];
  for (const entry of considered) {
    const candidate = entry.candidate;
    if (candidate.p31.some((classQid) => NAVIGATION_CLASSES.has(classQid))) {
      navigation += 1;
      continue;
    }
    // The SPARQL window is deliberately wide; every via date is re-read from the pinned entity.
    const matches = candidate.dates.filter((entry) => inYear(entry.date, year));
    if (candidate.via.length > 0 && matches.length === 0) {
      outOfYear += 1;
      continue;
    }
    // Admitted by a decade alone: mark it approximate, but leave its dates at their precision.
    if (matches.length > 0 && matches.every((entry) => isDecade(entry.date))) {
      candidate.approximate = true;
    }
    survivors.push(entry);
  }
  survivors.sort((a, b) => compareCandidates(a.candidate, b.candidate));
  return {
    candidates: survivors.map((entry) => entry.candidate),
    dropped: { outOfYear, navigation },
    overPoolLimit: budget.dropped,
  };
}

function inYear(date: HistoricalDateResult, year: Year): boolean {
  return date.ok && matchesYear(date.date, year);
}

/**
 * A decade-precision date is contained by decade group and era: the 1540s run 1540–1549 and the
 * 420s BCE run 429–420, so truncating the magnitudes groups both. But BCE and CE never contain
 * each other, because their magnitudes count in opposite directions from the missing year zero.
 */
function matchesYear(date: HistoricalDate, year: Year): boolean {
  if (date.precision !== "decade") return date.year === year;
  if (Math.sign(date.year) !== Math.sign(year)) return false;
  return Math.floor(Math.abs(year) / 10) === Math.floor(Math.abs(date.year) / 10);
}

function isDecade(date: HistoricalDateResult): boolean {
  return date.ok && date.date.precision === "decade";
}

function toCandidate(
  qid: Qid,
  entity: WikidataEntity,
  discoveredByQid: Map<Qid, Discovered>,
  mentions: Mention[],
): Candidate {
  const via = discoveredByQid.get(qid)?.via ?? [];
  const dates = via.map(
    (via): CandidateDate => ({
      via,
      date: resolveDate(entity.claims[PROPERTY_BY_VIA[via]] ?? []),
    }),
  );
  const candidate: Candidate = {
    qid,
    sitelinks: Object.keys(entity.sitelinks).length,
    p31: itemQids(entity.claims.P31),
    via,
    mentions,
    dates,
  };
  if (entity.label !== undefined) candidate.label = entity.label;
  return candidate;
}

interface PlaceStep {
  property: string;
  locatedBy: LocatedBy;
}

/** A work's creator hop: resolve P170/P50, then read the creator's own P19 birthplace. */
type LocationStep = PlaceStep | { locatedBy: "creator" };

/**
 * The items to try for one candidate, in chain order (BUILD_PLAN §6.6 stage 1): a person's birth
 * then death place first (the via that found them decides which leads), then the work's creation
 * place or a non-work's location, then territory/country/origin, and a person's citizenship last.
 * A work skips P276 and asks for its P170/P50 creator's birthplace instead, because P276 records
 * where the work is kept today, not where it was made.
 */
function locationChain(isHuman: boolean, via: DiscoveryVia[], isWork: boolean): LocationStep[] {
  const steps: LocationStep[] = [];
  if (isHuman) {
    if (via.includes("born")) steps.push({ property: "P19", locatedBy: "birthplace" });
    if (via.includes("died")) steps.push({ property: "P20", locatedBy: "deathplace" });
    steps.push({ property: "P19", locatedBy: "birthplace" });
    steps.push({ property: "P20", locatedBy: "deathplace" });
  }
  if (isWork) {
    steps.push({ property: "P1071", locatedBy: "creation" });
    steps.push({ locatedBy: "creator" });
  } else {
    steps.push({ property: "P276", locatedBy: "location" });
  }
  steps.push(
    { property: "P131", locatedBy: "territory" },
    { property: "P17", locatedBy: "country" },
    { property: "P495", locatedBy: "origin" },
  );
  if (isHuman) steps.push({ property: "P27", locatedBy: "citizenship" });
  return steps;
}

/** One hop on a candidate's chain: a direct place, or a creator whose P19 is read later. */
type Hop =
  | { kind: "place"; qid: Qid; locatedBy: LocatedBy }
  | { kind: "creator"; qid: Qid; locatedBy: "creator" };

/**
 * Resolve each candidate's point over the ordered location chain: the candidate's own P625, then
 * the chain's hops, and only then the P36 capital of a direct target that carries no P625. Direct
 * targets and creator entities share one batched round; creator birthplaces and capitals share a
 * second. No request is ever made per candidate.
 */
async function assignCoordinates(
  deps: HarvestDeps,
  candidates: { candidate: Candidate; entity: WikidataEntity }[],
): Promise<void> {
  const { chains, round1 } = buildChains(candidates);
  if (round1.size === 0) return;

  const { entities: round1Entities } = await fetchAndRead(deps, [...round1]);
  const birthplaceByCreator = creatorBirthplaces(chains, round1Entities);
  const pending = pendingChains(candidates, chains);
  if (pending.length === 0) return;

  const { round2, capitalByTarget } = collectSecondRound(
    pending,
    round1Entities,
    birthplaceByCreator,
  );
  const round2Entities =
    round2.size === 0
      ? new Map<Qid, WikidataEntity>()
      : (await fetchAndRead(deps, [...round2])).entities;

  resolveFromPoints(pending, round1Entities, round2Entities, birthplaceByCreator);
  assignFromCapitals(pending, capitalByTarget, round2Entities);
}

/** Each candidate's chain and the first-round QIDs to fetch: its own P625 needs no round. */
function buildChains(candidates: { candidate: Candidate; entity: WikidataEntity }[]): {
  chains: Map<Qid, Hop[]>;
  round1: Set<Qid>;
} {
  const chains = new Map<Qid, Hop[]>();
  const round1 = new Set<Qid>();
  for (const { candidate, entity } of candidates) {
    const own = coordinates(entity);
    if (own !== undefined) {
      candidate.coordinates = own;
      candidate.locatedBy = "self";
      continue;
    }
    const chain = chainFor(entity, candidate.p31, candidate.via);
    if (chain.length === 0) continue;
    chains.set(candidate.qid, chain);
    for (const hop of chain) round1.add(hop.qid);
  }
  return { chains, round1 };
}

function pendingChains(
  candidates: { candidate: Candidate; entity: WikidataEntity }[],
  chains: ReadonlyMap<Qid, Hop[]>,
): { candidate: Candidate; chain: Hop[] }[] {
  const pending: { candidate: Candidate; chain: Hop[] }[] = [];
  for (const { candidate } of candidates) {
    const chain = chains.get(candidate.qid);
    if (chain !== undefined && candidate.coordinates === undefined) {
      pending.push({ candidate, chain });
    }
  }
  return pending;
}

/** The second-round QIDs: creator birthplaces and the capitals of direct targets without P625. */
function collectSecondRound(
  pending: { candidate: Candidate; chain: Hop[] }[],
  round1Entities: Map<Qid, WikidataEntity>,
  birthplaceByCreator: ReadonlyMap<Qid, Qid>,
): { round2: Set<Qid>; capitalByTarget: Map<Qid, Qid> } {
  const round2 = new Set<Qid>();
  const capitalByTarget = new Map<Qid, Qid>();
  for (const { chain } of pending) {
    for (const hop of chain) {
      if (hop.kind === "creator") {
        const birthplace = birthplaceByCreator.get(hop.qid);
        if (birthplace !== undefined) round2.add(birthplace);
        continue;
      }
      const capital = capitalOf(round1Entities, hop.qid);
      if (capital !== undefined) {
        capitalByTarget.set(hop.qid, capital);
        round2.add(capital);
      }
    }
  }
  return { round2, capitalByTarget };
}

function chainFor(entity: WikidataEntity, p31: Qid[], via: DiscoveryVia[]): Hop[] {
  const isWork = p31.some((qid) => CREATIVE_WORK_CLASSES.has(qid));
  const chain: Hop[] = [];
  for (const step of locationChain(p31.includes(HUMAN_CLASS), via, isWork)) {
    if ("property" in step) {
      const qid = firstItemQid(entity.claims[step.property]);
      if (qid !== undefined) chain.push({ kind: "place", qid, locatedBy: step.locatedBy });
      continue;
    }
    const creator = firstItemQid(entity.claims.P170) ?? firstItemQid(entity.claims.P50);
    if (creator !== undefined) chain.push({ kind: "creator", qid: creator, locatedBy: "creator" });
  }
  return chain;
}

/** Each creator's P19, read from the first round; a creator with no birthplace contributes none. */
function creatorBirthplaces(
  chains: ReadonlyMap<Qid, Hop[]>,
  round1Entities: Map<Qid, WikidataEntity>,
): Map<Qid, Qid> {
  const birthplace = new Map<Qid, Qid>();
  for (const chain of chains.values()) {
    for (const hop of chain) {
      if (hop.kind !== "creator" || birthplace.has(hop.qid)) continue;
      const entity = round1Entities.get(hop.qid);
      const place = entity === undefined ? undefined : firstItemQid(entity.claims.P19);
      if (place !== undefined) birthplace.set(hop.qid, place);
    }
  }
  return birthplace;
}

/** The place QID a hop points at: its own target, or a creator's fetched P19. */
function hopPlace(hop: Hop, birthplaceByCreator: ReadonlyMap<Qid, Qid>): Qid | undefined {
  return hop.kind === "place" ? hop.qid : birthplaceByCreator.get(hop.qid);
}

/** The first hop that carries its own P625 wins; a later hop's own point beats a capital hop. */
function resolveFromPoints(
  pending: { candidate: Candidate; chain: Hop[] }[],
  round1Entities: Map<Qid, WikidataEntity>,
  round2Entities: Map<Qid, WikidataEntity>,
  birthplaceByCreator: Map<Qid, Qid>,
): void {
  for (const { candidate, chain } of pending) {
    for (const hop of chain) {
      const qid = hopPlace(hop, birthplaceByCreator);
      if (qid === undefined) continue;
      const target = round1Entities.get(qid) ?? round2Entities.get(qid);
      const point = target === undefined ? undefined : coordinates(target);
      if (point !== undefined) {
        candidate.coordinates = point;
        candidate.locatedBy = hop.locatedBy;
        break;
      }
    }
  }
}

function capitalOf(targetEntities: Map<Qid, WikidataEntity>, target: Qid): Qid | undefined {
  const entity = targetEntities.get(target);
  return entity === undefined ? undefined : firstItemQid(entity.claims.P36);
}

/** The capital's point for a direct hop, or undefined when the hop has no fetched capital. */
function capitalPoint(
  hop: Hop,
  capitalByTarget: ReadonlyMap<Qid, Qid>,
  capitalEntities: Map<Qid, WikidataEntity>,
): Coordinates | undefined {
  if (hop.kind !== "place") return undefined;
  const capital = capitalByTarget.get(hop.qid);
  if (capital === undefined) return undefined;
  const entity = capitalEntities.get(capital);
  return entity === undefined ? undefined : coordinates(entity);
}

/** A direct target with no P625 borrows its P36 capital's point, flagged `viaCapital`. */
function assignFromCapitals(
  pending: { candidate: Candidate; chain: Hop[] }[],
  capitalByTarget: Map<Qid, Qid>,
  capitalEntities: Map<Qid, WikidataEntity>,
): void {
  for (const { candidate, chain } of pending) {
    if (candidate.coordinates !== undefined) continue;
    for (const hop of chain) {
      const point = capitalPoint(hop, capitalByTarget, capitalEntities);
      if (point === undefined) continue;
      candidate.coordinates = point;
      candidate.locatedBy = hop.locatedBy;
      candidate.viaCapital = true;
      return;
    }
  }
}

function compareCandidates(a: Candidate, b: Candidate): number {
  return (
    mentionedLanguages(b) - mentionedLanguages(a) ||
    b.sitelinks - a.sitelinks ||
    qidNumber(a.qid) - qidNumber(b.qid)
  );
}

function mentionedLanguages(candidate: Candidate): number {
  return new Set(candidate.mentions.map((mention) => mention.lang)).size;
}

function qidNumber(qid: Qid): number {
  return Number(qid.slice(1));
}

function itemQids(statements: Statement[] | undefined): Qid[] {
  const qids: Qid[] = [];
  for (const statement of statements ?? []) {
    if (statement.rank === "deprecated" || statement.value.kind !== "item") continue;
    qids.push(statement.value.qid);
  }
  return qids;
}

function firstItemQid(statements: Statement[] | undefined): Qid | undefined {
  for (const statement of rankedStatements(statements)) {
    if (statement.value.kind === "item") return statement.value.qid;
  }
  return undefined;
}
