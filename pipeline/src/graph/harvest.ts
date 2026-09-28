import type { HistoricalDate, Qid, Year } from "@palimpsest/contracts";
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
  dropped: { outOfYear: number; navigation: number; overPoolLimit: number; missing: number };
}

interface HarvestDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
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
    dropped: { ...built.dropped, overPoolLimit: pool.overPoolLimit, missing },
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
  overPoolLimit: number;
}

/**
 * Mentioned QIDs are never cut; discovered-only items are ranked by sitelinks (already sorted by
 * discovery) and capped at POOL_LIMIT, so the pool can carry the wide SPARQL window's neighbours.
 */
function buildPool(discovered: Discovered[], mentions: Map<Qid, Mention[]>): Pool {
  const mentioned = [...mentions.keys()];
  const mentionedSet = new Set(mentioned);
  const discoveredOnly = discovered
    .map((entry) => entry.qid)
    .filter((qid) => !mentionedSet.has(qid));
  const kept = discoveredOnly.slice(0, POOL_LIMIT);
  return { qids: [...mentioned, ...kept], overPoolLimit: discoveredOnly.length - kept.length };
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
}

async function buildCandidates(
  deps: HarvestDeps,
  year: Year,
  discovered: Discovered[],
  mentions: Map<Qid, Mention[]>,
  entities: Map<Qid, WikidataEntity>,
): Promise<BuiltCandidates> {
  const discoveredByQid = new Map(discovered.map((entry) => [entry.qid, entry]));
  const survivors: { candidate: Candidate; entity: WikidataEntity }[] = [];
  let navigation = 0;
  let outOfYear = 0;
  for (const [qid, entity] of entities) {
    const candidate = toCandidate(qid, entity, discoveredByQid, mentions.get(qid) ?? []);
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
    survivors.push({ candidate, entity });
  }
  await assignCoordinates(deps, survivors);
  survivors.sort((a, b) => compareCandidates(a.candidate, b.candidate));
  return {
    candidates: survivors.map((entry) => entry.candidate),
    dropped: { outOfYear, navigation },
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

/** One target item on a candidate's chain, with the step that named it. */
interface ChainEntry {
  qid: Qid;
  locatedBy: LocatedBy;
}

/**
 * The item-valued properties to try for one candidate, in chain order (BUILD_PLAN §6.6 stage 1):
 * a person's birth then death place first (the via that found them decides which leads), then
 * location/territory/country/origin, and a person's citizenship last. The P19/P20 entries repeat
 * after the via-led pair so a person found another way still falls back to them.
 */
function locationChain(isHuman: boolean, via: DiscoveryVia[]): PlaceStep[] {
  const steps: PlaceStep[] = [];
  if (isHuman) {
    if (via.includes("born")) steps.push({ property: "P19", locatedBy: "birthplace" });
    if (via.includes("died")) steps.push({ property: "P20", locatedBy: "deathplace" });
    steps.push({ property: "P19", locatedBy: "birthplace" });
    steps.push({ property: "P20", locatedBy: "deathplace" });
  }
  steps.push(
    { property: "P276", locatedBy: "location" },
    { property: "P131", locatedBy: "territory" },
    { property: "P17", locatedBy: "country" },
    { property: "P495", locatedBy: "origin" },
  );
  if (isHuman) steps.push({ property: "P27", locatedBy: "citizenship" });
  return steps;
}

/**
 * Resolve each survivor's point over the ordered location chain: the candidate's own P625, then
 * the item properties of `locationChain`, and only then the P36 capital of a target that carries
 * no P625 of its own. Targets and capitals are each fetched in one batch, so the whole pool costs
 * at most two extra wbgetentities rounds, never one request per candidate.
 */
async function assignCoordinates(
  deps: HarvestDeps,
  survivors: { candidate: Candidate; entity: WikidataEntity }[],
): Promise<void> {
  const chains = new Map<Qid, ChainEntry[]>();
  const targets = new Set<Qid>();
  for (const { candidate, entity } of survivors) {
    const own = coordinates(entity);
    if (own !== undefined) {
      candidate.coordinates = own;
      candidate.locatedBy = "self";
      continue;
    }
    const chain = chainFor(entity, candidate.p31, candidate.via);
    if (chain.length === 0) continue;
    chains.set(candidate.qid, chain);
    for (const entry of chain) targets.add(entry.qid);
  }
  if (targets.size === 0) return;

  const { entities: targetEntities } = await fetchAndRead(deps, [...targets]);
  const pending: { candidate: Candidate; chain: ChainEntry[] }[] = [];
  for (const { candidate } of survivors) {
    const chain = chains.get(candidate.qid);
    if (chain !== undefined && candidate.coordinates === undefined) {
      pending.push({ candidate, chain });
    }
  }
  resolveFromTargetPoints(pending, targetEntities);
  await resolveFromCapitals(deps, pending, targetEntities);
}

function chainFor(entity: WikidataEntity, p31: Qid[], via: DiscoveryVia[]): ChainEntry[] {
  const chain: ChainEntry[] = [];
  for (const step of locationChain(p31.includes(HUMAN_CLASS), via)) {
    const qid = firstItemQid(entity.claims[step.property]);
    if (qid !== undefined) chain.push({ qid, locatedBy: step.locatedBy });
  }
  return chain;
}

/** The first target that carries its own P625 wins its step; a later step's own point beats a capital hop. */
function resolveFromTargetPoints(
  pending: { candidate: Candidate; chain: ChainEntry[] }[],
  targetEntities: Map<Qid, WikidataEntity>,
): void {
  for (const { candidate, chain } of pending) {
    for (const entry of chain) {
      const target = targetEntities.get(entry.qid);
      const point = target === undefined ? undefined : coordinates(target);
      if (point !== undefined) {
        candidate.coordinates = point;
        candidate.locatedBy = entry.locatedBy;
        break;
      }
    }
  }
}

function capitalOf(targetEntities: Map<Qid, WikidataEntity>, entry: ChainEntry): Qid | undefined {
  const target = targetEntities.get(entry.qid);
  return target === undefined ? undefined : firstItemQid(target.claims.P36);
}

/** Step four: a target with no P625 borrows its P36 capital's point, flagged `viaCapital`. */
async function resolveFromCapitals(
  deps: HarvestDeps,
  pending: { candidate: Candidate; chain: ChainEntry[] }[],
  targetEntities: Map<Qid, WikidataEntity>,
): Promise<void> {
  const open = pending.filter(({ candidate }) => candidate.coordinates === undefined);
  const capitalByTarget = new Map<Qid, Qid>();
  for (const { chain } of open) {
    for (const entry of chain) {
      const capital = capitalOf(targetEntities, entry);
      if (capital !== undefined) capitalByTarget.set(entry.qid, capital);
    }
  }
  if (capitalByTarget.size === 0) return;

  const capitals = new Set(capitalByTarget.values());
  const { entities: capitalEntities } = await fetchAndRead(deps, [...capitals]);
  for (const { candidate, chain } of open) {
    assignCapital(candidate, chain, capitalByTarget, capitalEntities);
  }
}

function assignCapital(
  candidate: Candidate,
  chain: ChainEntry[],
  capitalByTarget: Map<Qid, Qid>,
  capitalEntities: Map<Qid, WikidataEntity>,
): void {
  for (const entry of chain) {
    const capital = capitalByTarget.get(entry.qid);
    if (capital === undefined) continue;
    const entity = capitalEntities.get(capital);
    const point = entity === undefined ? undefined : coordinates(entity);
    if (point !== undefined) {
      candidate.coordinates = point;
      candidate.locatedBy = entry.locatedBy;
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
