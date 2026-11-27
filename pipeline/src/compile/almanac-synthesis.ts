import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type EvidenceTier,
  HISTORY_END,
  HISTORY_START,
  POLITY_CULTURAL_DOMAINS,
  type PolityAlmanac,
  PolityAlmanacSchema,
  type Qid,
  verifyEnrichmentPassRecord,
  type WikiLink,
} from "@palimpsest/schema";
import { z } from "zod";
import type { WikidataSummary } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import {
  type BatchPassOptions,
  checkProseStringsHygiene,
  collectArticleSectionSlices,
  completeOverlayJson,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  logCallCost,
  recordUsage,
  runBoundedConcurrency,
  type TelemetryState,
} from "./llm-batch.ts";
import {
  assignDossierHostPolities,
  buildPolityEvidenceContext,
  type PolityEvidenceInput,
  type SlottedPolitySeed,
} from "./polity-briefs.ts";
import {
  formatPolityHeader,
  formatPolityLinksSummary,
  loadPolityEnvForSynthesis,
  measurePolityEvidenceTier,
  type SynthesisWorkItem,
} from "./polity-synthesis.ts";
import { extractArticleVerifiedLinks } from "./rabbit-holes.ts";

export const ALMANAC_PASS_ID = "polity.almanac";
export const ALMANAC_PROMPT_VERSION = "almanac-v1.1";
const DEFAULT_ALMANAC_MODELS = ["opencode-go/hy4-flash-free", "opencode-go/hungerg-free"] as const;

const AlmanacEnvelopeSchema = PolityAlmanacSchema.extend({
  citations: z.array(z.string().min(1)).min(1),
});

const ALMANAC_SYSTEM_PROMPT = `You write rich, deeply researched, plain-spoken Realm Almanacs for historical kingdoms and empires in Palimpsest.

NORTH STAR — WHY THIS EXISTS:
When a curious reader opens a place on the map, this Almanac is the VERY FIRST thing they read. Before zooming into a single moment, they need to grasp the whole kingdom: its sweeping historical arc, who ruled it (and what made those rulers brilliant, ruthless, or eccentric), what wars and uprisings tore or forged it, what it actually built and discovered, what it extracted or broke, and what thinkers, poets, scientists, priests, builders, and ordinary families lived through inside it—with verified rabbit-hole links on every section so readers can dive deeper wherever curiosity strikes.

7-POINT RUBRIC:
1. Concrete mechanisms over adjectives: name real offices, tax rules, coins, canals, treatises, weapons, treaties, guilds, and excavations.
2. When in doubt, go DEEPER on grounded evidence: culturalCuts essays should be rich, substantive mini-essays (260–950 chars)—never skimpy one-liners—and omit any domain lacking real facts rather than padding.
3. Human scale & unsanitized honesty: give rulers what they built, what they broke, and one vivid human/eccentric detail (humanDetail). Pair achievements with honest costs (slavery, serfdom, purges, fiscal collapse).
4. Plain, inviting prose: write smooth English a curious non-specialist enjoys reading aloud; briefly explain any technical term in plain words.
5. Per-section verified rabbit holes: attach 1–3 relevant { "label": "...", "url": "..." } items to each ruler, war/shock, achievement, disachievement, cultural cut, and strange truth—choosing ONLY exact URLs from "Verified Rabbit-Hole Links" in the user packet. NEVER invent or guess URLs.
6. Zero cross-section repetition: each section teaches genuinely new grounded details.
7. Strict factual grounding (ZERO FABRICATION): cite ONLY rulers, regnal spans, wars, treaties, institutions, and scholars explicitly attested in Wikipedia infobox facts, lead/body sections, Structured facts, or Named figures/rulers for THIS polity. NEVER invent ruler regnal years ("reignStart"/"reignEnd") or fabricate rulers when the article is conceptual (e.g., "Polis") or lacks named monarchs—omit unattested "reignStart"/"reignEnd" fields or emit fewer/empty "rulerProfiles" rather than guessing. Treat "Neighboring dossiers" strictly as different-polity/era context—NEVER attribute their events, wars, inventions, or scholars to this polity.
8. Zero AI slop or leaks: never write "testament", "tapestry", "vibrant", "complex web", "rich history", "crucial role", "played a key role", "pivotal", "indelible mark", "beacon", "double-edged sword", "dark underbelly", "in conclusion", "shaping the", "it is worth noting", "what is now", "not just", "not only", "not merely", "Atlas of When", "the atlas", "this atlas", "encyclopedic excerpt", year 0 ("0 BCE", "0 CE", "year 0"), comparative apologia ("more brutal than"), parenthetical citations ("Smith (2012)", "et al."), or meta-prompt words ("evidence packet", "the packet", "source notes", "according to Wikipedia"). End every string on complete words and punctuation (never trail off with "c." or "ca.").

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
      "essay": "Deep, vivid mini-essay (260-950 chars) grounded in concrete works, scholars, artisans, rituals, markets, or households—NEVER skimpy.",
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
- "rulerProfiles": 0 to 10 attested rulers or defining leaders explicitly named in this polity's evidence (emit fewer—or [] for conceptual/collective polities lacking named rulers—rather than guessing). Include "reignStart"/"reignEnd" (non-zero integers between -4000 and 2025) ONLY when exact regnal years are stated in the evidence; OMIT them if uncertain while keeping "reignLabel" clear with BCE/CE.
- "warsAndShocks": up to 8 attested wars, rebellions, sieges, treaties, or shocks explicitly documented for THIS polity with non-zero integer "year" (fewer if sparse; never invent or import from Neighboring dossiers).
- "achievements": up to 4; "disachievements": up to 4; "culturalCuts": up to 6 UNIQUE domains from [${POLITY_CULTURAL_DOMAINS.join(", ")}] (omit any domain lacking grounded facts); "strangeTruths": up to 3.
- Return strictly ONE raw JSON object—no markdown fences or commentary.`;

interface AlmanacWorkItem {
  item: SynthesisWorkItem;
  evidenceTier: EvidenceTier;
  isDossierHost: boolean;
  verifiedUrls: ReadonlySet<string>;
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

function normalizeYear(raw: unknown): number | undefined {
  if (typeof raw !== "number" || !Number.isInteger(raw)) return undefined;
  if (raw === 0 || raw < HISTORY_START || raw > HISTORY_END) return undefined;
  return raw;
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

function cleanRulerItem(raw: unknown, verifiedUrls: ReadonlySet<string>): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const copy = { ...(raw as Record<string, unknown>) };
  const rs = normalizeYear(copy.reignStart);
  const re = normalizeYear(copy.reignEnd);
  if (rs === undefined) delete copy.reignStart;
  else copy.reignStart = rs;
  if (re === undefined) delete copy.reignEnd;
  else copy.reignEnd = re;
  if (typeof copy.humanDetail === "string" && !copy.humanDetail.trim()) delete copy.humanDetail;
  if (typeof copy.dynastyBranch === "string" && !copy.dynastyBranch.trim())
    delete copy.dynastyBranch;
  delete copy.entitySlug;
  const rhs = cleanRabbitHoles(copy.rabbitHoles, verifiedUrls);
  if (rhs) copy.rabbitHoles = rhs;
  else delete copy.rabbitHoles;
  return copy;
}

function cleanWarItem(raw: unknown, verifiedUrls: ReadonlySet<string>): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const copy = { ...(raw as Record<string, unknown>) };
  const yr = normalizeYear(copy.year);
  const ey = normalizeYear(copy.endYear);
  if (yr !== undefined) copy.year = yr;
  if (ey === undefined) delete copy.endYear;
  else copy.endYear = ey;
  if (typeof copy.opponents === "string" && !copy.opponents.trim()) delete copy.opponents;
  const rhs = cleanRabbitHoles(copy.rabbitHoles, verifiedUrls);
  if (rhs) copy.rabbitHoles = rhs;
  else delete copy.rabbitHoles;
  return copy;
}

function cleanEntryArray(
  raw: unknown,
  verifiedUrls: ReadonlySet<string>,
  extraTrimField?: string,
): unknown {
  if (!Array.isArray(raw)) return raw;
  return raw.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    const copy = { ...(item as Record<string, unknown>) };
    if (
      extraTrimField &&
      typeof copy[extraTrimField] === "string" &&
      !String(copy[extraTrimField]).trim()
    ) {
      delete copy[extraTrimField];
    }
    const rhs = cleanRabbitHoles(copy.rabbitHoles, verifiedUrls);
    if (rhs) copy.rabbitHoles = rhs;
    else delete copy.rabbitHoles;
    return copy;
  });
}

function sanitizeOptionalFields(
  obj: Record<string, unknown>,
  verifiedUrls: ReadonlySet<string>,
): Record<string, unknown> {
  const out = { ...obj };
  if (Array.isArray(out.rulerProfiles)) {
    out.rulerProfiles = out.rulerProfiles.map((r) => cleanRulerItem(r, verifiedUrls));
  }
  if (Array.isArray(out.warsAndShocks)) {
    out.warsAndShocks = out.warsAndShocks.map((w) => cleanWarItem(w, verifiedUrls));
  }
  out.achievements = cleanEntryArray(out.achievements, verifiedUrls);
  out.disachievements = cleanEntryArray(out.disachievements, verifiedUrls);
  out.strangeTruths = cleanEntryArray(out.strangeTruths, verifiedUrls);
  out.culturalCuts = cleanEntryArray(out.culturalCuts, verifiedUrls, "signatureDetail");
  if (Array.isArray(out.historyExpansion) && out.historyExpansion.length === 0) {
    delete out.historyExpansion;
  }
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

function validateAlmanacDraft(
  rawParsed: unknown,
  work: AlmanacWorkItem,
  modelSpec: string,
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
  return { ok: true, record };
}

async function generateAndRepairAlmanac(
  work: AlmanacWorkItem,
  pickModel: () => { modelSpec: string; fallbackModels: readonly string[] },
  state: TelemetryState,
  reasoningEffort: "low" | "medium" | "high" | "max",
): Promise<EnrichmentPassRecord> {
  const { modelSpec, fallbackModels } = pickModel();
  const slug = work.item.ctx.seed.slug;
  const first = await completeOverlayJson(
    {
      modelSpec,
      systemPrompt: ALMANAC_SYSTEM_PROMPT,
      userPrompt: work.userPrompt,
      temperature: 0.48,
      maxTokens: 8192,
      reasoningEffort,
      retries: 0,
      retryDelayMs: 0,
      timeoutMs: 240_000,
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

  const repairPrompt = `${work.userPrompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION:\n${v1.error}\n\nPREVIOUS DRAFT:\n${JSON.stringify(first.parsed ?? null)}\n\nFix ALL validation issues (strictly obey schema char bounds, unique culturalCuts domains, non-zero integer years, exact Allowed citation IDs, exact Verified Rabbit-Hole Links URLs, zero AI clichés/meta-prompt leaks, and clean sentence endings) and return valid raw JSON.`;
  const repairFallbacks = [modelSpec, ...fallbackModels].filter((m) => m !== first.modelSpec);
  const second = await completeOverlayJson(
    {
      modelSpec: first.modelSpec,
      systemPrompt: ALMANAC_SYSTEM_PROMPT,
      userPrompt: repairPrompt,
      temperature: 0.25,
      maxTokens: 8192,
      reasoningEffort,
      retries: 0,
      retryDelayMs: 0,
      timeoutMs: 240_000,
    },
    slug,
    repairFallbacks,
  );
  callUsd += recordUsage(state, second.usage, second.modelSpec);
  const v2 = validateAlmanacDraft(second.parsed, work, second.modelSpec);
  if (!v2.ok) throw new Error(`Validation failed after repair: ${v2.error}`);
  logCallCost(slug, second.usage, callUsd, true);
  return v2.record;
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
): Promise<boolean> {
  if (force) return false;
  const existing = await vault.getEnrichmentPass("polity", slug, ALMANAC_PASS_ID);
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
    opts.limit !== undefined && !opts.force && !opts.slugs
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
    const { ctx } = await buildPolityEvidenceContext(seed, vault, lookup, catalog, wdCache);
    const tierSpec = measurePolityEvidenceTier(ctx);
    if (tierSpec.tier === "sparse") {
      skippedSparse += 1;
      continue;
    }
    const evidenceSha256 = computeAlmanacEvidenceHash(ctx);
    if (await isAlmanacPassFresh(vault, seed.slug, evidenceSha256, opts.force)) {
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
      evidenceTier: tierLabel,
      isDossierHost: dossierHostPolityIds.has(seed.id),
      verifiedUrls: new Set(verifiedLinks.map((l) => l.url)),
      userPrompt: buildAlmanacUserPrompt(ctx, tierLabel, verifiedLinks),
    });
  }
  return { queue, skipped, skippedSparse };
}

/** Synthesize deep Realm Almanacs (`polity.almanac`) using free OpenCode models. */
export async function runSynthesizeAlmanacs(opts: BatchPassOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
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
