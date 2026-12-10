import {
  type AksharaBookSummary,
  CULTURE_ERA_BOUNDS,
  CULTURE_MEDIA,
  CULTURE_REPOSITORY_LABELS,
  CULTURE_SHARD_ERAS,
  type CultureDatePrecision,
  type CultureDensity,
  type CultureDensityBin,
  CultureDensitySchema,
  type CultureEraShard,
  CultureEraShardSchema,
  type CultureMedium,
  type CultureRepository,
  type CultureShardEra,
  type CultureWork,
  CultureWorkSchema,
  cultureShardEraForYear,
  type Dossier,
  type EntitySummary,
  emptyCultureMediumCounts,
  emptyCultureRegionCounts,
  formatYear,
  HISTORY_END,
  HISTORY_START,
  type LiteratureWork,
  type LiteratureWorkKind,
  type MuseumArtifact,
  type PdBasis,
  type PolityBrief,
  type SourceCitation,
  type SourceKind,
  toPassSlug,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  YearSchema,
  type YearZeitgeist,
  YearZeitgeistPayloadSchema,
  YearZeitgeistSchema,
} from "@palimpsest/schema";
import {
  CURATED_ARCHIVE_OCR_CATALOG,
  type IndexedLetter,
  isBannedTierDWork,
  type OcrBookPayload,
  trimCleanSentences,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { buildArchiveOcrCitation } from "./evidence-packet.ts";

const DECODER = new TextDecoder();
const ENCODER = new TextEncoder();
const MAX_DENSITY_BYTES = 16 * 1024;
const MAX_SHARD_BYTES = 240 * 1024;
const MAX_SHARD_CANDIDATE_WORKS = 450;

export const VAULT_CULTURE_PINS: ReadonlyArray<{ source: SourceKind; key: string }> = [
  { source: "wikisource", key: "culture:wikisource-catalog" },
  { source: "wikisource", key: "culture:wikisource-works-catalog" },
  { source: "gutenberg", key: "culture:gutenberg-catalog" },
  { source: "standard-ebooks", key: "culture:standard-ebooks-catalog" },
  { source: "librivox", key: "culture:librivox-catalog" },
  { source: "museum-cc0", key: "culture:art-architecture-catalog" },
  { source: "commons", key: "culture:music-cinema-science-catalog" },
];

function mapRepoSourceKind(repo: CultureRepository): SourceKind {
  switch (repo) {
    case "met":
    case "cma":
    case "aic":
    case "smithsonian":
    case "nomisma":
      return "museum-cc0";
    case "wikimedia-commons":
      return "commons";
    default:
      return repo;
  }
}

const REPO_DEFAULT_URLS: Record<CultureRepository, string> = {
  wikisource: "https://wikisource.org/",
  gutenberg: "https://www.gutenberg.org/",
  "standard-ebooks": "https://standardebooks.org/",
  librivox: "https://librivox.org/",
  "paper-lanterns": "https://paperlanterns.ink/",
  akshara: "https://akshara.ink/",
  met: "https://www.metmuseum.org/",
  cma: "https://www.clevelandart.org/",
  aic: "https://www.artic.edu/",
  smithsonian: "https://www.si.edu/openaccess",
  nomisma: "https://nomisma.org/",
  "wikimedia-commons": "https://commons.wikimedia.org/",
  "internet-archive": "https://archive.org/",
};

const STOP_WORDS = new Set([
  "about",
  "after",
  "among",
  "ancient",
  "between",
  "book",
  "books",
  "chronicle",
  "empire",
  "essay",
  "from",
  "history",
  "letters",
  "novel",
  "poem",
  "poems",
  "state",
  "story",
  "treatise",
  "under",
  "volume",
  "world",
]);

const OPTIONAL_WORK_KEYS = [
  "excerpt",
  "stanzas",
  "description",
  "imageUrl",
  "imageThumbUrl",
  "imageAlt",
  "audioUrl",
  "videoUrl",
  "posterUrl",
  "placeLabel",
  "coords",
  "qid",
  "gutenbergId",
  "librivoxId",
  "iaId",
  "fromTheSourceNote",
] as const;

export interface CompileCultureInput {
  generatedAt: string;
  vault: Vault | null;
  allLetters: readonly IndexedLetter[];
  aksharaBooks: readonly AksharaBookSummary[];
  museumArtifacts: readonly MuseumArtifact[];
  literatureWorks: readonly LiteratureWork[];
  dossiers: readonly Dossier[];
  briefs: readonly PolityBrief[];
  entitySummaries: readonly EntitySummary[];
  sources: readonly SourceCitation[];
}

export interface CompileCultureOutput {
  density: CultureDensity;
  eraShards: Map<CultureShardEra, CultureEraShard>;
  allWorks: CultureWork[];
  zeitgeists: YearZeitgeist[];
  sources: SourceCitation[];
}

function clampImportance(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

function ensureCitation(
  sourceMap: Map<string, SourceCitation>,
  citationId: string,
  work: Pick<CultureWork, "repository" | "license" | "pdBasis" | "sourceUrl">,
): void {
  if (sourceMap.has(citationId)) return;
  sourceMap.set(citationId, {
    id: citationId,
    source: mapRepoSourceKind(work.repository),
    title: `${CULTURE_REPOSITORY_LABELS[work.repository]} Cultural Archive`,
    url: REPO_DEFAULT_URLS[work.repository] ?? work.sourceUrl,
    license: work.license,
    pdBasis: work.pdBasis,
  });
}

function findCitationIdBySource(
  sourceMap: ReadonlyMap<string, SourceCitation>,
  kind: SourceKind,
  fallbackId: string,
): string {
  for (const [id, cit] of sourceMap) {
    if (cit.source === kind) return id;
  }
  return fallbackId;
}

function mapLiteratureKindToMedium(kind: LiteratureWorkKind): CultureMedium {
  if (kind === "poetry" || kind === "essay") return "poem-essay-speech";
  if (kind === "letters") return "letter";
  if (kind === "science") return "map-science";
  return "book";
}

function mapArtifactDatePrecision(span: readonly [Year, Year]): CultureDatePrecision {
  const diff = span[1] - span[0];
  if (diff === 0) return "exact";
  if (diff <= 15) return "decade";
  return "circa";
}

function capitalizeWord(raw: string): string {
  const clean = raw.trim();
  if (!clean) return "Work";
  return (clean.charAt(0).toUpperCase() + clean.slice(1)).slice(0, 80);
}

function validateAndRegisterWork(
  candidate: CultureWork,
  sourceMap: Map<string, SourceCitation>,
): CultureWork | null {
  const parsed = CultureWorkSchema.safeParse(candidate);
  if (!parsed.success) return null;
  ensureCitation(sourceMap, parsed.data.citationId, parsed.data);
  return parsed.data;
}

function letterToCultureWork(
  letter: IndexedLetter,
  sourceMap: Map<string, SourceCitation>,
): CultureWork | null {
  if (letter.year === undefined || isBannedTierDWork(letter.volumeTitle, letter.sender)) {
    return null;
  }
  const title = letter.recipient
    ? `${letter.sender} → ${letter.recipient}`
    : `Letter from ${letter.sender} (${letter.dateline})`;
  const pdBasis: PdBasis = letter.year <= 1928 ? "pd-us" : "pd-india";
  const citationId = findCitationIdBySource(sourceMap, "paper-lanterns", "culture-paper-lanterns");
  const excerpt = trimCleanSentences(letter.incipit, 1180);
  const description = trimCleanSentences(`${letter.volumeTitle} · ${letter.dateline}`, 390);
  const placeLabel = letter.origin?.name.trim().slice(0, 120);
  const importance = clampImportance(
    56 + (letter.dossierSlug ? 10 : 0) + (letter.origin ? 5 : 0) + (excerpt.length > 80 ? 3 : 0),
  );
  return validateAndRegisterWork(
    {
      id: `pl-letter:${letter.id}`,
      title,
      creator: letter.sender,
      year: letter.year,
      dateLabel: letter.dateline || formatYear(letter.year),
      datePrecision: "exact",
      medium: "letter",
      form: "Letter",
      region: letter.region,
      lang: "en",
      repository: "paper-lanterns",
      pdBasis,
      license: "Public Domain / Paper Lanterns Diplomatic Edition",
      sourceUrl: `https://paperlanterns.ink/collections/${encodeURIComponent(letter.bookId)}/`,
      ...(excerpt ? { excerpt } : {}),
      ...(description ? { description } : {}),
      ...(placeLabel ? { placeLabel } : {}),
      ...(letter.origin ? { coords: letter.origin.coords } : {}),
      ...(letter.dossierSlug ? { dossierSlugs: [letter.dossierSlug] } : {}),
      importance,
      citationId,
    },
    sourceMap,
  );
}

function aksharaToCultureWork(
  book: AksharaBookSummary,
  sourceMap: Map<string, SourceCitation>,
): CultureWork | null {
  const creator = book.authors.join(", ");
  if (isBannedTierDWork(book.title, creator)) return null;
  const citationId = findCitationIdBySource(sourceMap, "akshara", "culture-akshara");
  const excerpt =
    book.sampleTableCaptions.length > 0
      ? trimCleanSentences(
          `Archival tables: ${book.sampleTableCaptions.slice(0, 4).join("; ")}.`,
          1180,
        )
      : undefined;
  const descRaw = book.subtitle
    ? `${book.subtitle} (${book.pages} pages, ${book.tablesCount} statistical tables)`
    : `${book.collection} · ${book.pages} digitized pages, ${book.tablesCount} statistical tables`;
  const description = trimCleanSentences(descRaw, 390);
  const pubYear = YearSchema.safeParse(book.publicationYear);
  const workYear = pubYear.success ? pubYear.data : book.focalYear;
  return validateAndRegisterWork(
    {
      id: `akshara:${book.bookId}`,
      title: book.title,
      creator,
      year: workYear,
      dateLabel: formatYear(workYear),
      datePrecision: "exact",
      medium: "book",
      form: book.tablesCount > 0 ? "Archival Treatise & Tables" : "Digitized Book",
      region: book.region,
      lang: "en",
      repository: "akshara",
      pdBasis: book.pdBasis,
      license: book.pdBasis === "cc0" ? "CC0 1.0" : "Public Domain / Project Akshara",
      sourceUrl: `https://akshara.ink/books/${encodeURIComponent(book.bookId)}/`,
      ...(excerpt ? { excerpt } : {}),
      ...(description ? { description } : {}),
      coords: book.coords,
      ...(book.linkedDossierSlug ? { dossierSlugs: [book.linkedDossierSlug] } : {}),
      importance: clampImportance(56 + book.rubricScore * 0.25 + (book.linkedDossierSlug ? 8 : 0)),
      citationId,
    },
    sourceMap,
  );
}

function buildArtifactMediaFields(artifact: MuseumArtifact): Partial<CultureWork> {
  if (!artifact.media) return {};
  const alt = trimCleanSentences(artifact.media.alt, 235);
  return {
    imageUrl: artifact.media.url,
    imageThumbUrl: artifact.media.url,
    ...(alt ? { imageAlt: alt } : {}),
  };
}

function artifactToCultureWork(
  artifact: MuseumArtifact,
  sourceMap: Map<string, SourceCitation>,
): CultureWork | null {
  if (isBannedTierDWork(artifact.title, artifact.creatorOrCulture)) return null;
  const description = trimCleanSentences(artifact.description, 390);
  const placeLabel = artifact.origin.name.trim().slice(0, 120);
  const boost = (artifact.dossierSlug ? 8 : 0) + (artifact.entitySlug ? 5 : 0);
  return validateAndRegisterWork(
    {
      id: `museum:${artifact.id}`,
      title: artifact.title,
      creator: artifact.creatorOrCulture,
      year: artifact.focalYear,
      ...(artifact.yearSpan[1] > artifact.focalYear ? { yearEnd: artifact.yearSpan[1] } : {}),
      dateLabel: artifact.dateLabel,
      datePrecision: mapArtifactDatePrecision(artifact.yearSpan),
      medium: "art-architecture",
      form: capitalizeWord(artifact.kind),
      region: artifact.region,
      lang: "en",
      repository: artifact.provider,
      pdBasis: "cc0",
      license: artifact.media?.license ?? "CC0 1.0 Open Access",
      sourceUrl: artifact.museumUrl,
      ...(description ? { description } : {}),
      ...buildArtifactMediaFields(artifact),
      ...(placeLabel ? { placeLabel } : {}),
      coords: artifact.origin.coords,
      ...(artifact.qid ? { qid: artifact.qid } : {}),
      ...(artifact.dossierSlug ? { dossierSlugs: [artifact.dossierSlug] } : {}),
      ...(artifact.entitySlug ? { entitySlugs: [artifact.entitySlug] } : {}),
      importance: clampImportance((artifact.media ? 74 : 58) + boost),
      citationId: artifact.citationId,
    },
    sourceMap,
  );
}

function literatureToCultureWork(
  work: LiteratureWork,
  sourceMap: Map<string, SourceCitation>,
): CultureWork | null {
  if (isBannedTierDWork(work.title, work.author)) return null;
  const excerpt = trimCleanSentences(work.excerpt, 1180);
  const description = trimCleanSentences(work.editorialHook, 390);
  const existingCit = sourceMap.get(work.citationId);
  return validateAndRegisterWork(
    {
      id: `lit:${work.id}`,
      title: work.title,
      creator: work.author,
      year: work.year,
      dateLabel: work.dateLabel,
      datePrecision: work.dateLabel.startsWith("c.") ? "circa" : "exact",
      medium: mapLiteratureKindToMedium(work.kind),
      form: capitalizeWord(work.kind),
      region: work.region,
      lang: work.lang.slice(0, 16),
      repository: work.repository,
      pdBasis: work.pdBasis,
      license: existingCit?.license ?? "Public Domain / Open Access",
      sourceUrl: work.url,
      ...(excerpt ? { excerpt } : {}),
      ...(description ? { description } : {}),
      ...(work.dossierSlugs?.length ? { dossierSlugs: work.dossierSlugs } : {}),
      ...(work.politySlugs?.length ? { politySlugs: work.politySlugs } : {}),
      ...(work.entitySlugs?.length ? { entitySlugs: work.entitySlugs } : {}),
      importance: clampImportance(
        72 + (work.dossierSlugs?.length ? 6 : 0) + (excerpt.length > 120 ? 4 : 0),
      ),
      citationId: work.citationId,
    },
    sourceMap,
  );
}

function ingestCatalogSources(rawSources: unknown, sourceMap: Map<string, SourceCitation>): void {
  if (!Array.isArray(rawSources)) return;
  const sourceItemSchema = CultureEraShardSchema.shape.sources.element;
  for (const s of rawSources) {
    const parsedCit = sourceItemSchema.safeParse(s);
    if (parsedCit.success && !sourceMap.has(parsedCit.data.id)) {
      sourceMap.set(parsedCit.data.id, parsedCit.data);
    }
  }
}

async function readSingleVaultCatalog(
  vault: Vault,
  pinSpec: { source: SourceKind; key: string },
  sourceMap: Map<string, SourceCitation>,
): Promise<CultureWork[]> {
  const hit = await vault.get(pinSpec.source, pinSpec.key);
  if (hit.status !== "hit") return [];
  let raw: unknown;
  try {
    raw = JSON.parse(DECODER.decode(hit.bytes));
  } catch {
    return [];
  }
  if (!raw || typeof raw !== "object") return [];
  const bundle = raw as { works?: unknown; sources?: unknown };
  ingestCatalogSources(bundle.sources, sourceMap);
  if (!Array.isArray(bundle.works)) return [];

  const works: CultureWork[] = [];
  for (const item of bundle.works) {
    const parsed = CultureWorkSchema.safeParse(item);
    if (!parsed.success || isBannedTierDWork(parsed.data.title, parsed.data.creator)) continue;
    ensureCitation(sourceMap, parsed.data.citationId, parsed.data);
    works.push(parsed.data);
  }
  return works;
}

async function loadSingleCuratedOcrWork(
  vault: Vault,
  entry: (typeof CURATED_ARCHIVE_OCR_CATALOG)[number],
  sourceMap: Map<string, SourceCitation>,
): Promise<CultureWork | undefined> {
  const ocrHit = await vault.get("internet-archive", `ocr:${entry.iaId}`);
  if (ocrHit.status !== "hit") return undefined;
  try {
    const book = JSON.parse(DECODER.decode(ocrHit.bytes)) as Partial<OcrBookPayload>;
    const firstText = book.chapters?.find((c) => c.text.trim().length >= 80)?.text;
    if (!firstText) return undefined;
    const cit = buildArchiveOcrCitation(entry.iaId, {
      ...(book.title ? { title: book.title } : {}),
      ...(book.author ? { creator: book.author } : {}),
      ...(book.year !== undefined ? { year: book.year } : {}),
      ...(book.url ? { url: book.url } : {}),
      pdBasis: entry.sourceBasis,
    });
    if (!sourceMap.has(cit.id)) sourceMap.set(cit.id, cit);
    return CultureWorkSchema.parse({
      id: `ia-ocr-${entry.iaId}`,
      title: entry.title,
      creator: entry.creator,
      year: entry.historicalYear,
      dateLabel: formatYear(entry.historicalYear),
      datePrecision: "exact",
      medium: "book",
      form: "Primary Archive",
      region: entry.region,
      lang: "en",
      repository: "internet-archive",
      pdBasis: entry.sourceBasis,
      license: "Public Domain",
      sourceUrl: book.url ?? `https://archive.org/details/${encodeURIComponent(entry.iaId)}`,
      excerpt: trimCleanSentences(firstText, 1100),
      iaId: entry.iaId,
      ...(entry.dossierSlugs ? { dossierSlugs: [...entry.dossierSlugs] } : {}),
      ...(entry.politySlugs ? { politySlugs: [...entry.politySlugs] } : {}),
      importance: 88,
      citationId: cit.id,
    });
  } catch {
    return undefined;
  }
}

export async function loadCuratedOcrCultureWorks(
  vault: Vault,
  sourceMap: Map<string, SourceCitation>,
): Promise<CultureWork[]> {
  const works: CultureWork[] = [];
  for (const entry of CURATED_ARCHIVE_OCR_CATALOG) {
    const work = await loadSingleCuratedOcrWork(vault, entry, sourceMap);
    if (work) works.push(work);
  }
  return works;
}

async function loadVaultCultureCatalogs(
  vault: Vault,
  sourceMap: Map<string, SourceCitation>,
): Promise<CultureWork[]> {
  // concat, not push(...spread): a catalogue can hold more works than the call stack has slots.
  let works: CultureWork[] = [];
  for (const pinSpec of VAULT_CULTURE_PINS) {
    works = works.concat(await readSingleVaultCatalog(vault, pinSpec, sourceMap));
  }
  return works.concat(await loadCuratedOcrCultureWorks(vault, sourceMap));
}

function parseZeitgeistYear(slug: string, payload: Record<string, unknown>): Year | null {
  if (typeof payload.year === "number") {
    const res = YearSchema.safeParse(payload.year);
    if (res.success) return res.data;
  }
  const bceMatch = /^(\d+)-bce$/i.exec(slug) ?? /^-(\d+)$/.exec(slug);
  if (bceMatch?.[1]) {
    const res = YearSchema.safeParse(-Number.parseInt(bceMatch[1], 10));
    if (res.success) return res.data;
  }
  const ceMatch = /^(?:y-)?(\d+)(?:-ce)?$/i.exec(slug);
  if (ceMatch?.[1]) {
    const res = YearSchema.safeParse(Number.parseInt(ceMatch[1], 10));
    if (res.success) return res.data;
  }
  return null;
}

function resolveZeitgeistCitations(
  recordCitations: readonly string[],
  sourceMap: Map<string, SourceCitation>,
): string[] {
  const present = recordCitations.filter((id) => sourceMap.has(id));
  if (present.length > 0) return present;
  const fallbackId = findCitationIdBySource(sourceMap, "wikisource", "culture-zeitgeist");
  if (!sourceMap.has(fallbackId)) {
    sourceMap.set(fallbackId, {
      id: fallbackId,
      source: "wikisource",
      title: "Primary Cultural Archive Synthesis",
      license: "CC BY-SA 4.0 / Public Domain",
      pdBasis: "cc-by-sa",
    });
  }
  return [fallbackId];
}

async function loadSingleZeitgeistPass(
  vault: Vault,
  passSpec: { passId: string; promptVersion: string },
  sourceMap: Map<string, SourceCitation>,
  byYear: Map<number, { synthesizedAt: string; item: YearZeitgeist }>,
): Promise<void> {
  const slugs = vault.getPinnedSlugsForPass("zeitgeist", passSpec.passId, passSpec.promptVersion);
  for (const slug of slugs) {
    const record = await vault.getEnrichmentPass("zeitgeist", slug, passSpec.passId);
    if (!record) continue;
    const year = parseZeitgeistYear(slug, record.payload);
    const payloadRes = YearZeitgeistPayloadSchema.safeParse(record.payload);
    if (year === null || !payloadRes.success) continue;
    const parsed = YearZeitgeistSchema.safeParse({
      year,
      ...payloadRes.data,
      citations: resolveZeitgeistCitations(record.citations, sourceMap),
      modelMeta: {
        model: record.model,
        promptVersion: record.promptVersion,
        synthesizedAt: record.synthesizedAt,
      },
    });
    if (!parsed.success) continue;
    const prev = byYear.get(year);
    if (!prev || record.synthesizedAt >= prev.synthesizedAt) {
      byYear.set(year, { synthesizedAt: record.synthesizedAt, item: parsed.data });
    }
  }
}

async function loadVaultZeitgeists(
  vault: Vault,
  sourceMap: Map<string, SourceCitation>,
): Promise<YearZeitgeist[]> {
  if (typeof vault.getEnrichmentCounts !== "function") return [];
  const counts = vault.getEnrichmentCounts();
  const byYear = new Map<number, { synthesizedAt: string; item: YearZeitgeist }>();
  for (const passSpec of counts.passes) {
    if (passSpec.targetKind === "zeitgeist") {
      await loadSingleZeitgeistPass(vault, passSpec, sourceMap, byYear);
    }
  }
  return [...byYear.values()].map((v) => v.item).sort((a, b) => a.year - b.year);
}

function extractSourceNoteText(payload: Record<string, unknown>): string | undefined {
  for (const key of ["fromTheSourceNote", "insight", "note"]) {
    const raw = payload[key];
    if (typeof raw !== "string") continue;
    const trimmed = trimCleanSentences(raw.trim(), 480);
    if (trimmed.length >= 20 && trimmed.length <= 480) return trimmed;
  }
  return undefined;
}

async function collectCultureNotesForPass(
  vault: Vault,
  passSpec: { passId: string; promptVersion: string },
  notes: Map<string, string>,
): Promise<void> {
  const slugs = vault.getPinnedSlugsForPass("culture", passSpec.passId, passSpec.promptVersion);
  for (const slug of slugs) {
    const record = await vault.getEnrichmentPass("culture", slug, passSpec.passId);
    if (!record) continue;
    const note = extractSourceNoteText(record.payload);
    if (!note) continue;
    const workId = typeof record.payload.workId === "string" ? record.payload.workId.trim() : "";
    if (workId) notes.set(workId, note);
    notes.set(slug, note);
  }
}

async function loadVaultCultureSourceNotes(vault: Vault): Promise<Map<string, string>> {
  const notes = new Map<string, string>();
  if (typeof vault.getEnrichmentCounts !== "function") return notes;
  for (const passSpec of vault.getEnrichmentCounts().passes) {
    if (passSpec.targetKind === "culture") {
      await collectCultureNotesForPass(vault, passSpec, notes);
    }
  }
  return notes;
}

function normalizeWorkKeyPart(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function workDedupeKey(work: CultureWork): string {
  const title = normalizeWorkKeyPart(work.title);
  const creator = normalizeWorkKeyPart(work.creator);
  return title && creator ? `${title}|${creator}|${work.year}` : work.id;
}

function workRichnessScore(work: CultureWork): number {
  return (
    (work.stanzas?.length ? 35 : 0) +
    (work.excerpt ? Math.min(25, Math.floor(work.excerpt.length / 40)) : 0) +
    (work.audioUrl ? 25 : 0) +
    (work.videoUrl ? 25 : 0) +
    (work.imageUrl ? 20 : 0) +
    (work.fromTheSourceNote ? 30 : 0) +
    (work.description ? 8 : 0) +
    (work.coords ? 5 : 0) +
    (work.qid ? 4 : 0) +
    work.importance * 0.1
  );
}

function mergeSlugLists(
  a: readonly string[] | undefined,
  b: readonly string[] | undefined,
  limit = 3,
): string[] | undefined {
  const merged = [...new Set([...(a ?? []), ...(b ?? [])])].slice(0, limit);
  return merged.length > 0 ? merged : undefined;
}

function resolveYearEnd(primary: CultureWork, secondary: CultureWork): Year | undefined {
  if (primary.yearEnd !== undefined && primary.yearEnd >= primary.year) return primary.yearEnd;
  if (secondary.yearEnd !== undefined && secondary.yearEnd >= primary.year) {
    return secondary.yearEnd;
  }
  return undefined;
}

function mergeWorkPair(existing: CultureWork, incoming: CultureWork): CultureWork {
  const primary = workRichnessScore(incoming) > workRichnessScore(existing) ? incoming : existing;
  const secondary = primary === incoming ? existing : incoming;
  const merged: Record<string, unknown> = {
    ...primary,
    importance: Math.max(primary.importance, secondary.importance),
  };
  for (const key of OPTIONAL_WORK_KEYS) {
    const value = primary[key] ?? secondary[key];
    if (value !== undefined) merged[key] = value;
  }
  const yearEnd = resolveYearEnd(primary, secondary);
  if (yearEnd !== undefined) merged.yearEnd = yearEnd;
  const dossierSlugs = mergeSlugLists(primary.dossierSlugs, secondary.dossierSlugs);
  const politySlugs = mergeSlugLists(primary.politySlugs, secondary.politySlugs);
  const entitySlugs = mergeSlugLists(primary.entitySlugs, secondary.entitySlugs);
  if (dossierSlugs) merged.dossierSlugs = dossierSlugs;
  if (politySlugs) merged.politySlugs = politySlugs;
  if (entitySlugs) merged.entitySlugs = entitySlugs;
  return merged as CultureWork;
}

function attachNotesBeforeDedup(
  works: readonly CultureWork[],
  sourceNotes: ReadonlyMap<string, string>,
): CultureWork[] {
  return works.map((work) => {
    const note =
      work.fromTheSourceNote ??
      sourceNotes.get(work.id) ??
      sourceNotes.get(toPassSlug(work.id)) ??
      sourceNotes.get(toPassSlug(work.title));
    return note ? { ...work, fromTheSourceNote: note } : work;
  });
}

export function deduplicateWorks(works: readonly CultureWork[]): CultureWork[] {
  const byKey = new Map<string, CultureWork>();
  for (const work of works) {
    const key = workDedupeKey(work);
    const existing = byKey.get(key);
    byKey.set(key, existing ? mergeWorkPair(existing, work) : work);
  }
  const usedIds = new Set<string>();
  const result: CultureWork[] = [];
  for (const work of byKey.values()) {
    let id = work.id;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${work.id}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);
    result.push(id === work.id ? work : { ...work, id });
  }
  return result;
}

interface CrossLinkIndex {
  dossierSlugs: Set<string>;
  politySlugs: Set<string>;
  entitySlugs: Set<string>;
  dossiersByRegion: Map<WorldRegion, Dossier[]>;
  briefsByRegion: Map<WorldRegion, PolityBrief[]>;
  entityByQid: Map<string, EntitySummary>;
  entityByName: Map<string, EntitySummary[]>;
  entityByToken: Map<string, EntitySummary[]>;
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

function pushMapList<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

function indexEntitySummary(
  entity: EntitySummary,
  byQid: Map<string, EntitySummary>,
  byName: Map<string, EntitySummary[]>,
  byToken: Map<string, EntitySummary[]>,
): void {
  if (entity.qid) byQid.set(entity.qid, entity);
  for (const label of [entity.name, ...(entity.aliases ?? [])]) {
    const norm = normalizeWorkKeyPart(label);
    if (norm.length >= 3) pushMapList(byName, norm, entity);
  }
  for (const tok of new Set(tokenizeWords(entity.name))) {
    if (tok.length >= 5) pushMapList(byToken, tok, entity);
  }
}

function buildCrossLinkIndex(
  dossiers: readonly Dossier[],
  briefs: readonly PolityBrief[],
  entitySummaries: readonly EntitySummary[],
): CrossLinkIndex {
  const dossiersByRegion = new Map<WorldRegion, Dossier[]>();
  for (const d of dossiers) pushMapList(dossiersByRegion, d.region, d);

  const briefsByRegion = new Map<WorldRegion, PolityBrief[]>();
  for (const b of briefs) pushMapList(briefsByRegion, b.region, b);

  const entityByQid = new Map<string, EntitySummary>();
  const entityByName = new Map<string, EntitySummary[]>();
  const entityByToken = new Map<string, EntitySummary[]>();
  for (const entity of entitySummaries) {
    indexEntitySummary(entity, entityByQid, entityByName, entityByToken);
  }

  return {
    dossierSlugs: new Set(dossiers.map((d) => d.slug)),
    politySlugs: new Set(briefs.map((b) => b.slug)),
    entitySlugs: new Set(entitySummaries.map((e) => e.slug)),
    dossiersByRegion,
    briefsByRegion,
    entityByQid,
    entityByName,
    entityByToken,
  };
}

function matchDossiersForWork(
  work: CultureWork,
  words: readonly string[],
  index: CrossLinkIndex,
): string[] | undefined {
  const existing = (work.dossierSlugs ?? []).filter((s) => index.dossierSlugs.has(s));
  const candidates = index.dossiersByRegion.get(work.region) ?? [];
  const scored: Array<{ slug: string; score: number }> = [];
  for (const d of candidates) {
    if (work.year < d.yearSpan[0] - 100 || work.year > d.yearSpan[1] + 100) continue;
    const text = `${d.slug} ${d.title}`.toLowerCase();
    const hits = words.filter((w) => text.includes(w)).length;
    scored.push({ slug: d.slug, score: hits * 10_000 - Math.abs(d.focalYear - work.year) });
  }
  scored.sort((a, b) => b.score - a.score);
  return mergeSlugLists(
    existing,
    scored.slice(0, 3).map((s) => s.slug),
  );
}

function matchPolitiesForWork(
  work: CultureWork,
  words: readonly string[],
  index: CrossLinkIndex,
): string[] | undefined {
  const existing = (work.politySlugs ?? []).filter((s) => index.politySlugs.has(s));
  const candidates = index.briefsByRegion.get(work.region) ?? [];
  const scored: Array<{ slug: string; hits: number; area: number }> = [];
  for (const b of candidates) {
    if (work.year < b.from - 30 || work.year > b.to + 30) continue;
    const text = `${b.slug} ${b.name}`.toLowerCase();
    const hits = words.filter((w) => w.length >= 5 && text.includes(w)).length;
    scored.push({ slug: b.slug, hits, area: b.maxAreaKm2 });
  }
  scored.sort((a, b) => b.hits - a.hits || b.area - a.area);
  return mergeSlugLists(
    existing,
    scored.slice(0, 3).map((s) => s.slug),
  );
}

function matchEntitiesByName(work: CultureWork, index: CrossLinkIndex): string[] {
  const matched: string[] = [];
  if (work.qid) {
    const qidHit = index.entityByQid.get(work.qid);
    if (qidHit) matched.push(qidHit.slug);
  }
  for (const rawName of [work.creator, work.title]) {
    const hits = index.entityByName.get(normalizeWorkKeyPart(rawName)) ?? [];
    for (const e of hits) {
      if (Math.abs(e.focalYear - work.year) <= 120) matched.push(e.slug);
    }
  }
  return matched;
}

function matchEntitiesByToken(
  work: CultureWork,
  words: readonly string[],
  index: CrossLinkIndex,
): string[] {
  const matched: string[] = [];
  for (const tok of words) {
    if (tok.length < 5) continue;
    const hits = index.entityByToken.get(tok);
    if (!hits || hits.length > 8) continue;
    for (const e of hits) {
      if (Math.abs(e.focalYear - work.year) <= 90) matched.push(e.slug);
    }
  }
  return matched;
}

function matchEntitiesForWork(
  work: CultureWork,
  words: readonly string[],
  index: CrossLinkIndex,
): string[] | undefined {
  const existing = (work.entitySlugs ?? []).filter((s) => index.entitySlugs.has(s));
  const direct = matchEntitiesByName(work, index);
  const byToken = direct.length < 3 ? matchEntitiesByToken(work, words, index) : [];
  return mergeSlugLists(existing, [...direct, ...byToken]);
}

function crossLinkAndAttachNotes(
  works: readonly CultureWork[],
  index: CrossLinkIndex,
  sourceNotes: ReadonlyMap<string, string>,
): CultureWork[] {
  return works.map((work) => {
    const words = tokenizeWords(`${work.title} ${work.creator} ${work.placeLabel ?? ""}`);
    const dossierSlugs = matchDossiersForWork(work, words, index);
    const politySlugs = matchPolitiesForWork(work, words, index);
    const entitySlugs = matchEntitiesForWork(work, words, index);
    const note =
      work.fromTheSourceNote ??
      sourceNotes.get(work.id) ??
      sourceNotes.get(toPassSlug(work.id)) ??
      sourceNotes.get(toPassSlug(work.title));

    const updated: CultureWork = { ...work };
    if (dossierSlugs) updated.dossierSlugs = dossierSlugs;
    else delete updated.dossierSlugs;
    if (politySlugs) updated.politySlugs = politySlugs;
    else delete updated.politySlugs;
    if (entitySlugs) updated.entitySlugs = entitySlugs;
    else delete updated.entitySlugs;
    if (note) updated.fromTheSourceNote = note;
    return updated;
  });
}

function buildYearBins(stepYears: number): Array<{ from: Year; to: Year }> {
  const bins: Array<{ from: Year; to: Year }> = [];
  for (let start = HISTORY_START; start <= -1; start += stepYears) {
    const end = Math.min(-1, start + stepYears - 1);
    bins.push({ from: start as Year, to: end as Year });
  }
  for (let start = 1; start <= HISTORY_END; start += stepYears) {
    const end = Math.min(HISTORY_END, start + stepYears - 1);
    bins.push({ from: start as Year, to: end as Year });
  }
  return bins;
}

function dominantMedium(
  counts: Record<CultureMedium, number> | undefined,
): CultureMedium | undefined {
  if (!counts) return undefined;
  let best: CultureMedium | undefined;
  let bestCount = 0;
  for (const m of CULTURE_MEDIA) {
    if (counts[m] > bestCount) {
      bestCount = counts[m];
      best = m;
    }
  }
  return best;
}

function populateDensityBins(
  works: readonly CultureWork[],
  stepYears: number,
): CultureDensityBin[] {
  const ranges = buildYearBins(stepYears);
  const counts = ranges.map(() => emptyCultureMediumCounts());
  const totals = ranges.map(() => 0);

  for (const work of works) {
    const idx = ranges.findIndex((r) => work.year >= r.from && work.year <= r.to);
    if (idx === -1) continue;
    totals[idx] = (totals[idx] ?? 0) + 1;
    const medCounts = counts[idx];
    if (medCounts) medCounts[work.medium] += 1;
  }

  return ranges.map((range, i) => {
    const topMedium = dominantMedium(counts[i]);
    return {
      from: range.from,
      to: range.to,
      count: totals[i] ?? 0,
      ...(topMedium ? { topMedium } : {}),
    };
  });
}

function compileDensity(
  generatedAt: string,
  works: readonly CultureWork[],
  zeitgeists: readonly YearZeitgeist[],
): CultureDensity {
  const byMedium = emptyCultureMediumCounts();
  const byRegion = emptyCultureRegionCounts();
  for (const w of works) {
    byMedium[w.medium] += 1;
    byRegion[w.region] += 1;
  }
  const zeitgeistYears = zeitgeists.map((z) => z.year);

  for (const step of [50, 100]) {
    const density = CultureDensitySchema.parse({
      schemaVersion: 1,
      generatedAt,
      totalWorks: works.length,
      byMedium,
      byRegion,
      bins: populateDensityBins(works, step),
      zeitgeistYears,
    });
    if (ENCODER.encode(JSON.stringify(density)).byteLength <= MAX_DENSITY_BYTES) {
      return density;
    }
  }
  return CultureDensitySchema.parse({
    schemaVersion: 1,
    generatedAt,
    totalWorks: works.length,
    byMedium,
    byRegion,
    bins: populateDensityBins(works, 200),
    zeitgeistYears,
  });
}

function buildMediaRegionBuckets(eraWorks: readonly CultureWork[]): CultureWork[][] {
  const buckets: CultureWork[][] = [];
  for (const medium of CULTURE_MEDIA) {
    for (const region of WORLD_REGIONS) {
      const items = eraWorks.filter((w) => w.medium === medium && w.region === region);
      if (items.length > 0) buckets.push(items);
    }
  }
  return buckets.sort((a, b) => (b[0]?.importance ?? 0) - (a[0]?.importance ?? 0));
}

function selectBalancedWorksForEra(
  eraWorks: readonly CultureWork[],
  maxCount: number,
): CultureWork[] {
  const buckets = buildMediaRegionBuckets(eraWorks);
  const selected: CultureWork[] = [];
  let cursor = 0;
  while (selected.length < maxCount) {
    const before = selected.length;
    for (const bucket of buckets) {
      const item = bucket[cursor];
      if (!item) continue;
      selected.push(item);
      if (selected.length >= maxCount) return selected;
    }
    if (selected.length === before) break;
    cursor += 1;
  }
  return selected;
}

function collectShardSources(
  works: readonly CultureWork[],
  zeitgeists: readonly YearZeitgeist[],
  sourceMap: ReadonlyMap<string, SourceCitation>,
): SourceCitation[] {
  const needed = new Set<string>();
  for (const w of works) needed.add(w.citationId);
  for (const z of zeitgeists) {
    for (const c of z.citations) needed.add(c);
  }
  const list: SourceCitation[] = [];
  for (const id of needed) {
    const cit = sourceMap.get(id);
    if (cit) list.push(cit);
  }
  if (list.length > 0) return list;
  const fallback = sourceMap.values().next().value;
  return [
    fallback ?? {
      id: "culture-archive",
      source: "wikisource",
      title: "Palimpsest Cultural Archive",
      license: "Public Domain / Open Access",
      pdBasis: "pd-worldwide",
    },
  ];
}

function compactWorkExcerpts(
  works: readonly CultureWork[],
  maxExcerptChars: number,
): CultureWork[] {
  return works.map((w) => {
    const trimmedExcerpt =
      w.excerpt && w.excerpt.length > maxExcerptChars
        ? trimCleanSentences(w.excerpt, maxExcerptChars)
        : w.excerpt;
    const trimmedStanzas = w.stanzas && w.stanzas.length > 3 ? w.stanzas.slice(0, 3) : w.stanzas;
    return {
      ...w,
      ...(trimmedExcerpt ? { excerpt: trimmedExcerpt } : {}),
      ...(trimmedStanzas ? { stanzas: trimmedStanzas } : {}),
    };
  });
}

function buildShardPayload(
  generatedAt: string,
  era: CultureShardEra,
  totalInEra: number,
  works: readonly CultureWork[],
  zeitgeists: readonly YearZeitgeist[],
  sourceMap: ReadonlyMap<string, SourceCitation>,
): CultureEraShard {
  const bounds = CULTURE_ERA_BOUNDS[era];
  return {
    schemaVersion: 1,
    generatedAt,
    era,
    yearFrom: bounds.from,
    yearTo: bounds.to,
    totalInEra,
    works: [...works],
    ...(zeitgeists.length > 0 ? { zeitgeists: [...zeitgeists] } : {}),
    sources: collectShardSources(works, zeitgeists, sourceMap),
  };
}

function fitEraShardBudget(
  generatedAt: string,
  era: CultureShardEra,
  totalInEra: number,
  candidates: readonly CultureWork[],
  zeitgeists: readonly YearZeitgeist[],
  sourceMap: ReadonlyMap<string, SourceCitation>,
): CultureEraShard {
  const direct = buildShardPayload(generatedAt, era, totalInEra, candidates, zeitgeists, sourceMap);
  if (ENCODER.encode(JSON.stringify(direct)).byteLength <= MAX_SHARD_BYTES) {
    return CultureEraShardSchema.parse(direct);
  }

  const trimmed = compactWorkExcerpts(candidates, 360);
  let lo = 0;
  let hi = trimmed.length;
  let best = buildShardPayload(generatedAt, era, totalInEra, [], zeitgeists, sourceMap);

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const attempt = buildShardPayload(
      generatedAt,
      era,
      totalInEra,
      trimmed.slice(0, mid),
      zeitgeists,
      sourceMap,
    );
    if (ENCODER.encode(JSON.stringify(attempt)).byteLength <= MAX_SHARD_BYTES) {
      best = attempt;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return CultureEraShardSchema.parse(best);
}

function collectCorpusWorks(
  input: CompileCultureInput,
  sourceMap: Map<string, SourceCitation>,
): CultureWork[] {
  const rawWorks: CultureWork[] = [];
  const pushValid = (w: CultureWork | null): void => {
    if (w) rawWorks.push(w);
  };
  for (const letter of input.allLetters) pushValid(letterToCultureWork(letter, sourceMap));
  for (const book of input.aksharaBooks) pushValid(aksharaToCultureWork(book, sourceMap));
  for (const artifact of input.museumArtifacts) {
    pushValid(artifactToCultureWork(artifact, sourceMap));
  }
  for (const lit of input.literatureWorks) pushValid(literatureToCultureWork(lit, sourceMap));
  return rawWorks;
}

/**
 * Merge Vault-pinned cultural catalogs, local correspondence/Akshara/museum/literature corpora,
 * and optional enrichment passes into density metadata, bounded <= 240 KB era shards, and D1 rows.
 */
export async function compileCultureArtifacts(
  input: CompileCultureInput,
): Promise<CompileCultureOutput> {
  const sourceMap = new Map<string, SourceCitation>(input.sources.map((s) => [s.id, s]));
  const rawWorks: CultureWork[] = (
    input.vault ? await loadVaultCultureCatalogs(input.vault, sourceMap) : []
  ).concat(collectCorpusWorks(input, sourceMap));

  const zeitgeists = input.vault ? await loadVaultZeitgeists(input.vault, sourceMap) : [];
  const sourceNotes = input.vault ? await loadVaultCultureSourceNotes(input.vault) : new Map();
  const deduped = deduplicateWorks(attachNotesBeforeDedup(rawWorks, sourceNotes));
  const linkIndex = buildCrossLinkIndex(input.dossiers, input.briefs, input.entitySummaries);
  const linked = crossLinkAndAttachNotes(deduped, linkIndex, sourceNotes);
  const allWorks = linked.sort(
    (a, b) => b.importance - a.importance || a.year - b.year || a.id.localeCompare(b.id),
  );

  const density = compileDensity(input.generatedAt, allWorks, zeitgeists);
  const eraShards = new Map<CultureShardEra, CultureEraShard>();

  for (const era of CULTURE_SHARD_ERAS) {
    const bounds = CULTURE_ERA_BOUNDS[era];
    const eraWorks = allWorks.filter((w) => cultureShardEraForYear(w.year) === era);
    const eraZeitgeistsAll = zeitgeists.filter((z) => z.year >= bounds.from && z.year <= bounds.to);
    const eraZeitgeists =
      eraZeitgeistsAll.length <= 20
        ? eraZeitgeistsAll
        : eraZeitgeistsAll.filter((_, idx) => idx % Math.ceil(eraZeitgeistsAll.length / 20) === 0);
    const balanced = selectBalancedWorksForEra(eraWorks, MAX_SHARD_CANDIDATE_WORKS);
    eraShards.set(
      era,
      fitEraShardBudget(
        input.generatedAt,
        era,
        eraWorks.length,
        balanced,
        eraZeitgeists,
        sourceMap,
      ),
    );
  }

  return {
    density,
    eraShards,
    allWorks,
    zeitgeists,
    sources: [...sourceMap.values()],
  };
}
