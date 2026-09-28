import { z } from "zod";
import { DisclosureSchema } from "./disclosure";
import { ParagraphSchema, RecordIdSchema } from "./prose";
import { CommonsImageSchema, QidSchema, SourcePinSchema } from "./provenance";
import { RegionSchema } from "./taxonomy";
import { DateSpanSchema } from "./time";

export const RECORD_KINDS = [
  "person",
  "polity",
  "place",
  "event",
  "conflict",
  "work",
  "structure",
  "group",
  "language",
  "society",
  "hazard",
] as const;
export const RecordKindSchema = z.enum(RECORD_KINDS);

/** Narrative relations only; administrative predicates resolve identity and are never shown. */
export const RELATION_KINDS = [
  "born-in",
  "died-in",
  "lived-in",
  "ruled",
  "fought-in",
  "commanded",
  "part-of",
  "created",
  "located-in",
  "teacher-of",
  "student-of",
  "influenced-by",
  "succeeded",
  "parent-of",
  "spoken-in",
] as const;
const RelationSchema = z.object({
  kind: z.enum(RELATION_KINDS),
  target: RecordIdSchema,
  span: DateSpanSchema.optional(),
});

const NameSchema = z.object({
  name: z.string().min(1),
  lang: z.string().min(2).optional(),
  span: DateSpanSchema.optional(),
});

const LocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

const OutboundLinkSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
});

/** Every named thing on every page resolves to one of these (I3). */
export const RecordSchema = z.object({
  id: RecordIdSchema,
  kind: RecordKindSchema,
  qid: QidSchema.optional(),
  name: z.string().min(1),
  /** Period-appropriate names with the spans they held (Constantinople until 1930). */
  names: z.array(NameSchema),
  span: DateSpanSchema.optional(),
  location: LocationSchema.optional(),
  region: RegionSchema.optional(),
  /** I1: no record ships without prose. */
  summary: ParagraphSchema,
  image: CommonsImageSchema.optional(),
  relations: z.array(RelationSchema),
  outbound: z.array(OutboundLinkSchema),
  sources: z.array(SourcePinSchema).min(1),
  disclosure: DisclosureSchema.optional(),
});
export type HistoryRecord = z.infer<typeof RecordSchema>;
