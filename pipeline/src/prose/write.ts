import {
  type Dimension,
  type DossierUnit,
  IN_VIEW_MIN_PARAGRAPHS,
  type Qid,
} from "@palimpsest/contracts";
import {
  BudgetExhausted,
  type ChatClient,
  closedWorldReport,
  EmptyResponse,
  InvalidOutput,
  mechanismReasons,
  qualityReasons,
  restatementReasons,
  splitSentences,
  styleReasons,
  type WordBounds,
} from "@palimpsest/llm";
import { z } from "zod";
import { buildPacket, type PacketEntry } from "../packets";
import type { HttpClient } from "../sources";
import type { Vault } from "../vault";
import type { ScoutPlan } from "./scout";

/** One paragraph of a draft, with the packet labels its claims rest on. */
export interface DraftParagraph {
  text: string;
  evidence: string[];
}

export interface ChapterDraft {
  dimension: Dimension;
  title: string;
  paragraphs: DraftParagraph[];
  featured: Qid[];
  packetChars: number;
  attempts: number;
  residual: string[];
}

export interface NoteDraft {
  qid: Qid;
  paragraphs: DraftParagraph[];
  attempts: number;
  residual: string[];
}

export interface EvidenceSource {
  qid: Qid;
  lang: string;
  title: string;
  revision: string;
}

/** What the writer lane hands the audit and the compiler: gated drafts plus their source pins. */
export interface Drafts {
  chapters: ChapterDraft[];
  inView: DraftParagraph[];
  register: NoteDraft[];
  evidence: Record<string, EvidenceSource>;
}

interface WriteDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
  client: ChatClient;
}

const TITLE_MAX_CHARS = 80;
const MAX_DRAFT_ATTEMPTS = 3;
const REGISTER_CONCURRENCY = 4;
/** An output budget, not a content cap: a dense chapter may run long. */
const WRITER_MAX_TOKENS = 16_000;

/** A paragraph is one unit of prose; past 220 words it stops being readable. */
const PARAGRAPH_WORDS: WordBounds = { minWords: 1, maxWords: 220 };
/** A register note is a short aside, not a chapter. */
const NOTE_WORDS: WordBounds = { minWords: 60, maxWords: 220 };

// A different model grades every sentence against the labels its paragraph cites (I8). The
// first full runs failed that audit at 22-29 fused per 100, almost all of it the writer's own
// glue: causes and summaries the evidence never states, attributions moved between sources,
// and dropped qualifiers. The rules name those failures in the grader's terms.
const HOUSE_RULES =
  "Only facts that appear in the evidence. Write plain, vivid English. Never write " +
  '"discovered" for an arrival. Name local actors, not only outsiders. Never mention evidence, ' +
  "sources or packets. Do not read out lists. Do not repeat words or facts. Translate " +
  "non-English evidence faithfully and never add facts. " +
  "Every sentence must be something the cited evidence itself says: " +
  "(1) Never add a cause, effect, purpose or lesson the evidence does not state: no " +
  '"his wealth supported the expansion", "this exposed the limits of power", "showing the ' +
  'reach of", "helped make". Two facts side by side stay two facts. ' +
  "(2) No framing or summary sentences of your own: no opening that says what a place " +
  '"stood for", no "across these regions" or "the wider world" sentence, no closing moral. ' +
  "Begin with a fact and end with a fact. " +
  "(3) Keep every qualifier and attribution exactly: considered, possibly, may have, " +
  "traditionally, legend says, according to X, X says. Credit each report to the writer the " +
  "evidence credits it to, and never move a detail from one source's account to another's. " +
  "Do not add a hedge the evidence does not make. " +
  "(4) Dates, numbers, sequences and who-did-what stay as the evidence gives them: if the " +
  "evidence says a thing happened under someone's reign, do not say that person did it. " +
  "(5) Cite, in the paragraph's evidence, every label any of its sentences draws on. ";

const CHAPTER_SHAPE = '{"title": "...", "paragraphs": [{"text": "...", "evidence": ["e1"]}]}';
const PARAGRAPHS_SHAPE = '{"paragraphs": [{"text": "...", "evidence": ["e1"]}]}';

export const CHAPTER_PROMPT =
  "You write one chapter of a historical dossier from the evidence entries you are given. " +
  `${HOUSE_RULES} Return JSON only, exactly ${CHAPTER_SHAPE}. Every paragraph cites, in ` +
  "evidence, the labels it rests on; use only labels from the entries. The title is at most 80 " +
  "characters and is not the dimension name. Each paragraph is at most 220 words.";

export const REGISTER_PROMPT =
  "You write one register note for a historical dossier from the evidence entries you are given. " +
  `${HOUSE_RULES} Return JSON only, exactly ${PARAGRAPHS_SHAPE}. The note is one to three ` +
  "paragraphs, 60 to 220 words in all, and every paragraph cites the labels it rests on.";

export const IN_VIEW_PROMPT =
  "You write the In view opening of a historical dossier: the moment and its tensions across " +
  "regions, not a retelling of the chapters. Write four or five paragraphs, each on a different " +
  "defining development of the unit and, where the evidence allows, each in a different region; " +
  "put the most consequential development first, open each paragraph on its strongest fact, and " +
  "never open on a dispute between sources or a question of dates. " +
  `${HOUSE_RULES} Return JSON only, exactly ${PARAGRAPHS_SHAPE}. Every paragraph cites the ` +
  "labels it rests on.";

const DraftParagraphSchema = z.object({
  text: z.string(),
  evidence: z.array(z.string()),
});

const ChapterResponseSchema = z.object({
  title: z.string(),
  paragraphs: z.array(DraftParagraphSchema),
});

const ParagraphsResponseSchema = z.object({
  paragraphs: z.array(DraftParagraphSchema),
});

type ParagraphsResponse = z.infer<typeof ParagraphsResponseSchema>;

interface RawPacket {
  entries: PacketEntry[];
  chars: number;
}

interface LabeledPacket {
  entries: PacketEntry[];
  labels: ReadonlySet<string>;
  textByLabel: ReadonlyMap<string, string>;
  chars: number;
}

/**
 * Packet labels are global to one `writeDrafts` run so the returned `evidence` map is a single
 * label→source registry: buildPacket restarts at `e1` per packet, so each packet is adopted in a
 * deterministic order and its entries renumbered.
 */
class LabelBook {
  private counter = 0;
  private readonly sources: Record<string, EvidenceSource> = {};

  async build(
    deps: WriteDeps,
    qids: readonly Qid[],
    languages: readonly string[],
  ): Promise<RawPacket> {
    const packet = await buildPacket(
      deps,
      qids.map((qid) => ({ qid })),
      [...languages],
    );
    return { entries: packet.entries, chars: packet.stats.chars };
  }

  adopt(raw: RawPacket): LabeledPacket {
    const entries: PacketEntry[] = [];
    const textByLabel = new Map<string, string>();
    for (const entry of raw.entries) {
      this.counter += 1;
      const label = `e${this.counter}`;
      entries.push({ ...entry, label });
      textByLabel.set(label, entry.text);
      this.sources[label] = {
        qid: entry.qid,
        lang: entry.lang,
        title: entry.title,
        revision: entry.revision,
      };
    }
    return { entries, labels: new Set(textByLabel.keys()), textByLabel, chars: raw.chars };
  }

  evidence(): Record<string, EvidenceSource> {
    return this.sources;
  }
}

interface ChapterContext {
  plan: ScoutPlan["chapters"][number];
  packet: LabeledPacket;
  request: string;
  draft: ChapterDraft;
  /** Written in several passes: a whole-chapter retry would re-send what did not fit. */
  multiPass: boolean;
}

/**
 * The most evidence one writing pass sends. The first full 1543 run sent a chapter packet of
 * about 1,021,000 tokens (full articles for 15 thread items in four languages) and overflowed
 * Space Bunny's 1M context. A heavier chapter is written thread by thread (BUILD_PLAN §6.6
 * multi-pass), never truncated. ~300k tokens keeps a pass well inside the context; the recall
 * test (per model) will replace this number with a measured reading size.
 */
const PASS_MAX_CHARS = 1_200_000;

interface DraftOutcome<P> {
  value: P | null;
  attempts: number;
  residual: string[];
}

/**
 * Write each chapter from its own threads' full evidence, gate it, and retry with the gate's
 * reasons until it passes or three attempts are spent. The best attempt is kept and any reasons
 * it still carries become `residual`, which the audit decides on: the lane never silently accepts
 * a failed chapter and never truncates evidence to make one pass.
 */
export async function writeDrafts(
  deps: WriteDeps,
  unit: DossierUnit,
  plan: ScoutPlan,
  languages: string[],
): Promise<Drafts> {
  const book = new LabelBook();
  const contexts: ChapterContext[] = [];
  for (const chapter of plan.chapters) {
    contexts.push(await writeChapter(deps, book, unit, chapter, languages));
  }

  await resolveRestatements(deps.client, contexts);
  const register = await writeRegister(deps, unit, plan, book, languages);
  const inView = await writeInView(deps.client, unit, plan, contexts, book, deps, languages);

  return {
    chapters: contexts.map((context) => context.draft),
    inView,
    register,
    evidence: book.evidence(),
  };
}

/**
 * One chapter: a single pass when its whole packet fits one pass, else one pass per thread (a
 * thread too heavy for a pass is split into item groups). Each pass is gated on its own; the
 * chapter is the passes in thread order, its title the first pass's.
 */
async function writeChapter(
  deps: WriteDeps,
  book: LabelBook,
  unit: DossierUnit,
  chapter: ScoutPlan["chapters"][number],
  languages: string[],
): Promise<ChapterContext> {
  const qids = chapter.threads.flatMap((thread) => thread.ids);
  const whole = await book.build(deps, qids, languages);
  const passes: { plan: ScoutPlan["chapters"][number]; raw: RawPacket }[] =
    whole.chars <= PASS_MAX_CHARS
      ? [{ plan: chapter, raw: whole }]
      : await threadPasses(deps, book, chapter, languages);
  const drafts: ChapterDraft[] = [];
  let lastPacket: LabeledPacket | null = null;
  let lastRequest = "";
  for (const pass of passes) {
    const packet = book.adopt(pass.raw);
    const request = chapterRequest(unit, pass.plan, packet);
    const outcome = await runGated(
      deps.client,
      CHAPTER_PROMPT,
      request,
      ChapterResponseSchema,
      (value) =>
        draftReasons(value.paragraphs, packet, {
          title: value.title,
          dimension: chapter.dimension,
        }),
    );
    drafts.push({
      dimension: chapter.dimension,
      title: outcome.value?.title ?? "",
      paragraphs: outcome.value?.paragraphs ?? [],
      featured: chapter.featured,
      packetChars: packet.chars,
      attempts: outcome.attempts,
      residual: outcome.residual,
    });
    lastPacket = packet;
    lastRequest = request;
  }
  const first = drafts[0];
  if (first === undefined || lastPacket === null)
    throw new Error(`chapter ${chapter.dimension} planned no pass`);
  return {
    plan: chapter,
    packet: lastPacket,
    request: lastRequest,
    multiPass: passes.length > 1,
    draft: {
      dimension: chapter.dimension,
      title: first.title,
      paragraphs: drafts.flatMap((draft) => draft.paragraphs),
      featured: chapter.featured,
      packetChars: drafts.reduce((total, draft) => total + draft.packetChars, 0),
      attempts: drafts.reduce((total, draft) => total + draft.attempts, 0),
      residual: drafts.flatMap((draft) => draft.residual),
    },
  };
}

/** One pass per thread; a thread whose packet exceeds a pass is halved until each part fits. */
async function threadPasses(
  deps: WriteDeps,
  book: LabelBook,
  chapter: ScoutPlan["chapters"][number],
  languages: string[],
): Promise<{ plan: ScoutPlan["chapters"][number]; raw: RawPacket }[]> {
  const passes: { plan: ScoutPlan["chapters"][number]; raw: RawPacket }[] = [];
  const split = async (thread: ScoutPlan["chapters"][number]["threads"][number]): Promise<void> => {
    const raw = await book.build(deps, thread.ids, languages);
    if (raw.chars <= PASS_MAX_CHARS || thread.ids.length <= 1) {
      passes.push({ plan: { ...chapter, threads: [thread] }, raw: fitOnePass(raw) });
      return;
    }
    const middle = Math.ceil(thread.ids.length / 2);
    await split({ ...thread, ids: thread.ids.slice(0, middle) });
    await split({ ...thread, ids: thread.ids.slice(middle) });
  };
  for (const thread of chapter.threads) await split(thread);
  return passes;
}

/** The later chapter of a restated pair is retried once; whatever still restates is recorded. */
async function resolveRestatements(client: ChatClient, contexts: ChapterContext[]): Promise<void> {
  const texts = (): string[] => contexts.map((context) => chapterText(context.draft));
  const reasons = restatementReasons(texts().map(splitSentences));
  if (reasons.length === 0) return;
  // Every restated pair's reason reaches its later chapter; each such chapter is retried once.
  const byChapter = new Map<number, string[]>();
  for (const reason of reasons) {
    const later = restatedLaterChapter(reason, texts());
    if (later === null) continue;
    byChapter.set(later, [...(byChapter.get(later) ?? []), reason]);
  }
  for (const [later, chapterReasons] of byChapter) {
    const context = contexts[later];
    // A multi-pass chapter cannot be re-sent whole; its restatement stays on the record below.
    if (context !== undefined && !context.multiPass) {
      await retryRestatedChapter(client, context, chapterReasons);
    }
  }
  for (const reason of restatementReasons(texts().map(splitSentences))) {
    const later = restatedLaterChapter(reason, texts());
    if (later === null) continue;
    contexts[later]?.draft.residual.push(reason);
  }
}

async function retryRestatedChapter(
  client: ChatClient,
  context: ChapterContext,
  reasons: string[],
): Promise<void> {
  const retry = await attemptDraft(
    client,
    CHAPTER_PROMPT,
    context.request,
    ChapterResponseSchema,
    (value) =>
      draftReasons(value.paragraphs, context.packet, {
        title: value.title,
        dimension: context.plan.dimension,
      }),
    reasons,
    { title: context.draft.title, paragraphs: context.draft.paragraphs },
  );
  context.draft.attempts += 1;
  if (retry.value !== null && retry.reasons.length === 0) {
    context.draft.title = retry.value.title;
    context.draft.paragraphs = retry.value.paragraphs;
    // The residual described prose that no longer exists.
    context.draft.residual = [];
  }
}

async function writeRegister(
  deps: WriteDeps,
  unit: DossierUnit,
  plan: ScoutPlan,
  book: LabelBook,
  languages: string[],
): Promise<NoteDraft[]> {
  // Every admitted entity gets its note (BUILD_PLAN §4.3), those a chapter tells included: the
  // chapter tells the story across items, the note is the item's own entry, and the entries
  // a chapter features must exist for its specimen blocks to appear.
  const qids = plan.register;
  const raws = await Promise.all(
    qids.map(async (qid) => fitOnePass(await book.build(deps, [qid], languages))),
  );
  const items: { qid: Qid; packet: LabeledPacket }[] = [];
  raws.forEach((raw, index) => {
    const qid = qids[index];
    if (qid !== undefined) items.push({ qid, packet: book.adopt(raw) });
  });
  return mapWithConcurrency(items, REGISTER_CONCURRENCY, async (item) => {
    const request = registerRequest(unit, item.qid, item.packet);
    const outcome = await runGated(
      deps.client,
      REGISTER_PROMPT,
      request,
      ParagraphsResponseSchema,
      (value) => draftReasons(value.paragraphs, item.packet, { wordBounds: NOTE_WORDS }),
    );
    return {
      qid: item.qid,
      paragraphs: outcome.value?.paragraphs ?? [],
      attempts: outcome.attempts,
      residual: outcome.residual,
    };
  });
}

/** In view is written last, from the opening evidence and the chapters it must not retell. */
async function writeInView(
  client: ChatClient,
  unit: DossierUnit,
  plan: ScoutPlan,
  contexts: ChapterContext[],
  book: LabelBook,
  deps: WriteDeps,
  languages: string[],
): Promise<DraftParagraph[]> {
  const packet = book.adopt(fitOnePass(await book.build(deps, plan.opening, languages)));
  const request = inViewRequest(unit, contexts, packet);
  const evaluate = (value: ParagraphsResponse): string[] => [
    ...(value.paragraphs.length < IN_VIEW_MIN_PARAGRAPHS
      ? [
          `In view needs at least ${IN_VIEW_MIN_PARAGRAPHS} paragraphs, each on a different development; it has ${value.paragraphs.length}`,
        ]
      : []),
    ...draftReasons(value.paragraphs, packet, {}),
  ];
  const outcome = await runGated(
    client,
    IN_VIEW_PROMPT,
    request,
    ParagraphsResponseSchema,
    evaluate,
  );
  let paragraphs = outcome.value?.paragraphs ?? [];
  const chapterTexts = contexts.map((context) => chapterText(context.draft));
  const touching = restatementReasons(
    [...chapterTexts, paragraphText(paragraphs)].map(splitSentences),
  ).filter((reason) =>
    quotedSentences(reason).some((sentence) => paragraphText(paragraphs).includes(sentence)),
  );
  if (touching.length > 0 && outcome.value !== null) {
    const retry = await attemptDraft(
      client,
      IN_VIEW_PROMPT,
      request,
      ParagraphsResponseSchema,
      evaluate,
      touching,
      outcome.value,
    );
    if (retry.value !== null && retry.reasons.length === 0) paragraphs = retry.value.paragraphs;
  }
  return paragraphs;
}

/**
 * Every reason a draft earns, all collected in one pass: the truth gate per paragraph (closed
 * world against the text of the entries that paragraph cites, no paragraph longer than its
 * evidence), the quality gate over the whole draft, mechanism language, the paragraph word bound,
 * and for a chapter its title rules.
 */
function draftReasons(
  paragraphs: readonly DraftParagraph[],
  packet: LabeledPacket,
  options: { title?: string; dimension?: string; wordBounds?: WordBounds },
): string[] {
  const reasons = titleReasons(options);
  // An empty section must never read as a clean one.
  if (paragraphs.length === 0) reasons.push("the draft has no paragraphs");
  const text = paragraphText(paragraphs);
  for (const paragraph of paragraphs) {
    reasons.push(...paragraphReasons(paragraph, packet, options.wordBounds));
  }
  if (options.wordBounds !== undefined) reasons.push(...styleReasons(text, options.wordBounds));
  if (text.trim() !== "") reasons.push(...qualityReasons(splitSentences(text)));
  return reasons;
}

function titleReasons(options: { title?: string; dimension?: string }): string[] {
  const title = options.title;
  if (title === undefined) return [];
  const reasons: string[] = [];
  if (title.length > TITLE_MAX_CHARS) {
    reasons.push(`title: ${title.length} characters (max ${TITLE_MAX_CHARS})`);
  }
  if (
    options.dimension !== undefined &&
    title.trim().toLowerCase() === options.dimension.toLowerCase()
  ) {
    reasons.push("title: the title is the dimension name");
  }
  reasons.push(...mechanismReasons(title));
  return reasons;
}

function paragraphReasons(
  paragraph: DraftParagraph,
  packet: LabeledPacket,
  wordBounds: WordBounds | undefined,
): string[] {
  const unknown = paragraph.evidence.filter((label) => !packet.labels.has(label));
  if (unknown.length > 0) {
    return [`evidence: the paragraph cites a label not in this packet: ${unknown.join(", ")}`];
  }
  const reasons: string[] = [];
  if (paragraph.evidence.length === 0) reasons.push("evidence: the paragraph cites no evidence");
  const cited = paragraph.evidence.map((label) => packet.textByLabel.get(label) ?? "").join("\n");
  const finding = closedWorldReport(paragraph.text, cited);
  if (finding.unsupportedNames.length > 0) {
    reasons.push(
      `closed world: names not in the cited evidence: ${finding.unsupportedNames.join(", ")}`,
    );
  }
  if (finding.unsupportedNumbers.length > 0) {
    reasons.push(
      `closed world: numbers not in the cited evidence: ${finding.unsupportedNumbers.join(", ")}`,
    );
  }
  if (finding.longerThanSource) {
    reasons.push("closed world: the paragraph is longer than the cited evidence");
  }
  reasons.push(...mechanismReasons(paragraph.text));
  if (wordBounds === undefined) reasons.push(...styleReasons(paragraph.text, PARAGRAPH_WORDS));
  return reasons;
}

async function runGated<P>(
  client: ChatClient,
  system: string,
  baseRequest: string,
  schema: z.ZodType<P>,
  evaluate: (value: P) => string[],
): Promise<DraftOutcome<P>> {
  let best: { value: P | null; reasons: string[] } | null = null;
  let previous: P | null = null;
  let reasons: readonly string[] | null = null;
  for (let attempt = 1; attempt <= MAX_DRAFT_ATTEMPTS; attempt++) {
    const result: { value: P | null; reasons: string[] } = await attemptDraft(
      client,
      system,
      baseRequest,
      schema,
      evaluate,
      reasons,
      previous,
    );
    if (best === null || result.reasons.length < best.reasons.length) best = result;
    if (result.reasons.length === 0)
      return { value: result.value, attempts: attempt, residual: [] };
    reasons = result.reasons;
    previous = result.value;
  }
  return {
    value: best === null ? null : best.value,
    attempts: MAX_DRAFT_ATTEMPTS,
    residual: best === null ? [] : best.reasons,
  };
}

async function attemptDraft<P>(
  client: ChatClient,
  system: string,
  baseRequest: string,
  schema: z.ZodType<P>,
  evaluate: (value: P) => string[],
  reasons: readonly string[] | null,
  previous: P | null,
): Promise<{ value: P | null; reasons: string[] }> {
  const user = reasons === null ? baseRequest : renderRetry(baseRequest, reasons, previous);
  try {
    const outcome = await client.chatJson({
      system,
      user,
      maxTokens: WRITER_MAX_TOKENS,
      reasoningEffort: "low",
      schema,
    });
    return { value: outcome.value, reasons: evaluate(outcome.value) };
  } catch (error) {
    // A reasoning model can spend its whole budget thinking and return nothing; that is a
    // failed draft like a malformed one, retried with the reason, never a dead run.
    if (error instanceof BudgetExhausted || error instanceof EmptyResponse) {
      return {
        value: null,
        reasons: [
          "the reply ran out of room before writing anything: think less, write the paragraphs directly",
        ],
      };
    }
    if (!(error instanceof InvalidOutput)) throw error;
    return {
      value: null,
      reasons: [`the reply was not the required JSON shape (${error.message})`],
    };
  }
}

function renderRetry(base: string, reasons: readonly string[], previous: unknown): string {
  const lines = [base, "", "Your previous draft was rejected for:"];
  for (const reason of reasons) lines.push(`- ${reason}`);
  if (previous !== null) lines.push("", "Your previous draft was:", JSON.stringify(previous));
  lines.push("", "Rewrite the whole reply, fixing every reason. Return JSON only.");
  return lines.join("\n");
}

function chapterRequest(
  unit: DossierUnit,
  chapter: ScoutPlan["chapters"][number],
  packet: LabeledPacket,
): string {
  const lines = [
    `Write the chapter for the dimension "${chapter.dimension}" of the dossier of ${unitTarget(unit)}.`,
    "Thread notes (guidance, not facts):",
  ];
  for (const thread of chapter.threads) lines.push(`- ${thread.note}`);
  lines.push("Evidence entries:", renderEntries(packet.entries), "Return JSON only.");
  return lines.join("\n");
}

function registerRequest(unit: DossierUnit, qid: Qid, packet: LabeledPacket): string {
  return [
    `Write the register note for ${qid} of the dossier of ${unitTarget(unit)}.`,
    "Evidence entries:",
    renderEntries(packet.entries),
    "Return JSON only.",
  ].join("\n");
}

function inViewRequest(
  unit: DossierUnit,
  contexts: readonly ChapterContext[],
  packet: LabeledPacket,
): string {
  const lines = [
    `Write the In view opening for the dossier of ${unitTarget(unit)}.`,
    "The chapters already written (do not retell them):",
  ];
  for (const context of contexts)
    lines.push(`- ${context.draft.title}: ${chapterText(context.draft)}`);
  lines.push("Evidence entries:", renderEntries(packet.entries), "Return JSON only.");
  return lines.join("\n");
}

/**
 * In view needs one call over several opening items. When their packet exceeds one pass, whole
 * entries are chosen (never cut): English first, then the other languages, each in opening
 * order, until the pass is full. The chapters' own text already carries the depth.
 */
function fitOnePass(raw: RawPacket): RawPacket {
  if (raw.chars <= PASS_MAX_CHARS) return raw;
  const ordered = [
    ...raw.entries.filter((entry) => entry.lang === "en"),
    ...raw.entries.filter((entry) => entry.lang !== "en"),
  ];
  const entries: PacketEntry[] = [];
  let chars = 0;
  for (const entry of ordered) {
    if (chars + entry.text.length > PASS_MAX_CHARS) continue;
    entries.push(entry);
    chars += entry.text.length;
  }
  return { entries, chars };
}

function renderEntries(entries: readonly PacketEntry[]): string {
  return entries
    .map((entry) => `[${entry.label}] ${entry.lang} ${entry.title}\n${entry.text}`)
    .join("\n\n");
}

function unitTarget(unit: DossierUnit): string {
  return unit.kind === "year" ? `the year ${unit.year}` : `${unit.place} in the band ${unit.band}`;
}

function chapterText(draft: ChapterDraft): string {
  return paragraphText(draft.paragraphs);
}

function paragraphText(paragraphs: readonly DraftParagraph[]): string {
  return paragraphs.map((paragraph) => paragraph.text).join("\n");
}

/** The sentences quoted inside a `restated:` reason. */
function quotedSentences(reason: string): string[] {
  const match = /^restated: "(.*)" \/ "(.*)"$/s.exec(reason);
  if (match === null) return [];
  return [match[1], match[2]].filter((sentence): sentence is string => sentence !== undefined);
}

/**
 * The later chapter of a restated pair: the highest-indexed chapter containing either quoted
 * sentence. Searching for all occurrences matters when both chapters say it verbatim, where a
 * first-match search would name the earlier chapter twice.
 */
function restatedLaterChapter(reason: string, texts: readonly string[]): number | null {
  const indices = quotedSentences(reason).flatMap((sentence) =>
    texts.flatMap((text, index) => (text.includes(sentence) ? [index] : [])),
  );
  return new Set(indices).size < 2 ? null : Math.max(...indices);
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  const run = async (): Promise<void> => {
    while (next < items.length) {
      const index = next;
      next += 1;
      const item = items[index];
      if (item === undefined) continue;
      results[index] = await task(item);
    }
  };
  const workers: Promise<void>[] = [];
  for (let index = 0; index < Math.min(limit, items.length); index++) workers.push(run());
  await Promise.all(workers);
  return results;
}
