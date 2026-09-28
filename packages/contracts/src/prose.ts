import { z } from "zod";

export const RecordIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "record ids are lowercase kebab-case slugs");
export type RecordId = z.infer<typeof RecordIdSchema>;

/** A link attached at verified character offsets. Models never write links (I7). */
const DoorSchema = z
  .object({
    start: z.number().int().nonnegative(),
    end: z.number().int().positive(),
    record: RecordIdSchema,
  })
  .refine((door) => door.start < door.end, "a door spans at least one character");
export type Door = z.infer<typeof DoorSchema>;

const PROSE_ORIGINS = ["generated", "assembled", "curated"] as const;

/**
 * One paragraph of reader-facing prose. `evidence` holds the short labels of the packet
 * items the paragraph rests on, so an audit can re-open exactly what the writer saw.
 */
export const ParagraphSchema = z
  .object({
    text: z.string().min(1),
    doors: z.array(DoorSchema),
    origin: z.enum(PROSE_ORIGINS),
    evidence: z.array(z.string().min(1)),
  })
  .superRefine((paragraph, ctx) => {
    let previousEnd = 0;
    for (const door of paragraph.doors) {
      if (door.end > paragraph.text.length) {
        ctx.addIssue({ code: "custom", message: `door ${door.record} runs past the text` });
      }
      if (door.start < previousEnd) {
        ctx.addIssue({
          code: "custom",
          message: `door ${door.record} overlaps or is out of order`,
        });
      }
      const anchor = paragraph.text.slice(door.start, door.end);
      if (anchor.trim() !== anchor) {
        ctx.addIssue({ code: "custom", message: `door ${door.record} anchor has edge whitespace` });
      }
      previousEnd = door.end;
    }
    if (paragraph.origin === "generated" && paragraph.evidence.length === 0) {
      ctx.addIssue({ code: "custom", message: "generated prose must cite its evidence" });
    }
  });
export type Paragraph = z.infer<typeof ParagraphSchema>;

export function wordCount(paragraphs: readonly Paragraph[]): number {
  return paragraphs.reduce((total, p) => total + p.text.split(/\s+/).filter(Boolean).length, 0);
}
