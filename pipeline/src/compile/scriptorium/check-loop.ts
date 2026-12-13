import { checkProse } from "@palimpsest/schema";
import { completeJsonObject } from "../../sources/index.ts";
import { extractClaimedYears } from "../grounding-gate.ts";
import { checkProseStringsHygiene } from "../llm-batch.ts";
import { judgeSentences } from "./judge.ts";
import { contentTrigrams, groundingCheck, splitSentences } from "./metrics.ts";
import type { Passage } from "./passages.ts";

/**
 * The bounded check loop (BUILD_PLAN §10.1 rules 5–6, §10.2 part 4):
 *
 *   gates + judge → one targeted repair → re-check → keep │ drop │ owner review
 *
 * A sentence is flagged when the free name/number check finds something absent from the
 * passages it cites, or the judge (a different model family) calls it unsupported. Flagged
 * sentences go back once, with the reasons and only their item's passages. A sentence still
 * flagged after the repair has now failed two judgements and is dropped, unless it touches a
 * sensitive topic: then the whole draft goes to the owner's review list rather than publishing
 * without it, so the checker can never quietly remove hard history.
 */

const SENSITIVE_RE =
  /\b(massacr\w*|enslav\w*|slave\w*|captive\w*|famine\w*|forced labou?r|mutilat\w*|execut\w*|tortur\w*|genocid\w*|rape\w*|atrocit\w*|caste\w*|untouchab\w*|religio\w*|church\w*|mosque\w*|temple\w*|colonial\w*|conquest\w*|killed|deport\w*)\b/i;

const LIST_SECTIONS: ReadonlyArray<readonly [string, string]> = [
  ["facetBriefings", "summary"],
  ["causalChain", "detail"],
  ["deepInsights", "insight"],
  ["mythVsEvidence", "evidence"],
  ["connectionInsights", "summary"],
  ["entityBlurbs", "longBlurb"],
];

interface ProseItem {
  key: string;
  get: () => string;
  set: (text: string) => void;
  passages: () => string[];
  setPassages: (ids: string[]) => void;
}

type Draft = Record<string, unknown>;

function asRecord(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String) : [];
}

function introItems(draft: Draft): ProseItem[] {
  const intro = asRecord(draft.historianIntro);
  if (!intro || !Array.isArray(intro.paragraphs)) return [];
  const paras = intro.paragraphs as unknown[];
  const pp = Array.isArray(intro.paragraphPassages) ? (intro.paragraphPassages as unknown[]) : [];
  return paras.map((_, i) => ({
    key: `historianIntro.paragraphs.${i}`,
    get: () => String(paras[i] ?? ""),
    set: (t) => {
      paras[i] = t;
    },
    passages: () => strings(pp[i]),
    setPassages: (ids) => {
      pp[i] = ids;
      intro.paragraphPassages = pp;
    },
  }));
}

function listItems(draft: Draft): ProseItem[] {
  const out: ProseItem[] = [];
  for (const [section, field] of LIST_SECTIONS) {
    const list = draft[section];
    if (!Array.isArray(list)) continue;
    list.forEach((raw, i) => {
      const rec = asRecord(raw);
      if (!rec || typeof rec[field] !== "string") return;
      out.push({
        key: `${section}.${i}.${field}`,
        get: () => String(rec[field]),
        set: (t) => {
          rec[field] = t;
        },
        passages: () => strings(rec.passages),
        setPassages: (ids) => {
          rec.passages = ids;
        },
      });
    });
  }
  return out;
}

function topLevelItems(draft: Draft): ProseItem[] {
  const specs = [
    ["historiographicalNote", "historiographicalPassages"],
    ["archivalSilences", "archivalSilencesPassages"],
  ] as const;
  return specs
    .filter(([k]) => typeof draft[k] === "string")
    .map(([k, pk]) => ({
      key: k,
      get: () => String(draft[k]),
      set: (t: string) => {
        draft[k] = t;
      },
      passages: () => strings(draft[pk]),
      setPassages: (ids: string[]) => {
        draft[pk] = ids;
      },
    }));
}

/** @internal exported for tests */
export function collectProseItems(draft: unknown): ProseItem[] {
  const d = asRecord(draft);
  return d ? [...introItems(d), ...listItems(d), ...topLevelItems(d)] : [];
}

interface SentenceFlag {
  key: string;
  sentence: string;
  reasons: string[];
  judgedUnsupported: boolean;
  mechanical: boolean;
  /** Judged P: sent to repair to cut the unstated detail, never dropped for it. */
  partial: boolean;
}

interface CheckContext {
  passages: readonly Passage[];
  allText: string;
  judge: string;
}

function passageText(p: Passage): string {
  return `${p.label}\n${p.text}`;
}

/**
 * Citation repair without a model call: when an item names something that sits in a passage it
 * did not cite, that passage is added to its list. A wrong citation is a bookkeeping slip, not
 * an invented fact, and must never cost the sentence (K1 run 2 dropped true sentences this way).
 */
function reciteFromPassages(
  items: readonly ProseItem[],
  ctx: CheckContext,
  draftText: string,
): void {
  const grounds = (token: string, p: Passage): boolean => {
    const g = groundingCheck(token, passageText(p), draftText);
    return g.ungroundedNames.length + g.ungroundedNumbers.length === 0;
  };
  for (const item of items) {
    const cited = new Set(item.passages());
    const citedText = ctx.passages
      .filter((p) => cited.has(p.id))
      .map(passageText)
      .join("\n");
    const { ungroundedNames, ungroundedNumbers } = groundingCheck(item.get(), citedText, draftText);
    for (const token of [...ungroundedNames, ...ungroundedNumbers]) {
      const hit = ctx.passages.find((p) => !cited.has(p.id) && grounds(token, p));
      if (hit) cited.add(hit.id);
    }
    if (cited.size > item.passages().length) item.setPassages([...cited]);
  }
}

/**
 * One retry on a malformed judge reply. A second failure means the sentences are unchecked,
 * which is never the same as passing (§10.1 rule 6): the caller marks the draft as waiting.
 */
async function judgeWithRetry(judge: string, evidence: string, sentences: readonly string[]) {
  try {
    return await judgeSentences(judge, evidence, sentences);
  } catch {
    return await judgeSentences(judge, evidence, sentences);
  }
}

/**
 * Two independent judge passes, unioned for flagging. Each pass catches different misreadings
 * (K1 run 3: reversed trade direction and a count read as a year were each missed by one pass).
 * A union only sends sentences to repair; dropping still needs a second failure afterwards.
 */
export async function judgeTwice(judge: string, evidence: string, sentences: readonly string[]) {
  const [a, b] = await Promise.all([
    judgeWithRetry(judge, evidence, sentences),
    judgeWithRetry(judge, evidence, sentences),
  ]);
  const rank = { S: 0, P: 1, U: 2 } as const;
  const byN = new Map(a.map((v) => [v.n, v]));
  for (const v of b) {
    const prev = byN.get(v.n);
    if (!prev || rank[v.v] > rank[prev.v]) byN.set(v.n, v);
  }
  return [...byN.values()];
}

/**
 * Prose that talks about its own evidence ("no passage states contact", "the curated link")
 * instead of to the reader. The writer is told never to; the K1b run found 25 such sentences,
 * some written by the repair itself, so the gate sends them back with a reader-facing wording.
 * @internal exported for tests
 */
export const META_RE =
  /\b(?:(?:no|any) passages?|(?:the|these|those) passages)\b(?! (?:of|through|to|for|between|from|across|along|in|under))|\bpassages? (?:here|above|given|provided)\b|\bcurated (?:link|arc)s?\b|\b(?:is|are|was|were) not (?:stated|documented) in\b|\bthe (?:evidence|dossier|sources) (?:say|says|state|states|show|shows|do not|does not)\b/i;
const META_FIX =
  'it talks about the evidence instead of history; for a reader say e.g. "no surviving record shows contact between them", or delete it';

/** Genuine AI writing tells the hygiene gate rejects (normal English like "not only" or "what is now" is permitted). */
const BANNED_RE =
  /\b(?:rich tapestry|testament to|beacon of|vibrant hub|pivotal role|indelible mark|complex interplay|delve into|stands as a|it is worth noting)\b|\bnot (?:merely|just)\b[^.!?\n]{2,90}(?:[;,]\s*(?:it|they|this|that|nor)|(?:\s+but\b))/i;

/**
 * Sentences that mostly restate an earlier section (BUILD_PLAN §10.7: repetition stuck at 5–6%
 * despite the prompt rule). Items are read in page order; a sentence is flagged when at least
 * 60% of its content-word triples already appeared in an earlier item.
 * @internal exported for tests
 */
export function repeatedSentences(items: readonly { key: string; text: string }[]): Set<string> {
  const seen = new Set<string>();
  const flagged = new Set<string>();
  for (const item of items) {
    const mine: string[] = [];
    for (const sentence of splitSentences(item.text)) {
      const tri = contentTrigrams(sentence);
      const old = tri.filter((t) => seen.has(t)).length;
      if (tri.length >= 4 && old / tri.length >= 0.6) flagged.add(`${item.key}\u0000${sentence}`);
      mine.push(...tri);
    }
    for (const t of mine) seen.add(t);
  }
  return flagged;
}

const REPEAT_FIX =
  "it repeats what an earlier section already says; say something new from the passages or delete it";

/** The free checks on one sentence: each reason found is one the writer can act on. */
function mechanicalReasons(
  row: { item: ProseItem; sentence: string },
  ctx: CheckContext,
  draftText: string,
  repeats: ReadonlySet<string>,
  foreign: ReadonlySet<string>,
): string[] {
  // Flags only what is absent from the whole packet: memory, not a citation slip.
  const g = groundingCheck(row.sentence, ctx.allText, draftText);
  // An English name for something an other-language passage says in its own script cannot
  // be matched by spelling (Little Ice Age, 小冰期); the judge reads those passages instead.
  const readsForeign = row.item.passages().some((id) => foreign.has(id));
  const names = readsForeign ? [] : g.ungroundedNames;
  const banned = BANNED_RE.exec(row.sentence)?.[0];
  const proseErrs: string[] = [];
  checkProse([row.sentence], row.item.key, proseErrs);
  checkProseStringsHygiene([row.sentence], proseErrs);
  const extraProse = proseErrs.filter(
    (e) => !banned || !e.toLowerCase().includes(banned.toLowerCase()),
  );
  return [
    ...(META_RE.test(row.sentence) ? [META_FIX] : []),
    ...(repeats.has(`${row.item.key}\u0000${row.sentence}`) ? [REPEAT_FIX] : []),
    ...(banned ? [`uses the banned phrase "${banned}"; state the point directly`] : []),
    ...extraProse,
    ...names.map((n) => `the name "${n}" appears in no passage`),
    ...g.ungroundedNumbers.map((n) => `the number ${n} appears in no passage`),
  ];
}

/** Runs the free gate and the judge over the given items; returns one flag per bad sentence. */
async function flagSentences(
  items: readonly ProseItem[],
  ctx: CheckContext,
  draftText: string,
  /** Every item on the page, in order, so a re-check still sees what came before. */
  page: readonly ProseItem[] = items,
) {
  const rows = items.flatMap((item) =>
    splitSentences(item.get())
      .filter((s) => s.length > 25)
      .map((sentence) => ({ item, sentence })),
  );
  const verdicts = await judgeTwice(
    ctx.judge,
    ctx.allText,
    rows.map((r) => r.sentence),
  );
  const flags: SentenceFlag[] = [];
  const repeats = repeatedSentences(page.map((i) => ({ key: i.key, text: i.get() })));
  const foreign = new Set(
    ctx.passages.filter((p) => p.group === "other-language").map((p) => p.id),
  );
  rows.forEach((row, i) => {
    const mechanical = mechanicalReasons(row, ctx, draftText, repeats, foreign);
    const v = verdicts.find((x) => x.n === i + 1);
    const judgedUnsupported = v?.v === "U";
    const partial = v?.v === "P";
    const reasons = [...mechanical];
    if (judgedUnsupported) reasons.push(`fact-checker: ${v?.why ?? "unsupported"}`);
    // Do not kneecap narrative synthesis: P sentences with zero mechanical name/number/hygiene
    // errors keep their literary flow instead of being sent to destructive repair.
    if (reasons.length > 0) {
      flags.push({
        key: row.item.key,
        sentence: row.sentence,
        reasons,
        judgedUnsupported,
        mechanical: mechanical.length > 0,
        partial,
      });
    }
  });
  return { flags, judged: rows.length, verdictsReturned: verdicts.length };
}

const REPAIR_SYSTEM = [
  "You repair sentences in a history text so that every fact comes from the passages given.",
  "For each item, rewrite ONLY the flagged sentences; keep every other sentence exactly as it is.",
  "Use only facts stated in the passages. You may use any listed passage and add its id.",
  "If a flagged sentence cannot be supported by the passages, delete it.",
  "Keep the same calm, plain style. Never add a new fact.",
  'Write for a reader of history: never mention "passages", "the evidence", "the sources" or a "curated link", and never say what is or is not stated. If no record shows something, say that in plain words ("no surviving record shows…").',
  'Return ONLY JSON: {"items":[{"key":string,"text":string,"passages":string[]}]} with one entry per item you were given.',
].join("\n");

export function retryOptionsForModel(model: string): {
  retries: number;
  retryDelayMs?: number;
} {
  return model.startsWith("subq/") || model.startsWith("meta/")
    ? { retries: 4, retryDelayMs: 6_000 }
    : { retries: 1 };
}

async function repairFlagged(
  model: string,
  items: readonly ProseItem[],
  flags: readonly SentenceFlag[],
  ctx: CheckContext,
): Promise<string[]> {
  const byKey = new Map(items.map((i) => [i.key, i]));
  const keys = [...new Set(flags.map((f) => f.key))];
  const payload = keys.map((key) => {
    const item = byKey.get(key);
    return {
      key,
      text: item?.get() ?? "",
      flagged: flags
        .filter((f) => f.key === key)
        .map((f) => ({ sentence: f.sentence, why: f.reasons })),
      passages: item?.passages() ?? [],
    };
  });
  const passageText = ctx.passages.map((p) => `[${p.id}] ${p.label}\n${p.text}`).join("\n\n");
  const res = await completeJsonObject({
    modelSpec: model,
    systemPrompt: REPAIR_SYSTEM,
    userPrompt: `PASSAGES\n${passageText}\n\nITEMS\n${JSON.stringify(payload, null, 1)}`,
    maxTokens: 8_000,
    reasoningEffort: "low",
    timeoutMs: 900_000,
    streamIdleTimeoutMs: 180_000,
    stream: model.startsWith("nvidia/") ? true : undefined,
    ...retryOptionsForModel(model),
  });
  const out = asRecord(res.parsed)?.items;
  const repaired: string[] = [];
  for (const raw of Array.isArray(out) ? out : []) {
    const rec = asRecord(raw);
    const item = rec ? byKey.get(String(rec.key)) : undefined;
    if (!rec || !item || typeof rec.text !== "string") continue;
    item.set(rec.text.trim());
    if (Array.isArray(rec.passages)) item.setPassages(rec.passages.map(String));
    repaired.push(item.key);
  }
  return repaired;
}

export interface LoopOutcome {
  status: "publish" | "review" | "wait";
  flaggedFirst: number;
  flaggedMechanicalOnly: number;
  flaggedJudgeOnly: number;
  flaggedBoth: number;
  /** Judged partly supported (P) and sent to repair; a blind check found 1 in 5 were unsupported. */
  flaggedPartial: number;
  stillFlagged: number;
  dropped: string[];
  review: string[];
  judgeShortfall: number;
}

function removeSentence(item: ProseItem, sentence: string): void {
  item.set(
    splitSentences(item.get())
      .filter((s) => s !== sentence)
      .join(" "),
  );
}

function draftBody(items: readonly ProseItem[]): string {
  return items.map((i) => i.get()).join("\n");
}

/**
 * After drops, an optional item can be left as a stub ("…all happened"). Optional items are
 * removed rather than published half-empty; required sections are left for validation to judge.
 */
function pruneEmptiedOptionalItems(draft: unknown): void {
  const d = asRecord(draft);
  if (!d) return;
  for (const [section, field] of [
    ["connectionInsights", "summary"],
    ["mythVsEvidence", "evidence"],
  ] as const) {
    const list = d[section];
    if (Array.isArray(list)) {
      d[section] = list.filter((x) => String(asRecord(x)?.[field] ?? "").trim().length >= 60);
    }
  }
}

function isSensitiveEscalation(flag: SentenceFlag): boolean {
  if (!SENSITIVE_RE.test(flag.sentence)) return false;
  const repeatOnly =
    !flag.judgedUnsupported &&
    flag.reasons.length > 0 &&
    flag.reasons.every((r) => r === REPEAT_FIX);
  return !repeatOnly;
}

export async function runCheckLoop(
  draft: unknown,
  passages: readonly Passage[],
  opts: { writer: string; judge: string },
): Promise<LoopOutcome> {
  const ctx: CheckContext = {
    passages,
    allText: passages.map((p) => `${p.label}\n${p.text}`).join("\n"),
    judge: opts.judge,
  };
  const items = collectProseItems(draft);
  reciteFromPassages(items, ctx, draftBody(items));
  const first = await flagSentences(items, ctx, draftBody(items));
  const outcome: LoopOutcome = {
    status: "publish",
    flaggedFirst: first.flags.length,
    flaggedMechanicalOnly: first.flags.filter((f) => f.mechanical && !f.judgedUnsupported).length,
    flaggedJudgeOnly: first.flags.filter((f) => !f.mechanical && f.judgedUnsupported).length,
    flaggedBoth: first.flags.filter((f) => f.mechanical && f.judgedUnsupported).length,
    flaggedPartial: first.flags.filter((f) => f.partial && !f.mechanical).length,
    stillFlagged: 0,
    dropped: [],
    review: [],
    judgeShortfall: first.judged - first.verdictsReturned,
  };
  if (first.flags.length === 0) return outcome;

  const repairedKeys = await repairFlagged(opts.writer, items, first.flags, ctx);
  const recheckItems = items.filter((i) => repairedKeys.includes(i.key));
  const second = await flagSentences(recheckItems, ctx, draftBody(items), items);
  // A sentence still only partly supported after repair is kept: P is not a reason to drop.
  const hard = second.flags.filter((f) => f.mechanical || f.judgedUnsupported);
  outcome.stillFlagged = hard.length;
  outcome.judgeShortfall += second.judged - second.verdictsReturned;
  for (const flag of hard) {
    if (isSensitiveEscalation(flag)) {
      outcome.review.push(`${flag.key}: ${flag.sentence} [${flag.reasons.join("; ")}]`);
      continue;
    }
    const item = items.find((i) => i.key === flag.key);
    if (item) removeSentence(item, flag.sentence);
    outcome.dropped.push(`${flag.key}: ${flag.sentence}`);
  }
  pruneEmptiedOptionalItems(draft);
  if (outcome.review.length > 0) outcome.status = "review";
  return outcome;
}

/** Banned-phrase hits per item, so a section repair can name exactly which text to fix. */
function hygieneOffenders(draft: unknown): string[] {
  return collectProseItems(draft)
    .filter((item) => {
      const errs: string[] = [];
      checkProse([item.get()], item.key, errs);
      checkProseStringsHygiene([item.get()], errs);
      return errs.length > 0 || BANNED_RE.test(item.get()) || /\bthe dossier\b/i.test(item.get());
    })
    .map((item) => item.key);
}

const SECTION_REPAIR_SYSTEM = [
  "You fix specific problems in sections of a JSON history text. Change only what the listed problems require; keep everything else word for word.",
  "Never add a fact that is not already in the section or in the passages.",
  'Return ONLY JSON: {"sections":{"<sectionKey>": <the full corrected value of that section>}} for exactly the sections you were given.',
].join("\n");

function ungroundedYearOffenders(d: Record<string, unknown>, errors: readonly string[]): string[] {
  const ungrounded = new Set<number>();
  for (const e of errors) {
    const m = /ungrounded years \(([^)]+)\)/i.exec(e);
    if (!m?.[1]) continue;
    for (const part of m[1].split(",")) {
      const y = Number(part.trim());
      if (Number.isInteger(y)) ungrounded.add(y);
    }
  }
  if (ungrounded.size === 0) return [];
  return Object.keys(d).filter((k) => extractClaimedYears(d[k]).some((y) => ungrounded.has(y)));
}

/**
 * Field-level repair for gate failures (§10.5 finding 3): only the sections the errors name, or
 * whose text trips a banned phrase or ungrounded year, go back to the writer, never the whole draft.
 */
export async function repairSections(
  model: string,
  draft: unknown,
  errors: readonly string[],
  passages: readonly Passage[],
): Promise<string[]> {
  const d = asRecord(draft);
  if (!d) return [];
  const keys = new Set<string>();
  for (const e of errors) {
    const m = /^(?:[a-z ]+:\s*)?([A-Za-z]+)[.[]/.exec(e);
    if (m?.[1] && m[1] in d) keys.add(m[1]);
  }
  for (const k of hygieneOffenders(draft)) keys.add(k.split(".")[0] ?? k);
  for (const k of ungroundedYearOffenders(d, errors)) keys.add(k);
  if (keys.size === 0) return [];
  const sections = Object.fromEntries([...keys].map((k) => [k, d[k]]));
  const passageText = passages
    .map((p) => `[${p.id}]${p.cite ? ` (cite: ${p.cite})` : ""} ${p.label}\n${p.text}`)
    .join("\n\n");
  const res = await completeJsonObject({
    modelSpec: model,
    systemPrompt: SECTION_REPAIR_SYSTEM,
    userPrompt: `PROBLEMS\n- ${errors.join("\n- ")}\n\nPASSAGES\n${passageText}\n\nSECTIONS\n${JSON.stringify(sections)}`,
    maxTokens: 9_000,
    reasoningEffort: "low",
    timeoutMs: 900_000,
    streamIdleTimeoutMs: 180_000,
    stream: model.startsWith("nvidia/") ? true : undefined,
    ...retryOptionsForModel(model),
  });
  const fixed = asRecord(asRecord(res.parsed)?.sections);
  if (!fixed) return [];
  for (const k of keys) if (k in fixed) d[k] = fixed[k];
  return [...keys].filter((k) => k in fixed);
}
