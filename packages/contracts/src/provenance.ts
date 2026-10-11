import { z } from "zod";

export const SOURCES = [
  "wikidata",
  "wikipedia",
  "wikisource",
  "commons",
  "cliopatria",
  "glottolog",
  "pleiades",
  "periodo",
  "reba-chandler",
  "openhistoricalmap",
  "natural-earth",
] as const;
export const SourceSchema = z.enum(SOURCES);
export type Source = z.infer<typeof SourceSchema>;

/** Licences we may ship (BUILD_PLAN §6.4). GPL and academic-only data never reach a build. */
export const LICENCES = [
  "CC0-1.0",
  "public-domain",
  "CC-BY-3.0",
  "CC-BY-4.0",
  "CC-BY-SA-3.0",
  "CC-BY-SA-4.0",
  "ODbL-1.0",
  "CC-BY-NC-4.0",
  "CC-BY-NC-SA-4.0",
] as const;
export const LicenceSchema = z.enum(LICENCES);
export type Licence = z.infer<typeof LicenceSchema>;

export const NON_COMMERCIAL_LICENCES: ReadonlySet<Licence> = new Set([
  "CC-BY-NC-4.0",
  "CC-BY-NC-SA-4.0",
]);

export const Sha256Schema = z.string().regex(/^[0-9a-f]{64}$/, "sha256 hex digest");
export const QidSchema = z.string().regex(/^Q[1-9][0-9]*$/, "Wikidata item id");
export type Qid = z.infer<typeof QidSchema>;

/** One fetched source object, pinned to the exact bytes a build used. */
export const SourcePinSchema = z.object({
  source: SourceSchema,
  /** The source's own key: a QID, "en:Fall of Constantinople", a dataset version. */
  key: z.string().min(1),
  revision: z.string().min(1),
  retrieved: z.iso.date(),
  sha256: Sha256Schema,
  licence: LicenceSchema,
});
export type SourcePin = z.infer<typeof SourcePinSchema>;

/** A Wikimedia Commons image, hotlinked (never copied) with its required attribution. */
export const CommonsImageSchema = z.object({
  file: z.string().regex(/^File:.+/, "Commons file title"),
  // Commons now serves thumbnails from thumb.wikimedia.org and small originals from upload.
  thumbUrl: z
    .url()
    .refine(
      (url) =>
        url.startsWith("https://upload.wikimedia.org/") ||
        url.startsWith("https://thumb.wikimedia.org/"),
      { message: "thumbnails are served from Wikimedia's image hosts" },
    ),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  author: z.string().min(1),
  /** Displayed verbatim: Commons licences are many, and hotlinking does not relicense them. */
  licenceName: z.string().min(1),
  // Rendered as a link: only a web address may become an href.
  licenceUrl: z.url({ protocol: /^https?$/ }).optional(),
  alt: z.string().min(1),
});
export type CommonsImage = z.infer<typeof CommonsImageSchema>;
