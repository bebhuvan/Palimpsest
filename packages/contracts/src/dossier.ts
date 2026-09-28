import { z } from "zod";
import { DisclosureSchema } from "./disclosure";
import { type Paragraph, ParagraphSchema, RecordIdSchema, wordCount } from "./prose";
import { CommonsImageSchema, SourcePinSchema } from "./provenance";
import { BandIdSchema, DimensionSchema } from "./taxonomy";
import { HistoricalDateSchema, YearSchema } from "./time";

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
  paragraphs: z.array(ParagraphSchema).min(1).max(4),
  figures: z.array(FigureSchema).max(6),
  timeline: z.array(TimelineEntrySchema).max(12).optional(),
  tree: TreeSchema.optional(),
});
export type Chapter = z.infer<typeof ChapterSchema>;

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

/** Minimum prose above the first list (I2), by unit. */
export const PROSE_FLOOR_WORDS: Readonly<Record<DossierUnit["kind"], number>> = {
  year: 600,
  "place-era": 400,
};

export const DossierSchema = z
  .object({
    unit: DossierUnitSchema,
    title: z.string().min(1),
    inView: z.array(ParagraphSchema).min(3).max(6),
    flowedIn: z.array(TimelineEntrySchema).max(8),
    chapters: z.array(ChapterSchema).min(1).max(6),
    primaryVoice: PrimaryVoiceSchema.optional(),
    born: z.array(FigureSchema),
    died: z.array(FigureSchema),
    echoes: z.array(EchoSchema).max(5),
    curiosities: z.array(ParagraphSchema).max(3),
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
  });
export type Dossier = z.infer<typeof DossierSchema>;

/** Every record a dossier names; publish verifies each one ships (I3). */
export function dossierRecordIds(dossier: Dossier): Set<string> {
  const paragraphs: Paragraph[] = [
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
  ];
  const ids = new Set(paragraphs.flatMap((p) => p.doors.map((door) => door.record)));
  for (const chapter of dossier.chapters) {
    for (const figure of chapter.figures) ids.add(figure.record);
    for (const edge of chapter.tree?.edges ?? []) {
      ids.add(edge.from);
      ids.add(edge.to);
    }
  }
  for (const figure of [...dossier.born, ...dossier.died]) ids.add(figure.record);
  if (dossier.primaryVoice) ids.add(dossier.primaryVoice.work);
  if (dossier.unit.kind === "place-era") ids.add(dossier.unit.place);
  return ids;
}
