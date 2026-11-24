import { join } from "node:path";
import {
  formatYearSpan,
  haversineKm,
  LinksGraphPayloadSchema,
  type PolityGraphLink,
  REGION_LABELS,
} from "@atlas/schema";
import { Vault } from "../vault/index.ts";
import { loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import {
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  runBoundedConcurrency,
} from "./llm-batch.ts";
import { assignPolitySlugs, type SlottedPolitySeed } from "./polity-briefs.ts";
import {
  collectNonSparsePolityPassQueue,
  formatPolityHeader,
  formatPolityLinksSummary,
  formatWikiExcerpts,
  measurePolityEvidenceTier,
  type SynthesisWorkItem,
  type SynthesizePolitiesOptions,
} from "./polity-synthesis.ts";

export const LINKS_PASS_ID = "links.graph";
export const LINKS_PROMPT_VERSION = "links-v1.0";
const DEFAULT_LINKS_MODEL = "opencode-go/hy4-flash-free";

const LINKS_SYSTEM_PROMPT = `You build verified cross-polity relationship edges for Atlas of When.

MISSION:
Extract between 1 and 5 concrete, historically grounded connections between the focal polity and OTHER contemporary or overlapping polities listed in "VERIFIED CANDIDATE TARGET POLITIES".
Every edge MUST represent a real documented interaction in the supplied historical notes:
- "trade": maritime or caravan commerce, silver/silk/spice corridors, treaty ports, merchant diasporas, monetary flows.
- "war": campaigns, sieges, border clashes, conquests, naval battles, or sustained rivalries.
- "diplomacy": embassies, peace treaties, royal marriages, alliances, or recognition.
- "vassalage": tribute missions, suzerainty, client kingdoms, protectorates, or provincial absorption.
- "faith": pilgrimages, monastic/scholarly exchanges, religious missions, sectarian ties, or script spread.
- "science": translation movements, astronomical/medical/cartographic exchange, shared printing or navigation knowledge.

STRICT RULES:
- ONLY use targetSlug values copied VERBATIM from the "VERIFIED CANDIDATE TARGET POLITIES" list. NEVER invent a slug or link a polity to itself.
- NEVER emit two links to the same targetSlug.
- OMIT weak or speculative ties. Two rock-solid documented connections beat five vague ones.
- Write crisp, vivid, human prose grounded strictly in the supplied notes—zero AI clichés ("tapestry", "testament", "beacon", "vibrant", "complex web", "pivotal"), zero meta-prompt words ("the packet", "supplied notes", "archive records"), zero parenthetical citations like "Smith (2010)".
- "yearLabel": 2-38 chars concise date or span (e.g. "c. 125–220 CE", "1526–1555 CE", "751 CE").
- "summary": 28-245 chars explaining the exact concrete tie (goods, battle, embassy, tribute, translation, or treaty).
- "citations": exact IDs copied verbatim from "Allowed citation IDs" in both each link and the top-level "citations" array.
- Return ONLY raw JSON: {"links": [{"targetSlug": "...", "targetName": "...", "relation": "trade|war|diplomacy|vassalage|faith|science", "yearLabel": "...", "summary": "...", "citations": [...]}], "citations": [...]}.`;

interface CandidateNeighbor {
  seed: SlottedPolitySeed;
  distanceKm: number;
  mentionedInWiki: boolean;
  score: number;
}

function collectCandidatePolities(
  focal: SlottedPolitySeed,
  allPolities: readonly SlottedPolitySeed[],
  wikiHaystack: string,
  excludeNames: ReadonlySet<string>,
): CandidateNeighbor[] {
  const lowerHaystack = wikiHaystack.toLowerCase();
  const scored: CandidateNeighbor[] = [];
  for (const other of allPolities) {
    if (other.slug === focal.slug) continue;
    if (other.from > focal.to + 40 || other.to < focal.from - 40) continue;
    const distanceKm = Math.round(haversineKm(focal.coords, other.coords));
    const lowerName = other.name.toLowerCase();
    const mentionedInWiki =
      lowerName.length >= 4 && lowerHaystack.length > 0 && lowerHaystack.includes(lowerName);
    if (!mentionedInWiki && distanceKm > 4200 && other.maxAreaKm2 < 1_000_000) continue;
    const overlapYears = Math.max(
      1,
      Math.min(focal.to, other.to) - Math.max(focal.from, other.from),
    );
    const areaScore = Math.log10(Math.max(1000, other.maxAreaKm2)) * 5;
    const proxScore = Math.max(0, 35 - distanceKm / 120);
    const predSuccBonus = excludeNames.has(lowerName) ? 6 : 0;
    const score =
      (mentionedInWiki ? 85 : 0) +
      areaScore +
      proxScore +
      Math.min(25, overlapYears / 25) +
      predSuccBonus;
    scored.push({ seed: other, distanceKm, mentionedInWiki, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 20);
}

function buildLinksUserPrompt(
  item: SynthesisWorkItem,
  candidates: readonly CandidateNeighbor[],
): string {
  const { ctx } = item;
  const linksLines = formatPolityLinksSummary(ctx);
  const candLines = candidates.map(
    (c) =>
      `- targetSlug="${c.seed.slug}" | name="${c.seed.name}" | span=${formatYearSpan(c.seed.from, c.seed.to)} | region=${REGION_LABELS[c.seed.region]} | dist=${c.distanceKm} km${c.mentionedInWiki ? " | MENTIONED IN WIKI" : ""}`,
  );
  return [
    "CROSS-POLITY CONNECTION EXTRACTION:",
    ...formatPolityHeader(ctx),
    ...(linksLines.length ? ["", ...linksLines] : []),
    "",
    "VERIFIED CANDIDATE TARGET POLITIES (choose targetSlug ONLY from this list):",
    ...candLines,
    "",
    ...formatWikiExcerpts(ctx),
  ].join("\n");
}

function validateGraphLinkEntry(
  link: PolityGraphLink,
  index: number,
  focalSlug: string,
  allowedBySlug: ReadonlyMap<string, SlottedPolitySeed>,
  allowedSourceIds: ReadonlySet<string>,
  seen: Set<string>,
  report: (path: (string | number)[], message: string) => void,
): void {
  if (link.targetSlug === focalSlug) {
    report(["links", index, "targetSlug"], "Cannot link polity to itself.");
  }
  if (!allowedBySlug.has(link.targetSlug)) {
    report(
      ["links", index, "targetSlug"],
      `Unknown targetSlug "${link.targetSlug}"; must copy verbatim from candidate list.`,
    );
  }
  if (seen.has(link.targetSlug)) {
    report(["links", index, "targetSlug"], `Duplicate targetSlug "${link.targetSlug}".`);
  }
  seen.add(link.targetSlug);
  const badCitation = link.citations.find((cid) => !allowedSourceIds.has(cid));
  if (badCitation !== undefined) {
    report(["links", index, "citations"], `Invalid citation ID "${badCitation}".`);
  }
}

function makeScopedLinksSchema(
  focalSlug: string,
  allowedBySlug: ReadonlyMap<string, SlottedPolitySeed>,
  allowedSourceIds: ReadonlySet<string>,
) {
  return LinksGraphPayloadSchema.superRefine((data, ctx) => {
    const seen = new Set<string>();
    const report = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    for (const [i, link] of data.links.entries()) {
      validateGraphLinkEntry(link, i, focalSlug, allowedBySlug, allowedSourceIds, seen, report);
    }
  });
}

function canonicalizeLinksPayload(
  rawPayload: Record<string, unknown>,
  allowedBySlug: ReadonlyMap<string, SlottedPolitySeed>,
): Record<string, unknown> {
  const rawLinks = Array.isArray(rawPayload.links) ? (rawPayload.links as PolityGraphLink[]) : [];
  return {
    links: rawLinks.map((link) => ({
      ...link,
      targetName: allowedBySlug.get(link.targetSlug)?.name ?? link.targetName,
    })),
  };
}

/** Synthesize canonical slug-verified cross-polity edges (`links.graph`) across major polities. */
export async function runSynthesizeLinksGraph(opts: SynthesizePolitiesOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
  const modelSpec = opts.modelSpec ?? DEFAULT_LINKS_MODEL;
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(8, opts.concurrency ?? 6));
  const maxUsd = opts.maxUsd ?? 0.6;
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
    );

    if (opts.dryRun || queue.length === 0) {
      const mode = opts.dryRun ? "dry-run" : "up-to-date";
      console.log(
        `${LINKS_PASS_ID} (${mode}): ${queue.length} queued, ${skipped} skipped (sparse=${skippedSparse}), model=${modelSpec}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Running ${LINKS_PASS_ID} [${LINKS_PROMPT_VERSION}] on ${modelSpec}: ${queue.length} polities (${skipped} skipped, sparse=${skippedSparse}), workers=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const wikiText = [
          item.ctx.wp?.leadSummary ?? "",
          ...(item.ctx.wp?.sections.map((s) => `${s.heading} ${s.paragraphs.join(" ")}`) ?? []),
        ].join(" ");
        const predSuccNames = new Set(
          [...item.ctx.predecessors, ...item.ctx.successors].map((p) => p.name.toLowerCase()),
        );
        const candidates = collectCandidatePolities(
          item.ctx.seed,
          allPolities,
          wikiText,
          predSuccNames,
        );
        if (candidates.length === 0) return;
        const allowedBySlug = new Map(candidates.map((c) => [c.seed.slug, c.seed]));
        const tierSpec = measurePolityEvidenceTier(item.ctx);
        const record = await generateAndRepairPassRecord({
          slug: item.ctx.seed.slug,
          targetKind: "polity",
          passId: LINKS_PASS_ID,
          domain: "links",
          promptVersion: LINKS_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: tierSpec.tier === "rich" ? "rich" : "medium",
          allowedSourceIds: item.ctx.allowedSourceIds,
          payloadSchema: makeScopedLinksSchema(
            item.ctx.seed.slug,
            allowedBySlug,
            item.ctx.allowedSourceIds,
          ),
          systemPrompt: LINKS_SYSTEM_PROMPT,
          userPrompt: buildLinksUserPrompt(item, candidates),
          repairHint:
            "Return valid raw JSON matching {links: [{targetSlug (MUST be from VERIFIED CANDIDATE TARGET POLITIES, unique, not self), targetName, relation, yearLabel, summary (24-260 chars), citations (exact IDs from Allowed citation IDs)}], citations} with zero AI clichés or meta-prompt words.",
          modelSpec,
          fallbackModelSpec: opts.fallbackModelSpec,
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
      modelSpec.startsWith("opencode-go/"),
    );

    return finishPassBatch(LINKS_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}
