import { z } from "zod";
import { EntitySummariesSchema } from "./atlas.ts";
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
  /** The page's own place, another in it, where a route leaves the sheet, or a realm's name on its land. */
  kind: z.enum(["here", "place", "leaving", "land"]),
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

/** A realm's one map, and its outline as its borders moved. */
export const RealmSheetSchema = z.object({
  schemaVersion: z.literal(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  /** The year whose borders the map shows: the realm's widest, or the nearest we hold. */
  year: YearSchema,
  /** A realm spread over the globe is shown on a map of the whole world. */
  world: z.boolean(),
  /** False where no border has been drawn for the realm, so the map marks only a point. */
  bordered: z.boolean(),
  /** One picture serves every screen: a phone shows its middle, with names set out for it. */
  wide: MapSheetSchema,
  tall: MapSheetSchema,
  /** Which of the old-atlas washes tints the realm. */
  wash: z.number().int().nonnegative(),
  /** Outlines on one scale, oldest first; empty where the borders hardly moved. */
  shapes: z.array(z.object({ year: YearSchema, d: z.string().startsWith("M") })),
});
export type RealmSheet = z.infer<typeof RealmSheetSchema>;

/** What a realm's own page needs beyond its brief, kept in the same file so that it costs no other. */
const RealmNotesSchema = z.object({
  sheet: RealmSheetSchema,
  /** The people and things with pages of their own that the realm's text names. */
  doors: EntitySummariesSchema,
  /** Wars in the site's own list of conflicts that the realm's account leaves out. */
  wars: z.array(z.object({ name: z.string().min(1), year: YearSchema })),
});
export type RealmNotes = z.infer<typeof RealmNotesSchema>;
export const RealmPageSchema = z.object({ page: RealmNotesSchema });

/** A trail's whole route, and a small map of each stop on it. */
const TrailSheetsSchema = z.object({
  world: z.boolean(),
  wide: MapSheetSchema,
  tall: MapSheetSchema,
  stops: z.array(z.string().startsWith("/sheets/")),
});
export type TrailSheets = z.infer<typeof TrailSheetsSchema>;
export const TrailPageSchema = z.object({ page: TrailSheetsSchema });

/** The land round one point, which stands in the middle of it. */
const PointMapSchema = z.object({
  src: z.string().startsWith("/sheets/"),
  w: z.number().int().positive(),
  h: z.number().int().positive(),
});
export type PointMap = z.infer<typeof PointMapSchema>;
/** What a person, place or thing is shown by where it has no picture: a realm's map, or its own point. */
export const EntityMapsSchema = z.object({
  realms: z.record(z.string(), z.string()),
  points: z.record(z.string(), PointMapSchema),
});

/** Every realm on the map in one of the side-by-side years. */
const YearSheetSchema = z.object({
  wide: MapSheetSchema,
  tall: MapSheetSchema,
  realms: z.number().int().nonnegative(),
  /** The largest by land, largest first. */
  largest: z.array(z.object({ name: z.string(), slug: z.string().nullable() })),
});
export type YearSheet = z.infer<typeof YearSheetSchema>;
export const YearSheetsSchema = z.record(z.string(), YearSheetSchema);

/** What the pages that list everything draw. */
export const ListMapsSchema = z.object({
  /** The largest realms of each part of the world, in outline. */
  realms: z.record(
    z.string(),
    z.object({ d: z.string().startsWith("M"), wash: z.number().int().nonnegative() }),
  ),
  /** Every realm that was ever among the atlas's largest of a year, in a small, plain outline. */
  largest: z.record(z.string(), z.string().startsWith("M")),
  /** Stories with no picture among their people and things, by the land they stand on. */
  stories: z.record(z.string(), PointMapSchema),
  trails: z.object({
    ground: PointMapSchema,
    /** Each trail as a phone shows it, on a map of its own. */
    tall: z.record(z.string(), MapSheetSchema),
  }),
});
/** Every trail as it lies on the one map of the world, fetched by a screen wide enough to show it. */
export const TrailWaysSchema = z.record(
  z.string(),
  MapSheetSchema.pick({ routes: true, marks: true }),
);
export type TrailWays = z.infer<typeof TrailWaysSchema>;
export type ListMaps = z.infer<typeof ListMapsSchema>;

export const ShortSheetsSchema = z.record(
  z.string(),
  z.object({ wide: MapSheetSchema, tall: MapSheetSchema }),
);

/** What the home page's globe is drawn from: its pictures, and the realm each story stood in. */
export const OpeningMapsSchema = z.object({
  /** The world unrolled at each width: degrees to the nearest coast, and shaded relief. */
  globe: z
    .array(z.object({ width: z.number().int(), coast: z.string(), relief: z.string() }))
    .min(1),
  realms: z.record(
    z.string(),
    z.object({
      wash: z.number().int().nonnegative(),
      land: z.array(z.array(z.array(z.tuple([z.number(), z.number()])))),
    }),
  ),
});
export type OpeningMaps = z.infer<typeof OpeningMapsSchema>;

/** How many of a year's largest realms the atlas sets beside its map. */
export const LARGEST_SHOWN = 6;
