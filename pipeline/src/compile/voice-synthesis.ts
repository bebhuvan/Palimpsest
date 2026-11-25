import { formatYear, REGION_LABELS, VoiceCorePayloadSchema } from "@palimpsest/schema";
import { type CatalogDotWorkItem, runCatalogDotSynthesis } from "./catalog-dot-synthesis.ts";
import { VOICE_CATALOG, type VoiceCatalogEntry } from "./catalogs/layers/voice-catalog.ts";
import { type BatchPassOptions, formatWikiPromptLines } from "./llm-batch.ts";

export const VOICE_PASS_ID = "voice.core";
export const VOICE_PROMPT_VERSION = "voice-v1.0";
const DEFAULT_VOICE_MODEL = "opencode-go/hy4-flash-free";

const VOICE_SYSTEM_PROMPT = `You write lucid, vivid, human-scaled introductions to primary historical writings—inscriptions, letters, travelogues, chronicles, poems, and treatises—for Palimpsest.

MISSION:
Bring the voice and its material survival to life using ONLY facts grounded in the supplied notes:
- Explain who wrote, dictated, carved, or chanted this work, in what language or script, and on what medium (clay tablet, wooden leaf, stone stele, bark paper, parchment, palm leaf, printed pamphlet).
- Show what everyday reality, political tension, voyage, grievance, or scientific observation the text preserves—and how it survived to reach modern readers.
- Write in plain, fluent English for curious non-specialists. Explain unfamiliar script or literary terms naturally.
- Never fabricate quotes, line counts, dates, or provenance details outside the supplied notes.

OUTPUT FIELDS:
- "author": 4-115 chars. Concise attribution naming the author, ruler, scribe, or community behind the voice.
- "work": 6-155 chars. Clean title and medium/language cue for the primary text or inscription.
- "blurb": 45-290 chars. Two crisp sentences explaining what this voice records and why it still matters across regions.
- "detail": OPTIONAL 30-285 chars. One concrete verified archival trace—how it was excavated, translated, preserved, or what sharp human detail sits inside the text. OMIT if sparse.
- "citations": array of exact string IDs copied verbatim from "Allowed citation IDs".

GUARDRAILS:
- Zero AI clichés ("testament", "tapestry", "beacon", "vibrant", "complex web", "pivotal", "forever changed").
- Zero meta-prompt leaks ("the packet", "evidence packet", "supplied notes", "according to sources") and zero academic parentheticals like "Smith (2012)".
- End every sentence cleanly on words and punctuation (never trail off with "c." or "ca.").
- Return ONLY raw JSON matching {"author": "...", "work": "...", "blurb": "...", "detail": "...", "citations": [...]}.`;

function buildVoiceUserPrompt(item: CatalogDotWorkItem<VoiceCatalogEntry>): string {
  const { entry, wp, slices, strata, allowedSourceIds } = item;
  const wikiLines = formatWikiPromptLines(wp, slices, {
    missingLine:
      "Wikipedia excerpt: unavailable (stick strictly to catalog anchor facts and sovereignty strata below).",
  });
  return [
    "PRIMARY HISTORICAL VOICE RECORD:",
    `Title: ${entry.name} (${entry.kind} · ${formatYear(entry.year)})`,
    `Region: ${REGION_LABELS[entry.region]} · Coordinates: (${entry.coords[0].toFixed(2)}, ${entry.coords[1].toFixed(2)})`,
    `Attribution: ${entry.fallbackAuthor}`,
    `Work anchor: ${entry.fallbackWork}`,
    ...(strata.length ? [`Sovereignty strata at site: ${strata.join("; ")}`] : []),
    `Allowed citation IDs (EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    "",
    ...wikiLines,
  ].join("\n");
}

/** Synthesize global primary historical voices (`voice.core`) for the Voices globe layer. */
export async function runSynthesizeVoices(opts: BatchPassOptions = {}) {
  return runCatalogDotSynthesis(
    {
      passId: VOICE_PASS_ID,
      targetKind: "voice",
      domain: "mind",
      promptVersion: VOICE_PROMPT_VERSION,
      defaultModel: DEFAULT_VOICE_MODEL,
      label: "Primary-voice",
      unitNoun: "voices",
      catalog: VOICE_CATALOG,
      payloadSchema: VoiceCorePayloadSchema,
      systemPrompt: VOICE_SYSTEM_PROMPT,
      repairHint:
        "Return valid raw JSON matching {author (3-120 chars), work (4-160 chars), blurb (40-310 chars), optional detail (25-295 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
      score: (e) => (e.year < 1500 ? 25 : 12),
      buildUserPrompt: buildVoiceUserPrompt,
    },
    opts,
  );
}
