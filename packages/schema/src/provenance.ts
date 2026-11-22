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
});
export type MediaAsset = z.infer<typeof MediaAssetSchema>;
