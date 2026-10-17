import { z } from "zod";
import { BlockSchema, blockParties, PointSchema, partyRecords, RulerEntrySchema } from "./blocks";
import { DisclosureSchema } from "./disclosure";
import { type Paragraph, ParagraphSchema, RecordIdSchema, wordCount } from "./prose";
import { CommonsImageSchema, SourcePinSchema } from "./provenance";
import { RecordKindSchema } from "./record";
import { BandIdSchema, DimensionSchema, RegionSchema } from "./taxonomy";
import { DateRoleSchema, HistoricalDateSchema, YearSchema } from "./time";

/** In view introduces the moment through at least this many developments (BUILD_PLAN §4.3). */
export const IN_VIEW_MIN_PARAGRAPHS = 3;

export const DossierUnitSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("year"), year: YearSchema }),
  z.object({ kind: z.literal("place-era"), place: RecordIdSchema, band: BandIdSchema }),
]);
export type DossierUnit = z.infer<typeof DossierUnitSchema>;

/** A portrait or object with its one-line caption (a paragraph, so its names are doors). */
const FigureSchema = z.object({
  record: RecordIdSchema,
  image: CommonsImageSchema.optional(),
  caption: ParagraphSchema,
});

const TimelineEntrySchema = z.object({
  date: HistoricalDateSchema,
  text: ParagraphSchema,
});

/** Lineage drawn from data (teacher → student, influence, succession); never model-written. */
const TreeSchema = z.object({
  kind: z.enum(["teaching", "influence", "succession", "family"]),
  edges: z
    .array(z.object({ from: RecordIdSchema, to: RecordIdSchema }))
    .min(2, "a tree needs at least two edges to be worth drawing"),
});

export const ChapterSchema = z.object({
  dimension: DimensionSchema,
  /** A short gated prose title ("Anatomies and heavens"); the dimension is its kicker. */
  title: z.string().min(1).max(80),
  // No ceilings on content (owner, 2026-09-28): length follows the evidence, and the gates
  // (closed world, restatement, "longer than source") are what refuse padding.
  paragraphs: z.array(ParagraphSchema).min(1),
  figures: z.array(FigureSchema),
  timeline: z.array(TimelineEntrySchema).optional(),
  tree: TreeSchema.optional(),
  /** Register entries whose blocks render inline beside this chapter's prose (the scout picks). */
  featured: z.array(RecordIdSchema).optional(),
});
export type Chapter = z.infer<typeof ChapterSchema>;

/**
 * One admitted person, event or work, with a note as long as its evidence in this unit
 * supports: the register is where a dossier's breadth lives (V1's 1543 carried 211 such
 * notes). The heading is the record's name from data, never model output; the notes are
 * gated prose like any chapter's.
 */
const RegisterEntrySchema = z
  .object({
    record: RecordIdSchema,
    heading: z.string().min(1).max(120),
    kind: RecordKindSchema,
    dimension: DimensionSchema,
    region: RegionSchema.optional(),
    date: HistoricalDateSchema.optional(),
    /** What `date` marks (born, died, published…); present only with a date. */
    dateRole: DateRoleSchema.optional(),
    image: CommonsImageSchema.optional(),
    /** Where the entry happened or lived, for the dossier's map; from data, never a model. */
    point: PointSchema.optional(),
    /** The specimen block its kind earns (a battle's sides, a work's title page), from data. */
    block: BlockSchema.optional(),
    notes: z.array(ParagraphSchema).min(1),
  })
  .refine((entry) => entry.dateRole === undefined || entry.date !== undefined, {
    message: "a date role needs the date it describes",
    path: ["dateRole"],
  });

const PrimaryVoiceSchema = z.object({
  quote: z.string().min(1).max(600),
  work: RecordIdSchema,
  date: HistoricalDateSchema,
  translatedFrom: z.string().min(2).optional(),
  source: SourcePinSchema,
});

const EchoSchema = z.object({
  target: DossierUnitSchema,
  note: ParagraphSchema,
});

/**
 * Minimum narrative prose (In view + chapters) before a dossier may publish (I2, owner
 * 2026-09-28): a publish threshold, not a target. There is no ceiling; a thinner result
 * renders the honest-gap state. The register adds depth on top and never counts here.
 */
export const PROSE_FLOOR_WORDS: Readonly<Record<DossierUnit["kind"], number>> = {
  year: 2500,
  "place-era": 1500,
};

export const DossierSchema = z
  .object({
    unit: DossierUnitSchema,
    title: z.string().min(1),
    inView: z.array(ParagraphSchema).min(IN_VIEW_MIN_PARAGRAPHS),
    flowedIn: z.array(TimelineEntrySchema),
    /** One per dimension at most (refined below), so never more than the fifteen dimensions. */
    chapters: z.array(ChapterSchema).min(1),
    primaryVoice: PrimaryVoiceSchema.optional(),
    born: z.array(FigureSchema),
    died: z.array(FigureSchema),
    echoes: z.array(EchoSchema),
    curiosities: z.array(ParagraphSchema),
    register: z.array(RegisterEntrySchema),
    /** Who held the ground in this unit: polities alive, with rulers where the evidence names them. */
    rulers: z.array(RulerEntrySchema),
    disclosure: DisclosureSchema,
    sources: z.array(SourcePinSchema).min(1),
  })
  .superRefine((dossier, ctx) => {
    const dimensions = dossier.chapters.map((chapter) => chapter.dimension);
    if (new Set(dimensions).size !== dimensions.length) {
      ctx.addIssue({ code: "custom", message: "a dimension appears in two chapters" });
    }
    const leadingProse: Paragraph[] = [
      ...dossier.inView,
      ...dossier.chapters.flatMap((chapter) => chapter.paragraphs),
    ];
    const floor = PROSE_FLOOR_WORDS[dossier.unit.kind];
    if (wordCount(leadingProse) < floor) {
      ctx.addIssue({ code: "custom", message: `below the ${floor}-word prose floor (I2)` });
    }
    const registered = dossier.register.map((entry) => entry.record);
    if (new Set(registered).size !== registered.length) {
      ctx.addIssue({ code: "custom", message: "a record appears twice in the register" });
    }
    const withBlocks = new Set(
      dossier.register.filter((entry) => entry.block !== undefined).map((entry) => entry.record),
    );
    for (const chapter of dossier.chapters) {
      for (const record of chapter.featured ?? []) {
        if (!withBlocks.has(record)) {
          ctx.addIssue({
            code: "custom",
            message: `chapter features ${record}, which has no block in the register`,
          });
        }
      }
    }
  });
export type Dossier = z.infer<typeof DossierSchema>;

/** Every record a dossier names; publish verifies each one ships (I3). */
export function dossierRecordIds(dossier: Dossier): Set<string> {
  const ids = new Set(proseParagraphs(dossier).flatMap((p) => p.doors.map((door) => door.record)));
  for (const id of [...figureRecords(dossier), ...visualRecords(dossier)]) ids.add(id);
  if (dossier.primaryVoice) ids.add(dossier.primaryVoice.work);
  if (dossier.unit.kind === "place-era") ids.add(dossier.unit.place);
  return ids;
}

function proseParagraphs(dossier: Dossier): Paragraph[] {
  return [
    ...dossier.inView,
    ...dossier.flowedIn.map((entry) => entry.text),
    ...dossier.chapters.flatMap((chapter) => [
      ...chapter.paragraphs,
      ...chapter.figures.map((figure) => figure.caption),
      ...(chapter.timeline ?? []).map((entry) => entry.text),
    ]),
    ...dossier.born.map((figure) => figure.caption),
    ...dossier.died.map((figure) => figure.caption),
    ...dossier.echoes.map((echo) => echo.note),
    ...dossier.curiosities,
    ...dossier.register.flatMap((entry) => entry.notes),
  ];
}

function figureRecords(dossier: Dossier): string[] {
  return [
    ...dossier.chapters.flatMap((chapter) => [
      ...chapter.figures.map((figure) => figure.record),
      ...(chapter.tree?.edges ?? []).flatMap((edge) => [edge.from, edge.to]),
    ]),
    ...[...dossier.born, ...dossier.died].map((figure) => figure.record),
  ];
}

function visualRecords(dossier: Dossier): string[] {
  return [
    ...dossier.register.flatMap((entry) => [
      entry.record,
      ...(entry.block ? partyRecords(blockParties(entry.block)) : []),
    ]),
    ...dossier.rulers.flatMap((ruler) => partyRecords([ruler.polity, ruler.ruler])),
  ];
}
