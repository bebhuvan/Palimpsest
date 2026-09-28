import { z } from "zod";
import { LicenceSchema, SourceSchema } from "./provenance";

/** The facts behind the disclosure block at the foot of every generated page (I16). */
export const DisclosureSchema = z.object({
  writer: z.string().min(1),
  /**
   * Null until a different model has graded every sentence (I8). A page without an audit
   * renders as a preview that says so, and publish refuses it: the disclosure never claims
   * a check that did not happen.
   */
  audit: z
    .object({
      auditor: z.string().min(1),
      sentencesAudited: z.number().int().positive(),
      fusedPer100: z.number().min(0).max(100),
    })
    .nullable(),
  translatedFrom: z.array(z.string().min(2)),
  generated: z.iso.date(),
  build: z.string().min(1),
  licences: z
    .array(
      z.object({ source: SourceSchema, licence: LicenceSchema, attribution: z.string().min(1) }),
    )
    .min(1),
});
export type Disclosure = z.infer<typeof DisclosureSchema>;
