import { BeliefCorePayloadSchema, formatYear, REGION_LABELS } from "@palimpsest/schema";
import { type CatalogDotWorkItem, runCatalogDotSynthesis } from "./catalog-dot-synthesis.ts";
import { BELIEF_CATALOG, type BeliefCatalogEntry } from "./catalogs/layers/belief-catalog.ts";
import { type BatchPassOptions, formatWikiPromptLines } from "./llm-batch.ts";

export const BELIEF_PASS_ID = "belief.core";
export const BELIEF_PROMPT_VERSION = "belief-v1.0";
const DEFAULT_BELIEF_MODEL = "opencode-go/hy4-flash-free";

const BELIEF_SYSTEM_PROMPT = `You write lucid, concrete, non-devotional histories of sacred sites, script birthplaces, libraries, monasteries, universities, and pilgrimage centers for Palimpsest.

MISSION:
Explain how faiths, writing systems, translation movements, architecture, and daily devotion traveled alongside trade routes, patronage, and empires—using ONLY facts grounded in the supplied notes.
- Show concrete mechanics: who paid for the temple, madrasa, or monastery (merchants, queens, kings, artisan guilds, land endowments), what scripts or languages met there, what books, inscriptions, or astronomical instruments were produced, and how pilgrims or conquerors transformed the site.
- Write in plain, warm, vivid English for curious non-specialists. Explain specialized terms (abugida, waqf, vihara, marae, shuyuan, stela) naturally in prose.
- Never invent dates, dimensions, manuscript totals, or founders outside the supplied notes.

OUTPUT FIELDS:
- "tradition": 8-150 chars. Concise phrase naming the faiths, scripts, or intellectual traditions centered here.
- "legacy": 15-175 chars. One sharp phrase explaining what ideas, writing systems, architecture, or pilgrimages radiated outward from this site.
- "blurb": 45-280 chars. Two clean sentences describing what happened here in human hands and why it reshaped a wider region.
- "detail": OPTIONAL 30-285 chars. One concrete verified physical trace, inscription, architectural feat, translation breakthrough, or surviving artifact from the notes. OMIT if sparse.
- "citations": array of exact string IDs copied verbatim from "Allowed citation IDs".

GUARDRAILS:
- Zero AI clichés ("testament", "tapestry", "beacon", "vibrant", "complex web", "pivotal", "forever changed").
- Zero meta-prompt leaks ("the packet", "evidence packet", "supplied notes", "according to sources") and zero academic parentheticals like "Smith (2012)".
- End every sentence cleanly on words and punctuation (never trail off with "c." or "ca.").
- Return ONLY raw JSON matching {"tradition": "...", "legacy": "...", "blurb": "...", "detail": "...", "citations": [...]}.`;

function buildBeliefUserPrompt(item: CatalogDotWorkItem<BeliefCatalogEntry>): string {
  const { entry, wp, slices, strata, allowedSourceIds } = item;
  const wikiLines = formatWikiPromptLines(wp, slices, {
    missingLine:
      "Wikipedia excerpt: unavailable (stick strictly to catalog anchor facts and sovereignty strata below).",
  });
  return [
    "FAITH, SCRIPT & LEARNING SITE RECORD:",
    `Site: ${entry.name} (${entry.kind} · ${formatYear(entry.year)})`,
    `Region: ${REGION_LABELS[entry.region]} · Coordinates: (${entry.coords[0].toFixed(2)}, ${entry.coords[1].toFixed(2)})`,
    `Traditions: ${entry.fallbackTradition}`,
    `Anchor legacy: ${entry.fallbackLegacy}`,
    ...(strata.length ? [`Sovereignty strata at site: ${strata.join("; ")}`] : []),
    `Allowed citation IDs (EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    "",
    ...wikiLines,
  ].join("\n");
}

/** Synthesize global sacred sites, script birthplaces, universities & pilgrimage hubs (`belief.core`). */
export async function runSynthesizeBeliefs(opts: BatchPassOptions = {}) {
  return runCatalogDotSynthesis(
    {
      passId: BELIEF_PASS_ID,
      targetKind: "belief",
      domain: "mind",
      promptVersion: BELIEF_PROMPT_VERSION,
      defaultModel: DEFAULT_BELIEF_MODEL,
      label: "Belief-site",
      unitNoun: "sites",
      catalog: BELIEF_CATALOG,
      payloadSchema: BeliefCorePayloadSchema,
      systemPrompt: BELIEF_SYSTEM_PROMPT,
      repairHint:
        "Return valid raw JSON matching {tradition (4-160 chars), legacy (12-180 chars), blurb (40-310 chars), optional detail (25-295 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
      score: (e) => (e.kind === "script" || e.kind === "learning" ? 20 : 12),
      buildUserPrompt: buildBeliefUserPrompt,
    },
    opts,
  );
}
