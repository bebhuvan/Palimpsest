import {
  type Dimension,
  type DossierUnit,
  formatHistoricalDate,
  type Qid,
  type Region,
} from "@palimpsest/contracts";
import { BudgetExhausted, type ChatClient, EmptyResponse, InvalidOutput } from "@palimpsest/llm";
import { z } from "zod";
import type { TaggedCandidate } from "../graph";

/** The candidate index the scout reads: model-facing lines plus the code-only maps behind them. */
export interface ScoutIndex {
  /** One line per candidate, in harvest order; the model sees only this. */
  lines: string[];
  /** Short id (`c1`) → the QID it stands for, so a selection maps back to real identities. */
  byId: Map<string, Qid>;
  /** Short id → its region, for the opening-span rule; the model never sees this map. */
  regions: Map<string, Region | undefined>;
}

/** The validated scout output: model choices mapped back onto QIDs, structure still code's. */
export interface ScoutPlan {
  opening: Qid[];
  chapters: {
    dimension: Dimension;
    threads: { ids: Qid[]; note: string }[];
    featured: Qid[];
  }[];
  curiosities: Qid[];
  flowedIn: Qid[];
  register: Qid[];
  /** Bookkeeping code applied to the model's plan (duplicates, coverage), stated, never silent. */
  normalized: string[];
}

/** The second failed validation; carries the reasons so a campaign can log why a plan died. */
export class ScoutRejected extends Error {
  constructor(readonly reasons: string[]) {
    super(`scout selection rejected: ${reasons.join("; ")}`);
    this.name = "ScoutRejected";
  }
}

/**
 * The scout's whole contract: select from a closed set, never write prose. Every rule here is
 * enforced in code below, so a rejected structure is retried with the reasons attached rather
 * than patched; the plan structure (ids, chapter order, threads) never comes from the model.
 */
export const SCOUT_PROMPT =
  "You plan a historical dossier from a closed list of candidates. You may only use candidate " +
  "ids from the list. Choose the chapters the evidence best supports (dimensions from the given " +
  "set; as many as the evidence genuinely supports), and for each, one or more threads: groups " +
  "of candidates that belong in one story, with a short note on what connects them. Never put a " +
  "candidate in two chapters. Choose the opening from across the world: several regions, not the " +
  "most famous item first. Feature (as a visual block) only battles, works, treaties and " +
  "disasters. A thread is one story of at most 15 items, never a list of everything of a kind. " +
  "Curiosities are the strangest true items. The register is the candidates with a story worth " +
  "a note, drawn from every region present, and always every candidate in a thread; leave out " +
  "items whose only fact is a name or a founding date, and list pages or calendar entries. " +
  "Return JSON only, exactly in this shape, with no other fields:\n" +
  '{"opening": ["c12", "c40"], "chapters": [{"dimension": "war", "threads": [{"ids": ["c3", ' +
  '"c9"], "note": "what connects them"}], "featured": ["c3"]}], "curiosities": ["c77"], ' +
  '"flowedIn": ["c5"], "register": ["c3", "c9", "c12", "c40"]}';

const PERSON_CLASS = "Q5";

const MENTION_MAX_CHARS = 200;

const NOTE_MAX_CHARS = 200;

/**
 * A thread is one story a chapter tells; past about fifteen items it has become a list (a live
 * 1543 plan put 383 founded-in-1543 villages in one "everyday life" thread). A structural limit
 * on a thread, not on the dossier: a big year simply has more threads and chapters.
 */
const THREAD_MAX_ITEMS = 15;

/** An output budget, not a content cap: a dense year's register can list hundreds of ids. */
const SCOUT_MAX_TOKENS = 16_000;

const ATTEMPTS = 3;

/** Reader-facing region names, so the index reads as places rather than the fairness-grid ids. */
const REGION_LABEL: Readonly<Record<Region, string>> = {
  "sub-saharan-africa": "Africa",
  "west-asia-north-africa": "West Asia & North Africa",
  "south-asia": "South Asia",
  "east-asia": "East Asia",
  "southeast-asia-oceania": "Southeast Asia & Oceania",
  "central-asia-steppe": "Central Asia & the steppe",
  europe: "Europe",
  americas: "The Americas",
};

/** The model's raw selection before validation. Ids are short (`c1`); dimensions are checked in code. */
const ScoutSelectionSchema = z.object({
  opening: z.array(z.string().min(1)),
  chapters: z.array(
    z.object({
      dimension: z.string(),
      threads: z.array(z.object({ ids: z.array(z.string().min(1)), note: z.string() })),
      // Optional extras: a live scout omitted "featured" on every chapter, which means it
      // features nothing, not that the plan is broken.
      featured: z.array(z.string().min(1)).default([]),
    }),
  ),
  curiosities: z.array(z.string().min(1)).default([]),
  flowedIn: z.array(z.string().min(1)).default([]),
  register: z.array(z.string().min(1)),
});

type ScoutSelection = z.infer<typeof ScoutSelectionSchema>;

type ScoutValidation = { ok: true; plan: ScoutPlan } | { ok: false; reasons: string[] };

/**
 * Turn the tagged candidates into the short-id index the model reads: one line each, ids `c1`..`cN`
 * in harvest order so a run is reproducible and a model never has to copy a QID (it corrupts them).
 */
export function scoutIndex(candidates: readonly TaggedCandidate[]): ScoutIndex {
  const lines: string[] = [];
  const byId = new Map<string, Qid>();
  const regions = new Map<string, Region | undefined>();
  candidates.forEach((candidate, position) => {
    const id = `c${position + 1}`;
    byId.set(id, candidate.qid);
    regions.set(id, candidate.region);
    lines.push(renderLine(id, candidate));
  });
  return { lines, byId, regions };
}

function renderLine(id: string, candidate: TaggedCandidate): string {
  return [
    id,
    collapse(candidate.label ?? "(no label)"),
    candidateKinds(candidate),
    candidateDate(candidate),
    candidate.region === undefined ? "unknown" : REGION_LABEL[candidate.region],
    firstMention(candidate),
  ].join(" | ");
}

/** The via the candidate was discovered by plus the one P31 class the harvest can name. */
function candidateKinds(candidate: TaggedCandidate): string {
  const kinds: string[] = [...candidate.via];
  kinds.push(candidate.p31.includes(PERSON_CLASS) ? "person" : "item");
  return kinds.join(", ");
}

function candidateDate(candidate: TaggedCandidate): string {
  for (const entry of candidate.dates) {
    if (entry.date.ok) return formatHistoricalDate(entry.date.date);
  }
  return "date unknown";
}

function firstMention(candidate: TaggedCandidate): string {
  const mention = candidate.mentions[0];
  if (mention === undefined) return "no mention";
  const text = collapse(mention.text);
  const clipped = text.length > MENTION_MAX_CHARS ? `${text.slice(0, MENTION_MAX_CHARS)}…` : text;
  return `${mention.lang}: ${clipped}`;
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Ask the selected model to plan the unit from the closed index. A plan that breaks a rule is
 * retried once with the reasons; a second failure throws, so the lane never accepts an invalid
 * selection or silently repairs it.
 */
export async function runScout(
  client: ChatClient,
  unit: DossierUnit,
  index: ScoutIndex,
  dimensions: readonly Dimension[],
): Promise<ScoutPlan> {
  const request = renderRequest(unit, index, dimensions);
  let reasons: string[] = [];
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const user =
      attempt === 1
        ? request
        : `${request}\n\nYour previous plan was rejected for:\n${reasons
            .map((reason) => `- ${reason}`)
            .join("\n")}\nReturn a corrected JSON plan.`;
    let selection: ScoutSelection;
    try {
      const outcome = await client.chatJson({
        system: SCOUT_PROMPT,
        user,
        maxTokens: SCOUT_MAX_TOKENS,
        // Selection is a short structured task; Space Bunny spends its whole hidden reasoning
        // budget and returns null content unless low effort is sent (OpenRouter ignores it elsewhere).
        reasoningEffort: "low",
        schema: ScoutSelectionSchema,
      });
      selection = outcome.value;
    } catch (error) {
      // A reply in the wrong shape, or none because the model spent its budget reasoning, is a
      // rejection like any other: retried with the reason.
      if (error instanceof BudgetExhausted || error instanceof EmptyResponse) {
        reasons = ["the reply ran out of room before the plan: think less, return the JSON plan"];
        continue;
      }
      if (!(error instanceof InvalidOutput)) throw error;
      reasons = [`the reply was not the required JSON shape (${error.message})`];
      continue;
    }
    const validation = validateSelection(selection, index, dimensions);
    if (validation.ok) return validation.plan;
    reasons = validation.reasons;
  }
  throw new ScoutRejected(reasons);
}

function renderRequest(
  unit: DossierUnit,
  index: ScoutIndex,
  dimensions: readonly Dimension[],
): string {
  const target =
    unit.kind === "year" ? `the year ${unit.year}` : `${unit.place} in the band ${unit.band}`;
  return [
    `Plan the dossier for ${target}.`,
    `Allowed dimensions: ${dimensions.join(", ")}.`,
    "Candidate index (the only ids you may use):",
    ...index.lines,
    "Return JSON only.",
  ].join("\n");
}

function validateSelection(
  selection: ScoutSelection,
  index: ScoutIndex,
  dimensions: readonly Dimension[],
): ScoutValidation {
  const reasons: string[] = [];
  const allowed = new Set<string>(dimensions);
  const threadIds = new Set<string>();
  const chapterIds: Set<string>[] = [];
  const dimensionCounts = new Map<string, number>();
  for (const chapter of selection.chapters) {
    chapterIds.push(
      addChapterReasons(chapter, index, allowed, dimensionCounts, threadIds, reasons),
    );
  }
  addRepeatedDimensionReasons(dimensionCounts, reasons);
  checkKnownIds(selection.opening, index, "opening", reasons);
  checkKnownIds(selection.curiosities, index, "curiosities", reasons);
  checkKnownIds(selection.flowedIn, index, "flowedIn", reasons);
  checkKnownIds(selection.register, index, "register", reasons);
  addOpeningRegionReasons(selection.opening, index, reasons);
  const unique = [...new Set(reasons)];
  return unique.length > 0
    ? { ok: false, reasons: unique }
    : { ok: true, plan: toPlan(normalize(selection), index, dimensions) };
}

/** One chapter's ids and rules: a known dimension, known thread notes, featured inside threads. */
function addChapterReasons(
  chapter: ScoutSelection["chapters"][number],
  index: ScoutIndex,
  allowed: ReadonlySet<string>,
  dimensionCounts: Map<string, number>,
  threadIds: Set<string>,
  reasons: string[],
): Set<string> {
  if (!allowed.has(chapter.dimension)) {
    reasons.push(`dimension "${chapter.dimension}" is not one of the allowed dimensions`);
  }
  dimensionCounts.set(chapter.dimension, (dimensionCounts.get(chapter.dimension) ?? 0) + 1);
  const ids = new Set<string>();
  for (const thread of chapter.threads) {
    for (const id of thread.ids) {
      if (!index.byId.has(id)) {
        reasons.push(`chapter "${chapter.dimension}" names unknown candidate "${id}"`);
      }
      ids.add(id);
      threadIds.add(id);
    }
    if (thread.ids.length > THREAD_MAX_ITEMS) {
      reasons.push(
        `a thread in chapter "${chapter.dimension}" lists ${thread.ids.length} items; a thread is one story of at most ${THREAD_MAX_ITEMS}: split it into several threads or keep only the items that belong to the story`,
      );
    }
  }
  for (const id of chapter.featured) {
    if (!index.byId.has(id)) {
      reasons.push(`chapter "${chapter.dimension}" features unknown candidate "${id}"`);
    }
    ids.add(id);
  }
  return ids;
}

function addRepeatedDimensionReasons(counts: ReadonlyMap<string, number>, reasons: string[]): void {
  for (const [dimension, count] of counts) {
    if (count > 1) reasons.push(`dimension "${dimension}" appears in ${count} chapters`);
  }
}

function checkKnownIds(
  ids: readonly string[],
  index: ScoutIndex,
  field: string,
  reasons: string[],
): void {
  for (const id of ids) {
    if (!index.byId.has(id)) reasons.push(`${field} names unknown candidate "${id}"`);
  }
}

/** The opening must span three regions when they exist, otherwise every region in the index. */
function addOpeningRegionReasons(
  opening: readonly string[],
  index: ScoutIndex,
  reasons: string[],
): void {
  const present = new Set<Region>();
  for (const region of index.regions.values()) {
    if (region !== undefined) present.add(region);
  }
  const shown = new Set<Region>();
  for (const id of opening) {
    const region = index.regions.get(id);
    if (region !== undefined) shown.add(region);
  }
  if (present.size >= 3) {
    if (shown.size < 3) {
      reasons.push(
        `the opening spans ${shown.size} region(s), but the index holds ${present.size}; draw on at least 3`,
      );
    }
    return;
  }
  const missing = [...present].filter((region) => !shown.has(region));
  if (missing.length > 0) {
    reasons.push(`the opening omits region(s) ${missing.join(", ")} present in the index`);
  }
}

/**
 * Bookkeeping over hundreds of candidates is code's job, not the model's (a live 1543 plan put
 * 60+ candidates in two chapters): a candidate stays in the first chapter that lists it, a
 * featured item outside its chapter's threads joins the chapter's first thread, and the register
 * always holds every thread item. Each change is recorded on the plan.
 */
function normalize(selection: ScoutSelection): ScoutSelection & { normalized: string[] } {
  const normalized: string[] = [];
  const claimed = new Set<string>();
  const chapters = selection.chapters.map((chapter) => {
    const threads = chapter.threads.map((thread) => ({
      // A note is guidance for the writer, never reader text: an over-long one is trimmed, not
      // a reason to reject the whole plan (Timbuktu's plan failed on a 209-character note).
      note: trimNote(thread.note, chapter.dimension, normalized),
      ids: thread.ids.filter((id) => {
        if (!claimed.has(id)) return true;
        normalized.push(`${id} kept in its first chapter, dropped from "${chapter.dimension}"`);
        return false;
      }),
    }));
    for (const thread of threads) for (const id of thread.ids) claimed.add(id);
    const own = new Set(threads.flatMap((thread) => thread.ids));
    const featured = chapter.featured.filter((id) => own.has(id) || !claimed.has(id));
    for (const id of featured) {
      if (own.has(id)) continue;
      const first = threads[0];
      if (first === undefined) continue;
      first.ids.push(id);
      claimed.add(id);
      normalized.push(`${id} featured in "${chapter.dimension}", added to its first thread`);
    }
    const kept = threads.filter((thread) => thread.ids.length > 0);
    if (kept.length < threads.length) {
      normalized.push(`emptied thread(s) removed from "${chapter.dimension}"`);
    }
    return {
      dimension: chapter.dimension,
      threads: kept,
      featured: featured.filter((id) => claimed.has(id)),
    };
  });
  const nonEmpty = chapters.filter((chapter) => chapter.threads.length > 0);
  for (const chapter of chapters) {
    if (chapter.threads.length === 0) {
      normalized.push(`chapter "${chapter.dimension}" had nothing left and was removed`);
    }
  }
  const register = [...selection.register];
  const listed = new Set(register);
  for (const id of claimed) {
    if (listed.has(id)) continue;
    register.push(id);
    normalized.push(`${id} added to the register (it is in a thread)`);
  }
  return { ...selection, chapters: nonEmpty, register, normalized };
}

function trimNote(note: string, dimension: string, normalized: string[]): string {
  if (note.length <= NOTE_MAX_CHARS) return note;
  const cut = note.slice(0, NOTE_MAX_CHARS);
  const atWord = cut.lastIndexOf(" ");
  normalized.push(`a note in "${dimension}" trimmed from ${note.length} characters`);
  return atWord > NOTE_MAX_CHARS / 2 ? cut.slice(0, atWord) : cut;
}

function toPlan(
  selection: ScoutSelection & { normalized: string[] },
  index: ScoutIndex,
  dimensions: readonly Dimension[],
): ScoutPlan {
  const qid = (id: string): Qid => {
    const found = index.byId.get(id);
    if (found === undefined) throw new Error(`validated selection names missing id ${id}`);
    return found;
  };
  const dimension = (value: string): Dimension => {
    const found = dimensions.find((candidate) => candidate === value);
    if (found === undefined)
      throw new Error(`validated selection names disallowed dimension ${value}`);
    return found;
  };
  return {
    opening: selection.opening.map(qid),
    chapters: selection.chapters.map((chapter) => ({
      dimension: dimension(chapter.dimension),
      threads: chapter.threads.map((thread) => ({
        ids: thread.ids.map(qid),
        note: thread.note,
      })),
      featured: chapter.featured.map(qid),
    })),
    curiosities: selection.curiosities.map(qid),
    flowedIn: selection.flowedIn.map(qid),
    register: selection.register.map(qid),
    normalized: selection.normalized,
  };
}
