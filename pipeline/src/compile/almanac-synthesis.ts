import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type EvidenceTier,
  formatYear,
  formatYearSpan,
  POLITY_CULTURAL_DOMAINS,
  type PolityAlmanac,
  PolityAlmanacSchema,
  type Qid,
  verifyEnrichmentPassRecord,
  type WikiLink,
  type Year,
} from "@palimpsest/schema";
import { z } from "zod";
import {
  type AnthropicBatchRequestItem,
  estimateBatchWorstCaseUsd,
  NIM_MODEL_TUNING,
  trimCleanSentences,
  type WikidataSummary,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { auditCandidateGrounding } from "./grounding-gate.ts";
import {
  type BatchPassOptions,
  buildAnthropicBatchRequests,
  checkProseStringsHygiene,
  collectArticleSectionSlices,
  completeOverlayJson,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  isBannedModel,
  logCallCost,
  recordUsage,
  resolveAnthropicBatchModelSpec,
  runBoundedConcurrency,
  runTwoStageAnthropicBatch,
  type TelemetryState,
} from "./llm-batch.ts";
import {
  assignDossierHostPolities,
  buildPolityEvidenceContext,
  type PolityEvidenceInput,
  type SlottedPolitySeed,
} from "./polity-briefs.ts";
import {
  checkPolityBriefByteBudget,
  collectPolityAttestedYears,
  formatPolityHeader,
  formatPolityLinksSummary,
  loadPolityEnvForSynthesis,
  measurePolityEvidenceTier,
  normalizeSignedYearForLabel,
  type SynthesisWorkItem,
} from "./polity-synthesis.ts";
import { extractArticleVerifiedLinks } from "./rabbit-holes.ts";

export const ALMANAC_PASS_ID = "polity.almanac";
export const ALMANAC_PROMPT_VERSION = "almanac-v1.2";
/** @internal exported for tests */
export const ALMANAC_MAX_TOKENS = 12_000;
/** @internal exported for tests */
export const ALMANAC_BATCH_MAX_TOKENS = 8_192;
const DEFAULT_ALMANAC_MODELS = ["meta/muse-ember-1.1", "subq/subq-savant-1.4"] as const;

const AlmanacEnvelopeSchema = PolityAlmanacSchema.extend({
  citations: z.array(z.string().min(1)).min(1),
});

const ALMANAC_SYSTEM_PROMPT = `You write rich, deeply researched, plain-spoken Realm Almanacs for historical kingdoms and empires in Palimpsest.

NORTH STAR — WHY THIS EXISTS:
When a curious reader opens a place on the map, this Almanac is the VERY FIRST thing they read. Before zooming into a single moment, they need to grasp the whole kingdom: its sweeping historical arc, who ruled it (and what made those rulers brilliant, ruthless, or eccentric), what wars and uprisings tore or forged it, what it actually built and discovered, what it extracted or broke, and what thinkers, poets, scientists, priests, builders, and ordinary families lived through inside it—with verified rabbit-hole links on every section so readers can dive deeper wherever curiosity strikes.

7-POINT RUBRIC:
1. Concrete mechanisms over adjectives: name real offices, tax rules, coins, canals, treatises, weapons, treaties, guilds, and excavations.
2. When in doubt, go DEEPER on grounded evidence: culturalCuts essays should be rich, substantive mini-essays (260–820 chars)—never skimpy one-liners—explicitly pursuing philosophy and science cuts (astronomical tables, medical/mathematical treatises, jurists, schools of thought), customs & everyday life (marriage/inheritance rules, guild crafts, food/textiles, domestic labor), trade corridors, and non-elite voices (peasants, artisans, enslaved workers, women, sailors), while omitting any domain lacking real facts rather than padding so total brief size stays compact.
3. Human scale & unsanitized honesty: give rulers what they built, what they broke, and one vivid human/eccentric detail (humanDetail). Pair achievements with honest costs (slavery, serfdom, purges, fiscal collapse).
4. Plain, inviting prose: write smooth English a curious non-specialist enjoys reading aloud; briefly explain any technical term in plain words.
5. Per-section verified rabbit holes: attach 1–3 relevant { "label": "...", "url": "..." } items to each ruler, war/shock, achievement, disachievement, cultural cut, and strange truth—choosing ONLY exact URLs from "Verified Rabbit-Hole Links" in the user packet. NEVER invent or guess URLs.
6. Zero cross-section repetition: each section teaches genuinely new grounded details.
7. Strict factual grounding (ZERO FABRICATION): cite ONLY rulers, regnal spans, wars, treaties, institutions, and scholars explicitly attested in Wikipedia infobox facts, lead/body sections, Structured facts, or Named figures/rulers for THIS polity. NEVER invent ruler regnal years ("reignStart"/"reignEnd") or fabricate rulers when the article is conceptual (e.g., "Polis") or lacks named monarchs—omit unattested "reignStart"/"reignEnd" fields or emit fewer/empty "rulerProfiles" rather than guessing. Treat "Neighboring dossiers" strictly as different-polity/era context—NEVER attribute their events, wars, inventions, or scholars to this polity.
8. Zero AI slop or leaks: never write "testament", "tapestry", "vibrant", "complex web", "rich history", "crucial role", "played a key role", "pivotal", "indelible mark", "beacon", "double-edged sword", "dark underbelly", "in conclusion", "shaping the", "it is worth noting", "not merely X; it was Y", "Atlas of When", "the atlas", "this atlas", "encyclopedic excerpt", year 0 ("0 BCE", "0 CE", "year 0"), comparative apologia ("more brutal than"), parenthetical citations ("Smith (2012)", "et al."), or meta-prompt words ("evidence packet", "the packet", "source notes", "according to Wikipedia"). Where sources disagree or doubt remains, present competing interpretations plainly as they stand. End every string on complete words and punctuation (never trail off with "c." or "ca.").

OUTPUT JSON SHAPE:
{
  "historyExpansion": [
    "OPTIONAL 1-2 extra narrative paragraphs (180-800 chars each) extending the realm's overview with concrete turning points, everyday social texture, or overlooked regional depth—omit if already covered or evidence is sparse"
  ],
  "rulerProfiles": [
    {
      "name": "Ruler or defining court figure (empress, regent, vizier, reformer)",
      "role": "Concise title/role (e.g. Third Mughal Emperor, Queen Regent)",
      "reignStart": 1556,
      "reignEnd": 1605,
      "reignLabel": "r. 1556–1605 CE",
      "dynastyBranch": "Optional house/era label",
      "portrait": "Substantive portrait (120-480 chars): what they conquered, built, reformed, or broke, and how their rule reshaped state or daily life.",
      "humanDetail": "OPTIONAL (50-300 chars): one eccentric, ironic, or unforgettable verified detail.",
      "rabbitHoles": [{ "label": "Topic", "url": "exact-url-from-Verified-Rabbit-Hole-Links" }],
      "citations": ["exact-id-from-allowed-list"]
    }
  ],
  "warsAndShocks": [
    {
      "year": 1526,
      "endYear": 1527,
      "dateLabel": "1526 CE",
      "kind": "war | civil-war | rebellion | siege | treaty | shock",
      "title": "Short event title (8-100 chars)",
      "opponents": "Optional belligerents or crisis force",
      "summary": "Concrete narrative (110-480 chars): causes, tactics/terrain/logistics, and what happened on the ground.",
      "outcome": "Decisive consequence (30-220 chars).",
      "rabbitHoles": [{ "label": "Battle or Rival", "url": "exact-url-from-Verified-Rabbit-Hole-Links" }],
      "citations": ["exact-id-from-allowed-list"]
    }
  ],
  "achievements": [
    {
      "title": "Concrete achievement (8-100 chars)",
      "detail": "Substantive explanation (110-440 chars) of engineering, law, science, coinage, agriculture, or institutions.",
      "rabbitHoles": [{ "label": "Link", "url": "exact-url-from-Verified-Rabbit-Hole-Links" }],
      "citations": ["exact-id-from-allowed-list"]
    }
  ],
  "disachievements": [
    {
      "title": "Concrete cost, failure, or dark ledger item (8-100 chars)",
      "detail": "Unsanitized explanation (110-440 chars) of extraction, slavery, caste/serfdom, massacres, religious coercion, succession purges, or collapse.",
      "rabbitHoles": [{ "label": "Link", "url": "exact-url-from-Verified-Rabbit-Hole-Links" }],
      "citations": ["exact-id-from-allowed-list"]
    }
  ],
  "culturalCuts": [
    {
      "domain": "science | religion | philosophy | literature | art | daily-life | trade",
      "title": "Compelling domain title (10-100 chars)",
      "essay": "Deep, vivid mini-essay (260-820 chars, hard limits 220-1050) grounded in concrete works, philosophers, scientists, artisans, customs, rituals, markets, or households—NEVER skimpy.",
      "signatureDetail": "OPTIONAL (50-300 chars): one arresting artifact, manuscript, measurement, or eyewitness detail.",
      "rabbitHoles": [{ "label": "Work, Thinker, or Tradition", "url": "exact-url-from-Verified-Rabbit-Hole-Links" }],
      "citations": ["exact-id-from-allowed-list"]
    }
  ],
  "strangeTruths": [
    {
      "title": "Surprising or underappreciated truth (8-100 chars)",
      "detail": "Vivid, documented ground-level reality or historical irony (110-440 chars).",
      "rabbitHoles": [{ "label": "Link", "url": "exact-url-from-Verified-Rabbit-Hole-Links" }],
      "citations": ["exact-id-from-allowed-list"]
    }
  ],
  "citations": ["exact-id-from-allowed-list"]
}

CALIBRATION:
- "rulerProfiles": 0 to 10 attested rulers or defining leaders explicitly named in this polity's evidence (emit fewer—or [] for conceptual/collective polities lacking named rulers—rather than guessing). Include "reignStart"/"reignEnd" (non-zero integers between -4000 and 2025) ONLY when exact regnal years are stated in the evidence; OMIT them if uncertain while keeping "reignLabel" clear with BCE/CE. For BCE dates, "reignStart", "reignEnd", "year", and "endYear" MUST be NEGATIVE integers (e.g., -322 for "r. 322–298 BCE"); never emit positive integers for BCE dates.
- "warsAndShocks": up to 8 attested wars, rebellions, sieges, treaties, or shocks explicitly documented for THIS polity with non-zero integer "year" (negative for BCE, positive for CE; fewer if sparse; never invent or import from Neighboring dossiers).
- "achievements": up to 4; "disachievements": up to 4; "culturalCuts": up to 6 UNIQUE domains from [${POLITY_CULTURAL_DOMAINS.join(", ")}] (prioritize grounded philosophy, science, customs/daily-life, and trade where attested; omit any domain lacking grounded facts); "strangeTruths": up to 3.
- Return strictly ONE raw JSON object—no markdown fences or commentary.`;

export interface AlmanacWorkItem {
  item: SynthesisWorkItem;
  rootDir: string;
  evidenceTier: EvidenceTier;
  isDossierHost: boolean;
  verifiedUrls: ReadonlySet<string>;
  attestedYears: ReadonlySet<number>;
  userPrompt: string;
}

function buildAlmanacUserPrompt(
  ctx: PolityEvidenceInput,
  tier: "medium" | "rich",
  verifiedLinks: readonly WikiLink[],
): string {
  const header = [
    `REALM ALMANAC TARGET (evidenceTier=${tier.toUpperCase()} — go deep where evidence exists; omit unattested details):`,
    ...formatPolityHeader(ctx),
  ];
  const factsLines = ctx.facts.map((f) => `- ${f.label}: ${f.value}`);
  const linkLines = formatPolityLinksSummary(ctx);
  const slices = collectArticleSectionSlices(ctx.wp, 16_000);
  const wikiLines = ctx.wp
    ? [
        `Wikipedia article: ${ctx.wpTitle ?? ctx.wp.title}`,
        ...(ctx.wp.leadSummary ? [`Wikipedia summary: ${ctx.wp.leadSummary}`] : []),
        ...(ctx.wp.infoboxFacts?.length
          ? ["Wikipedia infobox facts:", ...ctx.wp.infoboxFacts.map((f) => `- ${f}`)]
          : []),
        ...ctx.wp.leadParagraphs.slice(0, 4).map((p, i) => `Lead ${i + 1}: ${p.text}`),
        ...slices.map((s) => `Section "${s.heading}": ${s.body}`),
      ]
    : ["Wikipedia excerpt: unavailable."];

  const rabbitLines =
    verifiedLinks.length > 0
      ? [
          "Verified Rabbit-Hole Links (use ONLY exact URLs from this list in rabbitHoles; omit rabbitHoles if none fit):",
          ...verifiedLinks.map((l) => `- ${l.label} => ${l.url}`),
        ]
      : ["Verified Rabbit-Hole Links: none (omit rabbitHoles arrays)."];

  return [
    ...header,
    "",
    "Structured facts:",
    ...factsLines,
    ...(linkLines.length ? ["", ...linkLines] : []),
    "",
    ...rabbitLines,
    "",
    ...wikiLines,
  ].join("\n");
}

function cleanRabbitHoles(
  raw: unknown,
  verifiedUrls: ReadonlySet<string>,
): Array<{ label: string; url: string }> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const seen = new Set<string>();
  const out: Array<{ label: string; url: string }> = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const rec = entry as Record<string, unknown>;
    const label = typeof rec.label === "string" ? rec.label.trim().slice(0, 80) : "";
    const url = typeof rec.url === "string" ? rec.url.trim() : "";
    if (label.length < 2 || !verifiedUrls.has(url) || seen.has(url)) continue;
    seen.add(url);
    out.push({ label, url });
    if (out.length >= 3) break;
  }
  return out.length > 0 ? out : undefined;
}

const VALID_WAR_KINDS = new Set(["war", "civil-war", "rebellion", "siege", "treaty", "shock"]);
const WAR_KIND_ALIASES: Readonly<Record<string, string>> = {
  battle: "war",
  conflict: "war",
  campaign: "war",
  invasion: "war",
  expedition: "war",
  conquest: "war",
  skirmish: "war",
  clash: "war",
  warfare: "war",
  uprising: "rebellion",
  revolt: "rebellion",
  insurrection: "rebellion",
  mutiny: "rebellion",
  coup: "rebellion",
  revolution: "rebellion",
  "civil war": "civil-war",
  civil_war: "civil-war",
  "dynastic war": "civil-war",
  "succession war": "civil-war",
  peace: "treaty",
  pact: "treaty",
  accord: "treaty",
  armistice: "treaty",
  truce: "treaty",
  alliance: "treaty",
  famine: "shock",
  plague: "shock",
  crisis: "shock",
  collapse: "shock",
  epidemic: "shock",
  earthquake: "shock",
  drought: "shock",
  partition: "shock",
  annexation: "shock",
  sack: "shock",
  massacre: "shock",
  disaster: "shock",
  blockade: "siege",
};

const VALID_CULTURAL_DOMAINS = new Set<string>(POLITY_CULTURAL_DOMAINS);
const CULTURAL_DOMAIN_ALIASES: Readonly<Record<string, string>> = {
  architecture: "art",
  music: "art",
  painting: "art",
  sculpture: "art",
  "visual-arts": "art",
  crafts: "art",
  craft: "art",
  economy: "trade",
  economics: "trade",
  commerce: "trade",
  agriculture: "trade",
  maritime: "trade",
  currency: "trade",
  finance: "trade",
  taxation: "trade",
  medicine: "science",
  astronomy: "science",
  mathematics: "science",
  math: "science",
  engineering: "science",
  technology: "science",
  physics: "science",
  chemistry: "science",
  geography: "science",
  cartography: "science",
  poetry: "literature",
  history: "literature",
  historiography: "literature",
  language: "literature",
  writing: "literature",
  linguistics: "literature",
  letters: "literature",
  faith: "religion",
  spirituality: "religion",
  theology: "religion",
  mythology: "religion",
  ritual: "religion",
  thought: "philosophy",
  ethics: "philosophy",
  "political-thought": "philosophy",
  jurisprudence: "philosophy",
  society: "daily-life",
  social: "daily-life",
  customs: "daily-life",
  "everyday-life": "daily-life",
  daily_life: "daily-life",
  "daily life": "daily-life",
  gender: "daily-life",
  food: "daily-life",
  law: "daily-life",
  governance: "daily-life",
};

function clampCleanText(raw: unknown, maxLen: number): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return trimmed.length <= maxLen ? trimmed : trimCleanSentences(trimmed, maxLen);
}

function normalizeWarKind(raw: unknown): unknown {
  if (typeof raw !== "string") return raw;
  const norm = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (VALID_WAR_KINDS.has(norm)) return norm;
  return WAR_KIND_ALIASES[norm] ?? raw;
}

function normalizeCulturalDomain(raw: unknown): unknown {
  if (typeof raw !== "string") return raw;
  const norm = raw.trim().toLowerCase().replace(/\s+/g, "-");
  if (VALID_CULTURAL_DOMAINS.has(norm)) return norm;
  const spaced = raw.trim().toLowerCase().replace(/\s+/g, " ");
  return CULTURAL_DOMAIN_ALIASES[norm] ?? CULTURAL_DOMAIN_ALIASES[spaced] ?? raw;
}

function buildRulerLabelFallback(rs: number | undefined, re: number | undefined): string {
  if (rs !== undefined && re !== undefined && rs <= re) {
    return `r. ${formatYearSpan(rs as Year, re as Year)}`.slice(0, 48);
  }
  if (rs !== undefined) return `r. ${formatYear(rs as Year)}`.slice(0, 48);
  return "dates unattested";
}

function normalizeRulerLabel(raw: unknown, rs: number | undefined, re: number | undefined): string {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (trimmed.length >= 2 && trimmed.length <= 48) return trimmed;
  if (trimmed.length > 48) {
    const noParen = trimmed
      .replace(/\s*\([^)]*\)/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (noParen.length >= 2 && noParen.length <= 48) return noParen;
    if (rs !== undefined) return buildRulerLabelFallback(rs, re);
    return trimmed.slice(0, 48).trim();
  }
  return buildRulerLabelFallback(rs, re);
}

function applyOptionalClampedText(
  copy: Record<string, unknown>,
  key: string,
  maxLen: number,
  minLen: number,
): void {
  const val = clampCleanText(copy[key], maxLen);
  if (val && val.length >= minLen) copy[key] = val;
  else delete copy[key];
}

function cleanRulerItem(raw: unknown, verifiedUrls: ReadonlySet<string>): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const copy = { ...(raw as Record<string, unknown>) };
  const rs = normalizeSignedYearForLabel(copy.reignStart, copy.reignLabel, "start");
  const re = normalizeSignedYearForLabel(copy.reignEnd, copy.reignLabel, "end");
  if (rs === undefined) delete copy.reignStart;
  else copy.reignStart = rs;
  if (re === undefined) delete copy.reignEnd;
  else copy.reignEnd = re;
  copy.reignLabel = normalizeRulerLabel(copy.reignLabel, rs, re);
  const role = clampCleanText(copy.role, 100);
  if (role) copy.role = role;
  const portrait = clampCleanText(copy.portrait, 520);
  if (portrait) copy.portrait = portrait;
  applyOptionalClampedText(copy, "humanDetail", 320, 40);
  applyOptionalClampedText(copy, "dynastyBranch", 60, 2);
  delete copy.entitySlug;
  const rhs = cleanRabbitHoles(copy.rabbitHoles, verifiedUrls);
  if (rhs) copy.rabbitHoles = rhs;
  else delete copy.rabbitHoles;
  return copy;
}

function cleanWarItem(raw: unknown, verifiedUrls: ReadonlySet<string>): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const copy = { ...(raw as Record<string, unknown>) };
  const yr = normalizeSignedYearForLabel(copy.year, copy.dateLabel, "start");
  const ey = normalizeSignedYearForLabel(copy.endYear, copy.dateLabel, "end");
  if (yr !== undefined) copy.year = yr;
  if (ey === undefined) delete copy.endYear;
  else copy.endYear = ey;
  copy.kind = normalizeWarKind(copy.kind);
  const dateLabel = clampCleanText(copy.dateLabel, 48);
  if (dateLabel && dateLabel.length >= 2) copy.dateLabel = dateLabel;
  const opponents = clampCleanText(copy.opponents, 160);
  if (opponents && opponents.length >= 3) copy.opponents = opponents;
  else delete copy.opponents;
  const summary = clampCleanText(copy.summary, 520);
  if (summary) copy.summary = summary;
  const outcome = clampCleanText(copy.outcome, 240);
  if (outcome) copy.outcome = outcome;
  const rhs = cleanRabbitHoles(copy.rabbitHoles, verifiedUrls);
  if (rhs) copy.rabbitHoles = rhs;
  else delete copy.rabbitHoles;
  return copy;
}

function cleanEntryArray(
  raw: unknown,
  verifiedUrls: ReadonlySet<string>,
  maxItems: number,
): unknown {
  if (!Array.isArray(raw)) return raw;
  const cleaned = raw
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return undefined;
      const copy = { ...(item as Record<string, unknown>) };
      const detail = clampCleanText(copy.detail, 480);
      if (detail) copy.detail = detail;
      else delete copy.detail;
      const rhs = cleanRabbitHoles(copy.rabbitHoles, verifiedUrls);
      if (rhs) copy.rabbitHoles = rhs;
      else delete copy.rabbitHoles;
      return copy;
    })
    .filter((item): item is Record<string, unknown> => item !== undefined);
  const valid = cleaned.filter(
    (c) =>
      typeof c.title === "string" &&
      c.title.trim().length >= 6 &&
      typeof c.detail === "string" &&
      c.detail.trim().length >= 80,
  );
  return (valid.length > 0 ? valid : cleaned).slice(0, maxItems);
}

function cleanSingleCulturalCut(
  item: unknown,
  verifiedUrls: ReadonlySet<string>,
): Record<string, unknown> | undefined {
  if (!item || typeof item !== "object" || Array.isArray(item)) return undefined;
  const copy = { ...(item as Record<string, unknown>) };
  copy.domain = normalizeCulturalDomain(copy.domain);
  const essay = clampCleanText(copy.essay, 1050);
  if (essay) copy.essay = essay;
  else delete copy.essay;
  const sig = clampCleanText(copy.signatureDetail, 340);
  if (sig && sig.length >= 40) copy.signatureDetail = sig;
  else delete copy.signatureDetail;
  const rhs = cleanRabbitHoles(copy.rabbitHoles, verifiedUrls);
  if (rhs) copy.rabbitHoles = rhs;
  else delete copy.rabbitHoles;
  return copy;
}

function cleanCulturalCuts(raw: unknown, verifiedUrls: ReadonlySet<string>): unknown {
  if (!Array.isArray(raw)) return raw;
  const cleaned = raw
    .map((item) => cleanSingleCulturalCut(item, verifiedUrls))
    .filter((item): item is Record<string, unknown> => item !== undefined);
  const withEssay = cleaned.filter(
    (c) => typeof c.essay === "string" && c.essay.trim().length >= 220,
  );
  const pool = withEssay.length > 0 ? withEssay : cleaned;
  const seen = new Set<string>();
  const deduped: Record<string, unknown>[] = [];
  for (const cut of pool) {
    const dom = typeof cut.domain === "string" ? cut.domain : "";
    if (dom && VALID_CULTURAL_DOMAINS.has(dom)) {
      if (seen.has(dom)) continue;
      seen.add(dom);
    }
    deduped.push(cut);
    if (deduped.length >= 6) break;
  }
  return deduped;
}

function cleanHistoryExpansion(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned = raw
    .map((p) => clampCleanText(p, 850))
    .filter((p): p is string => typeof p === "string" && p.length >= 140)
    .slice(0, 2);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeOptionalFields(
  obj: Record<string, unknown>,
  verifiedUrls: ReadonlySet<string>,
): Record<string, unknown> {
  const out = { ...obj };
  if (Array.isArray(out.rulerProfiles)) {
    out.rulerProfiles = out.rulerProfiles.slice(0, 10).map((r) => cleanRulerItem(r, verifiedUrls));
  }
  if (Array.isArray(out.warsAndShocks)) {
    out.warsAndShocks = out.warsAndShocks.slice(0, 8).map((w) => cleanWarItem(w, verifiedUrls));
  }
  out.achievements = cleanEntryArray(out.achievements, verifiedUrls, 4);
  out.disachievements = cleanEntryArray(out.disachievements, verifiedUrls, 4);
  out.strangeTruths = cleanEntryArray(out.strangeTruths, verifiedUrls, 3);
  out.culturalCuts = cleanCulturalCuts(out.culturalCuts, verifiedUrls);
  const hist = cleanHistoryExpansion(out.historyExpansion);
  if (hist) out.historyExpansion = hist;
  else delete out.historyExpansion;
  return out;
}

function pushAlmanacGroupCheck(
  items: readonly { citations: readonly string[] }[],
  label: string,
  allowedSourceIds: ReadonlySet<string>,
  errors: string[],
  extractText: (item: never) => string[],
  leaves: string[],
): void {
  for (const [i, item] of items.entries()) {
    for (const id of item.citations) {
      if (!allowedSourceIds.has(id)) {
        errors.push(`${label}[${i}]: invalid citation ID "${id}" not in allowedSourceIds.`);
      }
    }
    leaves.push(...extractText(item as never));
  }
}

function collectAlmanacCitationsAndLeaves(
  almanac: PolityAlmanac,
  allowedSourceIds: ReadonlySet<string>,
  errors: string[],
): string[] {
  const leaves: string[] = [...(almanac.historyExpansion ?? [])];
  pushAlmanacGroupCheck(
    almanac.rulerProfiles,
    "rulerProfiles",
    allowedSourceIds,
    errors,
    (r: PolityAlmanac["rulerProfiles"][number]) => [
      r.name,
      r.role,
      r.portrait,
      ...(r.humanDetail ? [r.humanDetail] : []),
    ],
    leaves,
  );
  pushAlmanacGroupCheck(
    almanac.warsAndShocks,
    "warsAndShocks",
    allowedSourceIds,
    errors,
    (w: PolityAlmanac["warsAndShocks"][number]) => [w.title, w.summary, w.outcome],
    leaves,
  );
  for (const key of ["achievements", "disachievements", "strangeTruths"] as const) {
    pushAlmanacGroupCheck(
      almanac[key],
      key,
      allowedSourceIds,
      errors,
      (e: PolityAlmanac["achievements"][number]) => [e.title, e.detail],
      leaves,
    );
  }
  const seenDomains = new Set<string>();
  for (const c of almanac.culturalCuts) {
    if (seenDomains.has(c.domain)) errors.push(`Duplicate culturalCuts domain "${c.domain}".`);
    seenDomains.add(c.domain);
  }
  pushAlmanacGroupCheck(
    almanac.culturalCuts,
    "culturalCuts",
    allowedSourceIds,
    errors,
    (c: PolityAlmanac["culturalCuts"][number]) => [
      c.title,
      c.essay,
      ...(c.signatureDetail ? [c.signatureDetail] : []),
    ],
    leaves,
  );
  return leaves;
}

/** @internal exported for tests */
export function validateAlmanacDraft(
  rawParsed: unknown,
  work: AlmanacWorkItem,
  modelSpec: string,
  maxBriefBytes = 56 * 1024 - 256,
): { ok: true; record: EnrichmentPassRecord } | { ok: false; error: string } {
  if (!rawParsed || typeof rawParsed !== "object" || Array.isArray(rawParsed)) {
    return { ok: false, error: "Response must be a JSON object." };
  }
  const cleaned = sanitizeOptionalFields(rawParsed as Record<string, unknown>, work.verifiedUrls);
  const parsed = AlmanacEnvelopeSchema.safeParse(cleaned);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  const { citations, ...almanacPayload } = parsed.data;
  const errors: string[] = [];
  const leaves = collectAlmanacCitationsAndLeaves(
    almanacPayload,
    work.item.ctx.allowedSourceIds,
    errors,
  );
  if (errors.length > 0) return { ok: false, error: errors.join("; ") };

  const record = EnrichmentPassRecordSchema.parse({
    schemaVersion: 1,
    targetKind: "polity",
    slug: work.item.ctx.seed.slug,
    passId: ALMANAC_PASS_ID,
    domain: "core",
    promptVersion: ALMANAC_PROMPT_VERSION,
    model: modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256: work.item.evidenceSha256,
    evidenceTier: work.evidenceTier,
    citations,
    payload: almanacPayload,
  });
  const checked = verifyEnrichmentPassRecord(record, work.item.ctx.allowedSourceIds);
  if (!checked.ok) return { ok: false, error: checked.errors.join("; ") };

  const hygiene: string[] = [];
  checkProseStringsHygiene(leaves, hygiene);
  if (hygiene.length > 0) return { ok: false, error: hygiene.join("; ") };

  const grounding = auditCandidateGrounding(almanacPayload, work.attestedYears);
  if (!grounding.ok) {
    return {
      ok: false,
      error: `ungrounded years (${grounding.ungroundedYears.join(", ")}) not attested in supplied evidence (never invent regnal/war years, invert BCE/CE signs, or copy Neighboring dossiers)`,
    };
  }

  const budget = checkPolityBriefByteBudget(
    work.rootDir,
    work.item.ctx.seed.slug,
    { almanac: almanacPayload },
    maxBriefBytes,
  );
  if (!budget.ok) {
    return {
      ok: false,
      error: `compiled PolityBrief would be ${budget.bytes} bytes (> ${maxBriefBytes} byte limit for <= 56 KB cap) — tighten verbose portraits or culturalCuts essays`,
    };
  }
  const almanacBytes = Buffer.byteLength(JSON.stringify(almanacPayload), "utf8");
  if (almanacBytes > 34_000) {
    return {
      ok: false,
      error: `almanac payload is ${almanacBytes} bytes (> 34000 byte limit) — tighten verbose portraits or essays`,
    };
  }
  return { ok: true, record };
}

/** @internal exported for tests */
export async function generateAndRepairAlmanac(
  work: AlmanacWorkItem,
  pickModel: () => { modelSpec: string; fallbackModels: readonly string[] },
  state: TelemetryState,
  reasoningEffort: "low" | "medium" | "high" | "max",
): Promise<EnrichmentPassRecord> {
  const { modelSpec, fallbackModels } = pickModel();
  const slug = work.item.ctx.seed.slug;
  const allModels = [modelSpec, ...fallbackModels];
  const isOpencode = allModels.every(
    (m) => m.startsWith("opencode/") || m.startsWith("opencode-go/"),
  );
  const minimaxTuning = NIM_MODEL_TUNING["minimaxai/minimax-m3.1-flash"];
  const retryOpts = {
    retries: isOpencode ? 0 : 2,
    ...(isOpencode ? { retryDelayMs: 0 } : {}),
    streamIdleTimeoutMs: minimaxTuning.streamIdleTimeoutMs,
    timeoutMs: minimaxTuning.timeoutMsAlmanac,
  };
  const first = await completeOverlayJson(
    {
      modelSpec,
      systemPrompt: ALMANAC_SYSTEM_PROMPT,
      userPrompt: work.userPrompt,
      temperature: 0.48,
      maxTokens: ALMANAC_MAX_TOKENS,
      reasoningEffort,
      ...retryOpts,
    },
    slug,
    fallbackModels,
  );
  let callUsd = recordUsage(state, first.usage, first.modelSpec);
  const v1 = validateAlmanacDraft(first.parsed, work, first.modelSpec);
  if (v1.ok) {
    logCallCost(slug, first.usage, callUsd);
    return v1.record;
  }

  const crossModel = [modelSpec, ...fallbackModels].find((m) => m !== first.modelSpec);
  const stage2Primary = isBannedModel(first.modelSpec) && crossModel ? crossModel : first.modelSpec;
  const repairPrompt = buildAlmanacRepairPrompt(work.userPrompt, first.parsed, v1.error);
  const second = await completeOverlayJson(
    {
      modelSpec: stage2Primary,
      systemPrompt: ALMANAC_SYSTEM_PROMPT,
      userPrompt: repairPrompt,
      temperature: 0.25,
      maxTokens: ALMANAC_MAX_TOKENS,
      reasoningEffort,
      ...retryOpts,
    },
    slug,
    fallbackModels.filter((m) => m !== stage2Primary),
  );
  callUsd += recordUsage(state, second.usage, second.modelSpec);
  const v2 = validateAlmanacDraft(second.parsed, work, second.modelSpec);
  if (v2.ok) {
    logCallCost(slug, second.usage, callUsd, true);
    return v2.record;
  }
  const rescueModel = [modelSpec, ...fallbackModels].find(
    (m) => m !== first.modelSpec && m !== second.modelSpec,
  );
  if (!rescueModel) throw new Error(`Validation failed after repair: ${v2.error}`);
  const third = await completeOverlayJson(
    {
      modelSpec: rescueModel,
      systemPrompt: ALMANAC_SYSTEM_PROMPT,
      userPrompt: buildAlmanacRepairPrompt(work.userPrompt, second.parsed, v2.error),
      temperature: 0.25,
      maxTokens: ALMANAC_MAX_TOKENS,
      reasoningEffort,
      ...retryOpts,
    },
    slug,
    [],
  );
  callUsd += recordUsage(state, third.usage, third.modelSpec);
  const v3 = validateAlmanacDraft(third.parsed, work, third.modelSpec);
  if (!v3.ok) throw new Error(`Validation failed after repair: ${v3.error}`);
  logCallCost(slug, third.usage, callUsd, true);
  return v3.record;
}

/** @internal exported for tests */
export function buildAlmanacRepairPrompt(
  userPrompt: string,
  parsed: unknown,
  error: string,
): string {
  return `${userPrompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION:\n${error}\n\nPREVIOUS DRAFT:\n${JSON.stringify(parsed ?? null)}\n\nFix ALL validation issues (strictly obey schema char bounds, unique culturalCuts domains, non-zero negative-BCE/positive-CE integer years, exact Allowed citation IDs, exact Verified Rabbit-Hole Links URLs, zero ungrounded years, compact byte budget, zero AI clichés/meta-prompt leaks, and clean sentence endings) and return valid raw JSON.`;
}

/** @internal exported for tests */
export function buildAlmanacBatchRequests(
  items: readonly { slug: string; userPrompt: string }[],
  modelSpec: string,
  maxTokens = ALMANAC_BATCH_MAX_TOKENS,
): AnthropicBatchRequestItem[] {
  return buildAnthropicBatchRequests(items, {
    modelSpec,
    systemPrompt: ALMANAC_SYSTEM_PROMPT,
    maxTokens,
    temperature: 0.45,
  });
}

function scoreAlmanacPriority(seed: SlottedPolitySeed, isDossierHost: boolean): number {
  const duration = Math.max(5, seed.to - seed.from + 1);
  let score = Math.log10(Math.max(10, seed.maxAreaKm2)) * 2 + Math.log10(duration);
  if (isDossierHost) score += 25;
  if (seed.qid) score += 2.2;
  if (seed.wikipediaTitle) score += 2.0;
  if (seed.from < 1945) score += 1.5;
  return score;
}

function computeAlmanacEvidenceHash(ctx: PolityEvidenceInput): string {
  const slices = collectArticleSectionSlices(ctx.wp, 16_000);
  return createHash("sha256")
    .update(
      JSON.stringify({
        v: ALMANAC_PROMPT_VERSION,
        slug: ctx.seed.slug,
        span: [ctx.seed.from, ctx.seed.to],
        wpTitle: ctx.wpTitle ?? null,
        wpLead: ctx.wp?.leadSummary ?? null,
        infoboxFacts: ctx.wp?.infoboxFacts ?? [],
        headings: slices.map((s) => s.heading),
        rulersCount: ctx.rulers.length,
        sources: [...ctx.allowedSourceIds].sort(),
      }),
    )
    .digest("hex");
}

function interleaveByRegion(
  items: readonly SlottedPolitySeed[],
  limit: number,
): SlottedPolitySeed[] {
  const byRegion = new Map<string, SlottedPolitySeed[]>();
  for (const item of items) {
    const list = byRegion.get(item.region) ?? [];
    list.push(item);
    byRegion.set(item.region, list);
  }
  const queues = [...byRegion.values()];
  const out: SlottedPolitySeed[] = [];
  for (let i = 0; out.length < limit; i += 1) {
    const picks = queues.flatMap((q) => {
      const item = q[i];
      return item ? [item] : [];
    });
    if (picks.length === 0) break;
    out.push(...picks.slice(0, limit - out.length));
  }
  return out;
}

function selectAlmanacBatch(
  slotted: readonly SlottedPolitySeed[],
  polityBySlug: ReadonlyMap<string, SlottedPolitySeed>,
  dossierHostPolityIds: ReadonlySet<number>,
  preSkipSlugs: ReadonlySet<string> | undefined,
  opts: BatchPassOptions,
): SlottedPolitySeed[] {
  if (opts.slugs && opts.slugs.length > 0) {
    return opts.slugs.map((slug) => {
      const hit = polityBySlug.get(slug);
      if (!hit) throw new Error(`Unknown polity slug "${slug}".`);
      return hit;
    });
  }
  const eligible = preSkipSlugs ? slotted.filter((s) => !preSkipSlugs.has(s.slug)) : [...slotted];
  eligible.sort(
    (a, b) =>
      scoreAlmanacPriority(b, dossierHostPolityIds.has(b.id)) -
        scoreAlmanacPriority(a, dossierHostPolityIds.has(a.id)) || a.slug.localeCompare(b.slug),
  );
  const limit = opts.limit ?? eligible.length;
  if (!opts.balanced) return eligible.slice(0, limit);
  const hosts = eligible.filter((s) => dossierHostPolityIds.has(s.id));
  const rest = eligible.filter((s) => !dossierHostPolityIds.has(s.id));
  const hostPicks = hosts.slice(0, limit);
  const rem = Math.max(0, limit - hostPicks.length);
  return [...hostPicks, ...(rem > 0 ? interleaveByRegion(rest, rem) : [])];
}

function collectDossierHostIds(
  dossiers: readonly { kind: string; hostPolitySlug?: string | undefined }[],
  polityBySlug: ReadonlyMap<string, SlottedPolitySeed>,
): Set<number> {
  const ids = new Set<number>();
  for (const d of dossiers) {
    if (d.kind !== "place" || !d.hostPolitySlug) continue;
    const p = polityBySlug.get(d.hostPolitySlug);
    if (p) ids.add(p.id);
  }
  return ids;
}

async function isAlmanacPassFresh(
  vault: Vault,
  slug: string,
  evidenceSha256: string,
  force: boolean | undefined,
  replaceBanned: boolean | undefined,
): Promise<boolean> {
  if (force) return false;
  const existing = await vault.getEnrichmentPass("polity", slug, ALMANAC_PASS_ID);
  if (replaceBanned) {
    return Boolean(
      existing &&
        existing.promptVersion === ALMANAC_PROMPT_VERSION &&
        !isBannedModel(existing.model),
    );
  }
  return Boolean(
    existing &&
      existing.evidenceSha256 === evidenceSha256 &&
      existing.promptVersion === ALMANAC_PROMPT_VERSION,
  );
}

async function collectAlmanacQueue(
  rootDir: string,
  vault: Vault,
  opts: BatchPassOptions,
): Promise<{ queue: AlmanacWorkItem[]; skipped: number; skippedSparse: number }> {
  const { strat, seedContent, slotted, lookup, catalog } = await loadPolityEnvForSynthesis(
    rootDir,
    vault,
  );

  assignDossierHostPolities(seedContent.dossiers, strat.cells, slotted);
  const dossierHostPolityIds = collectDossierHostIds(seedContent.dossiers, lookup.polityBySlug);
  const preSkipSlugs =
    opts.limit !== undefined && !opts.force && !opts.replaceBanned && !opts.slugs
      ? vault.getPinnedSlugsForPass("polity", ALMANAC_PASS_ID, ALMANAC_PROMPT_VERSION)
      : undefined;
  const batch = selectAlmanacBatch(
    slotted,
    lookup.polityBySlug,
    dossierHostPolityIds,
    preSkipSlugs,
    opts,
  );

  const wdCache = new Map<Qid, WikidataSummary | null>();
  const queue: AlmanacWorkItem[] = [];
  let skipped = preSkipSlugs?.size ?? 0;
  let skippedSparse = 0;

  for (const seed of batch) {
    if (
      opts.replaceBanned &&
      !opts.force &&
      (await isAlmanacPassFresh(vault, seed.slug, "", false, true))
    ) {
      skipped += 1;
      continue;
    }
    const { ctx } = await buildPolityEvidenceContext(seed, vault, lookup, catalog, wdCache);
    const tierSpec = measurePolityEvidenceTier(ctx);
    const includeSparse = Boolean((opts as { includeSparse?: boolean }).includeSparse);
    if (!includeSparse && tierSpec.tier === "sparse") {
      skippedSparse += 1;
      continue;
    }
    const evidenceSha256 = computeAlmanacEvidenceHash(ctx);
    if (
      await isAlmanacPassFresh(vault, seed.slug, evidenceSha256, opts.force, opts.replaceBanned)
    ) {
      skipped += 1;
      continue;
    }
    const tierLabel = tierSpec.tier === "rich" ? "rich" : "medium";
    const verifiedLinks = extractArticleVerifiedLinks(ctx.wp, {
      excludeTitles: [ctx.wpTitle ?? "", seed.name],
      excludeLabels: [seed.name],
      maxLinks: 55,
      vault,
    });
    queue.push({
      item: { ctx, evidenceSha256 },
      rootDir,
      evidenceTier: tierLabel,
      isDossierHost: dossierHostPolityIds.has(seed.id),
      verifiedUrls: new Set(verifiedLinks.map((l) => l.url)),
      attestedYears: collectPolityAttestedYears(ctx),
      userPrompt: buildAlmanacUserPrompt(ctx, tierLabel, verifiedLinks),
    });
  }
  return { queue, skipped, skippedSparse };
}

async function runAlmanacAnthropicBatch(
  vault: Vault,
  queue: readonly AlmanacWorkItem[],
  skipped: number,
  skippedSparse: number,
  opts: BatchPassOptions,
  batchCfg: { modelSpec: string; maxUsd: number },
) {
  if (opts.dryRun || queue.length === 0) {
    const preflight = estimateBatchWorstCaseUsd(
      buildAlmanacBatchRequests(
        queue.map((w) => ({ slug: w.item.ctx.seed.slug, userPrompt: w.userPrompt })),
        batchCfg.modelSpec,
      ),
    );
    console.log(
      `Pass "${ALMANAC_PASS_ID}"${opts.dryRun ? " (dry-run)" : ""} [anthropic-batch]: pending=${queue.length}, skipped=${skipped} (sparse=${skippedSparse}), model=${batchCfg.modelSpec}, preflight<=$${preflight.toFixed(4)}, maxUsd=$${batchCfg.maxUsd.toFixed(2)}`,
    );
    return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
  }
  console.log(
    `Pass "${ALMANAC_PASS_ID}" [${ALMANAC_PROMPT_VERSION}] -> anthropic-batch (${batchCfg.modelSpec}): pending=${queue.length}, skipped=${skipped} (sparse=${skippedSparse}), maxUsd=$${batchCfg.maxUsd.toFixed(2)}`,
  );
  const outcome = await runTwoStageAnthropicBatch({
    label: ALMANAC_PASS_ID,
    items: queue,
    skipped,
    modelSpec: batchCfg.modelSpec,
    maxUsd: batchCfg.maxUsd,
    systemPrompt: ALMANAC_SYSTEM_PROMPT,
    maxTokens: ALMANAC_BATCH_MAX_TOKENS,
    temperature: 0.45,
    repairTemperature: 0.25,
    batchId: opts.batchId,
    submitOnly: opts.batchSubmitOnly,
    getSlug: (w) => w.item.ctx.seed.slug,
    getUserPrompt: (w) => w.userPrompt,
    buildRepairPrompt: (w, prev, err) => buildAlmanacRepairPrompt(w.userPrompt, prev, err),
    validateAndCommit: async (w, rawParsed, usedModel) => {
      const v = validateAlmanacDraft(rawParsed, w, usedModel);
      if (!v.ok) return { ok: false, error: v.error };
      await vault.putEnrichmentPass(v.record);
      return { ok: true };
    },
  });
  return {
    synthesized: outcome.synthesized,
    skipped: outcome.skipped,
    failed: outcome.failed,
    estimatedUsd: outcome.totals.usd,
  };
}

/** Synthesize deep Realm Almanacs (`polity.almanac`) using free OpenCode models or Anthropic Batches. */
export async function runSynthesizeAlmanacs(opts: BatchPassOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
  const batchCfg = opts.batch
    ? resolveAnthropicBatchModelSpec(opts.modelSpec, opts.maxUsd ?? 2.0)
    : undefined;
  const selector = createModelSelector(
    opts.modelSpec || opts.modelPool?.length
      ? opts
      : { ...opts, modelPool: DEFAULT_ALMANAC_MODELS },
    DEFAULT_ALMANAC_MODELS[0],
  );
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(16, opts.concurrency ?? 3));
  const maxUsd = opts.maxUsd ?? 2.0;
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const { queue, skipped, skippedSparse } = await collectAlmanacQueue(rootDir, vault, opts);
    if (batchCfg) {
      return await runAlmanacAnthropicBatch(vault, queue, skipped, skippedSparse, opts, batchCfg);
    }

    if (opts.dryRun || queue.length === 0) {
      console.log(
        `Pass "${ALMANAC_PASS_ID}"${opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped} (sparse=${skippedSparse}), model=${selector.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Pass "${ALMANAC_PASS_ID}" [${ALMANAC_PROMPT_VERSION}] -> ${selector.summary} (reasoning=${reasoningEffort}): running ${queue.length} (skipped=${skipped}, sparse=${skippedSparse}), concurrency=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (work) => {
        const record = await generateAndRepairAlmanac(work, selector.pick, state, reasoningEffort);
        await vault.putEnrichmentPass(record);
      },
      (work) => work.item.ctx.seed.slug,
      selector.isOpencodePool,
    );
    return finishPassBatch(ALMANAC_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}
