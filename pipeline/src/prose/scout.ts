import {
  type Dimension,
  type DossierUnit,
  formatHistoricalDate,
  type Qid,
  type Region,
} from "@palimpsest/contracts";
import type { ChatClient } from "@palimpsest/llm";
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
  "disasters. Curiosities are the strangest true items. Return JSON only.";

const PERSON_CLASS = "Q5";

const MENTION_MAX_CHARS = 200;

const NOTE_MAX_CHARS = 200;

const SCOUT_MAX_TOKENS = 4_000;

const ATTEMPTS = 2;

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
      featured: z.array(z.string().min(1)),
    }),
  ),
  curiosities: z.array(z.string().min(1)),
  flowedIn: z.array(z.string().min(1)),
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
    const outcome = await client.chatJson({
      system: SCOUT_PROMPT,
      user,
      maxTokens: SCOUT_MAX_TOKENS,
      // Selection is a short structured task; Space Bunny spends its whole hidden reasoning
      // budget and returns null content unless low effort is sent (OpenRouter ignores it elsewhere).
      reasoningEffort: "low",
      schema: ScoutSelectionSchema,
    });
    const validation = validateSelection(outcome.value, index, dimensions);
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
  addRepeatedChapterReasons(chapterIds, reasons);
  addRegisterCoverageReasons(selection.register, threadIds, reasons);
  addOpeningRegionReasons(selection.opening, index, reasons);
  const unique = [...new Set(reasons)];
  return unique.length > 0
    ? { ok: false, reasons: unique }
    : { ok: true, plan: toPlan(selection, index, dimensions) };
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
    if (thread.note.length > NOTE_MAX_CHARS) {
      reasons.push(
        `a note in chapter "${chapter.dimension}" is ${thread.note.length} characters (max ${NOTE_MAX_CHARS})`,
      );
    }
  }
  for (const id of chapter.featured) {
    if (!index.byId.has(id)) {
      reasons.push(`chapter "${chapter.dimension}" features unknown candidate "${id}"`);
    }
    if (!ids.has(id)) {
      reasons.push(
        `chapter "${chapter.dimension}" features "${id}", which is not one of its thread ids`,
      );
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

function addRepeatedChapterReasons(chapterIds: readonly Set<string>[], reasons: string[]): void {
  const seen = new Set<string>();
  for (const ids of chapterIds) {
    for (const id of ids) {
      if (seen.has(id)) reasons.push(`candidate "${id}" appears in two chapters`);
      else seen.add(id);
    }
  }
}

function addRegisterCoverageReasons(
  register: readonly string[],
  threadIds: ReadonlySet<string>,
  reasons: string[],
): void {
  const covered = new Set(register);
  for (const id of threadIds) {
    if (!covered.has(id)) reasons.push(`register omits thread candidate "${id}"`);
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

function toPlan(
  selection: ScoutSelection,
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
  };
}
