import { join } from "node:path";
import {
  EnrichmentPassRecordSchema,
  formatYearSpan,
  haversineKm,
  LinksGraphPayloadSchema,
  type PolityGraphLink,
  REGION_LABELS,
} from "@palimpsest/schema";
import { Vault } from "../vault/index.ts";
import { loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import {
  AI_META_LEAK_RE,
  CHRONICLES_STUTTER_RE,
  collectArticleSectionSlices,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  hasWordBoundaryTerm,
  MAX_GRAPH_LINK_SPAN_GAP,
  META_LEAK_RE,
  NO_LINKS_REASON_CONTAINER_RE,
  parseYearLabelSpan,
  runBoundedConcurrency,
  SPECULATIVE_LINK_RE,
  spanGapYears,
} from "./llm-batch.ts";
import {
  assignPolitySlugs,
  buildFallbackNoDocumentedLinksReason,
  clampNoDocumentedLinksReason,
  type SlottedPolitySeed,
} from "./polity-briefs.ts";
import {
  collectNonSparsePolityPassQueue,
  formatPolityHeader,
  formatPolityLinksSummary,
  measurePolityEvidenceTier,
  type SynthesisWorkItem,
  type SynthesizePolitiesOptions,
} from "./polity-synthesis.ts";

export const LINKS_PASS_ID = "links.graph";
export const LINKS_PROMPT_VERSION = "links-v2.0";
const DEFAULT_LINKS_MODEL = "opencode-go/hy4-flash-free";

const LINKS_SYSTEM_PROMPT = `You build verified cross-polity relationship edges for Palimpsest with the rigor of a historian and cultural anthropologist.

MISSION:
Extract between 0 and 5 concrete, explicitly documented connections between the focal polity and OTHER contemporary or overlapping polities named under "NAMED TARGET POLITIES".
Every edge MUST represent a direct, attested interaction documented in the historical sources:
- "trade": maritime or caravan commerce, silver/silk/spice corridors, treaty ports, merchant diasporas, monetary flows.
- "war": campaigns, sieges, border clashes, conquests, naval battles, or sustained rivalries.
- "diplomacy": embassies, peace treaties, royal marriages, alliances, or formal recognition.
- "vassalage": tribute missions, suzerainty, client kingdoms, protectorates, or provincial absorption.
- "faith": pilgrimages, monastic/scholarly exchanges, religious missions, sectarian ties, or script spread.
- "science": translation movements, astronomical/medical/cartographic exchange, shared printing or navigation knowledge.

SCHOLARLY HONESTY & GROUNDING RULE (CRITICAL):
- Returning {"links": [], "noDocumentedLinksReason": "...", "citations": [...]} is the CORRECT, PREFERRED output whenever the supplied historical evidence does not explicitly document direct contact with any contemporary polity.
- STRICT EVIDENCE GROUNDING: Every edge, event, year, and partner MUST appear explicitly in the supplied historical evidence below (Wikipedia excerpts, Wikidata/Cliopatria/Chandler/Glottolog links, or documented conflicts within lifespan). NEVER draw historical events, wars, treaties, or allies from outside memory—especially when the Wikipedia article describes a geographic island, an ethnic group, or a different historical era. NEVER cite "wp-*" for an event or partner absent from the supplied Wikipedia text and almanac.
- NEVER invent connections or infer contact from shared region, overlapping dates, geographic proximity, or vague cultural similarity.
- Zero speculative hedging: NEVER write "likely traded", "probably had contact", "may have influenced", "possibly interacted", "shared the region", or similar guesses. Two or zero rock-solid documented connections always beat padded edges.
- CHRONOLOGICAL SPAN RULE: Every edge event and yearLabel MUST fall inside (or be explicitly anchored to) BOTH the focal polity's mapped lifespan AND the target polity's active time span shown below. NEVER cite pre-founding ancestor service or earlier centuries when a Wikipedia article spans a broader period than the focal polity's mapped dates, and never link a predecessor/successor state under the wrong dynasty/era slug (e.g. distinguish Crown of Castile 1236–1515 CE from Kingdom of Castile 961–1235 CE).

STRICT RULES:
- ONLY use targetSlug values copied VERBATIM from "NAMED TARGET POLITIES". NEVER invent a slug or link a polity to itself.
- NEVER emit two links to the same targetSlug.
- Write crisp, vivid, human prose grounded strictly in the historical evidence—zero AI clichés ("tapestry", "testament", "beacon", "vibrant", "complex web", "pivotal"), zero meta-prompt words ("the packet", "this packet", "the archive", "archive records", "candidate list", "listed contemporaries", "listed polities", "this list", "the roster", "eligible targets", "eligible polities", "outside that set", "under consideration", "these peers", "named contemporaries", "the excerpt", "conflict notes", "the notes", "these notes", "in these pages", "material at hand", "supplied notes", "supplied evidence", "provided notes", "provided historical notes", "provided account", "provided sources", "allowed sources", "the available article", "attested here", "documented here", "recorded here", "these polities", "those polities", "these contemporary states", "the contemporary polities", "the other contemporary polities"), zero parenthetical citations like "Smith (2010)".
- When links is empty ([]), include "noDocumentedLinksReason" (20-280 chars) stating plainly in historian voice—naming ONLY the focal polity, lifespan, region, and historical reason—why surviving historical records lack documented interstate contact (e.g. "Taifa of Albarracín (1015–1110) in eastern Iberia survives only in brief dynastic annals of the Banu Razin without attested embassies, treaties, or trade with neighboring powers."); omit "noDocumentedLinksReason" whenever links has 1-5 entries.
- "yearLabel": 2-40 chars concise date or span (e.g. "c. 125–220 CE", "1526–1555 CE", "751 CE").
- "summary": 24-260 chars explaining the exact attested mechanism (goods, battle, embassy, tribute, translation, or treaty).
- "citations": exact IDs copied verbatim from "Allowed citation IDs" in each link (when any) and the top-level "citations" array.
- Return ONLY raw JSON matching either {"links": [{"targetSlug": "...", "targetName": "...", "relation": "trade|war|diplomacy|vassalage|faith|science", "yearLabel": "...", "summary": "...", "citations": [...]}], "citations": [...]} OR {"links": [], "noDocumentedLinksReason": "...", "citations": [...]}.`;

interface CandidateNeighbor {
  seed: SlottedPolitySeed;
  distanceKm: number;
  mentionedInWiki: boolean;
  score: number;
}

const POLITY_TEXT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "united-states-of-america": ["united states", "u.s."],
  "kingdom-of-great-britain": ["united kingdom", "great britain", "britain"],
  "union-of-soviet-socialist-republics": ["soviet union", "ussr"],
  "russian-federation": ["russia"],
  "russian-empire": ["russia"],
  "tsardom-of-russia": ["russia", "muscovy"],
  "people-s-republic-of-china": ["china"],
  "republic-of-china": ["china"],
  "northern-song": ["song dynasty"],
  "southern-song": ["song dynasty"],
  "kingdom-of-france": ["france"],
  "bourbon-kingdom-of-france": ["france"],
  "french-first-republic": ["france"],
  "first-french-empire": ["france"],
  "french-second-republic": ["france"],
  "second-french-empire": ["france"],
  "french-third-republic": ["france"],
  "french-fourth-republic": ["france"],
  "french-fifth-republic": ["france"],
  "crown-of-castile": ["castile", "spain"],
  "kingdom-of-castile": ["castile"],
  "kingdom-of-spain": ["spain"],
  "spanish-empire": ["spain"],
  "second-spanish-republic": ["spain"],
  "francoist-spain": ["spain"],
  "kingdom-of-portugal": ["portugal"],
  "portuguese-empire": ["portugal"],
  "portuguese-republic": ["portugal"],
  portugal: ["portugal"],
  "kingdom-of-germany": ["germany"],
  "german-empire": ["germany"],
  "weimar-republic": ["germany"],
  "nazi-germany": ["germany"],
  "federal-republic-of-germany": ["germany"],
  "federated-republic-of-germany": ["germany"],
  "austrian-empire": ["austria"],
  "austria-hungary": ["austria"],
  "republic-of-austria": ["austria"],
  "second-republic-of-austria": ["austria"],
  "duchy-of-prussia": ["prussia"],
  "brandenburg-prussia": ["prussia"],
  "kingdom-of-prussia": ["prussia"],
  "ottoman-empire": ["ottomans", "ottoman empire"],
};

function matchesPolityInText(
  lowerHaystack: string,
  other: SlottedPolitySeed,
  strictOverlap: boolean,
): boolean {
  if (!lowerHaystack) return false;
  const lowerName = other.name.toLowerCase();
  if (lowerName.length >= 4 && hasWordBoundaryTerm(lowerHaystack, lowerName)) return true;
  if (!strictOverlap) return false;
  const aliases = POLITY_TEXT_ALIASES[other.slug];
  return Boolean(aliases?.some((alias) => hasWordBoundaryTerm(lowerHaystack, alias)));
}

function scoreCandidateNeighbor(
  focal: SlottedPolitySeed,
  other: SlottedPolitySeed,
  lowerHaystack: string,
  excludeNames: ReadonlySet<string>,
): CandidateNeighbor | null {
  if (other.slug === focal.slug) return null;
  if (spanGapYears([other.from, other.to], focal.from, focal.to) > MAX_GRAPH_LINK_SPAN_GAP) {
    return null;
  }
  const strictOverlap = other.from <= focal.to && other.to >= focal.from;
  const distanceKm = Math.round(haversineKm(focal.coords, other.coords));
  const lowerName = other.name.toLowerCase();
  const mentionedInWiki = matchesPolityInText(lowerHaystack, other, strictOverlap);
  if (!mentionedInWiki && distanceKm > 4200 && other.maxAreaKm2 < 1_000_000) return null;
  const overlapYears = Math.max(1, Math.min(focal.to, other.to) - Math.max(focal.from, other.from));
  const areaScore = Math.log10(Math.max(1000, other.maxAreaKm2)) * 5;
  const proxScore = Math.max(0, 35 - distanceKm / 120);
  const predSuccBonus = excludeNames.has(lowerName) ? 6 : 0;
  const mentionScore = mentionedInWiki ? (strictOverlap ? 140 : 85) : 0;
  const score =
    mentionScore + areaScore + proxScore + Math.min(25, overlapYears / 25) + predSuccBonus;
  return { seed: other, distanceKm, mentionedInWiki, score };
}

/**
 * @internal exported for tests
 * Collect up to 25 contemporaneous candidate polities within 20y separation, prioritizing text matches.
 */
export function collectCandidatePolities(
  focal: SlottedPolitySeed,
  allPolities: readonly SlottedPolitySeed[],
  wikiHaystack: string,
  excludeNames: ReadonlySet<string>,
): CandidateNeighbor[] {
  const lowerHaystack = wikiHaystack.toLowerCase();
  const scored: CandidateNeighbor[] = [];
  for (const other of allPolities) {
    const candidate = scoreCandidateNeighbor(focal, other, lowerHaystack, excludeNames);
    if (candidate) scored.push(candidate);
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 25);
}

function sectionMatchesPolitySpan(
  heading: string,
  text: string,
  from: number,
  to: number,
): boolean {
  const sample = `${heading} ${text}`;
  for (const m of sample.matchAll(/\b(\d{3,4})\b/g)) {
    const yr = Number(m[1]);
    if (from >= 0 && yr >= from - 10 && yr <= to + 10) return true;
    if (from < 0 && yr >= Math.abs(to) - 10 && yr <= Math.abs(from) + 10) return true;
  }
  const minCentury = Math.floor(Math.max(1, Math.min(from, to)) / 100) + 1;
  const maxCentury = Math.floor(Math.max(1, Math.max(from, to)) / 100) + 1;
  for (const m of sample.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)[- ]centur/gi)) {
    const c = Number(m[1]);
    if (c >= minCentury && c <= maxCentury) return true;
  }
  return false;
}

function buildLinksHaystack(
  ctx: SynthesisWorkItem["ctx"],
  conflictLines: readonly string[],
): string {
  const wp = ctx.wp;
  const slices = collectArticleSectionSlices(wp, 9600, (sec) =>
    sectionMatchesPolitySpan(sec.heading, sec.paragraphs.join(" "), ctx.seed.from, ctx.seed.to),
  );
  return [
    wp?.leadSummary ?? "",
    ...(wp?.leadParagraphs.slice(0, 3).map((p) => p.text) ?? []),
    ...slices.map((s) => `${s.heading} ${s.body}`),
    ...conflictLines,
  ].join(" ");
}

function formatSpanAwareWikiExcerpts(ctx: SynthesisWorkItem["ctx"]): string[] {
  const wp = ctx.wp;
  if (!wp) return ["Wikipedia excerpt: none pinned (rely strictly on Wikidata/atlas facts)."];
  const slices = collectArticleSectionSlices(wp, 9600, (sec) =>
    sectionMatchesPolitySpan(sec.heading, sec.paragraphs.join(" "), ctx.seed.from, ctx.seed.to),
  );
  return [
    `Wikipedia article: ${ctx.wpTitle ?? wp.title}`,
    ...(wp.leadSummary ? [`Wikipedia lead summary: ${wp.leadSummary}`] : []),
    ...wp.leadParagraphs.slice(0, 3).map((p, i) => `Lead paragraph ${i + 1}: ${p.text}`),
    ...slices.map((s) => `Section "${s.heading}": ${s.body}`),
  ];
}

function buildLinksUserPrompt(
  item: SynthesisWorkItem,
  candidates: readonly CandidateNeighbor[],
  almanacConflictLines: readonly string[] = [],
): string {
  const { ctx } = item;
  const linksLines = formatPolityLinksSummary(ctx);
  const candLines = candidates.map(
    (c) =>
      `- targetSlug="${c.seed.slug}" | name="${c.seed.name}" | span=${formatYearSpan(c.seed.from, c.seed.to)} | region=${REGION_LABELS[c.seed.region]} | dist=${c.distanceKm} km${c.mentionedInWiki ? " | MENTIONED IN WIKI" : ""}`,
  );
  return [
    `CROSS-POLITY CONNECTION EXTRACTION (strictly within focal lifespan ${formatYearSpan(ctx.seed.from, ctx.seed.to)}):`,
    ...formatPolityHeader(ctx),
    ...(linksLines.length ? ["", ...linksLines] : []),
    ...(almanacConflictLines.length
      ? ["", "Documented conflicts within lifespan:", ...almanacConflictLines]
      : []),
    "",
    "NAMED TARGET POLITIES (choose targetSlug ONLY from these entries):",
    ...candLines,
    "",
    ...formatSpanAwareWikiExcerpts(ctx),
  ].join("\n");
}

async function loadSpanConflictLines(
  vault: Vault,
  seed: Pick<SlottedPolitySeed, "slug" | "from" | "to">,
): Promise<string[]> {
  const almanac = await vault.getEnrichmentPass("polity", seed.slug, "polity.almanac");
  const wars = Array.isArray(almanac?.payload?.warsAndShocks)
    ? (almanac.payload.warsAndShocks as Array<{
        year?: number;
        endYear?: number;
        dateLabel?: string;
        title?: string;
        opponents?: string;
        summary?: string;
      }>)
    : [];
  return wars
    .filter((w) => {
      if (typeof w.year !== "number") return false;
      const wEnd = typeof w.endYear === "number" ? w.endYear : w.year;
      return w.year <= seed.to && wEnd >= seed.from;
    })
    .slice(0, 8)
    .map(
      (w) =>
        `- ${w.dateLabel ?? w.year}: ${w.title ?? "Conflict"}${w.opponents ? ` (${w.opponents})` : ""} — ${(w.summary ?? "").slice(0, 220)}`,
    );
}

function validateLinkChronology(
  link: PolityGraphLink,
  index: number,
  focal: Pick<SlottedPolitySeed, "from" | "to">,
  target: SlottedPolitySeed | undefined,
  report: (path: (string | number)[], message: string) => void,
): void {
  if (!target) return;
  const sep = spanGapYears([target.from, target.to], focal.from, focal.to);
  if (sep > MAX_GRAPH_LINK_SPAN_GAP) {
    report(
      ["links", index, "targetSlug"],
      `Target "${target.slug}" span is ${sep}y outside focal lifespan (max ${MAX_GRAPH_LINK_SPAN_GAP}y).`,
    );
    return;
  }
  const labelSpan = parseYearLabelSpan(link.yearLabel);
  if (!labelSpan) return;
  const focalGap = spanGapYears(labelSpan, focal.from, focal.to);
  const targetGap = spanGapYears(labelSpan, target.from, target.to);
  if (focalGap > MAX_GRAPH_LINK_SPAN_GAP || targetGap > MAX_GRAPH_LINK_SPAN_GAP) {
    report(
      ["links", index, "yearLabel"],
      `yearLabel "${link.yearLabel}" falls outside focal (${focalGap}y gap) or target "${target.slug}" (${targetGap}y gap) lifespan (max ${MAX_GRAPH_LINK_SPAN_GAP}y).`,
    );
  }
}

function validateGraphLinkEntry(
  link: PolityGraphLink,
  index: number,
  focal: Pick<SlottedPolitySeed, "slug" | "from" | "to">,
  allowedBySlug: ReadonlyMap<string, SlottedPolitySeed>,
  allowedSourceIds: ReadonlySet<string>,
  seen: Set<string>,
  report: (path: (string | number)[], message: string) => void,
): void {
  if (link.targetSlug === focal.slug) {
    report(["links", index, "targetSlug"], "Cannot link polity to itself.");
  }
  const target = allowedBySlug.get(link.targetSlug);
  if (!target) {
    report(
      ["links", index, "targetSlug"],
      `Unknown targetSlug "${link.targetSlug}"; must copy verbatim from NAMED TARGET POLITIES.`,
    );
  }
  if (seen.has(link.targetSlug)) {
    report(["links", index, "targetSlug"], `Duplicate targetSlug "${link.targetSlug}".`);
  }
  seen.add(link.targetSlug);
  validateLinkChronology(link, index, focal, target, report);
  const speculative = SPECULATIVE_LINK_RE.exec(link.summary);
  if (speculative) {
    report(
      ["links", index, "summary"],
      `Speculative hedging "${speculative[0]}" is forbidden; omit unattested edges or state documented mechanism.`,
    );
  }
  const badCitation = link.citations.find((cid) => !allowedSourceIds.has(cid));
  if (badCitation !== undefined) {
    report(["links", index, "citations"], `Invalid citation ID "${badCitation}".`);
  }
}

function escapeRegex(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findContradictedCandidate(
  reason: string,
  focal: Pick<SlottedPolitySeed, "from" | "to">,
  allowedBySlug: ReadonlyMap<string, SlottedPolitySeed>,
): SlottedPolitySeed | undefined {
  for (const cand of allowedBySlug.values()) {
    if (cand.from > focal.to || cand.to < focal.from || cand.name.length < 4) continue;
    const terms = [cand.name, ...(POLITY_TEXT_ALIASES[cand.slug] ?? [])];
    for (const term of terms) {
      const esc = escapeRegex(term);
      const claimRe = new RegExp(
        `(?<!\\bno\\s+)(?<!\\bwithout\\s+)(?:\\b(?:war(?:fare)?\\s+(?:against|with)|ties?\\s+(?:run\\s+)?(?:mostly\\s+)?to|treat(?:y|ies)\\s+with|dealings?\\s+with|envoys?\\s+to)\\s+(?:the\\s+)?${esc}|\\b${esc}\\s+support\\s+for)(?![a-z0-9])`,
        "i",
      );
      if (claimRe.test(reason)) return cand;
    }
  }
  return undefined;
}

/**
 * @internal exported for tests
 * Build strict validation schema enforcing target whitelist, span bounds, container-leak, and contradiction checks.
 */
export function makeScopedLinksSchema(
  focal: Pick<SlottedPolitySeed, "slug" | "from" | "to">,
  allowedBySlug: ReadonlyMap<string, SlottedPolitySeed>,
  allowedSourceIds: ReadonlySet<string>,
) {
  return LinksGraphPayloadSchema.superRefine((data, ctx) => {
    const seen = new Set<string>();
    const report = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    for (const [i, link] of data.links.entries()) {
      validateGraphLinkEntry(link, i, focal, allowedBySlug, allowedSourceIds, seen, report);
    }
    if (data.links.length === 0 && data.noDocumentedLinksReason) {
      const leak =
        META_LEAK_RE.exec(data.noDocumentedLinksReason) ??
        AI_META_LEAK_RE.exec(data.noDocumentedLinksReason) ??
        NO_LINKS_REASON_CONTAINER_RE.exec(data.noDocumentedLinksReason) ??
        CHRONICLES_STUTTER_RE.exec(data.noDocumentedLinksReason);
      if (leak) {
        report(
          ["noDocumentedLinksReason"],
          `Container/prompt leak "${leak[0]}" is forbidden; name only the focal polity, span, region, and historical reason.`,
        );
      }
      const contradicted = findContradictedCandidate(
        data.noDocumentedLinksReason,
        focal,
        allowedBySlug,
      );
      if (contradicted) {
        report(
          ["noDocumentedLinksReason"],
          `You mentioned ${contradicted.name} (${contradicted.slug}) as a direct tie/war; either emit the attested edge using targetSlug='${contradicted.slug}' or explain clearly why that episode falls outside the focal span.`,
        );
      }
    }
  });
}

function canonicalizeLinksPayload(
  rawPayload: Record<string, unknown>,
  allowedBySlug: ReadonlyMap<string, SlottedPolitySeed>,
): Record<string, unknown> {
  const rawLinks = Array.isArray(rawPayload.links) ? (rawPayload.links as PolityGraphLink[]) : [];
  const reason =
    rawLinks.length === 0 && typeof rawPayload.noDocumentedLinksReason === "string"
      ? clampNoDocumentedLinksReason(rawPayload.noDocumentedLinksReason)
      : undefined;
  return {
    links: rawLinks.map((link) => ({
      ...link,
      targetName: allowedBySlug.get(link.targetSlug)?.name ?? link.targetName,
    })),
    ...(reason ? { noDocumentedLinksReason: reason } : {}),
  };
}

/** Synthesize canonical slug-verified cross-polity edges (`links.graph`) across polities. */
export async function runSynthesizeLinksGraph(opts: SynthesizePolitiesOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
  const models = createModelSelector(opts, DEFAULT_LINKS_MODEL);
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(16, opts.concurrency ?? 6));
  const maxUsd = opts.maxUsd ?? 0.6;
  const includeSparse = Boolean(opts.includeSparse || (opts.slugs && opts.slugs.length > 0));
  const strat = loadCliopatriaStratigraphy(join(rootDir, "data/raw/cliopatria-v0.2.0.zip"));
  const allPolities = assignPolitySlugs(strat.polities);
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const { queue, skipped, skippedSparse } = await collectNonSparsePolityPassQueue(
      rootDir,
      vault,
      opts,
      LINKS_PASS_ID,
      LINKS_PROMPT_VERSION,
      includeSparse,
    );

    if (opts.dryRun || queue.length === 0) {
      const mode = opts.dryRun ? "dry-run" : "up-to-date";
      console.log(
        `${LINKS_PASS_ID} (${mode}): ${queue.length} queued, ${skipped} skipped (sparse=${skippedSparse}), model=${models.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Running ${LINKS_PASS_ID} [${LINKS_PROMPT_VERSION}] on ${models.summary}: ${queue.length} polities (${skipped} skipped, sparse=${skippedSparse}), workers=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const conflictLines = await loadSpanConflictLines(vault, item.ctx.seed);
        const wikiText = buildLinksHaystack(item.ctx, conflictLines);
        const predSuccNames = new Set(
          [...item.ctx.predecessors, ...item.ctx.successors].map((p) => p.name.toLowerCase()),
        );
        const candidates = collectCandidatePolities(
          item.ctx.seed,
          allPolities,
          wikiText,
          predSuccNames,
        );
        const tierSpec = measurePolityEvidenceTier(item.ctx);
        if (candidates.length === 0) {
          const fallbackRecord = EnrichmentPassRecordSchema.parse({
            schemaVersion: 1,
            targetKind: "polity",
            slug: item.ctx.seed.slug,
            passId: LINKS_PASS_ID,
            domain: "links",
            promptVersion: LINKS_PROMPT_VERSION,
            model: "deterministic",
            synthesizedAt: new Date().toISOString(),
            evidenceSha256: item.evidenceSha256,
            evidenceTier: tierSpec.tier,
            citations: [...item.ctx.allowedSourceIds].slice(0, 2),
            payload: {
              links: [],
              noDocumentedLinksReason: buildFallbackNoDocumentedLinksReason(item.ctx.seed),
            },
          });
          await vault.putEnrichmentPass(fallbackRecord);
          return;
        }
        const allowedBySlug = new Map(candidates.map((c) => [c.seed.slug, c.seed]));
        const picked = models.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.ctx.seed.slug,
          targetKind: "polity",
          passId: LINKS_PASS_ID,
          domain: "links",
          promptVersion: LINKS_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: tierSpec.tier,
          allowedSourceIds: item.ctx.allowedSourceIds,
          payloadSchema: makeScopedLinksSchema(
            item.ctx.seed,
            allowedBySlug,
            item.ctx.allowedSourceIds,
          ),
          systemPrompt: LINKS_SYSTEM_PROMPT,
          userPrompt: buildLinksUserPrompt(item, candidates, conflictLines),
          repairHint:
            "Return valid raw JSON matching {links: 0-5 attested edges [{targetSlug (verbatim from NAMED TARGET POLITIES, unique, not self), targetName, relation, yearLabel (2-40 chars, inside both spans within 20y), summary (24-260 chars, explicitly attested in the supplied evidence, zero outside memory or speculative hedging), citations}], citations} — or if none are attested in the supplied evidence, {links: [], noDocumentedLinksReason (20-280 chars, plain historian prose naming only the focal polity/era/region with zero container words like roster/excerpt/peers/notes/here/available article/these contemporary states), citations}. Omit noDocumentedLinksReason when links is non-empty.",
          ...picked,
          reasoningEffort,
          maxTokens: 1600,
          temperature: 0.35,
          state,
        });
        await vault.putEnrichmentPass({
          ...record,
          payload: canonicalizeLinksPayload(record.payload, allowedBySlug),
        });
      },
      (item) => item.ctx.seed.slug,
      models.isOpencodePool,
    );

    return finishPassBatch(LINKS_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}
