import {
  type Block,
  bandById,
  type Chapter,
  type CommonsImage,
  type DateRole,
  type Dimension,
  type Disclosure,
  type Door,
  type Dossier,
  DossierSchema,
  type DossierUnit,
  formatBand,
  formatYear,
  type HistoricalDate,
  type Paragraph,
  type Party,
  type Qid,
  type RecordId,
  type Source,
  type SourcePin,
} from "@palimpsest/contracts";
import type { RulerRow, TaggedCandidate } from "../graph";
import type { Vault } from "../vault";

type RecordKind = Dossier["register"][number]["kind"];
type RegisterEntry = Dossier["register"][number];
type BuiltRegisterEntry = { qid: Qid; entry: RegisterEntry };

/** A writer cell before the compiler attaches doors: prose plus the labels it was written from. */
interface DraftParagraph {
  text: string;
  evidence: string[];
}

interface DraftChapter {
  dimension: Dimension;
  title: string;
  paragraphs: DraftParagraph[];
}

interface DraftRegisterNote {
  qid: Qid;
  paragraphs: DraftParagraph[];
}

export interface CompileInput {
  unit: DossierUnit;
  /** A place-era's place as readers know it ("Timbuktu"); the unit carries only its record id. */
  name?: string;
  plan: {
    opening: Qid[];
    /** `told` is every item the chapter's threads tell, featured or not. */
    chapters: { dimension: Dimension; featured: Qid[]; told?: Qid[] }[];
    curiosities: Qid[];
    register: Qid[];
  };
  drafts: {
    chapters: DraftChapter[];
    inView: DraftParagraph[];
    register: DraftRegisterNote[];
  };
  candidates: TaggedCandidate[];
  blocks: Map<Qid, Block>;
  /** Commons images by item (from P18); the page names what each shows. */
  images: Map<Qid, Omit<CommonsImage, "alt">>;
  rulers: RulerRow[];
  evidence: Record<string, { key: string; source: "wikipedia" | "wikidata" | "commons" }>;
  disclosure: {
    writer: string;
    audit: { auditor: string; sentencesAudited: number; fusedPer100: number } | null;
    translatedFrom: string[];
    generated: string;
    build: string;
  };
}

type CompileResult =
  | { ok: true; dossier: Dossier; notes: string[] }
  | { ok: false; reasons: string[] };

/**
 * The register kind a candidate earns (BUILD_PLAN §4.3): a person, a battle/siege, or a work by
 * its P31 class; everything else is an event when it is dated and a place when it is located but
 * undated. The table is code, never a model, so a heading's shape is deterministic.
 */
const KIND_BY_CLASS: Readonly<Record<string, RecordKind>> = {
  Q5: "person",
  Q178561: "event", // battle
  Q188055: "event", // siege
  Q3305213: "work", // painting
  Q838948: "work", // work of art
  Q860861: "work", // sculpture
  Q7725634: "work", // literary work
  Q47461344: "work", // written work
  Q571: "work", // book
  Q2188189: "work", // musical work
};

/** Per-source licence attribution for the disclosure block (BUILD_PLAN §6.5). */
const SOURCE_ATTRIBUTION: Readonly<Record<Source, string>> = {
  wikidata: "Wikidata contributors",
  wikipedia: "Wikipedia contributors",
  wikisource: "Wikisource contributors",
  commons: "Wikimedia Commons contributors",
  cliopatria: "Cliopatria (Seshat) contributors",
  glottolog: "Glottolog",
  pleiades: "Pleiades",
  periodo: "PeriodO",
  "reba-chandler": "Reba Chandler",
  openhistoricalmap: "OpenHistoricalMap contributors",
  "natural-earth": "Natural Earth",
};

/** A candidate label that can open a door, ordered longest-first so a full name wins an overlap. */
interface LabelAnchor {
  label: string;
  record: RecordId;
  qid: Qid;
}

/** A plan chapter that survived to output, with the draft its paragraphs come from. */
interface PlannedChapter {
  dimension: Dimension;
  featured: Qid[];
  told: Qid[];
  draft: DraftChapter;
}

/**
 * Compile one dossier unit from a gated plan and gated drafts. Structure (order, ids, blocks,
 * rulers, sources, disclosure) is code; prose comes from the drafts unchanged except for doors.
 * A result that fails the contract returns the reasons for the page's honest-gap state.
 */
/**
 * A compile input as JSON, so a compile-only change re-runs in seconds from a finished run
 * instead of re-running the prose lane. It is a build intermediate the run itself wrote, not a
 * published artifact; the dossier compiled from it is validated by the Dossier contract.
 */
export function serializeCompileInput(input: CompileInput): string {
  return JSON.stringify({
    ...input,
    blocks: [...input.blocks.entries()],
    images: [...input.images.entries()],
  });
}

export function parseCompileInput(json: string): CompileInput {
  const raw = JSON.parse(json) as Omit<CompileInput, "blocks" | "images"> & {
    blocks: [Qid, Block][];
    // Inputs saved before images existed have none; `recompile` resolves them afresh.
    images?: [Qid, Omit<CommonsImage, "alt">][];
  };
  return { ...raw, blocks: new Map(raw.blocks), images: new Map(raw.images) };
}

export async function compileDossier(
  deps: { vault: Vault },
  input: CompileInput,
): Promise<CompileResult> {
  const notes: string[] = [];
  const candidateByQid = indexCandidates(input.candidates);
  const idByQid = buildRecordIds(input.candidates);
  const anchors = doorAnchors(input.candidates, idByQid);
  const dimensionByQid = featuredDimensions(input.plan.chapters, input.blocks);
  const chapterPlans = planChapters(input, notes);
  const firstDimension = chapterPlans[0]?.dimension ?? input.plan.chapters[0]?.dimension;
  const builtRegister = buildRegister(
    input,
    candidateByQid,
    idByQid,
    indexRegisterNotes(input.drafts.register),
    dimensionByQid,
    firstDimension,
    anchors,
    notes,
  );
  const indexed = indexBuiltRegister(builtRegister);

  const chapters = chapterPlans.map((chapter) =>
    buildChapter(chapter, indexed.blocks, idByQid, anchors, notes),
  );
  featureUnclaimedBlocks(chapters, builtRegister, notes);
  chapters.forEach((chapter, index) => {
    const plan = chapterPlans[index];
    if (plan !== undefined) chapter.figures = chapterFigures(plan, idByQid, builtRegister);
  });
  const inView = input.drafts.inView.map((paragraph) => generatedParagraph(paragraph, anchors));

  const yearArticleLabel = enYearArticleLabel(input.unit, input.evidence);
  const captionInput = { builtRegister, candidateByQid, yearArticleLabel, anchors, notes };
  const born = assembleFigures("born", captionInput);
  const died = assembleFigures("died", captionInput);
  const curiosities = buildCuriosities(input.plan.curiosities, idByQid, indexed.entries, notes);

  const rulers = input.rulers.map((row) => toRulerEntry(row, idByQid));

  const usedLabels = collectParagraphLabels([
    inView,
    ...chapters.map((chapter) => chapter.paragraphs),
    ...builtRegister.map(({ entry }) => entry.notes),
    born.map((figure) => figure.caption),
    died.map((figure) => figure.caption),
  ]);
  addBlockLabels(usedLabels, builtRegister);
  const imageEvidence = imageSources(builtRegister);
  for (const label of Object.keys(imageEvidence)) usedLabels.add(label);

  const { pins: sources, reasons } = await readSources(
    deps,
    { ...input.evidence, ...imageEvidence },
    usedLabels,
  );
  if (reasons.length > 0) return { ok: false, reasons };

  const disclosure: Disclosure = { ...input.disclosure, licences: licencesFrom(sources) };

  const parsed = DossierSchema.safeParse({
    unit: input.unit,
    title: dossierTitle(input.unit, input.name),
    inView,
    flowedIn: [],
    chapters,
    born,
    died,
    echoes: [],
    curiosities,
    register: builtRegister.map(({ entry }) => entry),
    rulers,
    disclosure,
    sources,
  });
  if (!parsed.success) {
    return { ok: false, reasons: parsed.error.issues.map(describeIssue) };
  }
  return { ok: true, dossier: parsed.data, notes };
}

function indexCandidates(candidates: readonly TaggedCandidate[]): Map<Qid, TaggedCandidate> {
  const byQid = new Map<Qid, TaggedCandidate>();
  for (const candidate of candidates) {
    if (!byQid.has(candidate.qid)) byQid.set(candidate.qid, candidate);
  }
  return byQid;
}

/** The chapter a specimen block belongs in when no chapter claims its entry: its kind says. */
const BLOCK_DIMENSION: Record<Block["kind"], Dimension> = {
  battle: "war",
  work: "literature",
  discovery: "science",
  treaty: "power",
  disaster: "catastrophe-climate",
  reign: "power",
};

/** A chapter shows at most this many blocks the scout did not pick, so prose stays the spine. */
const MAX_DEFAULT_FEATURED = 3;

/**
 * A register entry's dimension: the chapter that features it, else the first chapter whose
 * threads tell it, else, for an entry with a block, the chapter its block's kind belongs in when
 * the dossier has one. A live scout featured nothing, and every entry fell to the first chapter.
 */
function featuredDimensions(
  chapters: readonly { dimension: Dimension; featured: Qid[]; told?: Qid[] }[],
  blocks: ReadonlyMap<Qid, Block>,
): Map<Qid, Dimension> {
  const dimensions = new Map<Qid, Dimension>();
  const claim = (qid: Qid, dimension: Dimension) => {
    if (!dimensions.has(qid)) dimensions.set(qid, dimension);
  };
  for (const chapter of chapters) for (const qid of chapter.featured) claim(qid, chapter.dimension);
  for (const chapter of chapters)
    for (const qid of chapter.told ?? []) claim(qid, chapter.dimension);
  const present = new Set(chapters.map((chapter) => chapter.dimension));
  for (const [qid, block] of blocks) {
    const dimension = BLOCK_DIMENSION[block.kind];
    if (present.has(dimension)) claim(qid, dimension);
  }
  return dimensions;
}

/** Chapters in plan order whose draft carries paragraphs; the rest are omitted and named. */
function planChapters(input: CompileInput, notes: string[]): PlannedChapter[] {
  const drafts = new Map<Dimension, DraftChapter>();
  for (const draft of input.drafts.chapters) {
    if (!drafts.has(draft.dimension)) drafts.set(draft.dimension, draft);
  }
  const planned = new Set(input.plan.chapters.map((chapter) => chapter.dimension));
  for (const draft of input.drafts.chapters) {
    if (!planned.has(draft.dimension)) {
      notes.push(`chapter draft "${draft.dimension}" is not in the plan; ignored`);
    }
  }
  const output: PlannedChapter[] = [];
  for (const chapter of input.plan.chapters) {
    const draft = drafts.get(chapter.dimension);
    if (draft === undefined || draft.paragraphs.length === 0) {
      notes.push(`chapter "${chapter.dimension}" omitted: no gated draft`);
      continue;
    }
    output.push({
      dimension: chapter.dimension,
      featured: chapter.featured,
      told: chapter.told ?? [],
      draft,
    });
  }
  return output;
}

function indexRegisterNotes(notes: readonly DraftRegisterNote[]): Map<Qid, DraftRegisterNote> {
  const byQid = new Map<Qid, DraftRegisterNote>();
  for (const note of notes) {
    if (!byQid.has(note.qid)) byQid.set(note.qid, note);
  }
  return byQid;
}

function indexBuiltRegister(built: readonly BuiltRegisterEntry[]): {
  blocks: Map<RecordId, Block | undefined>;
  entries: Map<RecordId, RegisterEntry>;
} {
  const blocks = new Map<RecordId, Block | undefined>();
  const entries = new Map<RecordId, RegisterEntry>();
  for (const { entry } of built) {
    blocks.set(entry.record, entry.block);
    entries.set(entry.record, entry);
  }
  return { blocks, entries };
}

/** ASCII-fold a label into the contract's kebab-case id; an all-symbol label still gets one. */
function slug(text: string): string {
  const folded = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return folded === "" ? "record" : folded;
}

/** One id per QID, deterministic over the candidate order; a slug collision gains `-q<number>`. */
function buildRecordIds(candidates: readonly TaggedCandidate[]): Map<Qid, RecordId> {
  const byQid = new Map<Qid, RecordId>();
  const taken = new Set<RecordId>();
  for (const candidate of candidates) {
    if (byQid.has(candidate.qid)) continue;
    const base =
      candidate.label === undefined ? `q${candidate.qid.slice(1)}` : slug(candidate.label);
    const id = uniqueId(base, taken, candidate.qid);
    taken.add(id);
    byQid.set(candidate.qid, id);
  }
  return byQid;
}

function uniqueId(base: string, taken: ReadonlySet<RecordId>, qid: Qid): RecordId {
  if (!taken.has(base)) return base;
  const suffixed = `${base}-q${qid.slice(1)}`;
  let id = suffixed;
  let n = 2;
  while (taken.has(id)) {
    id = `${suffixed}-${n}`;
    n += 1;
  }
  return id;
}

function doorAnchors(
  candidates: readonly TaggedCandidate[],
  idByQid: ReadonlyMap<Qid, RecordId>,
): LabelAnchor[] {
  const anchors: LabelAnchor[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    const label = candidate.label;
    if (label === undefined || label === "" || label.trim() !== label || seen.has(label)) continue;
    const record = idByQid.get(candidate.qid);
    if (record === undefined) continue;
    seen.add(label);
    anchors.push({ label, record, qid: candidate.qid });
  }
  anchors.sort(
    (a, b) =>
      b.label.length - a.label.length ||
      compareStrings(a.label, b.label) ||
      qidNumber(a.qid) - qidNumber(b.qid),
  );
  return anchors;
}

/**
 * Doors at the first free occurrence of each label, longest first, never overlapping. Every
 * occurrence of a longer label is claimed, linked or not, so a shorter one never opens inside
 * it: once "Mansa Musa" has its door, a later "Mansa Musa" must not become a door to "Mansa".
 */
function attachDoors(text: string, anchors: readonly LabelAnchor[]): Door[] {
  const doors: Door[] = [];
  const claimed: { start: number; end: number }[] = [];
  for (const anchor of anchors) {
    const found = freeMatches(text, anchor.label, claimed);
    const first = found[0];
    if (first !== undefined) doors.push({ ...first, record: anchor.record });
    claimed.push(...found);
  }
  doors.sort((a, b) => a.start - b.start);
  return doors;
}

function freeMatches(
  text: string,
  label: string,
  claimed: readonly { start: number; end: number }[],
): { start: number; end: number }[] {
  const matches: { start: number; end: number }[] = [];
  let from = 0;
  while (from <= text.length - label.length) {
    const start = text.indexOf(label, from);
    if (start === -1) break;
    const end = start + label.length;
    const free = !claimed.some((span) => start < span.end && end > span.start);
    if (free && isWordBoundary(text, start, end)) matches.push({ start, end });
    from = start + 1;
  }
  return matches;
}

function isWordBoundary(text: string, start: number, end: number): boolean {
  const before = start === 0 ? "" : (text[start - 1] ?? "");
  const after = end >= text.length ? "" : (text[end] ?? "");
  return !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
}

function generatedParagraph(draft: DraftParagraph, anchors: readonly LabelAnchor[]): Paragraph {
  return {
    text: draft.text,
    doors: attachDoors(draft.text, anchors),
    origin: "generated",
    evidence: draft.evidence,
  };
}

function assembledParagraph(
  text: string,
  label: string | undefined,
  anchors: readonly LabelAnchor[],
): Paragraph {
  return {
    text,
    doors: attachDoors(text, anchors),
    origin: "assembled",
    evidence: label === undefined ? [] : [label],
  };
}

function buildChapter(
  chapter: PlannedChapter,
  registerBlocks: ReadonlyMap<RecordId, Block | undefined>,
  idByQid: ReadonlyMap<Qid, RecordId>,
  anchors: readonly LabelAnchor[],
  notes: string[],
): Chapter {
  const { dimension, featured: featuredPlan, draft } = chapter;
  const output: Chapter = {
    dimension,
    title: draft.title,
    paragraphs: draft.paragraphs.map((paragraph) => generatedParagraph(paragraph, anchors)),
    figures: [],
  };
  const featured: RecordId[] = [];
  for (const qid of featuredPlan) {
    const record = idByQid.get(qid);
    if (record === undefined) {
      notes.push(`chapter "${dimension}" features unknown candidate ${qid}; dropped`);
      continue;
    }
    if (!registerBlocks.has(record)) {
      notes.push(`chapter "${dimension}" dropped featured "${record}": not a register entry`);
      continue;
    }
    if (registerBlocks.get(record) === undefined) {
      notes.push(`chapter "${dimension}" dropped featured "${record}": no block`);
      continue;
    }
    if (!featured.includes(record)) featured.push(record);
  }
  if (featured.length > 0) output.featured = featured;
  return output;
}

/**
 * A block no chapter features would never be seen (the register shows notes, not blocks), so
 * each chapter shows the unclaimed blocks of its own dimension, in register order, up to a few.
 * Selection by the scout comes first; this only fills what it left empty, from data.
 */
function featureUnclaimedBlocks(
  chapters: Chapter[],
  register: readonly BuiltRegisterEntry[],
  notes: string[],
): void {
  const claimed = new Set(chapters.flatMap((chapter) => chapter.featured ?? []));
  for (const chapter of chapters) {
    const own = chapter.featured ?? [];
    const added = register
      .map(({ entry }) => entry)
      .filter(
        (entry) =>
          entry.block !== undefined &&
          entry.dimension === chapter.dimension &&
          !claimed.has(entry.record),
      )
      .slice(0, Math.max(0, MAX_DEFAULT_FEATURED - own.length))
      .map((entry) => entry.record);
    if (added.length === 0) continue;
    for (const record of added) claimed.add(record);
    chapter.featured = [...own, ...added];
    notes.push(`chapter "${chapter.dimension}" shows unclaimed blocks: ${added.join(", ")}`);
  }
}

function buildRegister(
  input: CompileInput,
  candidateByQid: ReadonlyMap<Qid, TaggedCandidate>,
  idByQid: ReadonlyMap<Qid, RecordId>,
  noteByQid: ReadonlyMap<Qid, DraftRegisterNote>,
  dimensionByQid: ReadonlyMap<Qid, Dimension>,
  firstDimension: Dimension | undefined,
  anchors: readonly LabelAnchor[],
  notes: string[],
): BuiltRegisterEntry[] {
  const built: BuiltRegisterEntry[] = [];
  const seen = new Set<RecordId>();
  const context: RegisterContext = {
    input,
    candidateByQid,
    idByQid,
    noteByQid,
    dimensionByQid,
    firstDimension,
    anchors,
  };
  for (const qid of input.plan.register) {
    const outcome = buildRegisterEntry(qid, context, seen);
    for (const note of outcome.notes) notes.push(note);
    if (outcome.built === undefined) continue;
    built.push(outcome.built);
    seen.add(outcome.built.entry.record);
  }
  return built;
}

interface RegisterContext {
  input: CompileInput;
  candidateByQid: ReadonlyMap<Qid, TaggedCandidate>;
  idByQid: ReadonlyMap<Qid, RecordId>;
  noteByQid: ReadonlyMap<Qid, DraftRegisterNote>;
  dimensionByQid: ReadonlyMap<Qid, Dimension>;
  firstDimension: Dimension | undefined;
  anchors: readonly LabelAnchor[];
}

/** The facts an entry carries when its data has them: region, date, point, image, block. */
function addEntryFacts(
  entry: RegisterEntry,
  candidate: TaggedCandidate,
  input: CompileInput,
): void {
  if (candidate.region !== undefined) entry.region = candidate.region;
  const dated = firstInUnitDate(candidate, input.unit);
  if (dated !== undefined) {
    entry.date = dated.date;
    entry.dateRole = dated.role;
  }
  const point = candidate.coordinates;
  if (point !== undefined) entry.point = { lat: point.latitude, lon: point.longitude };
  // Only a classed item (a person, a work, a battle) shows its picture: a place's or an
  // unclassed concept's Commons image is as likely a photograph of today as of the unit's time.
  const image = input.images.get(candidate.qid);
  const classed = candidate.p31.some((qid) => KIND_BY_CLASS[qid] !== undefined);
  if (image !== undefined && classed)
    entry.image = { ...image, alt: `Picture of ${entry.heading}` };
  const block = input.blocks.get(candidate.qid);
  if (block !== undefined) entry.block = block;
}

function buildRegisterEntry(
  qid: Qid,
  context: RegisterContext,
  seen: ReadonlySet<RecordId>,
): { built?: BuiltRegisterEntry; notes: string[] } {
  const candidate = context.candidateByQid.get(qid);
  if (candidate === undefined)
    return { notes: [`register names unknown candidate ${qid}; omitted`] };
  const record = context.idByQid.get(qid);
  if (record === undefined)
    return { notes: [`register candidate ${qid} has no record id; omitted`] };
  if (seen.has(record)) {
    return { notes: [`register entry "${record}" is listed twice; the second is dropped`] };
  }
  const draft = context.noteByQid.get(qid);
  if (draft === undefined || draft.paragraphs.length === 0) {
    return { notes: [`register entry "${candidate.label ?? qid}" has no gated note; omitted`] };
  }
  const heading = candidate.label;
  if (heading === undefined) return { notes: [`register candidate ${qid} has no label; omitted`] };
  const assigned = context.dimensionByQid.get(qid);
  const dimension = assigned ?? context.firstDimension;
  if (dimension === undefined) {
    return { notes: [`register entry "${heading}" has no chapter to sit in; omitted`] };
  }
  const entry: RegisterEntry = {
    record,
    heading,
    kind: recordKind(candidate),
    dimension,
    notes: draft.paragraphs.map((paragraph) => generatedParagraph(paragraph, context.anchors)),
  };
  addEntryFacts(entry, candidate, context.input);
  const notes =
    assigned === undefined
      ? [`register entry "${heading}" has no featured chapter; placed in "${dimension}"`]
      : [];
  return { built: { qid, entry }, notes };
}

function recordKind(candidate: TaggedCandidate): RecordKind {
  for (const qid of candidate.p31) {
    const kind = KIND_BY_CLASS[qid];
    if (kind !== undefined) return kind;
  }
  if (candidate.dates.length > 0) return "event";
  if (candidate.coordinates !== undefined) return "place";
  return "event";
}

function firstInUnitDate(
  candidate: TaggedCandidate,
  unit: DossierUnit,
): { date: HistoricalDate; role: DateRole } | undefined {
  for (const entry of candidate.dates) {
    if (!entry.date.ok) continue;
    const date = entry.date.date;
    if (inUnit(date, unit)) return { date, role: entry.via };
  }
  return undefined;
}

function inUnit(date: HistoricalDate, unit: DossierUnit): boolean {
  if (unit.kind === "year") return containsYear(date, unit.year);
  const band = bandById(unit.band);
  return date.year >= band.start && date.year <= band.end;
}

/** A decade-precision date covers a year when both share a ten-year bucket on one side of zero. */
function containsYear(date: HistoricalDate, year: number): boolean {
  if (date.precision !== "decade") return date.year === year;
  const bucket = (value: number): number => Math.floor(Math.abs(value) / 10);
  return Math.sign(date.year) === Math.sign(year) && bucket(date.year) === bucket(year);
}

function yearArticleKeys(year: number): string[] {
  return year < 0 ? [`en:${-year} BC`, `en:${-year} BCE`] : [`en:${year}`, `en:AD ${year}`];
}

/** The evidence label for the English year article the born/died captions are assembled from. */
function enYearArticleLabel(
  unit: DossierUnit,
  evidence: CompileInput["evidence"],
): string | undefined {
  if (unit.kind === "year") {
    for (const key of yearArticleKeys(unit.year)) {
      for (const [label, entry] of Object.entries(evidence)) {
        if (entry.source === "wikipedia" && entry.key === key) return label;
      }
    }
  }
  for (const [label, entry] of Object.entries(evidence)) {
    if (entry.source === "wikipedia" && entry.key.startsWith("en:")) return label;
  }
  return undefined;
}

interface CaptionContext {
  builtRegister: readonly BuiltRegisterEntry[];
  candidateByQid: ReadonlyMap<Qid, TaggedCandidate>;
  yearArticleLabel: string | undefined;
  anchors: readonly LabelAnchor[];
  notes: string[];
}

/** One register candidate that was born or died in the unit, captioned from its English mention. */
function assembleFigures(kind: "born" | "died", context: CaptionContext): Dossier["born"] {
  const figures: Dossier["born"] = [];
  for (const { qid, entry } of context.builtRegister) {
    const candidate = context.candidateByQid.get(qid);
    if (candidate === undefined || !candidate.via.includes(kind)) continue;
    const mention = candidate.mentions.find((candidateMention) => candidateMention.lang === "en");
    if (mention === undefined) {
      context.notes.push(`born/died caption for "${entry.heading}" has no English article mention`);
      continue;
    }
    figures.push({
      record: entry.record,
      ...(entry.image === undefined ? {} : { image: entry.image }),
      caption: assembledParagraph(mention.text, context.yearArticleLabel, context.anchors),
    });
  }
  return figures;
}

/** A chapter's figure strip holds at most this many pictures, so the prose stays the spine. */
const MAX_CHAPTER_FIGURES = 4;

/**
 * Pictures for a chapter, nearest first: what it features, then what its threads tell, then the
 * register entries filed under it. Each is captioned by its name as a door to its note.
 */
function chapterFigures(
  plan: PlannedChapter,
  idByQid: ReadonlyMap<Qid, RecordId>,
  register: readonly BuiltRegisterEntry[],
): Chapter["figures"] {
  const entries = new Map(register.map(({ entry }) => [entry.record, entry]));
  const order = [
    ...[...plan.featured, ...plan.told].flatMap((qid) => idByQid.get(qid) ?? []),
    ...register
      .filter(({ entry }) => entry.dimension === plan.dimension)
      .map(({ entry }) => entry.record),
  ];
  const figures: Chapter["figures"] = [];
  for (const record of new Set(order)) {
    const entry = entries.get(record);
    if (entry?.image === undefined) continue;
    const name = entry.heading.trim();
    figures.push({
      record,
      image: entry.image,
      caption: {
        text: name,
        doors: [{ start: 0, end: name.length, record }],
        origin: "assembled",
        evidence: [],
      },
    });
    if (figures.length === MAX_CHAPTER_FIGURES) break;
  }
  return figures;
}

function buildCuriosities(
  qids: readonly Qid[],
  idByQid: ReadonlyMap<Qid, RecordId>,
  register: ReadonlyMap<RecordId, RegisterEntry>,
  notes: string[],
): Paragraph[] {
  const curiosities: Paragraph[] = [];
  for (const qid of qids) {
    const record = idByQid.get(qid);
    if (record === undefined) {
      notes.push(`curiosity ${qid} is not a candidate; omitted`);
      continue;
    }
    const first = register.get(record)?.notes[0];
    if (first === undefined) {
      notes.push(`curiosity "${record}" has no register note; omitted`);
      continue;
    }
    curiosities.push(first);
  }
  return curiosities;
}

function toRulerEntry(
  row: RulerRow,
  idByQid: ReadonlyMap<Qid, RecordId>,
): Dossier["rulers"][number] {
  const entry: Dossier["rulers"][number] = {
    polity: toParty(row.polity.name, row.polity.qid, idByQid),
    changedHands: row.changedHands,
    evidence: row.evidence,
  };
  if (row.region !== undefined) entry.region = row.region;
  if (row.ruler !== undefined) entry.ruler = toParty(row.ruler.name, row.ruler.qid, idByQid);
  if (row.title !== undefined) entry.title = row.title;
  if (row.reign !== undefined) entry.reign = row.reign;
  return entry;
}

/** A block or ruler party carries a door only when its QID is one of the unit's registered records. */
function toParty(name: string, qid: Qid | undefined, idByQid: ReadonlyMap<Qid, RecordId>): Party {
  const party: Party = { name };
  const record = qid === undefined ? undefined : idByQid.get(qid);
  if (record !== undefined) party.record = record;
  return party;
}

function collectParagraphLabels(groups: readonly (readonly Paragraph[])[]): Set<string> {
  const labels = new Set<string>();
  for (const group of groups) {
    for (const paragraph of group) {
      for (const label of paragraph.evidence) labels.add(label);
    }
  }
  return labels;
}

function addBlockLabels(labels: Set<string>, built: readonly BuiltRegisterEntry[]): void {
  for (const { entry } of built) {
    if (entry.block === undefined) continue;
    for (const label of blockEvidenceLabels(entry.block)) labels.add(label);
  }
}

function blockEvidenceLabels(block: Block): string[] {
  switch (block.kind) {
    case "battle":
      return battleEvidence(block);
    case "work":
      return block.incipit === undefined ? [] : [block.incipit.evidence];
    case "disaster":
      return disasterEvidence(block);
    case "discovery":
    case "treaty":
    case "reign":
      return [];
  }
}

function battleEvidence(block: Extract<Block, { kind: "battle" }>): string[] {
  const labels: string[] = [];
  for (const side of block.sides) {
    for (const quantity of [...side.strength, ...side.losses]) labels.push(quantity.evidence);
    if (side.strengthText !== undefined) labels.push(side.strengthText.evidence);
    if (side.lossesText !== undefined) labels.push(side.lossesText.evidence);
  }
  if (block.result !== undefined) labels.push(block.result.evidence);
  return labels;
}

function disasterEvidence(block: Extract<Block, { kind: "disaster" }>): string[] {
  const labels: string[] = [];
  if (block.deaths !== undefined) labels.push(block.deaths.evidence);
  if (block.deathsText !== undefined) labels.push(block.deathsText.evidence);
  return labels;
}

/**
 * Each shown image's Commons page, as evidence the compile reads back from the vault: its
 * author and licence come from that pinned revision, so it is a source like any other (I6).
 */
function imageSources(register: readonly BuiltRegisterEntry[]): CompileInput["evidence"] {
  const evidence: CompileInput["evidence"] = {};
  for (const { entry } of register) {
    if (entry.image === undefined) continue;
    evidence[`commons:${entry.image.file}`] = { key: entry.image.file, source: "commons" };
  }
  return evidence;
}

async function readSources(
  deps: { vault: Vault },
  evidence: CompileInput["evidence"],
  labels: ReadonlySet<string>,
): Promise<{ pins: SourcePin[]; reasons: string[] }> {
  const pins = new Map<string, SourcePin>();
  const reasons: string[] = [];
  for (const label of [...labels].sort(compareStrings)) {
    const entry = evidence[label];
    if (entry === undefined) {
      reasons.push(`evidence label "${label}" has no vault pin`);
      continue;
    }
    const stored = await deps.vault.get(entry.source, entry.key);
    if (stored.status !== "hit") {
      reasons.push(`vault has no pinned ${entry.source}:${entry.key} for label "${label}"`);
      continue;
    }
    pins.set(`${stored.pin.source}:${stored.pin.key}`, stored.pin);
  }
  return {
    pins: [...pins.values()].sort(
      (a, b) => compareStrings(a.source, b.source) || compareStrings(a.key, b.key),
    ),
    reasons,
  };
}

function licencesFrom(pins: readonly SourcePin[]): Disclosure["licences"] {
  const seen = new Set<string>();
  const licences: Disclosure["licences"] = [];
  for (const pin of pins) {
    const key = `${pin.source}:${pin.licence}`;
    if (seen.has(key)) continue;
    seen.add(key);
    licences.push({
      source: pin.source,
      licence: pin.licence,
      attribution: SOURCE_ATTRIBUTION[pin.source],
    });
  }
  return licences;
}

function dossierTitle(unit: DossierUnit, name: string | undefined): string {
  if (unit.kind === "year") return formatYear(unit.year);
  return `${name ?? unit.place}, ${formatBand(bandById(unit.band))}`;
}

function describeIssue(issue: { path: PropertyKey[]; message: string }): string {
  const path = issue.path.join(".");
  return path === "" ? issue.message : `${path}: ${issue.message}`;
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function qidNumber(qid: Qid): number {
  return Number(qid.slice(1));
}
