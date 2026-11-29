import {
  checkProse,
  type EnrichmentDomain,
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type EnrichmentTargetKind,
  type EvidenceTier,
  type LanguagePoint,
  type SynthesisOverlay,
  verifyEnrichmentPassRecord,
} from "@palimpsest/schema";
import { z } from "zod";
import {
  type AnthropicBatchRequestItem,
  type AnthropicBatchResultItem,
  completeJsonObject,
  DEFAULT_SYNTHESIS_MODEL,
  estimateBatchWorstCaseUsd,
  estimateGeminiBatchWorstCaseUsd,
  estimateMoonshotBatchWorstCaseUsd,
  fetchAnthropicBatchResults,
  fetchGeminiBatchResults,
  fetchMoonshotBatchResults,
  type GeminiBatchRequestItem,
  type GeminiBatchResultItem,
  type LlmUsage,
  type MoonshotBatchRequestItem,
  type MoonshotBatchResultItem,
  type ParsedWikipediaArticle,
  parseProviderModel,
  parseWikipediaBundle,
  pollAnthropicBatch,
  pollGeminiBatch,
  pollMoonshotBatch,
  resolveAnthropicBatchRates,
  resolveGeminiBatchRates,
  resolveMoonshotBatchRates,
  runAnthropicBatchJson,
  runGeminiBatchJson,
  runMoonshotBatchJson,
  submitAnthropicBatch,
  submitGeminiBatch,
  submitMoonshotBatch,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import {
  auditCandidateGrounding,
  extractAttestedYears,
  extractClaimedYears,
} from "./grounding-gate.ts";

export interface BatchPassOptions {
  rootDir?: string | undefined;
  slugs?: readonly string[] | undefined;
  limit?: number | undefined;
  balanced?: boolean | undefined;
  dryRun?: boolean | undefined;
  includeSparse?: boolean | undefined;
  fillMissing?: boolean | undefined;
  modelSpec?: string | undefined;
  modelPool?: readonly string[] | undefined;
  fallbackModelSpec?: string | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  concurrency?: number | undefined;
  force?: boolean | undefined;
  replaceBanned?: boolean | undefined;
  maxUsd?: number | undefined;
  batch?: boolean | undefined;
  batchId?: string | undefined;
  batchSubmitOnly?: boolean | undefined;
}

const BANNED_MODEL_RE = /haiku|kimi-k2|minimax|nemotron|hy4-flash/i;

/**
 * Return true if `model` belongs to a banned legacy family (`claude-haiku-*`, `kimi-k2*`, `minimax-*`, `nemotron-*`, `hy4-flash-*`).
 * Frontier `moonshot/kimi-k3.1-pro` and `moonshot/kimi-k3` are explicitly permitted.
 * @internal exported for tests and Track B passes
 */
export function isBannedModel(model: string): boolean {
  return BANNED_MODEL_RE.test(model);
}

/**
 * Build a round-robin model selector and deduplicated fallback chain from `--models`, `--model`, and `--fallback-model`.
 */
export function createModelSelector(
  opts: Pick<BatchPassOptions, "modelSpec" | "modelPool" | "fallbackModelSpec">,
  defaultModel: string,
): {
  primaryModels: readonly string[];
  isOpencodePool: boolean;
  summary: string;
  pick: () => { modelSpec: string; fallbackModels: readonly string[] };
} {
  const pool = [...new Set((opts.modelPool ?? []).map((m) => m.trim()).filter(Boolean))];
  const primaryModels = pool.length > 0 ? pool : [opts.modelSpec ?? defaultModel];
  const extraFallback =
    opts.fallbackModelSpec && opts.fallbackModelSpec !== "none"
      ? opts.fallbackModelSpec.trim()
      : undefined;
  const isOpencodePool = primaryModels.every(
    (m) => m.startsWith("opencode-go/") || m.startsWith("opencode/"),
  );
  const summary =
    primaryModels.length > 1
      ? `pool[${primaryModels.join(", ")}]`
      : (primaryModels[0] ?? defaultModel);
  let cursor = 0;

  return {
    primaryModels,
    isOpencodePool,
    summary,
    pick: () => {
      const idx = cursor % primaryModels.length;
      cursor += 1;
      const modelSpec = primaryModels[idx] ?? defaultModel;
      const rotatedRest = [...primaryModels.slice(idx + 1), ...primaryModels.slice(0, idx)];
      const fallbackModels = [
        ...new Set(
          [...rotatedRest, ...(extraFallback ? [extraFallback] : [])].filter(
            (m) => m.length > 0 && m !== modelSpec,
          ),
        ),
      ];
      return { modelSpec, fallbackModels };
    },
  };
}

const SKIP_SECTION_RE =
  /^(?:etymology|names?|nomenclature|terminology|see also|references|bibliography|further reading|external links|notes|citations|sources|gallery)$/i;
const CRITICAL_SECTION_RE =
  /\b(?:declin|fall|collapse|crisis|war|conquest|rebell|revolt|famine|slaver|servitud|caste|persecut|massacr|purg|atrocity|tax|labor|labour|peasants?|women|gender|law|justice)\b/i;
const CORE_SECTION_RE =
  /\b(?:econom|trade|commerc|administrat|govern|politic|societ|social|relig|cult|militar|army|navy|origin|histor|found|dynast|state|institution|diplomac|cultur|art|architect|scienc|literat|educat|language|script|philosoph|medicin|astronom|mathemat|custom|ritual|artisan|craft|daily)\b/i;

const BEAT_SHORTHAND_RE = /\b(?:Trigger|Mechanism|Shockwave|Echo):/i;
const NOT_JUST_CLICHE_RE = /\bnot\s+(?:just|merely|only)\b/i;
const AI_CLICHE_PHRASE_RE =
  /\b(?:rich\s+tapestry|testament\s+to|beacon\s+of|vibrant\s+hub|pivotal\s+role|indelible\s+mark|complex\s+interplay|delve\s+into|stands\s+as\s+a|golden\s+age\s+of\s+art\s+and|shaping\s+the\s+course\s+of\s+history|it\s+is\s+worth\s+noting)\b/i;
const AI_CONTRAST_TIC_RE =
  /\bnot (?:merely|just|only)\b[^.!?\n]{2,90}[;,]\s*(?:it|they|this|that|but)\b/i;

/** Reject speculative hedging or vague proximity claims in attested cross-polity links. */
export const SPECULATIVE_LINK_RE =
  /\b(?:(?:likely|probably|possibly|presumably)\s+(?:traded|had|maintained|shared|exchanged|interacted|clashed|contacted|influenced)|(?:may|might|could)\s+have\s+(?:traded|influenced|exchanged|interacted|clashed|had\s+contact)|shared\s+the\s+(?:same\s+)?region(?:\s+with)?|indirectly\s+connected)\b/i;

const COMPARATIVE_APOLOGIA_RE =
  /\b(?:far\s+)?(?:more|less)\s+(?:oppressiv\w*|brutal\w*|ruinous\w*|cruel\w*|harsh\w*|benign\w*|humane\w*|merciful\w*)\s+than\b/i;
const ACADEMIC_PAREN_CITE_RE =
  /\b[A-Z][a-zà-ÿ'-]+(?:\s+(?:&|and)\s+[A-Z][a-zà-ÿ'-]+)?\s*\((?:19|20)\d{2}[a-z]?\)(?:\s*,\s*pp?\.\s*\d+|\s+(?:argues?|reads?|notes?|writes?|estimates?|suggests?|claims?|observes?|contends?|calculates?|maintains?|describes?|found|shows?))/;
const ET_AL_RE = /\bet\s+al\.?\b/i;
const ANACHRONISTIC_SLOGAN_RE = /\b(?:state socialism|first welfare state)\b/i;
export const META_LEAK_RE =
  /\b(?:evidence\s+packet|source\s+packet|source\s+dossier|the\s+dossier|this\s+dossier|(?:the|this)\s+packet|nearby\s+archive|the\s+archive\s+records|provides\s+physical\s+evidence|supports\s+the\s+account\s+of|(?:the\s+)?palimpsest\s+records|(?:the|any|a|other|these|those)\s+listed\s+(?:[\w'-]+\s+){0,3}(?:contemporar(?:y|ies)|polit(?:y|ies)|powers?|states?|peers?)|listed\s+(?:contemporar(?:y|ies)|contemporaneous\s+polities|overlapping\s+polities)|(?:the|any|a|other|these|those)\s+eligible\s+(?:[\w'-]+\s+){0,2}(?:targets?|contemporar(?:y|ies)|polit(?:y|ies)|powers?|states?|peers?)|eligible\s+(?:targets?|contemporar(?:y|ies)|polit(?:y|ies)|peers?)|(?:the|any|other|these|those)\s+named\s+(?:contemporary\s+)?(?:polit(?:y|ies)|contemporar(?:y|ies)|peers?)|named\s+contemporar(?:y|ies)|(?:none|neither|any)\s+of\s+the\s+named\s+(?:[\w'-]+\s+){0,4}(?:polit(?:y|ies)|powers?|states?|contemporar(?:y|ies)|peers?)|(?:contemporary|neighbouring|neighboring)\s+(?:polit(?:y|ies)|powers?|states?)\s+named\s+here|(?:not|neither)\s+among\s+(?:these|those|the)\s+(?:peers|named\s+contemporar(?:y|ies)|listed\s+contemporar(?:y|ies)|polit(?:y|ies)|states?|targets?|candidates?)|among\s+(?:these|those)\s+peers|(?:absent\s+from|missing\s+from|excluded\s+from|outside)\s+(?:the\s+)?(?:roster|eligible\s+targets?|candidate\s+list|this\s+list|that\s+set|this\s+set)|(?:contemporary\s+)?(?:states?|polit(?:y|ies)|powers?|peers?)\s+under\s+consideration|(?:the|this)\s+excerpt(?:\s+and\s+conflict\s+notes)?|conflict\s+notes|successor\s+states\s+in\s+view|candidate\s+(?:list|polit(?:y|ies)|targets?|set|peers?)|none\s+of\s+(?:them|these)\s+candidates|(?:the|in|from|and|'s)\s+supplied\s+(?:[\w'-]+\s+){0,2}(?:evidence|notes|records?|summary|sources?|account|narrative|text|data|excerpt)|(?:^|[.!?]\s+)supplied\s+(?:historical\s+)?(?:evidence|notes|records?|summary|sources?|account|narrative|text|data|excerpt)|(?:the|this)\s+provided\s+(?:historical\s+)?(?:evidence|notes|records?|account|summary|sources?|text|excerpt)|(?:^|[.!?]\s+)provided\s+(?:historical\s+)?(?:evidence|notes|records?|account|summary|sources?|text|excerpt)|(?:the\s+)?allowed\s+sources|surviving\s+notes|(?:the|these)\s+notes\s+(?:give|identify|record|specify|provide|offer|contain|omit|mention|describe|detail|document|narrate|attest|show|do\s+not\b)|(?:appears?|described?|mentioned?|recorded?)\s+in\s+(?:the|these)\s+notes(?!\s+of\b)|(?:the\s+)?material\s+at\s+hand|(?:absent\s+from|named\s+in)\s+this\s+list|polity\s+on\s+the\s+list)\b/i;
export const AI_META_LEAK_RE =
  /\b(?:as an ai|as a language model|i am an ai|wikipedia (?:states|says|notes|articles?)|according to the provided (?:json|evidence|prompt|context)|encyclopedic\s+excerpt)\b/i;
export const NO_LINKS_REASON_CONTAINER_RE =
  /\b(?:(?:attested|documented|recorded|described|covered|named)\s+here|(?:record|records|accounts?|notices?|history|interactions?|evidence)\s+here|here\s+(?:cover|describe|treat|give|chart|detail|chronicle|focus|center)|in\s+these\s+(?:pages|accounts?)|(?:these|those)\s+(?:(?:contemporary|other|nearby|overlapping|available|candidate|listed|named|eligible)\s+){0,2}(?:peers|contemporaries|polities|states)|(?:with|among|against|to|from)\s+the\s+(?:other\s+)?contemporary\s+(?:polities|peers|states)|the\s+available\s+article|(?:the|any|other|these|those)\s+named\s+(?:[\w'-]+\s+){0,4}(?:contemporar(?:y|ies)|polit(?:y|ies)|powers?|states?|peers?)|any\s+(?:of\s+the\s+)?documented\s+polit(?:y|ies)|the\s+documented\s+polities|any\s+of\s+the\s+contemporary\s+polities)\b/i;
export const CHRONICLES_STUTTER_RE = /\bchronicles\s+chronicle\b/i;
export const MAX_GRAPH_LINK_SPAN_GAP = 20;

const MONTH_PREFIX_RE =
  /\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi;

const WORD_ORDINAL_CENTURIES: Readonly<Record<string, number>> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
  thirteenth: 13,
  fourteenth: 14,
  fifteenth: 15,
  sixteenth: 16,
  seventeenth: 17,
  eighteenth: 18,
  nineteenth: 19,
  twentieth: 20,
  "twenty-first": 21,
};

const CENTURY_ORDINAL_PATTERN =
  "(?:\\d{1,2}(?:st|nd|rd|th)|twenty[\\s-]+first|twentieth|nineteenth|eighteenth|seventeenth|sixteenth|fifteenth|fourteenth|thirteenth|twelfth|eleventh|tenth|ninth|eighth|seventh|sixth|fifth|fourth|third|second|first)";

const CENTURY_RANGE_RE = new RegExp(
  `\\b(${CENTURY_ORDINAL_PATTERN})\\s*(?:c\\.|cent\\.|century)?\\s*(BCE|BC)?\\s*[–-]\\s*(${CENTURY_ORDINAL_PATTERN})\\s*(?:c\\.|cent\\.|century|centuries)\\s*(BCE|BC|CE|AD)?`,
  "i",
);

const CENTURY_SINGLE_RE = new RegExp(
  `(?:(early|mid|middle|late)[\\s-]+)?\\b(${CENTURY_ORDINAL_PATTERN})\\s*(?:c\\.|cent\\.|century)\\s*(BCE|BC|CE|AD)?`,
  "i",
);

function parseCenturyOrdinal(raw: string | undefined): number {
  if (!raw) return Number.NaN;
  const digit = /^(\d{1,2})(?:st|nd|rd|th)$/i.exec(raw.trim());
  if (digit) return Number(digit[1]);
  const key = raw.trim().toLowerCase().replace(/\s+/g, "-");
  return WORD_ORDINAL_CENTURIES[key] ?? Number.NaN;
}

function parseCenturyRange(label: string): readonly [number, number] | null {
  const centRange = label.match(CENTURY_RANGE_RE);
  if (!centRange) return null;
  const c1 = parseCenturyOrdinal(centRange[1]);
  const c2 = parseCenturyOrdinal(centRange[3]);
  if (!Number.isFinite(c1) || !Number.isFinite(c2)) return null;
  const endBce = /^BC/i.test(centRange[4] ?? "");
  const startBce = Boolean(centRange[2]) || endBce;
  const y1 = startBce ? -c1 * 100 : (c1 - 1) * 100 + 1;
  const y2 = endBce ? -(c2 - 1) * 100 - 1 : c2 * 100;
  return [Math.min(y1, y2), Math.max(y1, y2)];
}

function parseCenturySpan(label: string): readonly [number, number] | null {
  const ranged = parseCenturyRange(label);
  if (ranged) return ranged;
  const centSingle = label.match(CENTURY_SINGLE_RE);
  if (!centSingle) return null;
  const qual = (centSingle[1] ?? "").toLowerCase();
  const c = parseCenturyOrdinal(centSingle[2]);
  if (!Number.isFinite(c)) return null;
  const isBce = /^BC/i.test(centSingle[3] ?? "");
  let a = isBce ? -c * 100 : (c - 1) * 100 + 1;
  let b = isBce ? -(c - 1) * 100 - 1 : c * 100;
  if (qual === "early") b = a + 39;
  else if (qual === "late") a = b - 39;
  else if (qual === "mid" || qual === "middle") {
    a += 30;
    b -= 30;
  }
  return [a, b];
}

/** Parse a `graphLinks[].yearLabel` into an inclusive signed `[minYear, maxYear]` span, or `null` for qualitative labels. */
export function parseYearLabelSpan(yearLabel: string): readonly [number, number] | null {
  const s = yearLabel.trim();
  if (!s || /\bmillenni(?:um|a)\b/i.test(s)) return null;
  const cent = parseCenturySpan(s);
  if (cent) return cent;
  const cross = s.match(/(\d{1,4})\s*(?:BCE|BC)\s*[–-]\s*(\d{1,4})\s*(?:CE|AD)/i);
  if (cross) return [-Number(cross[1]), Number(cross[2])];
  const hasBce = /\b(?:BCE|BC)\b/i.test(s);
  const hasCe = /\b(?:CE|AD)\b/i.test(s);
  const expanded = s.replace(
    /\b(\d{3,4})\s*[–-]\s*(\d{1,2})\b/g,
    (m, full: string, abbr: string) => {
      const candidate = Number(`${full.slice(0, full.length - abbr.length)}${abbr}`);
      const fullNum = Number(full);
      const ok =
        hasBce && !hasCe ? candidate < fullNum && fullNum - candidate < 100 : candidate > fullNum;
      return ok ? `${full}–${candidate}` : m;
    },
  );
  const cleaned = expanded.replace(MONTH_PREFIX_RE, "");
  const nums = [...cleaned.matchAll(/\b(\d{1,4})(s)?\b/g)];
  if (nums.length === 0) return null;
  const vals = nums.flatMap((m) => {
    const n = Number(m[1]);
    return m[2] ? [n, n + 9] : [n];
  });
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  return hasBce && !hasCe ? [-hi, -lo] : [lo, hi];
}

/** Elapsed years between `span` and `[from, to]`, returning `0` when overlapping. */
export function spanGapYears(span: readonly [number, number], from: number, to: number): number {
  if (span[1] < from) return from - span[1];
  if (span[0] > to) return span[0] - to;
  return 0;
}

/** True when target polity and parsed `yearLabel` both stay within `MAX_GRAPH_LINK_SPAN_GAP` of focal/target spans. */
export function linkFitsChronologySpan(
  yearLabel: string,
  focal: { readonly from: number; readonly to: number },
  target: { readonly from: number; readonly to: number },
): boolean {
  if (spanGapYears([target.from, target.to], focal.from, focal.to) > MAX_GRAPH_LINK_SPAN_GAP) {
    return false;
  }
  const labelSpan = parseYearLabelSpan(yearLabel);
  if (!labelSpan) return true;
  return (
    spanGapYears(labelSpan, focal.from, focal.to) <= MAX_GRAPH_LINK_SPAN_GAP &&
    spanGapYears(labelSpan, target.from, target.to) <= MAX_GRAPH_LINK_SPAN_GAP
  );
}

/** Case-insensitive word-boundary match for lowercase `lowerTerm` inside `lowerHaystack`. */
export function hasWordBoundaryTerm(lowerHaystack: string, lowerTerm: string): boolean {
  if (lowerTerm.length < 3 || lowerHaystack.length === 0) return false;
  let pos = 0;
  while (pos < lowerHaystack.length) {
    const idx = lowerHaystack.indexOf(lowerTerm, pos);
    if (idx < 0) return false;
    const before = lowerHaystack[idx - 1];
    const after = lowerHaystack[idx + lowerTerm.length];
    const leftOk = before === undefined || !/[a-z0-9]/.test(before);
    const rightOk = after === undefined || !/[a-z0-9]/.test(after);
    if (leftOk && rightOk) return true;
    pos = idx + 1;
  }
  return false;
}
const PROMPT_ECHO_RE =
  /\bgained\b[^.\n]{1,100},\s*while\b[^.\n]{1,70}\bbore\s+the\s+(?:cost|coercion|burden|brunt)\b/i;
const CONTENT_FILTER_RE = /contentFilter|"code"\s*:\s*"1301"|unsafe or sensitive content/i;
const WHAT_IS_NOW_RE = /\bwhat is now\b/i;
const ATLAS_OF_WHEN_RE = /\bAtlas\s+of\s+When\b/i;
const YEAR_ZERO_RE = /\b(?:0\s*(?:BCE|BC|CE|AD)|year\s+0)\b/i;
const CONTAINER_ATLAS_CANDIDATE_RE = /\b(?:the|this)\s+atlas\b/gi;
const CONTAINER_ATLAS_FORCE_RE =
  /^\s+(?:of\s+When|entry|entries|records?|lifespan|maps|footprint|timeline|window|theme|links|ties|slice)\b/i;
const ATLAS_MOUNTAINS_AFTER_RE = /^\s+(?:mountains?|ranges?|foothills|preacher|and\s+Rif)\b/i;
const ATLAS_MOUNTAINS_CTX_RE =
  /\b(?:Berber|Masmuda|Almohad|Almoravid|Marrakech|Marinid|Mauretania|Maghreb|Tlemcen|Saadi|Rif|mountain)\b/i;

function findContainerAtlasLeak(text: string): string | null {
  for (const match of text.matchAll(CONTAINER_ATLAS_CANDIDATE_RE)) {
    const idx = match.index ?? 0;
    const after = text.slice(idx + match[0].length, idx + match[0].length + 40);
    if (CONTAINER_ATLAS_FORCE_RE.test(after)) return match[0];
    const ctx = text.slice(
      Math.max(0, idx - 120),
      Math.min(text.length, idx + match[0].length + 120),
    );
    if (/\banatomical\b/i.test(ctx)) continue;
    if (ATLAS_MOUNTAINS_AFTER_RE.test(after)) continue;
    if (!/^this\b/i.test(match[0]) && ATLAS_MOUNTAINS_CTX_RE.test(ctx)) continue;
    return match[0];
  }
  return null;
}

function resolveModelRates(modelSpec: string, isBatch = false): readonly [number, number, number] {
  if (
    modelSpec.endsWith("-free") ||
    modelSpec.startsWith("opencode-go/") ||
    modelSpec.startsWith("nvidia/") ||
    modelSpec.startsWith("fireworks/")
  ) {
    return [0, 0, 0];
  }
  if (modelSpec === "openai/gpt-6-luna") return [0.1, 0.01, 0.5];
  if (modelSpec === "openai/gpt-5.6-luna") return [0.2, 0.02, 1.2];
  if (modelSpec.startsWith("moonshot/")) {
    const r = resolveMoonshotBatchRates(modelSpec);
    const mult = isBatch ? 1 : 5 / 3;
    return [r.freshIn * mult, r.cachedRead * mult, r.out * mult];
  }
  if (modelSpec.startsWith("anthropic/") || modelSpec.startsWith("gemini/")) {
    const r = modelSpec.startsWith("anthropic/")
      ? resolveAnthropicBatchRates(modelSpec)
      : resolveGeminiBatchRates(modelSpec);
    const mult = isBatch ? 1 : 2;
    return [r.freshIn * mult, r.cachedRead * mult, r.out * mult];
  }
  return [0.15, 0.03, 0.5];
}

/** Reject comparative apologia, academic parenthetical citations, meta-leaks, and formulaic echoes. */
export function checkProseStringsHygiene(texts: readonly string[], errors: string[]): void {
  const joined = texts.join("\n");
  const compMatch = joined.match(COMPARATIVE_APOLOGIA_RE);
  if (compMatch) {
    errors.push(
      `prose hygiene: remove comparative apologia "${compMatch[0]}" — describe each regime's concrete actions directly without ranking cruelty.`,
    );
  }
  const citeMatch = joined.match(ACADEMIC_PAREN_CITE_RE) ?? joined.match(ET_AL_RE);
  if (citeMatch) {
    errors.push(
      `prose hygiene: remove academic parenthetical citation "${citeMatch[0]}" — attribute naturally (e.g. "archaeologists estimate", "excavations indicate").`,
    );
  }
  const sloganMatch = joined.match(ANACHRONISTIC_SLOGAN_RE);
  if (sloganMatch) {
    errors.push(
      `prose hygiene: replace anachronistic textbook label "${sloganMatch[0]}" with a concrete description of royal land, grain, or tribute administration.`,
    );
  }
  const metaMatch = joined.match(META_LEAK_RE) ?? joined.match(AI_META_LEAK_RE);
  if (metaMatch) {
    errors.push(
      `prose hygiene: remove meta-prompt reference "${metaMatch[0]}" — state the historical evidence directly without referring to packets or archives as prompt containers.`,
    );
  }
  const echoMatch = joined.match(PROMPT_ECHO_RE);
  if (echoMatch) {
    errors.push(
      `prose hygiene: rewrite formulaic phrasing "${echoMatch[0]}" with specific social mechanisms.`,
    );
  }
  const notJustMatch = joined.match(NOT_JUST_CLICHE_RE) ?? joined.match(AI_CLICHE_PHRASE_RE);
  if (notJustMatch) {
    errors.push(
      `prose hygiene: remove banned AI cliché "${notJustMatch[0]}" — state the historical change directly.`,
    );
  }
  const whatIsNowMatch = joined.match(WHAT_IS_NOW_RE);
  if (whatIsNowMatch) {
    errors.push(
      `prose hygiene: remove geographic crutch "${whatIsNowMatch[0]}" — name historical regions directly.`,
    );
  }
  const atlasLeak = joined.match(ATLAS_OF_WHEN_RE)?.[0] ?? findContainerAtlasLeak(joined);
  if (atlasLeak) {
    errors.push(
      `prose hygiene: remove container self-reference "${atlasLeak}" — state the historical record directly.`,
    );
  }
  const yearZeroMatch = joined.match(YEAR_ZERO_RE);
  if (yearZeroMatch) {
    errors.push(
      `prose hygiene: remove invalid year-zero phrasing "${yearZeroMatch[0]}" (astronomical/Proleptic calendar uses 1 BCE followed by 1 CE).`,
    );
  }
}

export function collectOverlayProseStrings(overlay: SynthesisOverlay): string[] {
  return [
    overlay.historianIntro.headline,
    ...overlay.historianIntro.paragraphs,
    ...overlay.historianIntro.watchFor,
    ...(overlay.historiographicalNote ? [overlay.historiographicalNote] : []),
    ...(overlay.archivalSilences ? [overlay.archivalSilences] : []),
    ...(overlay.multilingualContrasts ?? []).map((m) => m.englishContrast),
    ...(overlay.facetBriefings ?? []).flatMap((f) => [f.headline, f.summary]),
    ...(overlay.causalChain ?? []).flatMap((s) => [s.title, s.detail]),
    ...(overlay.deepInsights ?? []).flatMap((d) => [d.headline, d.mechanism, d.insight]),
    ...(overlay.mythVsEvidence ?? []).flatMap((m) => [m.myth, m.evidence]),
    ...overlay.connectionInsights.map((c) => c.summary),
    ...overlay.entityBlurbs.flatMap((e) => [e.shortBlurb, e.longBlurb]),
  ];
}

/** Enforce v5.0 fluent-prose hygiene: zero beat shorthand, zero AI-contrast tics or clichés. */
export function checkDossierV5Prose(overlay: SynthesisOverlay): string[] {
  const errors: string[] = [];
  const texts = collectOverlayProseStrings(overlay);
  checkProse(texts, "v5-prose", errors, true);
  checkProseStringsHygiene(texts, errors);

  for (const step of overlay.causalChain ?? []) {
    const hit = BEAT_SHORTHAND_RE.exec(step.detail);
    if (hit) {
      errors.push(
        `causalChain[${step.step}]: write flowing sentences instead of shorthand label "${hit[0]}".`,
      );
    }
  }
  for (const text of texts) {
    const contrast = AI_CONTRAST_TIC_RE.exec(text);
    if (contrast) {
      errors.push(
        `v5-prose: replace formulaic AI contrast "${contrast[0]}" with direct, natural phrasing.`,
      );
    }
  }
  return errors;
}

export interface TelemetryState {
  synthesized: number;
  failed: string[];
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  totalUsd: number;
  budgetHalted: boolean;
}

/** Initialize a fresh pass telemetry accumulator for bounded LLM batches. */
export function createTelemetryState(): TelemetryState {
  return {
    synthesized: 0,
    failed: [],
    promptTokens: 0,
    cachedTokens: 0,
    completionTokens: 0,
    totalUsd: 0,
    budgetHalted: false,
  };
}

export function recordUsage(
  state: TelemetryState,
  usage: LlmUsage | undefined,
  modelSpec = DEFAULT_SYNTHESIS_MODEL,
  isBatch = false,
): number {
  if (!usage) return 0;
  const cached = usage.cachedTokens ?? 0;
  const fresh = Math.max(0, usage.promptTokens - cached);
  const [freshRate, cachedRate, outRate] = resolveModelRates(modelSpec, isBatch);
  const callUsd =
    (fresh * freshRate + cached * cachedRate + usage.completionTokens * outRate) / 1_000_000;
  state.promptTokens += usage.promptTokens;
  state.cachedTokens += cached;
  state.completionTokens += usage.completionTokens;
  state.totalUsd += callUsd;
  return callUsd;
}

export function logCallCost(
  slug: string,
  usage: LlmUsage | undefined,
  callUsd: number,
  repaired = false,
): void {
  const cached = usage?.cachedTokens ?? 0;
  const fresh = usage ? Math.max(0, usage.promptTokens - cached) : 0;
  const out = usage?.completionTokens ?? 0;
  const tag = repaired ? " [repaired]" : "";
  console.log(
    `  + ${slug}${tag} · in=${fresh} fresh + ${cached} cached, out=${out} · $${callUsd.toFixed(5)}`,
  );
}

function isContentFilterError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return CONTENT_FILTER_RE.test(msg);
}

function normalizeFallbackList(
  primaryModel: string | undefined,
  fallback?: string | readonly string[],
): { models: string[]; failoverOnAnyError: boolean } {
  if (!fallback) return { models: [], failoverOnAnyError: false };
  const raw = Array.isArray(fallback) ? fallback : [fallback];
  const seen = new Set<string>();
  for (const entry of raw) {
    const trimmed = entry.trim();
    if (trimmed && trimmed !== "none" && trimmed !== primaryModel) seen.add(trimmed);
  }
  return { models: [...seen], failoverOnAnyError: Array.isArray(fallback) };
}

async function tryFallbackModels(
  opts: Parameters<typeof completeJsonObject>[0],
  slug: string,
  models: readonly string[],
  primaryErr: unknown,
) {
  let lastErr: unknown = primaryErr;
  const tag = isContentFilterError(primaryErr) ? "content filter" : "error";
  for (const fb of models) {
    console.log(`  ~ ${slug}: ${tag} -> fallback ${fb}`);
    try {
      return await completeJsonObject({ ...opts, modelSpec: fb });
    } catch (fbErr) {
      lastErr = fbErr;
    }
  }
  throw lastErr;
}

export async function completeOverlayJson(
  opts: Parameters<typeof completeJsonObject>[0],
  slug: string,
  fallbackModelSpec?: string | readonly string[],
) {
  try {
    return await completeJsonObject(opts);
  } catch (err) {
    const { models, failoverOnAnyError } = normalizeFallbackList(opts.modelSpec, fallbackModelSpec);
    if (models.length === 0 || (!failoverOnAnyError && !isContentFilterError(err))) {
      throw err;
    }
    return await tryFallbackModels(opts, slug, models, err);
  }
}

function resolveDefaultItemLabel(item: unknown): string {
  if (typeof item === "object" && item !== null && "ctx" in item) {
    const ctx = (item as { ctx?: { seed?: { slug?: string } } }).ctx;
    if (ctx?.seed?.slug) return ctx.seed.slug;
  }
  return "item";
}

async function runSafeItem<T>(
  item: T,
  label: string,
  state: TelemetryState,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  try {
    await worker(item);
    state.synthesized += 1;
  } catch (err) {
    const msg = `${label}: ${err instanceof Error ? err.message : String(err)}`;
    state.failed.push(msg);
    console.error(`  ! ${msg}`);
  }
}

/** Run warmup item solo (to prime provider prompt cache) then process remaining items up to USD cap. */
export async function runBoundedConcurrency<T>(
  queue: readonly T[],
  concurrency: number,
  maxUsd: number,
  state: TelemetryState,
  worker: (item: T) => Promise<void>,
  getLabel: (item: T) => string = resolveDefaultItemLabel,
  skipWarmup = false,
): Promise<void> {
  const rest = skipWarmup ? [...queue] : queue.slice(1);
  if (!skipWarmup) {
    const firstItem = queue[0];
    if (firstItem && state.totalUsd < maxUsd) {
      await runSafeItem(firstItem, getLabel(firstItem), state, worker);
    }
  }
  let cursor = 0;
  const workerCount = Math.min(concurrency, rest.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < rest.length && !state.budgetHalted) {
        const next = rest[cursor];
        cursor += 1;
        if (!next) continue;
        if (state.totalUsd >= maxUsd) {
          state.budgetHalted = true;
          return;
        }
        await runSafeItem(next, getLabel(next), state, worker);
      }
    }),
  );
}

function scoreWikiSectionHeading(heading: string): number {
  const clean = heading.trim();
  if (!clean || SKIP_SECTION_RE.test(clean)) return -1;
  if (CRITICAL_SECTION_RE.test(clean)) return 3;
  if (CORE_SECTION_RE.test(clean)) return 2;
  return 1;
}

/** Sort Wikipedia sections by historical signal density, skipping bibliographies and galleries. */
export function selectPriorityWikiSections(wp: ParsedWikipediaArticle | undefined) {
  const sections = wp?.sections ?? [];
  return sections
    .map((sec, idx) => ({ sec, idx, score: scoreWikiSectionHeading(sec.heading) }))
    .filter((entry) => entry.score >= 0 && entry.sec.paragraphs.length > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .map((entry) => entry.sec);
}

/** Extract priority-ranked Wikipedia section excerpts capped to a character budget. */
export function collectArticleSectionSlices(
  wp: ParsedWikipediaArticle | undefined,
  maxBudget = 9600,
  preferSection?: (sec: { heading: string; paragraphs: readonly string[] }) => boolean,
): Array<{ heading: string; body: string }> {
  if (!wp) return [];
  const slices: Array<{ heading: string; body: string }> = [];
  let budget = maxBudget;
  const ranked = selectPriorityWikiSections(wp);
  const sections = preferSection
    ? [...ranked.filter(preferSection), ...ranked.filter((s) => !preferSection(s))]
    : ranked;
  const perSecCap = sections.length <= 2 ? 3200 : preferSection ? 1600 : 1400;
  for (const sec of sections) {
    if (budget <= 140) break;
    const body = sec.paragraphs.join(" ").slice(0, Math.min(budget, perSecCap)).trim();
    if (!body) continue;
    slices.push({ heading: sec.heading, body });
    budget -= body.length;
  }
  return slices;
}

/** Format pinned Wikipedia lead paragraphs and priority sections for synthesis prompts. */
export function formatWikiPromptLines(
  wp: ParsedWikipediaArticle | undefined,
  slices: readonly { heading: string; body: string }[],
  opts: { titlePrefix?: string; missingLine: string; leadCount?: number },
): string[] {
  if (!wp) return [opts.missingLine];
  const prefix = opts.titlePrefix ?? "Wikipedia article";
  const leads = wp.leadParagraphs.slice(0, opts.leadCount ?? 3);
  return [
    `${prefix}: ${wp.title}`,
    ...(wp.leadSummary ? [`Summary: ${wp.leadSummary}`] : []),
    ...(wp.infoboxFacts?.length ? ["Infobox facts:", ...wp.infoboxFacts.map((f) => `- ${f}`)] : []),
    ...leads.map((p, i) => `Lead ${i + 1}: ${p.text}`),
    ...slices.map((s) => `Section "${s.heading}": ${s.body}`),
  ];
}

const DISAMBIG_HTML_MARKER_RE = /\bid=["']disambigbox["']|\bclass=["'][^"']*\bdmbox\b/i;
const DISAMBIG_SHORT_DESC_RE =
  /^(?:Topics referred to by the same term|Disambiguation page|Index of articles associated with the same name)$/i;
const DISAMBIG_REFER_RE = /\b(?:may|can|most (?:often|commonly)) refer(?:s)? to\b/i;

export function isDisambiguationBundle(
  bytes: Uint8Array,
  article: ParsedWikipediaArticle,
): boolean {
  if (DISAMBIG_SHORT_DESC_RE.test(article.shortDescription ?? "")) return true;
  if (DISAMBIG_REFER_RE.test(article.leadSummary)) return true;
  let html = "";
  try {
    const raw = JSON.parse(new TextDecoder().decode(bytes)) as { html?: unknown };
    if (typeof raw.html === "string") html = raw.html;
  } catch {
    return false;
  }
  if (DISAMBIG_HTML_MARKER_RE.test(html)) return true;
  if (article.sections.length === 0 || article.leadParagraphs.length === 0) {
    const sec0Match =
      /<section\b[^>]*data-mw-section-id=["']0["'][^>]*>([\s\S]*?)<\/section>/i.exec(html);
    const sec0 = sec0Match?.[1] ?? html.slice(0, 12_000);
    const leadText = [...sec0.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => m[1]?.replace(/<[^>]+>/g, " ") ?? "")
      .join(" ");
    if (DISAMBIG_REFER_RE.test(leadText)) return true;
  }
  return false;
}

/** Read a pinned English Wikipedia article from Vault, skipping disambiguation stubs. */
export async function resolveCleanWikiArticle(
  vault: Vault,
  title: string,
): Promise<ParsedWikipediaArticle | undefined> {
  const clean = title.trim();
  if (!clean) return undefined;
  const hit = await vault.get("wikipedia", `en:${clean}`);
  if (hit.status !== "hit") return undefined;
  const article = parseWikipediaBundle(hit.bytes, "en");
  if (isDisambiguationBundle(hit.bytes, article)) return undefined;
  return article;
}

const LINGUISTIC_ARTICLE_RE =
  /\b(?:language|dialect|speakers|lingua|alphabet|script|orthography|language family|spoken in|agglutinative|ergative|tonal)\b/i;

/** Resolve a verified linguistic Wikipedia article in Vault for a language or family homeland. */
export async function resolveLanguageWikiArticle(
  vault: Vault,
  lang: LanguagePoint,
): Promise<ParsedWikipediaArticle | undefined> {
  const candidates = lang.isFamilyHomeland
    ? [`${lang.family} languages`, `${lang.family} language`, lang.family]
    : [`${lang.name} language`, `${lang.name} languages`, lang.name];
  for (const title of candidates) {
    const article = await resolveCleanWikiArticle(vault, title);
    if (!article) continue;
    const sample = `${article.title} ${article.leadSummary} ${article.leadParagraphs[0]?.text ?? ""}`;
    if (LINGUISTIC_ARTICLE_RE.test(sample)) return article;
  }
  return undefined;
}

function interleaveBuckets<T>(
  ranked: readonly T[],
  getBucket: (item: T) => string,
  limit: number,
): T[] {
  const buckets = new Map<string, T[]>();
  for (const item of ranked) {
    const bucket = getBucket(item);
    const list = buckets.get(bucket) ?? [];
    list.push(item);
    buckets.set(bucket, list);
  }
  const queues = [...buckets.values()];
  const out: T[] = [];
  for (let idx = 0; out.length < limit; idx += 1) {
    const picks = queues.flatMap((q) => {
      const item = q[idx];
      return item !== undefined ? [item] : [];
    });
    if (picks.length === 0) break;
    out.push(...picks.slice(0, limit - out.length));
  }
  return out;
}

/** Log final telemetry and return standardized batch result summary. */
export function finishPassBatch(
  passId: string,
  skipped: number,
  state: TelemetryState,
): { synthesized: number; skipped: number; failed: string[]; estimatedUsd: number } {
  console.log(
    `Pass "${passId}" complete: synthesized=${state.synthesized}, skipped=${skipped}, failed=${state.failed.length}, estUsd=$${state.totalUsd.toFixed(4)}`,
  );
  return {
    synthesized: state.synthesized,
    skipped,
    failed: state.failed,
    estimatedUsd: state.totalUsd,
  };
}

/** Classify Wikipedia article richness into EvidenceTier using character and section thresholds. */
export function measureWikiEvidenceTier(
  wp: ParsedWikipediaArticle | undefined,
  slices: readonly { heading: string; body: string }[],
  richChars = 2600,
  minRichSections = 1,
): EvidenceTier {
  if (!wp) return "sparse";
  const wikiChars = wp.leadSummary.length + slices.reduce((acc, s) => acc + s.body.length, 0);
  if (wikiChars < 800) return "sparse";
  return wikiChars >= richChars && slices.length >= minRichSections ? "rich" : "medium";
}

/** Select a batch by explicit slug list, descending score, or balanced bucket round-robin. */
export function selectBalancedBatch<T>(
  items: readonly T[],
  opts: Pick<BatchPassOptions, "slugs" | "limit" | "balanced">,
  cfg: {
    getSlug: (item: T) => string;
    score: (item: T) => number;
    getBucket: (item: T) => string;
    label: string;
  },
): T[] {
  if (opts.slugs && opts.slugs.length > 0) {
    const bySlug = new Map(items.map((item) => [cfg.getSlug(item), item]));
    return opts.slugs.map((slug) => {
      const hit = bySlug.get(slug);
      if (!hit) throw new Error(`Unknown ${cfg.label} slug "${slug}".`);
      return hit;
    });
  }
  const ranked = [...items].sort(
    (a, b) => cfg.score(b) - cfg.score(a) || cfg.getSlug(a).localeCompare(cfg.getSlug(b)),
  );
  const limit = opts.limit ?? ranked.length;
  return opts.balanced ? interleaveBuckets(ranked, cfg.getBucket, limit) : ranked.slice(0, limit);
}

const CitationsEnvelopeSchema = z.object({
  citations: z.array(z.string().min(1)).min(1),
});

function collectPayloadLeaves(value: unknown, out: string[], depth = 0): void {
  if (depth > 6 || value === null || value === undefined) return;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) out.push(trimmed);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectPayloadLeaves(item, out, depth + 1);
    return;
  }
  if (typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectPayloadLeaves(v, out, depth + 1);
    }
  }
}

function validatePassDraft<T extends Record<string, unknown>>(
  rawParsed: unknown,
  payloadSchema: z.ZodType<T>,
  meta: {
    slug: string;
    targetKind: EnrichmentTargetKind;
    passId: string;
    domain: EnrichmentDomain;
    promptVersion: string;
    modelSpec: string;
    evidenceSha256: string;
    evidenceTier: EvidenceTier;
    allowedSourceIds: ReadonlySet<string>;
    attestedYears?: ReadonlySet<number> | undefined;
  },
): { ok: true; record: EnrichmentPassRecord } | { ok: false; error: string } {
  const cites = CitationsEnvelopeSchema.safeParse(rawParsed);
  const payload = payloadSchema.safeParse(rawParsed);
  if (!cites.success || !payload.success) {
    const issues = [
      ...(cites.success ? [] : cites.error.issues),
      ...(payload.success ? [] : payload.error.issues),
    ];
    return { ok: false, error: issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  const record = EnrichmentPassRecordSchema.parse({
    schemaVersion: 1,
    targetKind: meta.targetKind,
    slug: meta.slug,
    passId: meta.passId,
    domain: meta.domain,
    promptVersion: meta.promptVersion,
    model: meta.modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256: meta.evidenceSha256,
    evidenceTier: meta.evidenceTier,
    citations: cites.data.citations,
    payload: payload.data,
  });
  const checked = verifyEnrichmentPassRecord(record, meta.allowedSourceIds);
  if (!checked.ok) return { ok: false, error: checked.errors.join("; ") };

  const hygiene: string[] = [];
  const leaves: string[] = [];
  collectPayloadLeaves(payload.data, leaves);
  checkProseStringsHygiene(leaves, hygiene);
  if (hygiene.length > 0) return { ok: false, error: hygiene.join("; ") };

  if (meta.attestedYears) {
    const claimed = extractClaimedYears(payload.data);
    const grounding = auditCandidateGrounding(payload.data, meta.attestedYears, claimed);
    if (!grounding.ok) {
      return {
        ok: false,
        error: `ungrounded years (${grounding.ungroundedYears.join(", ")}) not attested in supplied evidence`,
      };
    }
  }
  return { ok: true, record };
}

export interface VerifiedPassCall<T extends Record<string, unknown>> {
  slug: string;
  targetKind: EnrichmentTargetKind;
  passId: string;
  domain: EnrichmentDomain;
  promptVersion: string;
  evidenceSha256: string;
  evidenceTier: EvidenceTier;
  allowedSourceIds: ReadonlySet<string>;
  attestedYears?: ReadonlySet<number> | undefined;
  attestedTexts?: readonly string[] | undefined;
  payloadSchema: z.ZodType<T>;
  systemPrompt: string;
  userPrompt: string;
  repairHint: string;
  modelSpec: string;
  fallbackModelSpec?: string | undefined;
  fallbackModels?: readonly string[] | undefined;
  reasoningEffort: "low" | "medium" | "high" | "max";
  maxTokens: number;
  temperature: number;
  state: TelemetryState;
}

function resolveRepairFallback(
  call: Pick<
    VerifiedPassCall<Record<string, unknown>>,
    "modelSpec" | "fallbackModelSpec" | "fallbackModels"
  >,
  activeModel: string,
): string | readonly string[] | undefined {
  if (!call.fallbackModels || call.fallbackModels.length === 0) return call.fallbackModelSpec;
  const list = [call.modelSpec, ...call.fallbackModels].filter((m) => m !== activeModel);
  return [...new Set(list)];
}

/** Generate, schema/hygiene/citation-validate, and auto-repair an EnrichmentPassRecord once on error. */
export async function generateAndRepairPassRecord<T extends Record<string, unknown>>(
  call: VerifiedPassCall<T>,
): Promise<EnrichmentPassRecord> {
  const isPool = Boolean(call.fallbackModels && call.fallbackModels.length > 0);
  const firstFallback = isPool ? call.fallbackModels : call.fallbackModelSpec;
  const retryOpts = isPool
    ? { retries: 0, retryDelayMs: 0, timeoutMs: 150_000 }
    : { retries: 3, retryDelayMs: 1500, timeoutMs: 120_000 };
  const repairRetryOpts = isPool
    ? retryOpts
    : { retries: 2, retryDelayMs: 1500, timeoutMs: 120_000 };
  const first = await completeOverlayJson(
    {
      modelSpec: call.modelSpec,
      systemPrompt: call.systemPrompt,
      userPrompt: call.userPrompt,
      temperature: call.temperature,
      maxTokens: call.maxTokens,
      reasoningEffort: call.reasoningEffort,
      ...retryOpts,
    },
    call.slug,
    firstFallback,
  );
  let callUsd = recordUsage(call.state, first.usage, first.modelSpec);
  const attestedYears =
    call.attestedYears ??
    (call.attestedTexts ? extractAttestedYears(call.attestedTexts) : undefined);
  const v1 = validatePassDraft(first.parsed, call.payloadSchema, {
    slug: call.slug,
    targetKind: call.targetKind,
    passId: call.passId,
    domain: call.domain,
    promptVersion: call.promptVersion,
    modelSpec: first.modelSpec,
    evidenceSha256: call.evidenceSha256,
    evidenceTier: call.evidenceTier,
    allowedSourceIds: call.allowedSourceIds,
    attestedYears,
  });
  if (v1.ok) {
    logCallCost(call.slug, first.usage, callUsd);
    return v1.record;
  }

  const repairPrompt = `${call.userPrompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION:\n${v1.error}\n\nPREVIOUS DRAFT:\n${JSON.stringify(first.parsed ?? null)}\n\n${call.repairHint}`;
  const second = await completeOverlayJson(
    {
      modelSpec: first.modelSpec,
      systemPrompt: call.systemPrompt,
      userPrompt: repairPrompt,
      temperature: 0.25,
      maxTokens: call.maxTokens,
      reasoningEffort: call.reasoningEffort,
      ...repairRetryOpts,
    },
    call.slug,
    resolveRepairFallback(call, first.modelSpec),
  );
  callUsd += recordUsage(call.state, second.usage, second.modelSpec);
  const v2 = validatePassDraft(second.parsed, call.payloadSchema, {
    slug: call.slug,
    targetKind: call.targetKind,
    passId: call.passId,
    domain: call.domain,
    promptVersion: call.promptVersion,
    modelSpec: second.modelSpec,
    evidenceSha256: call.evidenceSha256,
    evidenceTier: call.evidenceTier,
    allowedSourceIds: call.allowedSourceIds,
    attestedYears,
  });
  if (!v2.ok) throw new Error(`Validation failed after repair: ${v2.error}`);
  logCallCost(call.slug, second.usage, callUsd, true);
  return v2.record;
}

export type BatchResultItem =
  | AnthropicBatchResultItem
  | GeminiBatchResultItem
  | MoonshotBatchResultItem;

interface VerifiedBatchRunOptions {
  batchId?: string | undefined;
  submitOnly?: boolean | undefined;
}

type VerifiedBatchCommitFn = (record: EnrichmentPassRecord) => Promise<unknown>;

async function resolveAnthropicVerifiedResults(
  calls: readonly VerifiedPassCall<Record<string, unknown>>[],
  maxUsd: number,
  state: TelemetryState,
  opts?: VerifiedBatchRunOptions,
): Promise<readonly BatchResultItem[] | undefined> {
  const requestItems: AnthropicBatchRequestItem[] = calls.map((c) => ({
    customId: c.slug,
    model: c.modelSpec,
    systemPrompt: c.systemPrompt,
    userPrompt: c.userPrompt,
    maxTokens: c.maxTokens,
    temperature: c.temperature,
  }));
  if (opts?.submitOnly) {
    const submitted = await submitAnthropicBatch(requestItems);
    console.log(`Submitted Anthropic batch: ${submitted.id} (${requestItems.length} requests)`);
    return undefined;
  }
  if (opts?.batchId) {
    const ended = await pollAnthropicBatch(opts.batchId);
    if (!ended.results_url) {
      throw new Error(`Anthropic batch ${ended.id} ended without results_url`);
    }
    return fetchAnthropicBatchResults(ended.results_url);
  }
  const outcome = await runAnthropicBatchJson(requestItems, { maxUsd });
  state.totalUsd += outcome.totalUsd;
  state.budgetHalted = outcome.budgetHalted;
  return outcome.results;
}

async function resolveGeminiVerifiedResults(
  calls: readonly VerifiedPassCall<Record<string, unknown>>[],
  maxUsd: number,
  state: TelemetryState,
  opts?: VerifiedBatchRunOptions,
): Promise<readonly BatchResultItem[] | undefined> {
  const requestItems: GeminiBatchRequestItem[] = calls.map((c) => ({
    customId: c.slug,
    model: c.modelSpec,
    systemPrompt: c.systemPrompt,
    userPrompt: c.userPrompt,
    maxTokens: c.maxTokens,
    temperature: c.temperature,
    reasoningEffort: c.reasoningEffort,
  }));
  if (opts?.submitOnly) {
    const submitted = await submitGeminiBatch(requestItems);
    console.log(`Submitted Gemini batch: ${submitted.name} (${requestItems.length} requests)`);
    return undefined;
  }
  if (opts?.batchId) {
    const ended = await pollGeminiBatch(opts.batchId);
    return fetchGeminiBatchResults(ended, { fallbackIds: requestItems.map((r) => r.customId) });
  }
  const outcome = await runGeminiBatchJson(requestItems, { maxUsd });
  state.totalUsd += outcome.totalUsd;
  state.budgetHalted = outcome.budgetHalted;
  return outcome.results;
}

async function resolveMoonshotVerifiedResults(
  calls: readonly VerifiedPassCall<Record<string, unknown>>[],
  maxUsd: number,
  state: TelemetryState,
  opts?: VerifiedBatchRunOptions,
): Promise<readonly BatchResultItem[] | undefined> {
  const requestItems: MoonshotBatchRequestItem[] = calls.map((c) => ({
    customId: c.slug,
    model: c.modelSpec,
    systemPrompt: c.systemPrompt,
    userPrompt: c.userPrompt,
    maxTokens: c.maxTokens,
    reasoningEffort: c.reasoningEffort,
  }));
  if (opts?.submitOnly) {
    const submitted = await submitMoonshotBatch(requestItems);
    console.log(`Submitted Moonshot batch: ${submitted.id} (${requestItems.length} requests)`);
    return undefined;
  }
  if (opts?.batchId) {
    const ended = await pollMoonshotBatch(opts.batchId);
    return fetchMoonshotBatchResults(ended);
  }
  const outcome = await runMoonshotBatchJson(requestItems, { maxUsd });
  state.totalUsd += outcome.totalUsd;
  state.budgetHalted = outcome.budgetHalted;
  return outcome.results;
}

async function commitVerifiedBatchResult<T extends Record<string, unknown>>(
  call: VerifiedPassCall<T>,
  res: BatchResultItem,
  state: TelemetryState,
  onRecord: (record: EnrichmentPassRecord) => Promise<unknown>,
): Promise<void> {
  if (res.usage) {
    state.promptTokens += res.usage.promptTokens;
    state.cachedTokens += res.usage.cachedTokens;
    state.completionTokens += res.usage.completionTokens;
  }
  if (!res.ok) {
    state.failed.push(`${call.slug}: ${res.error ?? "batch error"}`);
    return;
  }
  const attestedYears =
    call.attestedYears ??
    (call.attestedTexts ? extractAttestedYears(call.attestedTexts) : undefined);
  const validated = validatePassDraft(res.data, call.payloadSchema, {
    slug: call.slug,
    targetKind: call.targetKind,
    passId: call.passId,
    domain: call.domain,
    promptVersion: call.promptVersion,
    modelSpec: call.modelSpec,
    evidenceSha256: call.evidenceSha256,
    evidenceTier: call.evidenceTier,
    allowedSourceIds: call.allowedSourceIds,
    attestedYears,
  });
  if (!validated.ok) {
    state.failed.push(`${call.slug}: ${validated.error}`);
    return;
  }
  await onRecord(validated.record);
  state.synthesized += 1;
}

/**
 * Execute a verified enrichment pass via Anthropic or Gemini Batch API with schema, hygiene, and grounding checks.
 * @internal exported for Track B callers and tests
 */
export async function runVerifiedBatch<T extends Record<string, unknown>>(
  calls: readonly VerifiedPassCall<T>[],
  maxUsd: number,
  state: TelemetryState,
  onRecord: VerifiedBatchCommitFn,
  opts?: VerifiedBatchRunOptions,
): Promise<void> {
  if (calls.length === 0) return;
  const typedCalls = calls as readonly VerifiedPassCall<Record<string, unknown>>[];
  const headModel = typedCalls[0]?.modelSpec ?? "";
  const results = headModel.startsWith("gemini/")
    ? await resolveGeminiVerifiedResults(typedCalls, maxUsd, state, opts)
    : headModel.startsWith("moonshot/")
      ? await resolveMoonshotVerifiedResults(typedCalls, maxUsd, state, opts)
      : await resolveAnthropicVerifiedResults(typedCalls, maxUsd, state, opts);
  if (!results) return;
  const bySlug = new Map(calls.map((c) => [c.slug, c]));
  for (const res of results) {
    const call = bySlug.get(res.customId);
    if (call) await commitVerifiedBatchResult(call, res, state, onRecord);
  }
}

export const DEFAULT_ANTHROPIC_BATCH_MODEL = "anthropic/claude-sonnet-5-5";

export interface BatchUsageTotals {
  freshIn: number;
  cacheWrite: number;
  cacheRead: number;
  out: number;
  usd: number;
}

export function createBatchUsageTotals(): BatchUsageTotals {
  return { freshIn: 0, cacheWrite: 0, cacheRead: 0, out: 0, usd: 0 };
}

function accumulateSingleItemUsage(
  stage: BatchUsageTotals,
  res: BatchResultItem,
  modelSpec: string,
): void {
  if ("parsedUsage" in res && res.parsedUsage) {
    const u = res.parsedUsage;
    const rates = resolveAnthropicBatchRates(modelSpec);
    stage.freshIn += u.freshInputTokens;
    stage.cacheWrite += u.cacheCreationTokens;
    stage.cacheRead += u.cachedTokens;
    stage.out += u.completionTokens;
    stage.usd +=
      (u.freshInputTokens * rates.freshIn +
        u.cachedTokens * rates.cachedRead +
        u.cacheCreationTokens * rates.cacheWrite +
        u.completionTokens * rates.out) /
      1_000_000;
    return;
  }
  if (res.usage) {
    const rates = modelSpec.startsWith("moonshot/")
      ? resolveMoonshotBatchRates(modelSpec)
      : resolveGeminiBatchRates(modelSpec);
    const freshIn = Math.max(0, res.usage.promptTokens - res.usage.cachedTokens);
    stage.freshIn += freshIn;
    stage.cacheRead += res.usage.cachedTokens;
    stage.out += res.usage.completionTokens;
    stage.usd +=
      (freshIn * rates.freshIn +
        res.usage.cachedTokens * rates.cachedRead +
        res.usage.completionTokens * rates.out) /
      1_000_000;
  }
}

function addBatchResultUsage(
  totals: BatchUsageTotals,
  results: readonly BatchResultItem[],
  modelSpec: string,
): BatchUsageTotals {
  const stage = createBatchUsageTotals();
  for (const res of results) {
    accumulateSingleItemUsage(stage, res, modelSpec);
  }
  totals.freshIn += stage.freshIn;
  totals.cacheWrite += stage.cacheWrite;
  totals.cacheRead += stage.cacheRead;
  totals.out += stage.out;
  totals.usd += stage.usd;
  return stage;
}

/**
 * Validate `--batch` model route (`anthropic/*` or `gemini/*`) and positive `maxUsd` cap.
 * @internal exported for Track B callers and tests
 */
export function resolveBatchModelSpec(
  rawModel?: string,
  maxUsd = 2.0,
): { modelSpec: string; maxUsd: number } {
  const chosen = rawModel ?? DEFAULT_ANTHROPIC_BATCH_MODEL;
  const parsed = parseProviderModel(chosen);
  if (parsed.route !== "anthropic" && parsed.route !== "gemini" && parsed.route !== "moonshot") {
    throw new Error(
      `--batch requires an anthropic/* model, gemini/* model, or moonshot/* model (got "${chosen}")`,
    );
  }
  if (!Number.isFinite(maxUsd) || maxUsd <= 0) {
    throw new Error(`Batch requires positive maxUsd (got ${maxUsd})`);
  }
  return { modelSpec: `${parsed.route}/${parsed.model}`, maxUsd };
}

/** Validate `--batch` / `--batch-anthropic` model route and positive `maxUsd` cap. */
export function resolveAnthropicBatchModelSpec(
  rawModel?: string,
  maxUsd = 2.0,
): { modelSpec: string; maxUsd: number } {
  return resolveBatchModelSpec(rawModel, maxUsd);
}

interface StageExecutionResult {
  batchId: string;
  results: BatchResultItem[];
  stageUsd: number;
  submittedOnly?: boolean;
}

function logStageUsage(
  stageLabel: string,
  batchId: string,
  stage: BatchUsageTotals,
  totals: BatchUsageTotals,
): void {
  console.log(
    `[${stageLabel}] batchId=${batchId} · freshIn=${stage.freshIn} cacheWrite=${stage.cacheWrite} cacheRead=${stage.cacheRead} out=${stage.out} · stageUsd=$${stage.usd.toFixed(4)} · cumUsd=$${totals.usd.toFixed(4)}`,
  );
}

async function executeGeminiBatchStage(
  stageLabel: string,
  requests: readonly AnthropicBatchRequestItem[],
  maxUsd: number,
  modelSpec: string,
  totals: BatchUsageTotals,
  resumeBatchId?: string,
  submitOnly?: boolean,
): Promise<StageExecutionResult> {
  const geminiRequests: GeminiBatchRequestItem[] = requests.map((r) => ({ ...r }));
  if (submitOnly) {
    const submitted = await submitGeminiBatch(geminiRequests);
    console.log(
      `Submitted Gemini batch [${stageLabel}]: ${submitted.name} (${requests.length} requests)`,
    );
    return { batchId: submitted.name, results: [], stageUsd: 0, submittedOnly: true };
  }
  const onPoll = (s: { name: string; state?: string; metadata?: { state?: string } }) =>
    console.log(
      `  [${stageLabel}] batch=${s.name} state=${s.metadata?.state ?? s.state ?? "unknown"}`,
    );
  if (resumeBatchId) {
    const ended = await pollGeminiBatch(resumeBatchId, { onPoll });
    const results = await fetchGeminiBatchResults(ended, {
      fallbackIds: requests.map((r) => r.customId),
    });
    const stage = addBatchResultUsage(totals, results, modelSpec);
    logStageUsage(stageLabel, ended.name, stage, totals);
    return { batchId: ended.name, results, stageUsd: stage.usd };
  }
  const outcome = await runGeminiBatchJson(geminiRequests, { maxUsd, onPoll });
  const stage = addBatchResultUsage(totals, outcome.results, modelSpec);
  logStageUsage(stageLabel, outcome.batchId, stage, totals);
  return { batchId: outcome.batchId, results: outcome.results, stageUsd: stage.usd };
}

async function executeMoonshotBatchStage(
  stageLabel: string,
  requests: readonly AnthropicBatchRequestItem[],
  maxUsd: number,
  modelSpec: string,
  totals: BatchUsageTotals,
  resumeBatchId?: string,
  submitOnly?: boolean,
): Promise<StageExecutionResult> {
  const moonshotRequests: MoonshotBatchRequestItem[] = requests.map((r) => ({ ...r }));
  if (submitOnly) {
    const submitted = await submitMoonshotBatch(moonshotRequests);
    console.log(
      `Submitted Moonshot batch [${stageLabel}]: ${submitted.id} (${requests.length} requests)`,
    );
    return { batchId: submitted.id, results: [], stageUsd: 0, submittedOnly: true };
  }
  const onPoll = (s: {
    id: string;
    status: string;
    request_counts?: { total?: number; completed?: number; failed?: number } | undefined;
  }) =>
    console.log(
      `  [${stageLabel}] batch=${s.id} status=${s.status} counts=${JSON.stringify(s.request_counts ?? {})}`,
    );
  if (resumeBatchId) {
    const ended = await pollMoonshotBatch(resumeBatchId, { onPoll });
    const results = await fetchMoonshotBatchResults(ended);
    const stage = addBatchResultUsage(totals, results, modelSpec);
    logStageUsage(stageLabel, ended.id, stage, totals);
    return { batchId: ended.id, results, stageUsd: stage.usd };
  }
  const outcome = await runMoonshotBatchJson(moonshotRequests, { maxUsd, onPoll });
  const stage = addBatchResultUsage(totals, outcome.results, modelSpec);
  logStageUsage(stageLabel, outcome.batchId, stage, totals);
  return { batchId: outcome.batchId, results: outcome.results, stageUsd: stage.usd };
}

/** Execute, resume, or submit an Anthropic, Gemini, or Moonshot Batch stage and log token/USD telemetry. */
export async function executeAnthropicBatchStage(
  stageLabel: string,
  requests: readonly AnthropicBatchRequestItem[],
  maxUsd: number,
  modelSpec: string,
  totals: BatchUsageTotals,
  resumeBatchId?: string,
  submitOnly?: boolean,
): Promise<StageExecutionResult> {
  if (modelSpec.startsWith("gemini/")) {
    return executeGeminiBatchStage(
      stageLabel,
      requests,
      maxUsd,
      modelSpec,
      totals,
      resumeBatchId,
      submitOnly,
    );
  }
  if (modelSpec.startsWith("moonshot/")) {
    return executeMoonshotBatchStage(
      stageLabel,
      requests,
      maxUsd,
      modelSpec,
      totals,
      resumeBatchId,
      submitOnly,
    );
  }
  if (submitOnly) {
    const submitted = await submitAnthropicBatch(requests);
    console.log(
      `Submitted Anthropic batch [${stageLabel}]: ${submitted.id} (${requests.length} requests)`,
    );
    return { batchId: submitted.id, results: [], stageUsd: 0, submittedOnly: true };
  }
  if (resumeBatchId) {
    const ended = await pollAnthropicBatch(resumeBatchId, {
      onPoll: (s) =>
        console.log(
          `  [${stageLabel}] batch=${s.id} status=${s.processing_status} counts=${JSON.stringify(s.request_counts ?? {})}`,
        ),
    });
    if (!ended.results_url) {
      throw new Error(`Anthropic batch ${ended.id} ended without results_url`);
    }
    const results = await fetchAnthropicBatchResults(ended.results_url);
    const stage = addBatchResultUsage(totals, results, modelSpec);
    logStageUsage(stageLabel, ended.id, stage, totals);
    return { batchId: ended.id, results, stageUsd: stage.usd };
  }

  const outcome = await runAnthropicBatchJson(requests, {
    maxUsd,
    onPoll: (s) =>
      console.log(
        `  [${stageLabel}] batch=${s.id} status=${s.processing_status} counts=${JSON.stringify(s.request_counts ?? {})}`,
      ),
  });
  const stage = addBatchResultUsage(totals, outcome.results, modelSpec);
  logStageUsage(stageLabel, outcome.batchId, stage, totals);
  return { batchId: outcome.batchId, results: outcome.results, stageUsd: stage.usd };
}

export interface BatchPromptRequestInput {
  slug: string;
  userPrompt: string;
  cachedContextBlock?: string | undefined;
}

/** Build Anthropic/Gemini Batch items sharing a system prompt and optional schema/context block. */
export function buildAnthropicBatchRequests(
  items: readonly BatchPromptRequestInput[],
  opts: {
    modelSpec: string;
    systemPrompt: string;
    maxTokens: number;
    temperature: number;
    outputSchema?: Record<string, unknown> | undefined;
  },
): AnthropicBatchRequestItem[] {
  return items.map((item) => ({
    customId: item.slug,
    model: opts.modelSpec,
    systemPrompt: opts.systemPrompt,
    cachedContextBlock: item.cachedContextBlock,
    userPrompt: item.userPrompt,
    outputSchema: opts.outputSchema,
    maxTokens: opts.maxTokens,
    temperature: opts.temperature,
  }));
}

export interface TwoStageAnthropicBatchResult {
  synthesized: number;
  skipped: number;
  failed: string[];
  totals: BatchUsageTotals;
  batchIds: string[];
}

async function collectTwoStageVerdicts<TItem>(opts: {
  items: readonly TItem[];
  results: readonly BatchResultItem[];
  modelSpec: string;
  missingLabel: string;
  defaultError: string;
  getSlug: (item: TItem) => string;
  validateAndCommit: (
    item: TItem,
    rawParsed: unknown,
    modelSpec: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}): Promise<{
  synthesized: number;
  failures: Array<{ item: TItem; previousData: unknown; error: string }>;
}> {
  const resultBySlug = new Map(opts.results.map((res) => [res.customId, res]));
  let synthesized = 0;
  const failures: Array<{ item: TItem; previousData: unknown; error: string }> = [];
  for (const item of opts.items) {
    const res = resultBySlug.get(opts.getSlug(item));
    if (!res) {
      failures.push({ item, previousData: null, error: opts.missingLabel });
      continue;
    }
    if (!res.ok) {
      failures.push({
        item,
        previousData: res.data ?? null,
        error: res.error ?? opts.defaultError,
      });
      continue;
    }
    const verdict = await opts.validateAndCommit(item, res.data, opts.modelSpec);
    if (verdict.ok) {
      synthesized += 1;
    } else {
      failures.push({ item, previousData: res.data ?? null, error: verdict.error });
    }
  }
  return { synthesized, failures };
}

interface TwoStageBatchCallbacks<TItem> {
  label: string;
  modelSpec: string;
  maxUsd: number;
  systemPrompt: string;
  cachedContextBlock?: string | undefined;
  outputSchema?: Record<string, unknown> | undefined;
  maxTokens: number;
  getSlug: (item: TItem) => string;
  buildRepairPrompt: (item: TItem, previousData: unknown, error: string) => string;
  validateAndCommit: (
    item: TItem,
    rawParsed: unknown,
    modelSpec: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}

async function runTwoStageRepairPass<TItem>(
  opts: TwoStageBatchCallbacks<TItem> & {
    failures: ReadonlyArray<{ item: TItem; previousData: unknown; error: string }>;
    repairTemperature: number;
    totals: BatchUsageTotals;
    batchIds: string[];
  },
): Promise<{ synthesized: number; unresolvedFailed: string[] }> {
  if (opts.failures.length === 0) return { synthesized: 0, unresolvedFailed: [] };
  const remaining = opts.maxUsd - opts.totals.usd;
  const repairRequests = buildAnthropicBatchRequests(
    opts.failures.map((f) => ({
      slug: opts.getSlug(f.item),
      userPrompt: opts.buildRepairPrompt(f.item, f.previousData, f.error),
      cachedContextBlock: opts.cachedContextBlock,
    })),
    {
      modelSpec: opts.modelSpec,
      systemPrompt: opts.systemPrompt,
      maxTokens: opts.maxTokens,
      temperature: opts.repairTemperature,
      outputSchema: opts.outputSchema,
    },
  );
  const preflight = opts.modelSpec.startsWith("gemini/")
    ? estimateGeminiBatchWorstCaseUsd(repairRequests)
    : opts.modelSpec.startsWith("moonshot/")
      ? estimateMoonshotBatchWorstCaseUsd(repairRequests)
      : estimateBatchWorstCaseUsd(repairRequests);
  if (remaining <= 0.005 || preflight > remaining) {
    console.warn(
      `[${opts.label}:repair] skipping ${opts.failures.length} items (remainingUsd=$${remaining.toFixed(4)}, preflight=$${preflight.toFixed(4)})`,
    );
    return {
      synthesized: 0,
      unresolvedFailed: opts.failures.map((f) => `${opts.getSlug(f.item)}: ${f.error}`),
    };
  }
  console.log(
    `[${opts.label}:repair] submitting ${repairRequests.length} items, remainingUsd=$${remaining.toFixed(4)}, preflight<=$${preflight.toFixed(4)}`,
  );
  const rep = await executeAnthropicBatchStage(
    `${opts.label}:repair`,
    repairRequests,
    remaining,
    opts.modelSpec,
    opts.totals,
  );
  if (rep.batchId) opts.batchIds.push(`repair:${rep.batchId}`);
  const repVerdicts = await collectTwoStageVerdicts({
    items: opts.failures.map((f) => f.item),
    results: rep.results,
    modelSpec: opts.modelSpec,
    missingLabel: "missing repair batch result",
    defaultError: "repair batch error",
    getSlug: opts.getSlug,
    validateAndCommit: opts.validateAndCommit,
  });
  return {
    synthesized: repVerdicts.synthesized,
    unresolvedFailed: repVerdicts.failures.map((f) => `${opts.getSlug(f.item)}: ${f.error}`),
  };
}

/**
 * Run Pass 1 + 1 targeted Repair Batch for verified polity/almanac/insight synthesis passes (Anthropic or Gemini).
 * @internal exported for Track B callers and tests
 */
export async function runTwoStageBatch<TItem>(
  opts: TwoStageBatchCallbacks<TItem> & {
    items: readonly TItem[];
    skipped: number;
    temperature: number;
    repairTemperature: number;
    batchId?: string | undefined;
    submitOnly?: boolean | undefined;
    getUserPrompt: (item: TItem) => string;
  },
): Promise<TwoStageAnthropicBatchResult> {
  const totals = createBatchUsageTotals();
  const batchIds: string[] = [];
  const pass1Requests = buildAnthropicBatchRequests(
    opts.items.map((item) => ({
      slug: opts.getSlug(item),
      userPrompt: opts.getUserPrompt(item),
      cachedContextBlock: opts.cachedContextBlock,
    })),
    {
      modelSpec: opts.modelSpec,
      systemPrompt: opts.systemPrompt,
      maxTokens: opts.maxTokens,
      temperature: opts.temperature,
      outputSchema: opts.outputSchema,
    },
  );
  const p1 = await executeAnthropicBatchStage(
    `${opts.label}:pass1`,
    pass1Requests,
    opts.maxUsd,
    opts.modelSpec,
    totals,
    opts.batchId,
    opts.submitOnly,
  );
  if (p1.batchId) batchIds.push(`pass1:${p1.batchId}`);
  if (p1.submittedOnly) {
    return { synthesized: 0, skipped: opts.skipped, failed: [], totals, batchIds };
  }

  const p1Verdicts = await collectTwoStageVerdicts({
    items: opts.items,
    results: p1.results,
    modelSpec: opts.modelSpec,
    missingLabel: "missing batch result",
    defaultError: "batch error",
    getSlug: opts.getSlug,
    validateAndCommit: opts.validateAndCommit,
  });
  const repair = await runTwoStageRepairPass({
    label: opts.label,
    failures: p1Verdicts.failures,
    modelSpec: opts.modelSpec,
    maxUsd: opts.maxUsd,
    systemPrompt: opts.systemPrompt,
    cachedContextBlock: opts.cachedContextBlock,
    outputSchema: opts.outputSchema,
    maxTokens: opts.maxTokens,
    repairTemperature: opts.repairTemperature,
    totals,
    batchIds,
    getSlug: opts.getSlug,
    buildRepairPrompt: opts.buildRepairPrompt,
    validateAndCommit: opts.validateAndCommit,
  });
  const synthesized = p1Verdicts.synthesized + repair.synthesized;
  const unresolvedFailed = repair.unresolvedFailed;
  const providerLabel = opts.modelSpec.startsWith("gemini/")
    ? "Gemini"
    : opts.modelSpec.startsWith("moonshot/")
      ? "Moonshot"
      : "Anthropic";

  console.log(
    `${providerLabel} Batch complete [${opts.label}] -> ${opts.modelSpec}: batchIds=${batchIds.join(", ") || "none"}, synthesized=${synthesized}/${opts.items.length}, skipped=${opts.skipped}, failed=${unresolvedFailed.length}, tokens(freshIn=${totals.freshIn}, cacheWrite=${totals.cacheWrite}, cacheRead=${totals.cacheRead}, out=${totals.out}), exactUsd=$${totals.usd.toFixed(6)}`,
  );
  return { synthesized, skipped: opts.skipped, failed: unresolvedFailed, totals, batchIds };
}

/** Run Pass 1 + 1 targeted Repair Batch for verified polity/almanac/insight synthesis passes. */
export async function runTwoStageAnthropicBatch<TItem>(
  opts: Parameters<typeof runTwoStageBatch<TItem>>[0],
): Promise<TwoStageAnthropicBatchResult> {
  return runTwoStageBatch(opts);
}
