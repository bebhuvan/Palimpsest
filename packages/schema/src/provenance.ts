import { z } from "zod";

/** Links rendered on the site: http or https only, so a harvested `javascript:` URL fails closed. */
export const HttpUrlSchema = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "only http(s) URLs are allowed");

export const QidSchema = z.string().regex(/^Q[1-9]\d*$/, "invalid Wikidata QID");
export type Qid = z.infer<typeof QidSchema>;

const SourceKindSchema = z.enum([
  "wikipedia",
  "wikidata",
  "commons",
  "cliopatria",
  "chandler",
  "modelski",
  "glottolog",
  "paper-lanterns",
  "akshara",
  "wikisource",
  "wikiquote",
  "museum-cc0",
  "gutenberg",
  "standard-ebooks",
  "internet-archive",
  "librivox",
]);
export type SourceKind = z.infer<typeof SourceKindSchema>;

export const PdBasisSchema = z.enum([
  "pd-worldwide",
  "pd-us",
  "pd-india",
  "cc0",
  "cc-by",
  "cc-by-sa",
]);
export type PdBasis = z.infer<typeof PdBasisSchema>;

export const MuseumProviderSchema = z.enum(["met", "aic", "cma", "nomisma", "smithsonian"]);
export type MuseumProvider = z.infer<typeof MuseumProviderSchema>;

export const MUSEUM_PROVIDER_LABELS: Record<MuseumProvider, string> = {
  met: "The Met",
  aic: "Art Institute of Chicago",
  cma: "Cleveland Museum of Art",
  nomisma: "Nomisma.org",
  smithsonian: "Smithsonian Open Access",
};

export function verifyCitationIds(
  sourceIds: Set<string>,
  ids: readonly string[],
  path: (string | number)[],
  ctx: z.RefinementCtx,
): void {
  for (const id of ids) {
    if (!sourceIds.has(id)) {
      ctx.addIssue({
        code: "custom",
        path,
        message: `Dangling citation "${id}" not present in sources`,
      });
    }
  }
}

export const SourcePinSchema = z.object({
  source: SourceKindSchema,
  key: z.string().min(1),
  revision: z.string().min(1),
  retrieved: z.string().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  licence: z.string().min(1),
});
export type SourcePin = z.infer<typeof SourcePinSchema>;

export const SourceCitationSchema = z.object({
  id: z.string().min(1),
  source: SourceKindSchema,
  title: z.string().min(1),
  url: HttpUrlSchema.optional(),
  license: z.string().min(1),
  pdBasis: PdBasisSchema.optional(),
  note: z.string().optional(),
});
export type SourceCitation = z.infer<typeof SourceCitationSchema>;

export const MediaAssetSchema = z.object({
  url: HttpUrlSchema,
  alt: z.string().min(1),
  credit: z.string().min(1),
  license: z.string().min(1),
  sourceUrl: HttpUrlSchema.optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  /** Pixel-grounded visual reading points (2–3 concrete observations visible in the image). */
  lookClosely: z.array(z.string().min(10).max(240)).min(1).max(3).optional(),
});
export type MediaAsset = z.infer<typeof MediaAssetSchema>;

export const ModelAttributionSchema = z.object({
  model: z.string().min(1),
  promptVersion: z.string().min(1).optional(),
  synthesizedAt: z.string().min(1).optional(),
});
export type ModelAttribution = z.infer<typeof ModelAttributionSchema>;

const MODEL_DISPLAY_NAMES: Record<string, string> = {
  "anthropic/claude-haiku-5-5": "Claude Haiku 5.5",
  "anthropic/claude-haiku-4-5-20251001": "Claude Haiku 4.5",
  "anthropic/claude-sonnet-5-5": "Claude Sonnet 5.5",
  "anthropic/claude-opus-5-5": "Claude Opus 5.5",
  "deepseek/deepseek-flash": "DeepSeek v4.1 Flash",
  "deepseek/deepseek-v4-pro": "DeepSeek v4 Pro",
  "meta/muse-ember-1.1": "Meta Muse Ember 1.1",
  "fireworks/firerouter": "Fireworks Firerouter",
  "fireworks/nexus": "Fireworks Nexus",
  "fireworks/auto": "Fireworks Auto",
  "gemini/gemini-3.8-flash": "Gemini 3.8 Flash",
  "gemini/gemini-4-hydrogen": "Gemini 4 Hydrogen",
  "gemini/gemini-4-argon": "Gemini 4 Argon",
  "gemini/gemini-4-carbon": "Gemini 4 Carbon",
  "gemini/gemini-4-neon": "Gemini 4 Neon",
  "moonshot/kimi-k2.6": "Kimi K2.6",
  "moonshot/kimi-k3": "Kimi K3",
  "moonshot/kimi-k3.1-pro": "Kimi K3.1 Pro",
  "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b": "Nemotron 3.5 Super VL",
  "nvidia/minimaxai/minimax-m3.1-flash": "MiniMax M3.1 Flash",
  "openai/gpt-6-luna": "GPT-6 Luna",
  "opencode-go/hungerg-free": "HungerG",
  "opencode-go/hy4-flash-free": "HY4 Flash",
  "opencode-go/beam-free": "Beam",
  "opencode-go/iceman-contributor-free": "Iceman",
  "opencode-go/deepseek-v4.1-flash": "DeepSeek v4.1 Flash",
  "opencode/deepseek-v4.1-flash-free": "DeepSeek v4.1 Flash",
  "opencode/mimo-v2.6-flash-free": "MiMo v2.6 Flash",
  "zai/glm-5.3-flash": "GLM-5.3 Flash",
};

/** Format a route/model identifier such as `openai/gpt-6-luna` into a clean reader-facing label. */
export function formatModelDisplayName(modelSpec: string): string {
  const trimmed = modelSpec.trim();
  const known = MODEL_DISPLAY_NAMES[trimmed];
  if (known) return known;
  const raw = trimmed.split("/").pop() ?? trimmed;
  const cleaned = raw.replace(/-free$/i, "");
  return cleaned
    .split("-")
    .filter(Boolean)
    .map((part) => {
      if (/^v\d/i.test(part)) return part.toLowerCase();
      if (part.length <= 3 && /\d/.test(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

export const WikiLinkSchema = z.object({
  label: z.string().min(1).max(80),
  url: HttpUrlSchema,
});
export type WikiLink = z.infer<typeof WikiLinkSchema>;

export const BacklinkSchema = z.object({
  kind: z.enum(["dossier", "polity", "trail", "entity"]),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(120),
  relation: z.string().min(1).max(80).optional(),
});
export type Backlink = z.infer<typeof BacklinkSchema>;

export const CuratedFairUseQuoteSchema = z.object({
  id: z.string().min(1),
  quote: z.string().min(40).max(420),
  author: z.string().min(1).max(120),
  workTitle: z.string().min(1).max(160),
  sourceLabel: z.string().min(1).max(80),
  url: HttpUrlSchema,
  yearLabel: z.string().min(1).max(48).optional(),
  note: z.string().min(1).max(200).optional(),
});
export type CuratedFairUseQuote = z.infer<typeof CuratedFairUseQuoteSchema>;
