import { z } from "zod";

export const QidSchema = z.string().regex(/^Q[1-9]\d*$/, "invalid Wikidata QID");
export type Qid = z.infer<typeof QidSchema>;

const SourceKindSchema = z.enum([
  "wikipedia",
  "wikidata",
  "commons",
  "cliopatria",
  "chandler",
  "glottolog",
  "paper-lanterns",
  "akshara",
  "wikisource",
  "museum-cc0",
]);
export type SourceKind = z.infer<typeof SourceKindSchema>;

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
  url: z.string().url().optional(),
  license: z.string().min(1),
  note: z.string().optional(),
});
export type SourceCitation = z.infer<typeof SourceCitationSchema>;

export const MediaAssetSchema = z.object({
  url: z.string().url(),
  alt: z.string().min(1),
  credit: z.string().min(1),
  license: z.string().min(1),
  sourceUrl: z.string().url().optional(),
});
export type MediaAsset = z.infer<typeof MediaAssetSchema>;
