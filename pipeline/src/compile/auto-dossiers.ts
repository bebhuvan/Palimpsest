import type {
  ArchiveVoice,
  ConnectionArc,
  Contemporary,
  Dossier,
  DynastyNode,
  EntityCard,
  MediaAsset,
  Qid,
  SourceCitation,
  StoryBeacon,
} from "@palimpsest/schema";
import {
  parseWikidataEntity,
  parseWikisourceBundle,
  resolveArchivalTable,
  summarizeWikidataEntity,
  type WikidataSummary,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { yearsInTitle } from "./arc-years.ts";
import {
  CORE_DOSSIER_SPECS,
  type CoreDossierSpec,
  type CoreEntitySpec,
  type CoreVoiceSpec,
} from "./catalogs/core/core-catalog.ts";
import type { EntitySeedSpec, MultilingualSourceRef } from "./catalogs/dossiers/harvest-specs.ts";
import { COMMON_SOURCES, type makeMediaHelper, optMedia } from "./seed-sources.ts";

type MediaFn = ReturnType<typeof makeMediaHelper>;

const MULTI_LANG_SITES: readonly [string, string, string][] = [
  ["zhwiki", "zh", "中文 (Chinese)"],
  ["arwiki", "ar", "العربية (Arabic)"],
  ["eswiki", "es", "Español (Spanish)"],
  ["fawiki", "fa", "فارسی (Persian)"],
  ["jawiki", "ja", "日本語 (Japanese)"],
  ["trwiki", "tr", "Türkçe (Turkish)"],
  ["ptwiki", "pt", "Português (Portuguese)"],
  ["frwiki", "fr", "Français (French)"],
  ["hiwiki", "hi", "हिन्दी (Hindi)"],
  ["tawiki", "ta", "தமிழ் (Tamil)"],
  ["ruwiki", "ru", "Русский (Russian)"],
  ["swwiki", "sw", "Kiswahili (Swahili)"],
  ["idwiki", "id", "Bahasa Indonesia"],
];

async function resolveWikidataSummary(
  vault: Vault | null,
  qid: Qid | undefined,
): Promise<WikidataSummary | undefined> {
  if (!vault || !qid) return undefined;
  const hit = await vault.get("wikidata", qid);
  if (hit.status !== "hit") return undefined;
  return summarizeWikidataEntity(parseWikidataEntity(hit.bytes));
}

async function resolveQidMedia(
  vault: Vault | null,
  mediaFn: MediaFn,
  qid: Qid | undefined,
  alt: string,
): Promise<MediaAsset | undefined> {
  const wd = await resolveWikidataSummary(vault, qid);
  if (!wd?.imageFileTitle) return undefined;
  return mediaFn(wd.imageFileTitle, alt);
}

function buildMultilingualRefs(wd: WikidataSummary | undefined): MultilingualSourceRef[] {
  if (!wd) return [];
  const refs: MultilingualSourceRef[] = [];
  for (const [site, lang, label] of MULTI_LANG_SITES) {
    const title = wd.sitelinks[site];
    if (title) refs.push({ lang, label, wpKey: `${lang}:${title}` });
  }
  return refs;
}

function makeDossierWpCitation(spec: CoreDossierSpec): SourceCitation {
  const slugTitle = encodeURIComponent(spec.wpTitle.replace(/ /g, "_"));
  return {
    id: `wp-${spec.slug}`,
    source: "wikipedia",
    title: `Wikipedia — ${spec.wpTitle}`,
    url: `https://en.wikipedia.org/wiki/${slugTitle}`,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
}

async function resolveWikisourceVoice(
  vault: Vault | null,
  spec: CoreDossierSpec,
  voiceSpec: CoreVoiceSpec,
): Promise<{ excerpt: string; citation: SourceCitation }> {
  const citId = `ws-${spec.slug}`;
  let excerpt = voiceSpec.fallbackExcerpt;
  let url = voiceSpec.wikisourceTitle
    ? `https://en.wikisource.org/wiki/${encodeURIComponent(voiceSpec.wikisourceTitle.replace(/ /g, "_"))}`
    : "https://en.wikisource.org/";
  let titleSuffix = voiceSpec.wikisourceTitle ?? voiceSpec.title;

  if (vault && voiceSpec.wikisourceTitle) {
    const hit = await vault.get("wikisource", voiceSpec.wikisourceTitle);
    if (hit.status === "hit") {
      const parsed = parseWikisourceBundle(hit.bytes, {
        keyword: voiceSpec.wikisourceKeyword,
        maxChars: voiceSpec.wikisourceMaxChars,
        minKeywordChars: voiceSpec.wikisourceMinChars,
      });
      if (parsed.excerpt.length >= 20) excerpt = parsed.excerpt;
      url = parsed.url;
      titleSuffix = `${parsed.title} (rev ${parsed.revision})`;
    }
  }

  return {
    excerpt,
    citation: {
      id: citId,
      source: "wikisource",
      title: `Wikisource — ${titleSuffix}`,
      url,
      license: "CC-BY-SA-4.0",
      pdBasis: "cc-by-sa",
    },
  };
}

function resolveLocalArchiveVoice(
  spec: CoreDossierSpec,
  voiceSpec: CoreVoiceSpec,
): { excerpt: string; citation: SourceCitation } {
  const commonCit = voiceSpec.citationId
    ? (COMMON_SOURCES as Record<string, SourceCitation>)[voiceSpec.citationId]
    : undefined;
  const archiveLabel =
    voiceSpec.archive === "paper-lanterns" ? "Paper Lanterns" : "Project Akshara";
  const citation: SourceCitation = commonCit ?? {
    id: voiceSpec.citationId ?? `archive-${spec.slug}`,
    source: voiceSpec.archive,
    title: `${archiveLabel} — ${voiceSpec.title}`,
    license: "Public domain (diplomatic archival edition)",
    pdBasis: "pd-worldwide",
  };
  return { excerpt: voiceSpec.fallbackExcerpt, citation };
}

async function resolveVoice(
  vault: Vault | null,
  spec: CoreDossierSpec,
  voiceSpec: CoreVoiceSpec,
): Promise<{ voice: ArchiveVoice; citation: SourceCitation }> {
  const resolved =
    voiceSpec.archive === "wikisource"
      ? await resolveWikisourceVoice(vault, spec, voiceSpec)
      : resolveLocalArchiveVoice(spec, voiceSpec);

  const voice: ArchiveVoice = {
    id: `v-${spec.slug}`,
    archive: voiceSpec.archive,
    title: voiceSpec.title,
    author: voiceSpec.author,
    ...(voiceSpec.recipient !== undefined ? { recipient: voiceSpec.recipient } : {}),
    dateline: voiceSpec.dateline,
    year: voiceSpec.year,
    origin: { name: voiceSpec.origin[0], coords: voiceSpec.origin[1] },
    ...(voiceSpec.destination !== undefined
      ? { destination: { name: voiceSpec.destination[0], coords: voiceSpec.destination[1] } }
      : {}),
    excerpt: resolved.excerpt,
    editorialContext: voiceSpec.editorialContext,
    citationId: resolved.citation.id,
  };

  return { voice, citation: resolved.citation };
}

function toEntitySeed(spec: CoreDossierSpec, entity: CoreEntitySpec): EntitySeedSpec {
  return {
    slug: entity.slug,
    qid: entity.qid,
    wpTitle: entity.wpTitle,
    kind: entity.kind,
    name: entity.name,
    subtitle: entity.subtitle,
    dateLabel: entity.dateLabel,
    focalYear: spec.focalYear,
    region: entity.region ?? spec.region,
    ...(entity.coords !== undefined ? { coords: entity.coords } : {}),
    shortBlurb: entity.shortBlurb,
    fallbackParagraphs: [entity.longBlurb],
    facts: entity.facts.map(([label, value]) => ({ label, value })),
    dossierLinks: [{ slug: spec.slug, roleInStory: entity.shortBlurb }],
    relatedSlugs: entity.relatedSlugs,
  };
}

type ExtendedRulerSpec = CoreDossierSpec["rulers"][number] & {
  id?: string | undefined;
  parentIds?: readonly string[] | undefined;
  edgeKind?: DynastyNode["edgeKind"] | undefined;
};

type ExtendedDossierSpec = CoreDossierSpec & {
  lineageKind?: Dossier["lineageKind"] | undefined;
};

function toDynastyNode(
  slug: string,
  r: ExtendedRulerSpec,
  idx: number,
  prevId: string | undefined,
  portrait: MediaAsset | undefined,
  baseCits: string[],
): DynastyNode {
  const parentIds = r.parentIds ? [...r.parentIds] : prevId ? [prevId] : [];
  const edgeKind = r.edgeKind ?? (idx > 0 ? "predecessor" : "parent");
  return {
    id: r.id ?? `r-${slug}-${idx}`,
    name: r.name,
    role: r.role,
    reignLabel: r.reignLabel,
    startYear: r.startYear,
    endYear: r.endYear,
    parentIds,
    edgeKind,
    ...(r.highlight ? { highlight: true } : {}),
    ...(r.qid !== undefined ? { qid: r.qid } : {}),
    ...optMedia("portrait", portrait),
    blurb: r.blurb,
    citations: baseCits,
  };
}

function buildDynastyTree(
  spec: CoreDossierSpec,
  rulerMedia: readonly (MediaAsset | undefined)[],
  baseCits: string[],
): DynastyNode[] {
  const rulers: readonly ExtendedRulerSpec[] = spec.rulers;
  return rulers.map((r, idx) => {
    const prevId = idx > 0 ? (rulers[idx - 1]?.id ?? `r-${spec.slug}-${idx - 1}`) : undefined;
    return toDynastyNode(spec.slug, r, idx, prevId, rulerMedia[idx], baseCits);
  });
}

async function compileSingleCoreDossier(
  vault: Vault | null,
  mediaFn: MediaFn,
  spec: CoreDossierSpec,
): Promise<{
  dossier: Dossier;
  beacons: StoryBeacon[];
  entitySeeds: EntitySeedSpec[];
  multilingual: MultilingualSourceRef[];
}> {
  const wpCit = makeDossierWpCitation(spec);
  const sources: SourceCitation[] = [
    wpCit,
    COMMON_SOURCES.wdSpine,
    COMMON_SOURCES.cliopatria,
    COMMON_SOURCES.modelski,
  ];
  const baseCits = [wpCit.id, "wdSpine"];

  const [primaryWd, rulerMedia, contempMedia, entityMedia, resolvedVoice] = await Promise.all([
    resolveWikidataSummary(vault, spec.primaryQid),
    Promise.all(spec.rulers.map((r) => resolveQidMedia(vault, mediaFn, r.qid, r.name))),
    Promise.all(spec.contemporaries.map((c) => resolveQidMedia(vault, mediaFn, c.qid, c.name))),
    Promise.all(spec.entities.map((e) => resolveQidMedia(vault, mediaFn, e.qid, e.name))),
    spec.voice ? resolveVoice(vault, spec, spec.voice) : Promise.resolve(undefined),
  ]);

  if (resolvedVoice) sources.push(resolvedVoice.citation);

  const archivalTable = spec.archivalTableSpec
    ? resolveArchivalTable(spec.archivalTableSpec)
    : spec.archivalTable;
  if (archivalTable && !sources.some((s) => s.id === archivalTable.citationId)) {
    const commonCit = (COMMON_SOURCES as Record<string, SourceCitation>)[archivalTable.citationId];
    sources.push(
      spec.archivalTableSpec?.citation ??
        commonCit ?? {
          id: archivalTable.citationId,
          source: "akshara",
          title: archivalTable.subtitle
            ? `Project Akshara — ${archivalTable.title} (${archivalTable.subtitle})`
            : `Project Akshara — ${archivalTable.title}`,
          license: "Public domain (Project Akshara diplomatic edition)",
          pdBasis: "pd-worldwide",
        },
    );
  }

  const connections: ConnectionArc[] = spec.arcs.map((a) => ({
    id: a.id,
    kind: a.kind,
    lenses: [...a.lenses],
    from: { name: a.from[0], coords: a.from[1] },
    to: { name: a.to[0], coords: a.to[1] },
    yearSpan: [...(a.yearSpan ?? yearsInTitle(a.label) ?? spec.yearSpan)],
    label: a.label,
    summary: a.summary,
    ...(a.dossierSlug !== undefined ? { dossierSlug: a.dossierSlug } : {}),
    citations: baseCits,
  }));

  const dynastyTree = buildDynastyTree(spec, rulerMedia, baseCits);

  const contemporaries: Contemporary[] = spec.contemporaries.map((c, idx) => ({
    id: `c-${spec.slug}-${idx}`,
    name: c.name,
    role: c.role,
    place: c.place,
    region: c.region,
    birthYear: c.birthYear,
    deathYear: c.deathYear,
    ...(c.qid !== undefined ? { qid: c.qid } : {}),
    ...optMedia("portrait", contempMedia[idx]),
    blurb: c.blurb,
    citations: baseCits,
  }));

  const entities: EntityCard[] = spec.entities.map((e, idx) => ({
    id: `ec-${e.slug}`,
    kind: e.kind,
    facet: e.facet,
    name: e.name,
    subtitle: e.subtitle,
    dateLabel: e.dateLabel,
    region: e.region ?? spec.region,
    shortBlurb: e.shortBlurb,
    longBlurb: e.longBlurb,
    ...(e.coords !== undefined ? { coords: e.coords } : {}),
    ...optMedia("media", entityMedia[idx]),
    entitySlug: e.slug,
    qid: e.qid,
    citations: baseCits,
  }));

  const extSpec: ExtendedDossierSpec = spec;
  const dossier: Dossier = {
    schemaVersion: 1,
    slug: spec.slug,
    kind: spec.kind,
    title: spec.title,
    subtitle: spec.subtitle,
    eraLabel: spec.eraLabel,
    focalYear: spec.focalYear,
    yearSpan: [spec.yearSpan[0], spec.yearSpan[1]],
    region: spec.region,
    coords: spec.coords,
    zoom: spec.zoom,
    historianIntro: {
      headline: spec.headline,
      paragraphs: [...spec.paragraphs],
      watchFor: [...spec.watchFor],
      citations: [...baseCits, "cliopatria"],
    },
    ...(extSpec.lineageKind !== undefined ? { lineageKind: extSpec.lineageKind } : {}),
    ...(spec.hostPolitySlug !== undefined ? { hostPolitySlug: spec.hostPolitySlug } : {}),
    ...(archivalTable !== undefined ? { archivalTable } : {}),
    connections,
    dynastyTree,
    contemporaries,
    voices: resolvedVoice ? [resolvedVoice.voice] : [],
    entities,
    relatedCards: [],
    sources,
  };

  const beacons: StoryBeacon[] = spec.beacons.map((b) => ({
    id: b.id,
    title: b.title,
    placeLabel: b.placeLabel,
    hook: b.hook,
    year: spec.focalYear,
    yearSpan: [spec.yearSpan[0], spec.yearSpan[1]],
    lenses: [...b.lenses],
    region: spec.region,
    coords: b.coords ?? spec.coords,
    dossierSlug: spec.slug,
    citations: ["wdSpine", "cliopatria"],
  }));

  return {
    dossier,
    beacons,
    entitySeeds: spec.entities.map((e) => toEntitySeed(spec, e)),
    multilingual: buildMultilingualRefs(primaryWd),
  };
}

/** Deterministically compile all declarative core-catalog dossiers and linked entity seeds. */
export async function buildCoreCatalogDossiers(
  vault: Vault | null,
  mediaFn: MediaFn,
): Promise<{
  dossiers: Dossier[];
  beacons: StoryBeacon[];
  entitySeeds: EntitySeedSpec[];
  multilingualKeys: Record<string, readonly MultilingualSourceRef[]>;
}> {
  const compiled = await Promise.all(
    CORE_DOSSIER_SPECS.map((spec) => compileSingleCoreDossier(vault, mediaFn, spec)),
  );
  const multilingualKeys: Record<string, readonly MultilingualSourceRef[]> = {};
  for (const [idx, item] of compiled.entries()) {
    const slug = CORE_DOSSIER_SPECS[idx]?.slug;
    if (slug && item.multilingual.length > 0) multilingualKeys[slug] = item.multilingual;
  }
  return {
    dossiers: compiled.map((c) => c.dossier),
    beacons: compiled.flatMap((c) => c.beacons),
    entitySeeds: compiled.flatMap((c) => c.entitySeeds),
    multilingualKeys,
  };
}
