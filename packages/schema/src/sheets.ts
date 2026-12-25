import { z } from "zod";
import { YearSchema } from "./time.ts";

/** Where a name stands about its point. `none` keeps the point and leaves the name to the page. */
export const NAME_SIDES = [
  "right",
  "left",
  "above",
  "below",
  "upright",
  "downright",
  "upleft",
  "downleft",
  "none",
] as const;

const SheetMarkSchema = z.object({
  /** Percent across and down the sheet. */
  x: z.number(),
  y: z.number(),
  name: z.string(),
  side: z.enum(NAME_SIDES),
  /** The story's own place, another place in it, or where a route leaves the sheet. */
  kind: z.enum(["here", "place", "leaving"]),
});
export type SheetMark = z.infer<typeof SheetMarkSchema>;

const MapSheetSchema = z.object({
  w: z.number().int().positive(),
  h: z.number().int().positive(),
  /** The drawn land, one file for each width it is offered in, narrowest first. */
  files: z
    .array(z.object({ src: z.string().startsWith("/sheets/"), width: z.number().int().positive() }))
    .min(1),
  /** Recorded contacts, as paths in the sheet's own units. */
  routes: z.array(z.string().startsWith("M")),
  /** A crossing told in lives: one point for each person killed on it, in the sheet's units. */
  lives: z.array(z.tuple([z.number(), z.number()])).optional(),
  marks: z.array(SheetMarkSchema),
});
export type MapSheet = z.infer<typeof MapSheetSchema>;

/** Everything a story page draws that is worked out ahead of time (`npm run sheets`). */
export const StorySheetsSchema = z.object({
  schemaVersion: z.literal(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  wide: MapSheetSchema,
  tall: MapSheetSchema,
  /** The realm washed in colour on both sheets, as its borders stood in the story's year. */
  realm: z.string().min(1).nullable(),
  /** Who has held the story's own ground, oldest first. */
  ground: z.array(
    z.object({
      name: z.string().min(1),
      slug: z.string().min(1).nullable(),
      from: YearSchema,
      to: YearSchema,
    }),
  ),
  /** The year each step of the story turns on, or null where its text does not settle one. */
  turns: z.array(YearSchema.nullable()),
});
export type StorySheets = z.infer<typeof StorySheetsSchema>;
