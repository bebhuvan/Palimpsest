import { DiscoveryCorePayloadSchema, formatYear, REGION_LABELS } from "@palimpsest/schema";
import { type CatalogDotWorkItem, runCatalogDotSynthesis } from "./catalog-dot-synthesis.ts";
import { DISCOVERY_CATALOG } from "./catalogs/layers/discovery-catalog.ts";
import type { DiscoveryCatalogEntry } from "./catalogs/layers/discovery-catalog-types.ts";
import { type BatchPassOptions, formatWikiPromptLines } from "./llm-batch.ts";

export const DISCOVERY_PASS_ID = "discovery.core";
export const DISCOVERY_PROMPT_VERSION = "discovery-v1.0";
const DEFAULT_DISCOVERY_MODEL = "opencode-go/hy4-flash-free";

const DISCOVERY_SYSTEM_PROMPT = `You write lucid, rigorous, cross-cultural introductions to global breakthroughs in mathematics, science, medicine, invention, art, literature, philosophy, and heterodox mavericks for Palimpsest.

MISSION:
Explain this human creation clearly using ONLY facts grounded in the supplied notes:
- Name who pioneered or crafted it, how it solved a problem or challenged convention in its setting, and what prior ideas or tools from other cultures flowed into or grew out of it.
- Keep explanations vivid and plain-spoken for curious non-specialists. Translate technical, mathematical, or artistic terms cleanly without watering down accuracy.
- Never fabricate names, theorems, dates, measurements, or influences absent from the supplied notes.

OUTPUT FIELDS:
- "creator": 4-160 chars. Concise attribution naming the thinker, guild, artist, scientist, or collective tradition.
- "breakthrough": 12-180 chars. Crisp statement of the mathematical rule, experiment, technique, book, painting, or philosophical shift achieved.
- "blurb": 45-290 chars. Two clear sentences explaining why this breakthrough mattered and how it braided across places or centuries.
- "detail": OPTIONAL 30-285 chars. One concrete grounded detail—an instrument, equation, pigment, manuscript survival, or lively historical irony. OMIT if sparse.
- "citations": array of exact string IDs copied verbatim from "Allowed citation IDs".

GUARDRAILS:
- Zero AI clichés ("testament", "tapestry", "beacon", "vibrant", "complex web", "pivotal", "forever changed").
- Zero meta-prompt leaks ("the packet", "evidence packet", "supplied notes", "according to sources") and zero academic parentheticals like "Smith (2012)".
- End every sentence cleanly on words and punctuation (never trail off with "c." or "ca.").
- Return ONLY raw JSON matching {"creator": "...", "breakthrough": "...", "blurb": "...", "detail": "...", "citations": [...]}.`;

/** Synthesize global breakthroughs (`discovery.core`) for the Craft, Science & Art layer. */
export async function runSynthesizeDiscoveries(opts: BatchPassOptions = {}) {
  return runCatalogDotSynthesis(
    {
      passId: DISCOVERY_PASS_ID,
      targetKind: "discovery",
      domain: "mind",
      promptVersion: DISCOVERY_PROMPT_VERSION,
      defaultModel: DEFAULT_DISCOVERY_MODEL,
      label: "Discovery",
      unitNoun: "discoveries",
      catalog: DISCOVERY_CATALOG,
      payloadSchema: DiscoveryCorePayloadSchema,
      systemPrompt: DISCOVERY_SYSTEM_PROMPT,
      repairHint:
        "Return valid raw JSON matching {creator (4-160 chars), breakthrough (12-180 chars), blurb (40-310 chars), optional detail (25-295 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
      score: (e: DiscoveryCatalogEntry) => (e.kind === "maverick" || e.year < 1600 ? 24 : 14),
      buildUserPrompt: (item: CatalogDotWorkItem<DiscoveryCatalogEntry>) => {
        const e = item.entry;
        const lines = [
          `HISTORICAL DISCOVERY & CREATION · ${e.kind.toUpperCase()} (${formatYear(e.year)})`,
          `Subject: ${e.name}`,
          `Creator anchor: ${e.fallbackCreator}`,
          `Breakthrough anchor: ${e.fallbackBreakthrough}`,
          `Coords & region: (${e.coords[0].toFixed(2)}, ${e.coords[1].toFixed(2)}) · ${REGION_LABELS[e.region]}`,
          ...(item.strata.length > 0 ? [`Sovereignty strata: ${item.strata.join("; ")}`] : []),
          `Allowed citation IDs (EXACT strings): ${[...item.allowedSourceIds].join(", ")}`,
          "",
          ...formatWikiPromptLines(item.wp, item.slices, {
            missingLine:
              "Wikipedia excerpt: unavailable (ground strictly in anchor lines and strata above).",
          }),
        ];
        return lines.join("\n");
      },
    },
    opts,
  );
}
