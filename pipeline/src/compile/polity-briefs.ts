import {
  type ArchivesIndex,
  type CatalogArchiveItem,
  type Coords,
  classifyRegionFromCoords,
  coordsToCell,
  type Dossier,
  type DossierSummary,
  type EntitySummary,
  flattenArchivesCatalog,
  formatYear,
  formatYearSpan,
  type GroundNearbyArchive,
  type GroundNearbyCity,
  HISTORY_END,
  HISTORY_START,
  type HistoricalCity,
  haversineKm,
  interpolateCityPopulation,
  type LanguagePoint,
  type MediaAsset,
  type ModelAttribution,
  neighborCellIds,
  type PolityAlmanac,
  PolityAlmanacSchema,
  type PolityBrief,
  type PolityBriefOverlay,
  PolityBriefSchema,
  type PolityDeepLensItem,
  PolityDeepLensItemSchema,
  type PolityGraphLink,
  PolityGraphLinkSchema,
  type PolityIndexEntry,
  PolityIndexEntrySchema,
  type PolityLinkRef,
  type PolityMilestone,
  type PolityRulerRef,
  type Qid,
  REGION_LABELS,
  type SourceCitation,
  unpackGroundStrata,
  verifyPolityBriefOverlay,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import {
  type CliopatriaPolitySeed,
  type ParsedWikipediaArticle,
  parseWikidataEntity,
  parseWikipediaBundle,
  slugifyUnique,
  summarizeWikidataEntity,
  trimCleanSentences,
  type WikidataSummary,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { extractWikiRabbitHoles } from "./rabbit-holes.ts";
import { COMMON_SOURCES, makeMediaHelper } from "./seed-sources.ts";

export interface SlottedPolitySeed extends CliopatriaPolitySeed {
  slug: string;
  region: WorldRegion;
}

export interface PolityEvidenceInput {
  seed: SlottedPolitySeed;
  wd?: WikidataSummary | undefined;
  wp?: ParsedWikipediaArticle | undefined;
  wpTitle?: string | undefined;
  wpUrl?: string | undefined;
  wpCit?: SourceCitation | undefined;
  facts: { label: string; value: string }[];
  predecessors: PolityLinkRef[];
  successors: PolityLinkRef[];
  rulers: PolityRulerRef[];
  cities: GroundNearbyCity[];
  languages: PolityBrief["languages"];
  archives: GroundNearbyArchive[];
  relatedDossiers: PolityBrief["relatedDossiers"];
  sources: SourceCitation[];
  allowedSourceIds: Set<string>;
}

const POLITY_DOSSIER_QIDS = new Map<Qid, string>([
  ["Q2277", "muziris-red-sea-60"],
  ["Q237170", "mysore-malabar-1792"],
  ["Q205662", "hirado-ayutthaya-1615"],
  ["Q796583", "kongo-atlantic-1526"],
  ["Q12560", "panipat-mohacs-1526"],
  ["Q484195", "samarkand-herat-1445"],
  ["Q9903", "ryukyu-ming-1453"],
  ["Q35355", "uruk-indus-2100bce"],
  ["Q42534", "uruk-indus-2100bce"],
  ["Q2320005", "alexandria-maurya-250bce"],
  ["Q62943", "alexandria-maurya-250bce"],
  ["Q9683", "changan-sogdiana-750"],
  ["Q12536", "baghdad-house-of-wisdom-830"],
  ["Q171740", "cordoba-al-andalus-965"],
  ["Q6806806", "srivijaya-chola-1025"],
  ["Q234197", "srivijaya-chola-1025"],
  ["Q201705", "angkor-khmer-1190"],
  ["Q12557", "karakorum-pax-mongolica-1254"],
  ["Q161205", "isfahan-silk-1615"],
  ["Q478805", "cahokia-mississippi-1150"],
]);

const NATIVE_LANG_ORDER = ["zh", "ar", "hi", "ta", "ja", "fa", "bn", "es", "sw", "mul"] as const;

function normalizePolityName(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function enWikiArticleUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}

/** Assign deterministic, unique URL slugs and regions to all Cliopatria polity seeds. */
export function assignPolitySlugs(seeds: readonly CliopatriaPolitySeed[]): SlottedPolitySeed[] {
  const used = new Set<string>();
  return seeds.map((seed) => ({
    ...seed,
    slug: slugifyUnique(seed.name, used, "polity"),
    region: classifyRegionFromCoords(seed.coords),
  }));
}

interface LinkLookup {
  entityByQid: Map<Qid, EntitySummary>;
  entityByName: Map<string, EntitySummary>;
  dossierBySlug: Map<string, Dossier>;
  dossiersByQid: Map<Qid, Dossier[]>;
  dossiersByName: Map<string, Dossier[]>;
  politiesByQid: Map<Qid, SlottedPolitySeed[]>;
  polityByNorm: Map<string, SlottedPolitySeed>;
  polityBySlug: Map<string, SlottedPolitySeed>;
}

function indexEntitiesForLookup(entitySummaries: readonly EntitySummary[]) {
  const entityByQid = new Map<Qid, EntitySummary>();
  const entityByName = new Map<string, EntitySummary>();
  for (const e of entitySummaries) {
    if (e.qid) entityByQid.set(e.qid, e);
    if (e.kind !== "polity" && e.kind !== "person") continue;
    entityByName.set(normalizePolityName(e.name), e);
    for (const alias of e.aliases ?? []) entityByName.set(normalizePolityName(alias), e);
  }
  return { entityByQid, entityByName };
}

function pushDossierRef<K>(map: Map<K, Dossier[]>, key: K, dossier: Dossier): void {
  const list = map.get(key) ?? [];
  if (!list.includes(dossier)) list.push(dossier);
  map.set(key, list);
}

function indexDossiersForLookup(dossiers: readonly Dossier[]) {
  const dossierBySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const dossiersByQid = new Map<Qid, Dossier[]>();
  const dossiersByName = new Map<string, Dossier[]>();
  for (const d of dossiers) {
    for (const card of d.entities) {
      if (card.qid) pushDossierRef(dossiersByQid, card.qid, d);
      const norm = normalizePolityName(card.name);
      if (norm) pushDossierRef(dossiersByName, norm, d);
    }
  }
  return { dossierBySlug, dossiersByQid, dossiersByName };
}

function createLinkLookup(
  slotted: readonly SlottedPolitySeed[],
  dossiers: readonly Dossier[],
  entitySummaries: readonly EntitySummary[],
): LinkLookup {
  const politiesByQid = new Map<Qid, SlottedPolitySeed[]>();
  const polityByNorm = new Map<string, SlottedPolitySeed>();
  const polityBySlug = new Map<string, SlottedPolitySeed>();
  for (const p of slotted) {
    polityByNorm.set(normalizePolityName(p.name), p);
    polityBySlug.set(p.slug, p);
    if (!p.qid) continue;
    const list = politiesByQid.get(p.qid) ?? [];
    list.push(p);
    politiesByQid.set(p.qid, list);
  }

  return {
    ...indexEntitiesForLookup(entitySummaries),
    ...indexDossiersForLookup(dossiers),
    politiesByQid,
    polityByNorm,
    polityBySlug,
  };
}

interface SpatialCatalog {
  polityCells: Map<number, Set<number>>;
  cityByCell: Map<number, HistoricalCity[]>;
  langByCell: Map<number, LanguagePoint[]>;
  archiveByCell: Map<number, CatalogArchiveItem[]>;
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  archives: readonly CatalogArchiveItem[];
  dossiers: readonly DossierSummary[];
}

function pushCellBucket<T>(map: Map<number, T[]>, coords: Coords, item: T): void {
  const { cellId } = coordsToCell(coords);
  const bucket = map.get(cellId);
  if (bucket) bucket.push(item);
  else map.set(cellId, [item]);
}

function flattenArchives(archivesIndex: ArchivesIndex | null): CatalogArchiveItem[] {
  if (!archivesIndex) return [];
  return flattenArchivesCatalog({
    postmarks: archivesIndex.postmarkDispatches,
    books: archivesIndex.aksharaBooks,
    artifacts: archivesIndex.museumArtifacts,
  });
}

function buildSpatialCatalog(
  cells: ReadonlyMap<number, number[]>,
  cities: readonly HistoricalCity[],
  languages: readonly LanguagePoint[],
  archivesIndex: ArchivesIndex | null,
  dossiers: readonly Dossier[],
): SpatialCatalog {
  const polityCells = new Map<number, Set<number>>();
  for (const [cellId, packed] of cells) {
    for (let i = 0; i + 2 < packed.length; i += 3) {
      const pid = packed[i];
      if (pid === undefined) continue;
      let set = polityCells.get(pid);
      if (!set) {
        set = new Set<number>();
        polityCells.set(pid, set);
      }
      set.add(cellId);
    }
  }

  const cityByCell = new Map<number, HistoricalCity[]>();
  for (const city of cities) pushCellBucket(cityByCell, city.coords, city);

  const langByCell = new Map<number, LanguagePoint[]>();
  for (const lang of languages) pushCellBucket(langByCell, lang.coords, lang);

  const archives = flattenArchives(archivesIndex);
  const archiveByCell = new Map<number, CatalogArchiveItem[]>();
  for (const arch of archives) pushCellBucket(archiveByCell, arch.coords, arch);

  const dossierSummaries: DossierSummary[] = dossiers.map((d) => ({
    slug: d.slug,
    kind: d.kind,
    title: d.title,
    subtitle: d.subtitle,
    eraLabel: d.eraLabel,
    focalYear: d.focalYear,
    yearSpan: d.yearSpan,
    region: d.region,
    coords: d.coords,
    zoom: d.zoom,
    lenses: ["peoples"],
    counts: {
      connections: d.connections.length,
      dynastyNodes: d.dynastyTree.length,
      voices: d.voices.length,
      entities: d.entities.length,
    },
  }));

  return {
    polityCells,
    cityByCell,
    langByCell,
    archiveByCell,
    cities,
    languages,
    archives,
    dossiers: dossierSummaries,
  };
}

function gatherCellCityMatches(
  seed: SlottedPolitySeed,
  catalog: SpatialCatalog,
  anchor: Coords,
): Map<string, HistoricalCity> {
  const matched = new Map<string, HistoricalCity>();
  for (const cid of catalog.polityCells.get(seed.id) ?? []) {
    for (const c of catalog.cityByCell.get(cid) ?? []) matched.set(`${c.name}|${c.country}`, c);
  }
  for (const c of catalog.cities) {
    if (
      haversineKm(anchor, c.coords) <= 120 ||
      (matched.size < 2 && haversineKm(seed.coords, c.coords) <= 120)
    ) {
      matched.set(`${c.name}|${c.country}`, c);
    }
  }
  return matched;
}

function toGroundNearbyCity(
  seed: SlottedPolitySeed,
  city: HistoricalCity,
  anchor: Coords,
): GroundNearbyCity | undefined {
  const peak = [...city.samples].sort((a, b) => b[1] - a[1])[0] ?? city.samples[0];
  if (!peak) return undefined;
  const popAtYear = interpolateCityPopulation(city, seed.peakYear);
  return {
    name: city.name,
    country: city.country,
    coords: city.coords,
    distanceKm: haversineKm(anchor, city.coords),
    ...(popAtYear !== null ? { populationAtYear: popAtYear } : {}),
    peakYear: peak[0],
    peakPopulation: peak[1],
    samples: [...city.samples],
  };
}

function deduplicateNearbyCities(items: readonly GroundNearbyCity[]): GroundNearbyCity[] {
  const byPopDesc = [...items].sort(
    (a, b) =>
      b.samples.length - a.samples.length ||
      b.peakPopulation - a.peakPopulation ||
      a.distanceKm - b.distanceKm,
  );
  const kept: GroundNearbyCity[] = [];
  for (const item of byPopDesc) {
    if (kept.some((k) => haversineKm(k.coords, item.coords) <= 15)) continue;
    kept.push(item);
  }
  return kept;
}

function cityActiveNearSpan(city: GroundNearbyCity, seed: SlottedPolitySeed): boolean {
  return city.samples.some(([y]) => y >= seed.from - 150 && y <= seed.to + 150);
}

function collectPolityCities(
  seed: SlottedPolitySeed,
  catalog: SpatialCatalog,
  anchorCoords?: Coords,
): GroundNearbyCity[] {
  const anchor = anchorCoords ?? seed.coords;
  const matched = gatherCellCityMatches(seed, catalog, anchor);
  const all: GroundNearbyCity[] = [];
  for (const c of matched.values()) {
    const item = toGroundNearbyCity(seed, c, anchor);
    if (item) all.push(item);
  }
  const deduped = deduplicateNearbyCities(all);
  const eraValid = deduped.filter((c) => cityActiveNearSpan(c, seed));
  const chronological = eraValid.length >= 2 ? eraValid : deduped;
  const regional = chronological.filter((c) => c.distanceKm <= 3200);
  const list = regional.length >= 3 ? regional : chronological;
  list.sort(
    (a, b) =>
      Number(b.populationAtYear !== undefined) - Number(a.populationAtYear !== undefined) ||
      (b.populationAtYear ?? 0) - (a.populationAtYear ?? 0) ||
      a.distanceKm - b.distanceKm,
  );
  return list.slice(0, 8);
}

function gatherLanguageMatches(
  seed: SlottedPolitySeed,
  catalog: SpatialCatalog,
  anchor: Coords,
): Map<string, LanguagePoint> {
  const farCapital = haversineKm(seed.coords, anchor) > 2500;
  const matched = new Map<string, LanguagePoint>();
  for (const cid of catalog.polityCells.get(seed.id) ?? []) {
    for (const l of catalog.langByCell.get(cid) ?? []) matched.set(l.id, l);
  }
  if (matched.size === 0 || farCapital) {
    const radiusKm = farCapital ? 300 : 120;
    for (const l of catalog.languages) {
      if (haversineKm(anchor, l.coords) <= radiusKm) matched.set(l.id, l);
    }
  }
  return matched;
}

function collectPolityLanguages(
  seed: SlottedPolitySeed,
  catalog: SpatialCatalog,
  anchorCoords?: Coords,
): PolityBrief["languages"] {
  const anchor = anchorCoords ?? seed.coords;
  const matched = gatherLanguageMatches(seed, catalog, anchor);
  const out = [...matched.values()].map((l) => {
    const activeInSpan =
      (l.activeFrom === undefined || l.activeFrom <= seed.to) &&
      (l.activeTo === undefined || l.activeTo >= seed.from);
    return {
      id: l.id,
      name: l.name,
      family: l.family,
      macroarea: l.macroarea,
      coords: l.coords,
      distanceKm: haversineKm(anchor, l.coords),
      isFamilyHomeland: Boolean(l.isFamilyHomeland),
      activeAtYear: activeInSpan,
    };
  });
  out.sort(
    (a, b) =>
      Number(b.activeAtYear) - Number(a.activeAtYear) ||
      Number(b.isFamilyHomeland) - Number(a.isFamilyHomeland) ||
      a.distanceKm - b.distanceKm,
  );
  return out.slice(0, 10);
}

function pushMatchingArchives(
  seed: SlottedPolitySeed,
  candidates: readonly CatalogArchiveItem[],
  origin: Coords,
  maxDistKm: number,
  matched: Map<string, { item: CatalogArchiveItem; dist: number }>,
): void {
  for (const a of candidates) {
    if (a.year < seed.from || a.year > seed.to) continue;
    const dist = haversineKm(origin, a.coords);
    if (dist <= maxDistKm) matched.set(`${a.kind}:${a.id}`, { item: a, dist });
  }
}

function collectPolityArchives(
  seed: SlottedPolitySeed,
  catalog: SpatialCatalog,
  anchorCoords?: Coords,
): GroundNearbyArchive[] {
  const origin = anchorCoords ?? seed.coords;
  const matched = new Map<string, { item: CatalogArchiveItem; dist: number }>();
  for (const cid of catalog.polityCells.get(seed.id) ?? []) {
    pushMatchingArchives(seed, catalog.archiveByCell.get(cid) ?? [], origin, Infinity, matched);
  }
  if (matched.size < 4) pushMatchingArchives(seed, catalog.archives, origin, 350, matched);
  return [...matched.values()]
    .sort((a, b) => a.dist - b.dist || a.item.year - b.item.year)
    .slice(0, 6)
    .map(({ item, dist }) => ({
      kind: item.kind,
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      year: item.year,
      coords: item.coords,
      distanceKm: dist,
      ...(item.dossierSlug ? { dossierSlug: item.dossierSlug } : {}),
      ...(item.entitySlug ? { entitySlug: item.entitySlug } : {}),
    }));
}

function collectPolityDossiers(
  seed: SlottedPolitySeed,
  directSlug: string | undefined,
  catalog: SpatialCatalog,
  anchorCoords?: Coords,
): PolityBrief["relatedDossiers"] {
  const origin = anchorCoords ?? seed.coords;
  const cellIds = catalog.polityCells.get(seed.id);
  const scored: Array<{ d: DossierSummary; dist: number; direct: boolean }> = [];
  for (const d of catalog.dossiers) {
    const direct = d.slug === directSlug;
    const inCells = cellIds?.has(coordsToCell(d.coords).cellId) ?? false;
    const dist = haversineKm(origin, d.coords);
    const pad = direct ? 60 : 30;
    const focalInSpan = d.focalYear >= seed.from - pad && d.focalYear <= seed.to + pad;
    if (!focalInSpan || (!direct && !inCells && dist > 800)) continue;
    scored.push({ d, dist, direct });
  }
  scored.sort((a, b) => Number(b.direct) - Number(a.direct) || a.dist - b.dist);
  return scored.slice(0, 4).map(({ d, dist }) => ({
    slug: d.slug,
    title: d.title,
    subtitle: d.subtitle,
    eraLabel: d.eraLabel,
    focalYear: d.focalYear,
    region: d.region,
    coords: d.coords,
    distanceKm: dist,
  }));
}

async function readWikidataCached(
  vault: Vault | null,
  qid: Qid,
  cache: Map<Qid, WikidataSummary | null>,
): Promise<WikidataSummary | undefined> {
  if (!vault) return undefined;
  const cached = cache.get(qid);
  if (cached !== undefined) return cached ?? undefined;
  const hit = await vault.get("wikidata", qid);
  if (hit.status !== "hit") {
    cache.set(qid, null);
    return undefined;
  }
  const summary = summarizeWikidataEntity(parseWikidataEntity(hit.bytes));
  cache.set(qid, summary);
  return summary;
}

const TOPIC_FACT_RE = /^(?:religion|economy|history|culture|politics|demographics)\s+in\b/i;
const EVENT_LINK_RE =
  /^(?:occupation|siege|battle|treaty|partition|fall|dissolution|capture|annexation|invasion|rebellion)\s+of\b/i;

function wikidataEntityFitsSpan(wd: WikidataSummary | undefined, seed: SlottedPolitySeed): boolean {
  if (!wd) return false;
  const start = wd.birthOrStart?.year;
  const end = wd.deathOrEnd?.year;
  if (start !== undefined && start > seed.to + 150) return false;
  if (end !== undefined && end < seed.from - 150) return false;
  return true;
}

async function resolveQidLabels(
  vault: Vault | null,
  qids: readonly Qid[] | undefined,
  cache: Map<Qid, WikidataSummary | null>,
  limit: number,
): Promise<string[]> {
  if (!qids || qids.length === 0) return [];
  const names: string[] = [];
  for (const qid of qids.slice(0, limit)) {
    const wd = await readWikidataCached(vault, qid, cache);
    if (wd?.label && !TOPIC_FACT_RE.test(wd.label.trim())) names.push(wd.label.trim());
  }
  return names;
}

/** Resolve pinned English Wikipedia bundle preferring Cliopatria's own `wikipediaTitle` first. */
export async function resolvePolityWikiBundle(
  vault: Vault | null,
  seed: Pick<CliopatriaPolitySeed, "wikipediaTitle">,
  wd: WikidataSummary | undefined,
): Promise<{ article?: ParsedWikipediaArticle; title?: string; url?: string }> {
  const candidates = [seed.wikipediaTitle, wd?.sitelinks.enwiki].filter((t): t is string =>
    Boolean(t && t.trim().length > 0),
  );
  const title = candidates[0];
  if (!vault) return title ? { title, url: enWikiArticleUrl(title) } : {};

  for (const cand of candidates) {
    const hit = await vault.get("wikipedia", `en:${cand}`);
    if (hit.status === "hit") {
      const article = parseWikipediaBundle(hit.bytes, "en");
      return { article, title: article.title || cand, url: article.url };
    }
  }
  return title ? { title, url: enWikiArticleUrl(title) } : {};
}

function pickNativeLabel(
  wd: WikidataSummary | undefined,
  polityName: string,
  entityNative?: string,
): string | undefined {
  if (wd) {
    for (const lang of NATIVE_LANG_ORDER) {
      const val = wd.nativeLabels[lang]?.trim();
      if (val && val !== polityName) return val;
    }
  }
  const trimmed = entityNative?.trim();
  return trimmed && trimmed !== polityName ? trimmed : undefined;
}

function canonicalTokenKey(text: string): string {
  return normalizePolityName(text).split(" ").filter(Boolean).sort().join(" ");
}

function linkFitsDirection(
  candidate: SlottedPolitySeed,
  seed: SlottedPolitySeed,
  direction: "pred" | "succ",
): boolean {
  return direction === "succ" ? candidate.to >= seed.to - 120 : candidate.from <= seed.from + 120;
}

async function resolveSinglePolityLink(
  qid: Qid,
  seed: SlottedPolitySeed,
  direction: "pred" | "succ",
  vault: Vault | null,
  lookup: LinkLookup,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<{ key: string; tokenKey: string; ref: PolityLinkRef } | undefined> {
  const wd = await readWikidataCached(vault, qid, wdCache);
  const label = wd?.label?.trim();
  if (label && EVENT_LINK_RE.test(label)) return undefined;
  const norm = label ? normalizePolityName(label) : "";
  const byName = norm ? lookup.polityByNorm.get(norm) : undefined;
  const closestByQid = (lookup.politiesByQid.get(qid) ?? [])
    .filter((p) => p.id !== seed.id && linkFitsDirection(p, seed, direction))
    .sort((a, b) => Math.abs(a.peakYear - seed.peakYear) - Math.abs(b.peakYear - seed.peakYear))[0];
  const rawMatch = byName && byName.id !== seed.id ? byName : closestByQid;
  const matched = rawMatch && linkFitsDirection(rawMatch, seed, direction) ? rawMatch : undefined;
  const name = matched?.name ?? label;
  if (!name || EVENT_LINK_RE.test(name)) return undefined;
  const key = matched ? `s:${matched.slug}` : `q:${qid}`;
  return {
    key,
    tokenKey: canonicalTokenKey(name),
    ref: {
      name,
      ...(matched
        ? { slug: matched.slug, yearSpan: [matched.from, matched.to] as [Year, Year] }
        : {}),
      qid,
    },
  };
}

async function resolvePolityLinks(
  qids: readonly Qid[] | undefined,
  seed: SlottedPolitySeed,
  direction: "pred" | "succ",
  vault: Vault | null,
  lookup: LinkLookup,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<PolityLinkRef[]> {
  if (!qids || qids.length === 0) return [];
  const seen = new Set<string>();
  const out: PolityLinkRef[] = [];
  for (const qid of qids.slice(0, 5)) {
    const resolved = await resolveSinglePolityLink(qid, seed, direction, vault, lookup, wdCache);
    if (!resolved || seen.has(resolved.key) || seen.has(resolved.tokenKey)) continue;
    seen.add(resolved.key);
    seen.add(resolved.tokenKey);
    out.push(resolved.ref);
    if (out.length >= 4) break;
  }
  return out;
}

async function buildPolityFacts(
  seed: SlottedPolitySeed,
  wd: WikidataSummary | undefined,
  vault: Vault | null,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<{ label: string; value: string }[]> {
  const facts: { label: string; value: string }[] = [
    { label: "Lifespan", value: formatYearSpan(seed.from, seed.to) },
    {
      label: "Peak territory",
      value: `${Math.max(1, Math.round(seed.maxAreaKm2)).toLocaleString("en-US")} km²`,
    },
  ];
  const propRows: ReadonlyArray<[string, readonly Qid[] | undefined, number]> = [
    ["Capital", wd?.capitalQids, 3],
    ["Languages", wd?.languageQids, 3],
    ["Government", wd?.govFormQids, 2],
    ["Religion", wd?.religionQids, 2],
    ["Currency", wd?.currencyQids, 2],
  ];
  for (const [label, qids, limit] of propRows) {
    const names = await resolveQidLabels(vault, qids, wdCache, limit);
    if (names.length > 0) facts.push({ label, value: names.join(", ") });
  }
  if (seed.seshatId) facts.push({ label: "Seshat ID", value: seed.seshatId });
  return facts;
}

function formatRulerDates(wd: WikidataSummary | undefined): string | undefined {
  const start = wd?.birthOrStart?.year;
  const end = wd?.deathOrEnd?.year;
  if (start && end && start <= end) return formatYearSpan(start, end);
  return start ? `b. ${formatYear(start)}` : undefined;
}

function rulerFitsPolitySpan(rWd: WikidataSummary | undefined, seed: SlottedPolitySeed): boolean {
  const start = rWd?.birthOrStart?.year;
  const end = rWd?.deathOrEnd?.year;
  if (start !== undefined && start > seed.to + 90) return false;
  if (end !== undefined && end < seed.from - 90) return false;
  return true;
}

function ensureRulerEraLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || /\b(?:BCE|CE)\b/i.test(trimmed)) return trimmed;
  return /\d{3,4}$/.test(trimmed) ? `${trimmed} CE` : trimmed;
}

function registerRulerKeys(norm: string, qid: Qid | undefined, seen: Set<string>): boolean {
  const stem = norm.slice(0, 8);
  if ((qid && seen.has(qid)) || seen.has(norm) || (stem.length >= 6 && seen.has(`p:${stem}`))) {
    return false;
  }
  if (qid) seen.add(qid);
  seen.add(norm);
  if (stem.length >= 6) seen.add(`p:${stem}`);
  return true;
}

async function resolveWikidataRuler(
  rqid: Qid,
  fallbackRole: string,
  seed: SlottedPolitySeed,
  vault: Vault | null,
  lookup: LinkLookup,
  wdCache: Map<Qid, WikidataSummary | null>,
  seen: Set<string>,
): Promise<PolityRulerRef | undefined> {
  const rWd = await readWikidataCached(vault, rqid, wdCache);
  const name = rWd?.label?.trim();
  if (!name || !rulerFitsPolitySpan(rWd, seed)) return undefined;
  const norm = normalizePolityName(name);
  if (!registerRulerKeys(norm, rqid, seen)) return undefined;
  const dateLabel = formatRulerDates(rWd);
  const linked = lookup.entityByQid.get(rqid) ?? (norm ? lookup.entityByName.get(norm) : undefined);
  const role = rWd?.description ? rWd.description.slice(0, 64) : fallbackRole;
  return {
    name,
    role,
    ...(dateLabel ? { dateLabel } : {}),
    qid: rqid,
    ...(linked ? { entitySlug: linked.slug } : {}),
  };
}

function polityStem(name: string): string | undefined {
  const stopWords = new Set([
    "empire",
    "kingdom",
    "dynasty",
    "sultanate",
    "republic",
    "state",
    "caliphate",
    "khanate",
    "principality",
    "duchy",
    "emirate",
  ]);
  return normalizePolityName(name)
    .split(" ")
    .find((w) => w.length >= 4 && !stopWords.has(w));
}

function dossierFocusesOnPolity(seed: SlottedPolitySeed, dossier: Dossier | undefined): boolean {
  if (!dossier) return false;
  if (dossier.yearSpan[0] > seed.to + 60 || dossier.yearSpan[1] < seed.from - 60) return false;
  const stem = polityStem(seed.name);
  const titleText = normalizePolityName(`${dossier.title} ${dossier.subtitle}`);
  return Boolean(
    (seed.qid && POLITY_DOSSIER_QIDS.get(seed.qid) === dossier.slug) ||
      dossier.entities[0]?.qid === seed.qid ||
      (stem && titleText.includes(stem)),
  );
}

function collectDossierRulers(
  seed: SlottedPolitySeed,
  dossier: Dossier | undefined,
  seen: Set<string>,
): PolityRulerRef[] {
  if (!dossierFocusesOnPolity(seed, dossier) || !dossier) return [];
  const stem = polityStem(seed.name);
  const primaryTitleMatch = stem ? normalizePolityName(dossier.title).startsWith(stem) : false;
  const filterByStem = !primaryTitleMatch && dossier.entities[0]?.qid !== seed.qid && Boolean(stem);
  const rulers: PolityRulerRef[] = [];
  for (const node of dossier.dynastyTree) {
    if (filterByStem && stem && !normalizePolityName(`${node.name} ${node.role}`).includes(stem)) {
      continue;
    }
    if (!registerRulerKeys(normalizePolityName(node.name), node.qid, seen)) continue;
    rulers.push({
      name: node.name,
      role: node.role,
      dateLabel: ensureRulerEraLabel(node.reignLabel),
      ...(node.qid ? { qid: node.qid } : {}),
      ...(node.entitySlug ? { entitySlug: node.entitySlug } : {}),
    });
  }
  return rulers;
}

async function buildPolityRulers(
  seed: SlottedPolitySeed,
  wd: WikidataSummary | undefined,
  dossier: Dossier | undefined,
  vault: Vault | null,
  lookup: LinkLookup,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<PolityRulerRef[]> {
  const seen = new Set<string>();
  const rulers = collectDossierRulers(seed, dossier, seen);
  const rulerQids: Array<[Qid, string]> = [
    ...(wd?.headOfStateQids ?? []).map((q): [Qid, string] => [q, "Ruler"]),
    ...(wd?.headOfGovQids ?? []).map((q): [Qid, string] => [q, "Head of government"]),
  ];
  for (const [rqid, fallbackRole] of rulerQids) {
    if (rulers.length >= 12) break;
    const ref = await resolveWikidataRuler(rqid, fallbackRole, seed, vault, lookup, wdCache, seen);
    if (ref) rulers.push(ref);
  }
  return rulers.slice(0, 12);
}

function buildPolitySources(
  seed: SlottedPolitySeed,
  wpTitle: string | undefined,
  wpUrl: string | undefined,
  hasCities: boolean,
  hasLanguages: boolean,
): { sources: SourceCitation[]; wpCit?: SourceCitation } {
  const sources: SourceCitation[] = [COMMON_SOURCES.cliopatria, COMMON_SOURCES.wdSpine];
  let wpCit: SourceCitation | undefined;
  if (wpTitle && wpUrl) {
    wpCit = {
      id: `wp-${seed.slug}`,
      source: "wikipedia",
      title: `Wikipedia — ${wpTitle}`,
      url: wpUrl,
      license: "CC-BY-SA-4.0",
      pdBasis: "cc-by-sa",
    };
    sources.push(wpCit);
  }
  if (hasCities) sources.push(COMMON_SOURCES.chandler);
  if (hasLanguages) sources.push(COMMON_SOURCES.glottolog);
  return wpCit ? { sources, wpCit } : { sources };
}

function validMilestoneYear(raw: number): Year | undefined {
  if (!Number.isInteger(raw) || raw === 0 || raw < HISTORY_START || raw > HISTORY_END) {
    return undefined;
  }
  return raw as Year;
}

function buildFallbackOverviewText(
  ctx: PolityEvidenceInput,
  regionName: string,
  span: string,
  capitalFact: string | undefined,
): string[] {
  const { seed, wd, cities } = ctx;
  const desc = wd?.description?.trim();
  const leadLine = desc
    ? `${seed.name} (${span}) was a ${desc.charAt(0).toLowerCase()}${desc.slice(1)} in ${regionName}.`
    : `${seed.name} held territory in ${regionName} between ${span}.`;
  const detailBits: string[] = [];
  if (capitalFact) detailBits.push(`Its seat of government lay at ${capitalFact}.`);
  if (cities.length > 0) {
    const names = cities
      .slice(0, 3)
      .map((c) => c.name)
      .join(", ");
    detailBits.push(`Major urban centers within its span included ${names}.`);
  }
  const secondPara =
    detailBits.join(" ") ||
    `At its mapped extent around ${formatYear(seed.peakYear)}, the state covered roughly ${Math.round(seed.maxAreaKm2).toLocaleString("en-US")} square kilometers.`;
  return [leadLine, secondPara];
}

function buildDeterministicMilestones(
  ctx: PolityEvidenceInput,
  citeIds: string[],
  regionName: string,
  capitalFact: string | undefined,
): PolityMilestone[] {
  const { seed } = ctx;
  const startYear = validMilestoneYear(seed.from);
  const peakYear = validMilestoneYear(seed.peakYear);
  const turningPoints: PolityMilestone[] = [
    {
      ...(startYear ? { year: startYear } : {}),
      dateLabel: formatYear(seed.from),
      title: `Emergence of ${seed.name}`,
      detail: `Earliest mapped territorial presence in ${regionName}${capitalFact ? `, centered on ${capitalFact}` : ""}.`,
      citations: citeIds,
    },
    {
      ...(peakYear ? { year: peakYear } : {}),
      dateLabel: formatYear(seed.peakYear),
      title: "Peak mapped extent",
      detail: `Reached its widest Cliopatria territorial footprint of ${Math.max(1, Math.round(seed.maxAreaKm2)).toLocaleString("en-US")} km².`,
      citations: ["cliopatria"],
    },
  ];
  if (seed.to < 2024 && seed.to > seed.from) {
    const endYear = validMilestoneYear(seed.to);
    const nextName = ctx.successors[0]?.name;
    turningPoints.push({
      ...(endYear ? { year: endYear } : {}),
      dateLabel: formatYear(seed.to),
      title: nextName ? `Transition toward ${nextName}` : "End of mapped rule",
      detail: nextName
        ? `Territorial authority passed into successor configurations including ${nextName}.`
        : `Final year of consolidated territorial rule recorded for ${seed.name}.`,
      citations: citeIds,
    });
  }
  return turningPoints;
}

function formatConnectedWorldSentence(
  pred: string | undefined,
  succ: string | undefined,
  regionName: string,
): string | undefined {
  if (!pred && !succ) return undefined;
  const fromPart = pred ? `from ${pred}` : "";
  const joiner = pred && succ ? " and " : "";
  const intoPart = succ ? `into ${succ}` : "";
  return `Linked chronologically ${fromPart}${joiner}${intoPart} across ${regionName}.`;
}

function buildDeterministicNarrative(ctx: PolityEvidenceInput): {
  headline: string;
  overview: string[];
  turningPoints: PolityMilestone[];
  connectedWorld?: string;
} {
  const { seed, wp, facts, wpCit } = ctx;
  const citeIds = wpCit ? [wpCit.id, "cliopatria"] : ["cliopatria", "wdSpine"];
  const span = formatYearSpan(seed.from, seed.to);
  const regionName = REGION_LABELS[seed.region];
  const capitalFact = facts.find((f) => f.label === "Capital")?.value;

  const wikiLeads =
    wp?.leadParagraphs
      .slice(0, 2)
      .map((p) => trimCleanSentences(p.text, 520))
      .filter((t) => t.length >= 25) ?? [];

  const overview =
    wikiLeads.length > 0
      ? wikiLeads
      : buildFallbackOverviewText(ctx, regionName, span, capitalFact);
  const leadSummary = wikiLeads.length > 0 ? wp?.leadSummary : "";
  const rawHeadline = trimCleanSentences(leadSummary || overview[0] || "", 155);
  const headline =
    rawHeadline.length >= 10 ? rawHeadline : `${seed.name} in ${regionName} (${span}).`;
  const turningPoints = buildDeterministicMilestones(ctx, citeIds, regionName, capitalFact);
  const connectedWorld = formatConnectedWorldSentence(
    ctx.predecessors[0]?.name,
    ctx.successors[0]?.name,
    regionName,
  );

  return {
    headline,
    overview,
    turningPoints,
    ...(connectedWorld ? { connectedWorld } : {}),
  };
}

function resolveMatchingDossier(
  seed: SlottedPolitySeed,
  entity: EntitySummary | undefined,
  lookup: LinkLookup,
): Dossier | undefined {
  const norm = normalizePolityName(seed.name);
  const candidates: Dossier[] = [];
  const manual = seed.qid ? POLITY_DOSSIER_QIDS.get(seed.qid) : undefined;
  if (manual) {
    const d = lookup.dossierBySlug.get(manual);
    if (d) candidates.push(d);
  }
  if (entity?.primaryDossierSlug) {
    const d = lookup.dossierBySlug.get(entity.primaryDossierSlug);
    if (d) candidates.push(d);
  }
  if (seed.qid) candidates.push(...(lookup.dossiersByQid.get(seed.qid) ?? []));
  candidates.push(...(lookup.dossiersByName.get(norm) ?? []));

  return candidates.find((d) => d.yearSpan[0] <= seed.to + 80 && d.yearSpan[1] >= seed.from - 80);
}

async function resolveAnchorAndRegion(
  seed: SlottedPolitySeed,
  wd: WikidataSummary | undefined,
  vault: Vault | null,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<{ resolvedSeed: SlottedPolitySeed; anchorCoords: Coords }> {
  const capQid = wd?.capitalQids?.[0];
  const capWd = capQid ? await readWikidataCached(vault, capQid, wdCache) : undefined;
  const capCoords = capWd?.coords;
  const useCapRegion = capCoords !== undefined && haversineKm(seed.coords, capCoords) > 2500;
  const resolvedSeed: SlottedPolitySeed = useCapRegion
    ? { ...seed, region: classifyRegionFromCoords(capCoords) }
    : seed;
  return { resolvedSeed, anchorCoords: capCoords ?? seed.coords };
}

/** Assemble full deterministic evidence context for a single Cliopatria polity seed. */
export async function buildPolityEvidenceContext(
  seed: SlottedPolitySeed,
  vault: Vault | null,
  lookup: LinkLookup,
  catalog: SpatialCatalog,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<{
  ctx: PolityEvidenceInput;
  wd?: WikidataSummary | undefined;
  entity?: EntitySummary | undefined;
  dossier?: Dossier | undefined;
  dossierSlug?: string | undefined;
}> {
  const norm = normalizePolityName(seed.name);
  const entity =
    (seed.qid ? lookup.entityByQid.get(seed.qid) : undefined) ?? lookup.entityByName.get(norm);
  const dossier = resolveMatchingDossier(seed, entity, lookup);
  const dossierSlug = dossier?.slug;

  const rawWd = seed.qid ? await readWikidataCached(vault, seed.qid, wdCache) : undefined;
  const wd = wikidataEntityFitsSpan(rawWd, seed) ? rawWd : undefined;
  const { resolvedSeed, anchorCoords } = await resolveAnchorAndRegion(seed, wd, vault, wdCache);
  const wiki = await resolvePolityWikiBundle(vault, resolvedSeed, wd);
  const cities = collectPolityCities(resolvedSeed, catalog, anchorCoords);
  const languages = collectPolityLanguages(resolvedSeed, catalog, anchorCoords);
  const archives = collectPolityArchives(resolvedSeed, catalog, anchorCoords);
  const relatedDossiers = collectPolityDossiers(resolvedSeed, dossierSlug, catalog, anchorCoords);

  const facts = await buildPolityFacts(resolvedSeed, wd, vault, wdCache);
  const predQids = wd?.replacesQids?.length ? wd.replacesQids : wd?.followsQids;
  const succQids = wd?.replacedByQids?.length ? wd.replacedByQids : wd?.followedByQids;
  const predecessors = await resolvePolityLinks(
    predQids,
    resolvedSeed,
    "pred",
    vault,
    lookup,
    wdCache,
  );
  const successors = await resolvePolityLinks(
    succQids,
    resolvedSeed,
    "succ",
    vault,
    lookup,
    wdCache,
  );
  const rulers = await buildPolityRulers(resolvedSeed, wd, dossier, vault, lookup, wdCache);
  const { sources, wpCit } = buildPolitySources(
    resolvedSeed,
    wiki.title,
    wiki.url,
    cities.length > 0,
    languages.length > 0,
  );

  const ctx: PolityEvidenceInput = {
    seed: resolvedSeed,
    ...(wd ? { wd } : {}),
    ...(wiki.article ? { wp: wiki.article } : {}),
    ...(wiki.title ? { wpTitle: wiki.title } : {}),
    ...(wiki.url ? { wpUrl: wiki.url } : {}),
    ...(wpCit ? { wpCit } : {}),
    facts,
    predecessors,
    successors,
    rulers,
    cities,
    languages,
    archives,
    relatedDossiers,
    sources,
    allowedSourceIds: new Set(sources.map((s) => s.id)),
  };

  return { ctx, wd, entity, dossier, dossierSlug };
}

function resolvePolityOverlay(
  ctx: PolityEvidenceInput,
  overlay: PolityBriefOverlay | undefined,
  dossierSlug: string | undefined,
): {
  depth: PolityBrief["depth"];
  headline: string;
  overview: string[];
  closerLook?: string;
  turningPoints: PolityMilestone[];
  connectedWorld?: string;
  synthesisMeta?: PolityBrief["synthesisMeta"];
} {
  if (overlay && overlay.slug === ctx.seed.slug) {
    const verdict = verifyPolityBriefOverlay(overlay, ctx.allowedSourceIds);
    if (verdict.ok) {
      const uniqueCits = new Set([
        ...overlay.citations,
        ...overlay.turningPoints.flatMap((t) => t.citations),
      ]);
      return {
        depth: dossierSlug ? "dossier" : "synthesized",
        headline: overlay.headline,
        overview: [...overlay.overview],
        ...(overlay.closerLook ? { closerLook: overlay.closerLook } : {}),
        turningPoints: overlay.turningPoints.map((t) => ({ ...t, citations: [...t.citations] })),
        connectedWorld: overlay.connectedWorld,
        synthesisMeta: {
          model: overlay.model,
          synthesizedAt: overlay.synthesizedAt,
          evidenceSha256: overlay.evidenceSha256,
          promptVersion: overlay.promptVersion,
          sourceCount: Math.max(1, uniqueCits.size),
        },
      };
    }
    console.warn(
      `Skipping invalid polity synthesis overlay for "${ctx.seed.slug}": ${verdict.errors.join("; ")}`,
    );
  }
  return {
    depth: dossierSlug ? "dossier" : "palimpsest-spine",
    ...buildDeterministicNarrative(ctx),
  };
}

async function resolvePolityMedia(
  seed: SlottedPolitySeed,
  wd: WikidataSummary | undefined,
  dossier: Dossier | undefined,
  mediaFn: ReturnType<typeof makeMediaHelper>,
): Promise<MediaAsset | undefined> {
  if (wd?.imageFileTitle) {
    const asset = await mediaFn(wd.imageFileTitle, seed.name);
    if (asset) return asset;
  }
  const norm = normalizePolityName(seed.name);
  return dossier?.entities.find(
    (e) => e.media && ((seed.qid && e.qid === seed.qid) || normalizePolityName(e.name) === norm),
  )?.media;
}

/** Shared setup helper returning slotted polity seeds, lookup indices, and spatial catalog. */
export function preparePolityCompilationEnv(input: {
  rawPolities: readonly CliopatriaPolitySeed[];
  cells: ReadonlyMap<number, number[]>;
  dossiers: readonly Dossier[];
  entitySummaries: readonly EntitySummary[];
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  archivesIndex: ArchivesIndex | null;
}) {
  const slotted = assignPolitySlugs(input.rawPolities);
  const lookup = createLinkLookup(slotted, input.dossiers, input.entitySummaries);
  const catalog = buildSpatialCatalog(
    input.cells,
    input.cities,
    input.languages,
    input.archivesIndex,
    input.dossiers,
  );
  return { slotted, lookup, catalog };
}

function buildBriefIndexEntry(
  seed: SlottedPolitySeed,
  headline: string,
  nativeLabel: string | undefined,
  dossierSlug: string | undefined,
  entity: EntitySummary | undefined,
  hasAlmanac: boolean,
): PolityIndexEntry {
  const summary = trimCleanSentences(headline, 180);
  return PolityIndexEntrySchema.parse({
    id: seed.id,
    slug: seed.slug,
    name: seed.name,
    from: seed.from,
    to: seed.to,
    peakYear: seed.peakYear,
    coords: seed.coords,
    maxAreaKm2: seed.maxAreaKm2,
    region: seed.region,
    ...(hasAlmanac ? { hasAlmanac: true } : {}),
    ...(seed.qid ? { qid: seed.qid } : {}),
    ...(nativeLabel ? { nativeLabel } : {}),
    ...(summary ? { summary } : {}),
    ...(dossierSlug ? { dossierSlug } : {}),
    ...(entity ? { entitySlug: entity.slug } : {}),
  });
}

function stripUndefinedProps(record: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined));
}

async function resolveCompiledDeepLenses(
  vault: Vault | null,
  slug: string,
  allowedSourceIds: ReadonlySet<string>,
): Promise<{ items: PolityDeepLensItem[]; meta: ModelAttribution } | undefined> {
  if (!vault) return undefined;
  const pass = await vault.getEnrichmentPass("polity", slug, "lens.deep");
  const rawLenses = pass?.payload?.lenses;
  if (!pass || !Array.isArray(rawLenses) || rawLenses.length === 0) return undefined;
  const valid: PolityDeepLensItem[] = [];
  for (const item of rawLenses) {
    const parsed = PolityDeepLensItemSchema.safeParse(item);
    if (!parsed.success) continue;
    if (parsed.data.citations.some((c) => !allowedSourceIds.has(c))) continue;
    valid.push(parsed.data);
    if (valid.length >= 4) break;
  }
  if (valid.length === 0) return undefined;
  return {
    items: valid,
    meta: {
      model: pass.model,
      promptVersion: pass.promptVersion,
      synthesizedAt: pass.synthesizedAt,
    },
  };
}

async function resolveCompiledGraphLinks(
  vault: Vault | null,
  slug: string,
  allowedSourceIds: ReadonlySet<string>,
  polityBySlug: ReadonlyMap<string, SlottedPolitySeed>,
): Promise<{ items: PolityGraphLink[]; meta: ModelAttribution } | undefined> {
  if (!vault) return undefined;
  const pass = await vault.getEnrichmentPass("polity", slug, "links.graph");
  const rawLinks = pass?.payload?.links;
  if (!pass || !Array.isArray(rawLinks) || rawLinks.length === 0) return undefined;
  const seen = new Set<string>();
  const valid: PolityGraphLink[] = [];
  for (const item of rawLinks) {
    const parsed = PolityGraphLinkSchema.safeParse(item);
    if (!parsed.success) continue;
    const target = polityBySlug.get(parsed.data.targetSlug);
    if (!target || target.slug === slug || seen.has(target.slug)) continue;
    if (parsed.data.citations.some((c) => !allowedSourceIds.has(c))) continue;
    seen.add(target.slug);
    valid.push({ ...parsed.data, targetName: target.name });
    if (valid.length >= 6) break;
  }
  if (valid.length === 0) return undefined;
  return {
    items: valid,
    meta: {
      model: pass.model,
      promptVersion: pass.promptVersion,
      synthesizedAt: pass.synthesizedAt,
    },
  };
}

function almanacHasValidCitations(
  almanac: PolityAlmanac,
  allowedSourceIds: ReadonlySet<string>,
): boolean {
  const groups = [
    almanac.rulerProfiles,
    almanac.warsAndShocks,
    almanac.achievements,
    almanac.disachievements,
    almanac.culturalCuts,
    almanac.strangeTruths,
  ];
  return groups.every((list) =>
    list.every((item) => item.citations.every((c) => allowedSourceIds.has(c))),
  );
}

function linkAlmanacRabbitHoles<
  T extends { rabbitHoles?: PolityAlmanac["rulerProfiles"][number]["rabbitHoles"] },
>(items: readonly T[], lookup: LinkLookup): T[] {
  return items.map((item) => {
    if (!item.rabbitHoles || item.rabbitHoles.length === 0) return item;
    const rabbitHoles = item.rabbitHoles.map((rh) => {
      if (rh.entitySlug) return rh;
      const hit = lookup.entityByName.get(normalizePolityName(rh.label));
      return hit ? { ...rh, entitySlug: hit.slug } : rh;
    });
    return { ...item, rabbitHoles };
  });
}

async function resolveCompiledAlmanac(
  vault: Vault | null,
  slug: string,
  allowedSourceIds: ReadonlySet<string>,
  lookup: LinkLookup,
): Promise<{ almanac: PolityAlmanac; meta: ModelAttribution } | undefined> {
  if (!vault) return undefined;
  const pass = await vault.getEnrichmentPass("polity", slug, "polity.almanac");
  if (!pass?.payload) return undefined;
  const parsed = PolityAlmanacSchema.safeParse(pass.payload);
  if (!parsed.success || !almanacHasValidCitations(parsed.data, allowedSourceIds)) {
    return undefined;
  }
  const rulerProfiles = linkAlmanacRabbitHoles(parsed.data.rulerProfiles, lookup).map((r) => {
    if (r.entitySlug) return r;
    const hit = lookup.entityByName.get(normalizePolityName(r.name));
    return hit ? { ...r, entitySlug: hit.slug } : r;
  });
  return {
    almanac: {
      ...parsed.data,
      rulerProfiles,
      warsAndShocks: linkAlmanacRabbitHoles(parsed.data.warsAndShocks, lookup),
      achievements: linkAlmanacRabbitHoles(parsed.data.achievements, lookup),
      disachievements: linkAlmanacRabbitHoles(parsed.data.disachievements, lookup),
      culturalCuts: linkAlmanacRabbitHoles(parsed.data.culturalCuts, lookup),
      strangeTruths: linkAlmanacRabbitHoles(parsed.data.strangeTruths, lookup),
    },
    meta: {
      model: pass.model,
      promptVersion: pass.promptVersion,
      synthesizedAt: pass.synthesizedAt,
    },
  };
}

async function compileSinglePolityBrief(
  seed: SlottedPolitySeed,
  vault: Vault | null,
  lookup: LinkLookup,
  catalog: SpatialCatalog,
  mediaFn: ReturnType<typeof makeMediaHelper>,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<{
  brief: PolityBrief;
  indexEntry: PolityIndexEntry;
  hasWiki: boolean;
  isSynthesized: boolean;
}> {
  const { ctx, wd, entity, dossier, dossierSlug } = await buildPolityEvidenceContext(
    seed,
    vault,
    lookup,
    catalog,
    wdCache,
  );
  const overlay = vault ? await vault.getPolitySynthesis(seed.slug) : undefined;
  const narrative = resolvePolityOverlay(ctx, overlay, dossierSlug);
  const deepResult = await resolveCompiledDeepLenses(vault, seed.slug, ctx.allowedSourceIds);
  const graphResult = await resolveCompiledGraphLinks(
    vault,
    seed.slug,
    ctx.allowedSourceIds,
    lookup.polityBySlug,
  );
  const almanacResult = await resolveCompiledAlmanac(
    vault,
    seed.slug,
    ctx.allowedSourceIds,
    lookup,
  );
  const wikiLinks = extractWikiRabbitHoles(ctx.wp, {
    excludeTitles: [ctx.wpTitle ?? "", seed.name],
    excludeLabels: [seed.name],
    maxLinks: 5,
    vault,
  });
  const nativeLabel = pickNativeLabel(wd, seed.name, entity?.nativeLabel);
  const media = await resolvePolityMedia(seed, wd, dossier, mediaFn);

  const brief = PolityBriefSchema.parse(
    stripUndefinedProps({
      schemaVersion: 1,
      id: seed.id,
      slug: seed.slug,
      name: seed.name,
      nativeLabel,
      from: ctx.seed.from,
      to: ctx.seed.to,
      peakYear: ctx.seed.peakYear,
      coords: ctx.seed.coords,
      maxAreaKm2: ctx.seed.maxAreaKm2,
      region: ctx.seed.region,
      qid: ctx.seed.qid,
      seshatId: ctx.seed.seshatId,
      wikipediaTitle: ctx.wpTitle,
      wikipediaUrl: ctx.wpUrl,
      depth: narrative.depth,
      headline: narrative.headline,
      overview: narrative.overview,
      closerLook: narrative.closerLook,
      connectedWorld: narrative.connectedWorld,
      turningPoints: narrative.turningPoints,
      deepLenses: deepResult?.items,
      graphLinks: graphResult?.items,
      almanac: almanacResult?.almanac,
      facts: ctx.facts,
      predecessors: ctx.predecessors,
      successors: ctx.successors,
      rulers: ctx.rulers,
      cities: ctx.cities,
      languages: ctx.languages,
      archives: ctx.archives,
      relatedDossiers: ctx.relatedDossiers,
      media,
      dossierSlug,
      entitySlug: entity?.slug,
      synthesisMeta: narrative.synthesisMeta,
      deepLensesMeta: deepResult?.meta,
      graphLinksMeta: graphResult?.meta,
      almanacMeta: almanacResult?.meta,
      wikiLinks: wikiLinks.length > 0 ? wikiLinks : undefined,
      sources: ctx.sources,
    }),
  );

  return {
    brief,
    indexEntry: buildBriefIndexEntry(
      seed,
      brief.headline,
      nativeLabel,
      dossierSlug,
      entity,
      Boolean(almanacResult),
    ),
    hasWiki: Boolean(ctx.wp),
    isSynthesized: Boolean(narrative.synthesisMeta),
  };
}

/**
 * Deterministically compile Tier-1 `PolityBrief` JSONs and enriched `PolityIndexEntry` rows for all
 * Cliopatria polities, overlaying verified Vault syntheses where present.
 */
export async function buildAllPolityBriefs(input: {
  rawPolities: readonly CliopatriaPolitySeed[];
  cells: ReadonlyMap<number, number[]>;
  vault: Vault | null;
  dossiers: readonly Dossier[];
  entitySummaries: readonly EntitySummary[];
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  archivesIndex: ArchivesIndex | null;
}): Promise<{
  polities: PolityIndexEntry[];
  briefs: PolityBrief[];
  synthesizedCount: number;
  wikiBackedCount: number;
}> {
  const { slotted, lookup, catalog } = preparePolityCompilationEnv(input);
  const mediaFn = makeMediaHelper(input.vault);
  const wdCache = new Map<Qid, WikidataSummary | null>();
  const polities: PolityIndexEntry[] = [];
  const briefs: PolityBrief[] = [];
  let synthesizedCount = 0;
  let wikiBackedCount = 0;

  for (const seed of slotted) {
    const compiled = await compileSinglePolityBrief(
      seed,
      input.vault,
      lookup,
      catalog,
      mediaFn,
      wdCache,
    );
    if (compiled.hasWiki) wikiBackedCount += 1;
    if (compiled.isSynthesized) synthesizedCount += 1;
    briefs.push(compiled.brief);
    polities.push(compiled.indexEntry);
  }

  return { polities, briefs, synthesizedCount, wikiBackedCount };
}

function findActiveStrataAtCell(
  cellId: number,
  cells: ReadonlyMap<number, number[]>,
  polityById: ReadonlyMap<number, PolityIndexEntry>,
  focalYear: Year,
) {
  const packed = cells.get(cellId);
  if (!packed || packed.length === 0) return [];
  return unpackGroundStrata(packed, polityById, focalYear).filter((s) => s.activeAtYear);
}

function pickBestHostStratum(
  dossier: Dossier,
  strata: readonly ReturnType<typeof unpackGroundStrata>[number][],
  polityById: ReadonlyMap<number, PolityIndexEntry>,
) {
  if (strata.length === 0) return undefined;
  if (strata.length === 1) return strata[0];
  const hay = normalizePolityName(
    `${dossier.title} ${dossier.subtitle} ${dossier.entities.map((e) => e.name).join(" ")}`,
  );
  return [...strata].sort((a, b) => {
    const aStem = polityStem(a.name);
    const bStem = polityStem(b.name);
    const aMatch = Number(Boolean(aStem && hay.includes(aStem)));
    const bMatch = Number(Boolean(bStem && hay.includes(bStem)));
    if (aMatch !== bMatch) return bMatch - aMatch;
    const aUmbrella = Number(a.name.startsWith("("));
    const bUmbrella = Number(b.name.startsWith("("));
    if (aUmbrella !== bUmbrella) return aUmbrella - bUmbrella;
    const aArea = polityById.get(a.polityId)?.maxAreaKm2 ?? 0;
    const bArea = polityById.get(b.polityId)?.maxAreaKm2 ?? 0;
    return bArea - aArea;
  })[0];
}

function resolveHostForPlaceDossier(
  dossier: Dossier,
  cells: ReadonlyMap<number, number[]>,
  polityById: ReadonlyMap<number, PolityIndexEntry>,
): string | undefined {
  const exactId = coordsToCell(dossier.coords).cellId;
  let active = findActiveStrataAtCell(exactId, cells, polityById, dossier.focalYear);
  if (active.length === 0) {
    for (const cid of neighborCellIds(dossier.coords, 1)) {
      if (cid === exactId) continue;
      active = findActiveStrataAtCell(cid, cells, polityById, dossier.focalYear);
      if (active.length > 0) break;
    }
  }
  return pickBestHostStratum(dossier, active, polityById)?.slug;
}

/** Deterministically resolve `hostPolitySlug` for place dossiers from Cliopatria ground cells. */
export function assignDossierHostPolities(
  dossiers: Dossier[],
  cells: ReadonlyMap<number, number[]>,
  polities: readonly Pick<
    PolityIndexEntry,
    "id" | "name" | "from" | "to" | "peakYear" | "coords" | "maxAreaKm2" | "slug"
  >[],
): number {
  const polityById = new Map(polities.map((p) => [p.id, p as PolityIndexEntry]));
  let assigned = 0;
  for (const dossier of dossiers) {
    if (dossier.kind !== "place") continue;
    const hostSlug = resolveHostForPlaceDossier(dossier, cells, polityById);
    if (!hostSlug) continue;
    dossier.hostPolitySlug = hostSlug;
    assigned += 1;
  }
  return assigned;
}
