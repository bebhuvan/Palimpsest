import type {
  Dossier,
  EntityRecord,
  EntitySummary,
  MultilingualPerspective,
  Qid,
  SourceCitation,
} from "@atlas/schema";
import {
  parseWikidataEntity,
  parseWikipediaBundle,
  summarizeWikidataEntity,
  type WikidataSummary,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { DOSSIER_MULTILINGUAL_KEYS, ENTITY_SEEDS, type EntitySeedSpec } from "./harvest-specs.ts";
import { S4_DOSSIER_MULTILINGUAL_KEYS, S4_ENTITY_SEEDS } from "./s4-specs.ts";
import { COMMON_SOURCES, makeMediaHelper } from "./seed-sources.ts";

const ALL_ENTITY_SEEDS: readonly EntitySeedSpec[] = [...ENTITY_SEEDS, ...S4_ENTITY_SEEDS];
const ALL_DOSSIER_MULTILINGUAL_KEYS = {
  ...DOSSIER_MULTILINGUAL_KEYS,
  ...S4_DOSSIER_MULTILINGUAL_KEYS,
};

const MULTILINGUAL_SITES = [
  ["zhwiki", "中文"],
  ["arwiki", "العربية"],
  ["eswiki", "Español"],
] as const;

function makeWikiCitation(lang: string, title: string, rev: number, url: string): SourceCitation {
  return {
    id: `wp-${lang}-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 32)}-${rev}`,
    source: "wikipedia",
    title: `Wikipedia (${lang}) — ${title} (rev ${rev})`,
    url,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
}

function toSummary(record: EntityRecord): EntitySummary {
  const seed = ALL_ENTITY_SEEDS.find((s) => s.slug === record.slug);
  return {
    slug: record.slug,
    ...(record.qid !== undefined ? { qid: record.qid } : {}),
    kind: record.kind,
    name: record.name,
    ...(record.nativeLabel !== undefined ? { nativeLabel: record.nativeLabel } : {}),
    subtitle: record.subtitle,
    dateLabel: record.dateLabel,
    focalYear: record.focalYear,
    region: record.region,
    ...(record.coords !== undefined ? { coords: record.coords } : {}),
    shortBlurb: record.shortBlurb,
    ...(record.media?.url !== undefined ? { thumbUrl: record.media.url } : {}),
    primaryDossierSlug: record.dossierLinks[0]?.slug ?? "year-1543",
    ...(seed?.aliases !== undefined ? { aliases: [...seed.aliases] } : {}),
  };
}

async function resolveMultilingualForDossier(
  vault: Vault | null,
  slug: string,
): Promise<{ perspectives: MultilingualPerspective[]; extraSources: SourceCitation[] }> {
  const refs = ALL_DOSSIER_MULTILINGUAL_KEYS[slug];
  if (!vault || !refs) return { perspectives: [], extraSources: [] };
  const perspectives: MultilingualPerspective[] = [];
  const extraSources: SourceCitation[] = [];

  for (const ref of refs) {
    const hit = await vault.get("wikipedia", ref.wpKey);
    if (hit.status !== "hit") continue;
    const parsed = parseWikipediaBundle(hit.bytes, ref.lang);
    const cit = makeWikiCitation(ref.lang, parsed.title, parsed.revision, parsed.url);
    extraSources.push(cit);
    perspectives.push({
      lang: ref.lang,
      langLabel: ref.label,
      nativeTitle: parsed.title,
      summary: parsed.leadSummary,
      url: parsed.url,
      citationId: cit.id,
    });
  }
  return { perspectives, extraSources };
}

async function extractEnWikiLead(
  vault: Vault,
  title: string | undefined,
): Promise<{ url?: string; paragraphs: string[]; citation?: SourceCitation }> {
  if (!title) return { paragraphs: [] };
  const enHit = await vault.get("wikipedia", `en:${title}`);
  if (enHit.status !== "hit") return { paragraphs: [] };
  const wp = parseWikipediaBundle(enHit.bytes, "en");
  return {
    url: wp.url,
    paragraphs: wp.leadParagraphs.slice(0, 2).map((p) => p.text),
    citation: makeWikiCitation("en", wp.title, wp.revision, wp.url),
  };
}

async function extractMultilingualLeads(
  vault: Vault,
  wd: WikidataSummary,
): Promise<{ perspectives: MultilingualPerspective[]; sources: SourceCitation[] }> {
  const perspectives: MultilingualPerspective[] = [];
  const sources: SourceCitation[] = [];
  for (const [site, label] of MULTILINGUAL_SITES) {
    const title = wd.sitelinks[site];
    if (!title) continue;
    const lang = site.slice(0, 2);
    const mHit = await vault.get("wikipedia", `${lang}:${title}`);
    if (mHit.status !== "hit") continue;
    const mWp = parseWikipediaBundle(mHit.bytes, lang);
    const cit = makeWikiCitation(lang, mWp.title, mWp.revision, mWp.url);
    sources.push(cit);
    perspectives.push({
      lang,
      langLabel: label,
      nativeTitle: mWp.title,
      summary: mWp.leadSummary,
      url: mWp.url,
      citationId: cit.id,
    });
  }
  return { perspectives, sources };
}

async function hydrateFromWikidata(vault: Vault | null, qid: Qid | undefined) {
  if (!vault || !qid) return undefined;
  const wdHit = await vault.get("wikidata", qid);
  return wdHit.status === "hit"
    ? summarizeWikidataEntity(parseWikidataEntity(wdHit.bytes))
    : undefined;
}

function pickNativeLabel(spec: EntitySeedSpec, wd: WikidataSummary | undefined) {
  return (
    spec.nativeLabel ??
    wd?.nativeLabels.zh ??
    wd?.nativeLabels.ar ??
    wd?.nativeLabels.hi ??
    wd?.nativeLabels.ta
  );
}

async function resolveEntityMedia(
  mediaFn: ReturnType<typeof makeMediaHelper>,
  spec: EntitySeedSpec,
  wd: WikidataSummary | undefined,
) {
  const primary = wd?.imageFileTitle
    ? await mediaFn(wd.imageFileTitle, `${spec.name} historical portrait or site`)
    : undefined;
  if (primary) return primary;
  return spec.fallbackCommonsFile
    ? await mediaFn(spec.fallbackCommonsFile, `${spec.name} historical visual archive`)
    : undefined;
}

async function resolveOneEntity(
  vault: Vault | null,
  mediaFn: ReturnType<typeof makeMediaHelper>,
  spec: EntitySeedSpec,
  dossierBySlug: Map<string, Dossier>,
): Promise<EntityRecord> {
  const sources: SourceCitation[] = [COMMON_SOURCES.wdSpine];
  const qid =
    spec.qid ?? (vault && spec.wpTitle ? vault.qidForSitelink("enwiki", spec.wpTitle) : undefined);
  const wd = await hydrateFromWikidata(vault, qid);
  const nativeLabel = pickNativeLabel(spec, wd);
  const coords = spec.coords ?? wd?.coords;

  const enLead = vault
    ? await extractEnWikiLead(vault, spec.wpTitle ?? wd?.sitelinks.enwiki)
    : { paragraphs: [] };
  if (enLead.citation) sources.push(enLead.citation);

  const multi =
    vault && wd ? await extractMultilingualLeads(vault, wd) : { perspectives: [], sources: [] };
  sources.push(...multi.sources);

  const media = await resolveEntityMedia(mediaFn, spec, wd);
  const paragraphs =
    enLead.paragraphs.length > 0 ? enLead.paragraphs : [...spec.fallbackParagraphs];
  const dossierLinks = spec.dossierLinks.map((link) => {
    const d = dossierBySlug.get(link.slug);
    return {
      slug: link.slug,
      title: d?.title ?? link.slug,
      eraLabel: d?.eraLabel ?? String(spec.focalYear),
      roleInStory: link.roleInStory,
    };
  });

  return {
    schemaVersion: 1,
    slug: spec.slug,
    ...(qid !== undefined ? { qid } : {}),
    kind: spec.kind,
    name: spec.name,
    ...(nativeLabel !== undefined ? { nativeLabel } : {}),
    subtitle: spec.subtitle,
    dateLabel: spec.dateLabel,
    focalYear: spec.focalYear,
    region: spec.region,
    ...(coords !== undefined ? { coords } : {}),
    shortBlurb: spec.shortBlurb,
    ...(media !== undefined ? { media } : {}),
    paragraphs,
    facts: [...spec.facts],
    multilingual: multi.perspectives,
    dossierLinks,
    relatedEntities: [],
    ...(enLead.url !== undefined ? { wikipediaUrl: enLead.url } : {}),
    sources,
  };
}

function attachRelatedEntities(records: EntityRecord[]): void {
  const bySlug = new Map(records.map((r) => [r.slug, r]));
  for (const record of records) {
    const seed = ALL_ENTITY_SEEDS.find((s) => s.slug === record.slug);
    if (!seed) continue;
    record.relatedEntities = seed.relatedSlugs.flatMap((slug) => {
      const target = bySlug.get(slug);
      return target
        ? [{ slug: target.slug, name: target.name, subtitle: target.subtitle, kind: target.kind }]
        : [];
    });
  }
}

interface LinkableNode {
  name: string;
  qid?: Qid | undefined;
  entitySlug?: string | undefined;
}

function buildEntityMatchers(summaries: readonly EntitySummary[]) {
  const byNameLower = new Map<string, EntitySummary>();
  for (const s of summaries) {
    byNameLower.set(s.name.toLowerCase(), s);
    for (const alias of s.aliases ?? []) byNameLower.set(alias.toLowerCase(), s);
  }
  const byQid = new Map(summaries.filter((s) => s.qid).map((s) => [s.qid, s]));

  return (node: LinkableNode): EntitySummary | undefined => {
    if (node.qid) {
      const qHit = byQid.get(node.qid);
      if (qHit) return qHit;
    }
    const lower = node.name.toLowerCase();
    const direct = byNameLower.get(lower);
    if (direct) return direct;
    return summaries.find((s) => lower.includes(s.name.toLowerCase()));
  };
}

function linkNodeList(
  nodes: LinkableNode[],
  match: (n: LinkableNode) => EntitySummary | undefined,
  doorSet: Map<string, EntitySummary>,
): void {
  for (const node of nodes) {
    const hit = match(node);
    if (!hit) continue;
    node.entitySlug = hit.slug;
    if (hit.qid) node.qid = hit.qid;
    doorSet.set(hit.slug, hit);
  }
}

function wireDossierEntityLinks(dossiers: Dossier[], summaries: readonly EntitySummary[]): void {
  const match = buildEntityMatchers(summaries);
  for (const dossier of dossiers) {
    const doorSet = new Map<string, EntitySummary>();
    for (const summary of summaries) {
      const linked = ALL_ENTITY_SEEDS.find((e) => e.slug === summary.slug)?.dossierLinks.some(
        (l) => l.slug === dossier.slug,
      );
      if (linked) doorSet.set(summary.slug, summary);
    }
    linkNodeList(dossier.dynastyTree, match, doorSet);
    linkNodeList(dossier.contemporaries, match, doorSet);
    linkNodeList(dossier.entities, match, doorSet);
    dossier.peekDoors = [...doorSet.values()];
  }
}

export async function harvestGraphIntoDossiers(
  vault: Vault | null,
  dossiers: Dossier[],
): Promise<{ entities: EntityRecord[]; entitySummaries: EntitySummary[] }> {
  const dossierBySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const mediaFn = makeMediaHelper(vault);

  for (const dossier of dossiers) {
    const { perspectives, extraSources } = await resolveMultilingualForDossier(vault, dossier.slug);
    if (perspectives.length === 0) continue;
    dossier.multilingualPerspectives = perspectives;
    const haveIds = new Set(dossier.sources.map((s) => s.id));
    for (const src of extraSources) {
      if (!haveIds.has(src.id)) {
        dossier.sources.push(src);
        haveIds.add(src.id);
      }
    }
  }

  const entities = await Promise.all(
    ALL_ENTITY_SEEDS.map((spec) => resolveOneEntity(vault, mediaFn, spec, dossierBySlug)),
  );
  attachRelatedEntities(entities);
  const entitySummaries = entities.map(toSummary);
  wireDossierEntityLinks(dossiers, entitySummaries);
  return { entities, entitySummaries };
}
