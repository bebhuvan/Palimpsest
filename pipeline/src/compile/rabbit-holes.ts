import {
  type Backlink,
  BacklinkSchema,
  type Dossier,
  type EntityRecord,
  type OriginTrail,
  type PolityBrief,
  type Qid,
  QidSchema,
  type WikiLink,
  WikiLinkSchema,
} from "@palimpsest/schema";
import {
  type ParsedWikipediaArticle,
  parseWikidataEntity,
  parseWikipediaBundle,
  summarizeWikidataEntity,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

const SKIP_NS_RE =
  /^(?:File|Special|Category|Help|Wikipedia|Template|Portal|Talk|Draft|Module|MOS):/i;
const BARE_DATE_RE =
  /^(?:\d{1,4}(?:\s*(?:BCE?|CE|AD))?|\d{3,4}s|\d+(?:st|nd|rd|th)\s+century(?:\s+(?:BCE?|CE|AD))?|(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+\d{1,2})?)$/i;
const GENERIC_WIKI_RE =
  /^(?:List of |History of |Outline of |Index of |Timeline of |Wikipedia:|ISBN|ISSN|OCLC|DOI|BCE|CE|AD|BC|century|millennium|population|square kilomet|area|capital city)$/i;

export interface ExtractWikiOptions {
  excludeTitles?: Iterable<string>;
  excludeLabels?: Iterable<string>;
  maxLinks?: number;
  vault?: Vault | null;
}

interface CandidateLink {
  label: string;
  title: string;
  isLead: boolean;
  hasQid: boolean;
}

function normKey(text: string): string {
  return text.trim().replace(/_/g, " ").toLowerCase();
}

function toSet(values: Iterable<string> | undefined): Set<string> {
  const out = new Set<string>();
  if (!values) return out;
  for (const val of values) {
    const k = normKey(val);
    if (k) out.add(k);
  }
  return out;
}

function isUsableLink(
  label: string,
  baseTitle: string,
  excludedTitles: ReadonlySet<string>,
  excludedLabels: ReadonlySet<string>,
): boolean {
  if (label.length < 3 || label.length > 56 || baseTitle.length < 2 || baseTitle.length > 72) {
    return false;
  }
  if (/^\d+$/.test(label) || /^\d+$/.test(baseTitle)) return false;
  if (SKIP_NS_RE.test(baseTitle) || SKIP_NS_RE.test(label)) return false;
  if (BARE_DATE_RE.test(label) || BARE_DATE_RE.test(baseTitle)) return false;
  if (GENERIC_WIKI_RE.test(baseTitle) || GENERIC_WIKI_RE.test(label)) return false;
  return !excludedTitles.has(normKey(baseTitle)) && !excludedLabels.has(normKey(label));
}

function toWikiUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}

function collectArticleCandidates(
  article: ParsedWikipediaArticle,
  excludedTitles: ReadonlySet<string>,
  excludedLabels: ReadonlySet<string>,
  vault: Vault | null | undefined,
): CandidateLink[] {
  const seenTitles = new Set<string>();
  const seenLabels = new Set<string>();
  const out: CandidateLink[] = [];

  const pushSpan = (rawLabel: string, rawTarget: string, isLead: boolean) => {
    const baseTitle = (rawTarget.split("#")[0] ?? "").replace(/_/g, " ").trim();
    const label = rawLabel.trim().replace(/\s+/g, " ");
    if (!isUsableLink(label, baseTitle, excludedTitles, excludedLabels)) return;
    const tKey = normKey(baseTitle);
    const lKey = normKey(label);
    if (seenTitles.has(tKey) || seenLabels.has(lKey)) return;
    seenTitles.add(tKey);
    seenLabels.add(lKey);
    const hasQid = Boolean(vault?.qidForSitelink("enwiki", baseTitle));
    out.push({ label, title: baseTitle, isLead, hasQid });
  };

  for (const para of article.leadParagraphs) {
    for (const span of para.links) pushSpan(span.text, span.targetTitle, true);
  }
  for (const sec of article.sections) {
    for (const paraLinks of sec.paragraphLinks ?? []) {
      for (const span of paraLinks) pushSpan(span.text, span.targetTitle, false);
    }
  }
  return out;
}

/**
 * Deterministically extract verified English Wikipedia rabbit-hole links from Parsoid paragraph
 * link spans in an already-pinned Wikipedia article, filtering dates, namespaces, and boilerplate.
 */
export function extractWikiRabbitHoles(
  article: ParsedWikipediaArticle | undefined,
  options: ExtractWikiOptions = {},
): WikiLink[] {
  if (!article) return [];
  const maxLinks = options.maxLinks ?? 5;
  const excludedTitles = toSet([article.title, ...(options.excludeTitles ?? [])]);
  const excludedLabels = toSet([article.title, ...(options.excludeLabels ?? [])]);
  const candidates = collectArticleCandidates(
    article,
    excludedTitles,
    excludedLabels,
    options.vault,
  );
  const score = (c: CandidateLink): number => (c.isLead ? 2 : 0) + (c.hasQid ? 1 : 0);
  candidates.sort((a, b) => score(b) - score(a));

  const links: WikiLink[] = [];
  for (const c of candidates) {
    if (links.length >= maxLinks) break;
    const parsed = WikiLinkSchema.safeParse({ label: c.label, url: toWikiUrl(c.title) });
    if (parsed.success) links.push(parsed.data);
  }
  return links;
}

/** Extract up to `maxLinks` verified Wikipedia rabbit-hole links from a single pinned article. */
export function extractArticleVerifiedLinks(
  article: ParsedWikipediaArticle | undefined,
  options: ExtractWikiOptions = {},
): WikiLink[] {
  return extractWikiRabbitHoles(article, { ...options, maxLinks: options.maxLinks ?? 55 });
}

/** Extract an English Wikipedia title from a `/wiki/...` or `?title=...` URL. */
export function extractEnWikiTitleFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    if (u.hostname !== "en.wikipedia.org") return undefined;
    if (u.pathname.startsWith("/wiki/")) {
      const title = decodeURIComponent(u.pathname.slice(6)).replace(/_/g, " ").trim();
      return title || undefined;
    }
    const qTitle = u.searchParams.get("title");
    return qTitle ? qTitle.replace(/_/g, " ").trim() || undefined : undefined;
  } catch {
    return undefined;
  }
}

async function readCachedWp(
  vault: Vault,
  title: string,
  cache: Map<string, ParsedWikipediaArticle | null>,
): Promise<ParsedWikipediaArticle | undefined> {
  const key = title.trim();
  if (!key) return undefined;
  const cached = cache.get(key);
  if (cached !== undefined) return cached ?? undefined;
  const hit = await vault.get("wikipedia", `en:${key}`);
  if (hit.status !== "hit") {
    cache.set(key, null);
    return undefined;
  }
  const parsed = parseWikipediaBundle(hit.bytes, "en");
  cache.set(key, parsed);
  return parsed;
}

async function collectLinksFromTitles(
  titles: readonly string[],
  excludeTitles: Iterable<string>,
  excludeLabels: Iterable<string>,
  maxLinks: number,
  vault: Vault,
  cache: Map<string, ParsedWikipediaArticle | null>,
): Promise<WikiLink[]> {
  const excludedTitles = toSet([...titles, ...excludeTitles]);
  const excludedLabels = toSet(excludeLabels);
  const seenUrls = new Set<string>();
  const out: WikiLink[] = [];

  for (const title of titles) {
    if (out.length >= maxLinks) break;
    const article = await readCachedWp(vault, title, cache);
    if (!article) continue;
    const found = extractWikiRabbitHoles(article, {
      excludeTitles: excludedTitles,
      excludeLabels: excludedLabels,
      maxLinks: maxLinks - out.length,
      vault,
    });
    for (const link of found) {
      if (seenUrls.has(link.url)) continue;
      seenUrls.add(link.url);
      out.push(link);
      if (out.length >= maxLinks) break;
    }
  }
  return out;
}

function pushBacklink(bucket: Map<string, Backlink[]>, targetSlug: string, link: Backlink): void {
  if (link.slug === targetSlug) return;
  const parsed = BacklinkSchema.safeParse(link);
  if (!parsed.success) return;
  const list = bucket.get(targetSlug) ?? [];
  const key = `${parsed.data.kind}:${parsed.data.slug}`;
  if (list.some((item) => `${item.kind}:${item.slug}` === key)) return;
  list.push(parsed.data);
  bucket.set(targetSlug, list);
}

function buildDossierBacklinkMap(
  dossiers: readonly Dossier[],
  trails: readonly OriginTrail[],
  briefs: readonly PolityBrief[],
): Map<string, Backlink[]> {
  const map = new Map<string, Backlink[]>();
  for (const t of trails) {
    for (const stop of t.stops) {
      if (!stop.dossierSlug) continue;
      pushBacklink(map, stop.dossierSlug, {
        kind: "trail",
        slug: t.slug,
        title: t.title,
        relation: `Stop ${stop.step} · ${t.everydayItem}`,
      });
    }
  }
  for (const b of briefs) {
    if (b.dossierSlug) {
      pushBacklink(map, b.dossierSlug, {
        kind: "polity",
        slug: b.slug,
        title: b.name,
        relation: "Primary polity",
      });
    }
    for (const rd of b.relatedDossiers) {
      pushBacklink(map, rd.slug, {
        kind: "polity",
        slug: b.slug,
        title: b.name,
        relation: "Overlapping territory",
      });
    }
  }
  for (const d of dossiers) {
    for (const card of d.relatedCards) {
      pushBacklink(map, card.slug, {
        kind: "dossier",
        slug: d.slug,
        title: d.title,
        relation: card.sharedSignal ?? "Connected thread",
      });
    }
  }
  return map;
}

function pushPolityNeighborBacklinks(map: Map<string, Backlink[]>, brief: PolityBrief): void {
  for (const pred of brief.predecessors) {
    if (pred.slug) {
      pushBacklink(map, pred.slug, {
        kind: "polity",
        slug: brief.slug,
        title: brief.name,
        relation: "Successor state",
      });
    }
  }
  for (const succ of brief.successors) {
    if (succ.slug) {
      pushBacklink(map, succ.slug, {
        kind: "polity",
        slug: brief.slug,
        title: brief.name,
        relation: "Preceding state",
      });
    }
  }
}

function buildPolityBacklinkMap(
  dossiers: readonly Dossier[],
  briefs: readonly PolityBrief[],
): Map<string, Backlink[]> {
  const map = new Map<string, Backlink[]>();
  const dossierBySlug = new Map(dossiers.map((d) => [d.slug, d]));
  for (const b of briefs) {
    for (const rd of b.relatedDossiers) {
      const d = dossierBySlug.get(rd.slug);
      if (!d) continue;
      pushBacklink(map, b.slug, {
        kind: "dossier",
        slug: d.slug,
        title: d.title,
        relation: d.eraLabel,
      });
    }
    pushPolityNeighborBacklinks(map, b);
  }
  return map;
}

function addDossierEntityBacklinks(map: Map<string, Backlink[]>, d: Dossier): void {
  const slugs = new Set<string>([
    ...d.entities.flatMap((e) => (e.entitySlug ? [e.entitySlug] : [])),
    ...(d.peekDoors ?? []).map((p) => p.slug),
    ...d.contemporaries.flatMap((c) => (c.entitySlug ? [c.entitySlug] : [])),
    ...d.dynastyTree.flatMap((n) => (n.entitySlug ? [n.entitySlug] : [])),
  ]);
  for (const eSlug of slugs) {
    pushBacklink(map, eSlug, {
      kind: "dossier",
      slug: d.slug,
      title: d.title,
      relation: d.eraLabel,
    });
  }
}

function addPolityEntityBacklinks(map: Map<string, Backlink[]>, b: PolityBrief): void {
  if (b.entitySlug) {
    pushBacklink(map, b.entitySlug, {
      kind: "polity",
      slug: b.slug,
      title: b.name,
      relation: "Polity brief",
    });
  }
  for (const r of b.rulers) {
    if (r.entitySlug) {
      pushBacklink(map, r.entitySlug, {
        kind: "polity",
        slug: b.slug,
        title: b.name,
        relation: r.role ?? "Sovereign line",
      });
    }
  }
}

function buildEntityBacklinkMap(
  dossiers: readonly Dossier[],
  entities: readonly EntityRecord[],
  briefs: readonly PolityBrief[],
): Map<string, Backlink[]> {
  const map = new Map<string, Backlink[]>();
  for (const d of dossiers) addDossierEntityBacklinks(map, d);
  for (const b of briefs) addPolityEntityBacklinks(map, b);
  for (const e of entities) {
    for (const rel of e.relatedEntities) {
      pushBacklink(map, rel.slug, {
        kind: "entity",
        slug: e.slug,
        title: e.name,
        relation: e.subtitle.slice(0, 64),
      });
    }
  }
  return map;
}

async function resolveWheLink(vault: Vault, qid: Qid | undefined): Promise<WikiLink | undefined> {
  if (!qid) return undefined;
  const hit = await vault.get("wikidata", qid);
  if (hit.status !== "hit") return undefined;
  try {
    const wheId = summarizeWikidataEntity(parseWikidataEntity(hit.bytes)).wheId;
    if (!wheId) return undefined;
    const slugPath = wheId
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    const parsed = WikiLinkSchema.safeParse({
      label: "World History Encyclopedia",
      url: `https://www.worldhistory.org/${slugPath}/`,
    });
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function mergeWheLink(
  existing: readonly WikiLink[] | undefined,
  wheLink: WikiLink | undefined,
  maxLinks: number,
): WikiLink[] {
  const base = [...(existing ?? [])];
  if (!wheLink || base.some((l) => l.url === wheLink.url)) return base.slice(0, maxLinks);
  if (base.length < maxLinks) return [...base, wheLink];
  return [...base.slice(0, maxLinks - 1), wheLink];
}

function extractDossierPrimaryQid(dossier: Dossier): Qid | undefined {
  for (const src of dossier.sources) {
    if (src.source !== "wikidata") continue;
    const m = /Q[1-9]\d*/i.exec(`${src.id} ${src.url ?? ""}`);
    const parsed = m ? QidSchema.safeParse(m[0].toUpperCase()) : undefined;
    if (parsed?.success) return parsed.data;
  }
  return dossier.entities.find((e) => e.qid !== undefined)?.qid;
}

async function attachEntityWikiLinks(
  vault: Vault,
  entities: EntityRecord[],
  wpCache: Map<string, ParsedWikipediaArticle | null>,
): Promise<void> {
  for (const entity of entities) {
    const title = extractEnWikiTitleFromUrl(entity.wikipediaUrl);
    const links = title
      ? await collectLinksFromTitles(
          [title],
          [title, entity.name],
          [entity.name, ...entity.relatedEntities.map((r) => r.name)],
          22,
          vault,
          wpCache,
        )
      : [];
    const wheLink = await resolveWheLink(vault, entity.qid);
    const merged = mergeWheLink(links, wheLink, 24);
    if (merged.length > 0) entity.wikiLinks = merged;
  }
}

async function attachDossierWikiLinks(
  vault: Vault,
  dossiers: Dossier[],
  entityBySlug: ReadonlyMap<string, EntityRecord>,
  wpCache: Map<string, ParsedWikipediaArticle | null>,
): Promise<void> {
  for (const dossier of dossiers) {
    const srcTitles = dossier.sources
      .filter((s) => s.source === "wikipedia")
      .map((s) => extractEnWikiTitleFromUrl(s.url))
      .filter((t): t is string => Boolean(t));
    const entityTitles = dossier.entities
      .map((e) =>
        e.entitySlug
          ? extractEnWikiTitleFromUrl(entityBySlug.get(e.entitySlug)?.wikipediaUrl)
          : undefined,
      )
      .filter((t): t is string => Boolean(t));
    const titles = [...new Set([...srcTitles, ...entityTitles])].slice(0, 6);
    const excludeNames = [
      dossier.title,
      ...dossier.entities.map((e) => e.name),
      ...(dossier.peekDoors ?? []).map((p) => p.name),
    ];
    const approxBytes = Buffer.byteLength(JSON.stringify(dossier), "utf8");
    const cap = approxBytes > 60_500 ? 8 : 24;
    const links = await collectLinksFromTitles(
      titles,
      excludeNames,
      excludeNames,
      cap - 1,
      vault,
      wpCache,
    );
    const wheLink = await resolveWheLink(vault, extractDossierPrimaryQid(dossier));
    const merged = mergeWheLink(links, wheLink, cap);
    if (merged.length > 0) dossier.wikiLinks = merged;
  }
}

async function attachPolityWikiLinks(
  vault: Vault,
  briefs: PolityBrief[],
  wpCache: Map<string, ParsedWikipediaArticle | null>,
): Promise<void> {
  for (const brief of briefs) {
    const title = brief.wikipediaTitle ?? extractEnWikiTitleFromUrl(brief.wikipediaUrl);
    const approxBytes = Buffer.byteLength(JSON.stringify(brief), "utf8");
    const cap = approxBytes > 51_500 ? 6 : 20;
    const extracted = title
      ? await collectLinksFromTitles(
          [title],
          [title, brief.name],
          [brief.name, ...brief.rulers.map((r) => r.name)],
          cap - 1,
          vault,
          wpCache,
        )
      : [];
    const base = [...(brief.wikiLinks ?? []), ...extracted];
    const deduped: WikiLink[] = [];
    const seen = new Set<string>();
    for (const item of base) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      deduped.push(item);
    }
    const wheLink = await resolveWheLink(vault, brief.qid);
    const merged = mergeWheLink(deduped, wheLink, cap);
    if (merged.length > 0) brief.wikiLinks = merged;
  }
}

function collectTrailWikiLinks(
  trail: OriginTrail,
  dossierBySlug: ReadonlyMap<string, Dossier>,
): WikiLink[] {
  const byUrl = new Map<string, WikiLink>();
  for (const stop of trail.stops) {
    if (!stop.dossierSlug) continue;
    for (const link of dossierBySlug.get(stop.dossierSlug)?.wikiLinks ?? []) {
      if (!byUrl.has(link.url)) byUrl.set(link.url, link);
      if (byUrl.size >= 6) return [...byUrl.values()];
    }
  }
  return [...byUrl.values()];
}

function attachTrailWikiLinks(trails: OriginTrail[], dossiers: readonly Dossier[]): void {
  const dossierBySlug = new Map(dossiers.map((d) => [d.slug, d]));
  for (const trail of trails) {
    const links = collectTrailWikiLinks(trail, dossierBySlug);
    if (links.length > 0) trail.wikiLinks = links;
  }
}

async function attachWikiRabbitHoles(input: {
  vault: Vault;
  dossiers: Dossier[];
  trails: OriginTrail[];
  entities: EntityRecord[];
  briefs: PolityBrief[];
}): Promise<void> {
  const wpCache = new Map<string, ParsedWikipediaArticle | null>();
  const entityBySlug = new Map(input.entities.map((e) => [e.slug, e]));
  await attachEntityWikiLinks(input.vault, input.entities, wpCache);
  await attachDossierWikiLinks(input.vault, input.dossiers, entityBySlug, wpCache);
  await attachPolityWikiLinks(input.vault, input.briefs, wpCache);
  attachTrailWikiLinks(input.trails, input.dossiers);
}

/**
 * Populate deterministic Parsoid Wikipedia rabbit-hole chips (`wikiLinks`), Wikidata `P9000`
 * World History Encyclopedia links, and Obsidian-style bidirectional `backlinks` across dossiers,
 * trails, entities, and polity briefs.
 */
export async function enrichRabbitHolesAndBacklinks(input: {
  vault: Vault | null;
  dossiers: Dossier[];
  trails: OriginTrail[];
  entities: EntityRecord[];
  briefs: PolityBrief[];
}): Promise<void> {
  if (input.vault) {
    await attachWikiRabbitHoles({
      vault: input.vault,
      dossiers: input.dossiers,
      trails: input.trails,
      entities: input.entities,
      briefs: input.briefs,
    });
  }

  const dossierBacklinks = buildDossierBacklinkMap(input.dossiers, input.trails, input.briefs);
  const polityBacklinks = buildPolityBacklinkMap(input.dossiers, input.briefs);
  const entityBacklinks = buildEntityBacklinkMap(input.dossiers, input.entities, input.briefs);

  for (const d of input.dossiers) {
    const bl = dossierBacklinks.get(d.slug)?.slice(0, 6);
    if (bl && bl.length > 0) d.backlinks = bl;
  }
  for (const b of input.briefs) {
    const bl = polityBacklinks.get(b.slug)?.slice(0, 6);
    if (bl && bl.length > 0) b.backlinks = bl;
  }
  for (const e of input.entities) {
    const bl = entityBacklinks.get(e.slug)?.slice(0, 6);
    if (bl && bl.length > 0) e.backlinks = bl;
  }
}
