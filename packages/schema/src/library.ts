import { z } from "zod";
import { WorldRegionSchema } from "./lenses.ts";
import { YearSchema } from "./time.ts";

/**
 * A book from one of the great scanning libraries, as the Library shelves show it. It is a
 * catalogue entry, not a text: the scan is read at the Internet Archive.
 *
 * Two dates answer two questions. `printedYear` is when this copy was printed (the catalogue's
 * date). `aboutFrom`/`aboutTo` is the period the book is about, read from its library subject
 * headings ("Art -- Italy -- 16th century"). Either may be the reason a book sits on a year's shelf.
 */
export const LibraryBookSchema = z
  .object({
    id: z.string().regex(/^ia:[A-Za-z0-9._-]+$/),
    iaId: z.string().min(1),
    title: z.string().min(1).max(300),
    creator: z.string().min(1).max(160).optional(),
    creatorBorn: YearSchema.optional(),
    creatorDied: YearSchema.optional(),
    printedYear: YearSchema,
    /** The catalogue date looks like a placeholder (1 January of a round century). */
    printedYearUncertain: z.boolean(),
    printedPlace: z.string().min(1).max(80).optional(),
    printedRegion: WorldRegionSchema.optional(),
    aboutFrom: YearSchema.optional(),
    aboutTo: YearSchema.optional(),
    /** Region the subject headings place the book in. Absent when they name no place we know. */
    region: WorldRegionSchema.optional(),
    /** MARC language code as the library gave it, e.g. "fre", "chi". */
    lang: z.string().min(2).max(8).optional(),
    subjects: z.array(z.string().min(1).max(200)).max(6),
    /** Catalogued as "Early works to 1800": written before 1800, whenever printed. */
    earlyWork: z.boolean(),
    library: z.string().min(1).max(80),
    volumes: z.number().int().min(1),
    otherIaIds: z.array(z.string().min(1)).max(40),
    pages: z.number().int().positive().optional(),
    downloads: z.number().int().nonnegative(),
    importance: z.number().min(0).max(100),
  })
  .refine((b) => (b.aboutFrom === undefined) === (b.aboutTo === undefined), {
    message: "aboutFrom and aboutTo come together",
  })
  .refine((b) => b.aboutFrom === undefined || b.aboutTo === undefined || b.aboutTo >= b.aboutFrom, {
    path: ["aboutTo"],
    message: "aboutTo must not precede aboutFrom",
  });
export type LibraryBook = z.infer<typeof LibraryBookSchema>;

/** Which of a book's two dates puts it on a year's shelf. */
export const LibraryAxisSchema = z.enum(["printed", "about"]);
export type LibraryAxis = z.infer<typeof LibraryAxisSchema>;

export const LibraryQueryResponseSchema = z.object({
  schemaVersion: z.literal(1),
  year: YearSchema,
  window: z.number().int().min(0).max(500),
  axis: LibraryAxisSchema,
  total: z.number().int().nonnegative(),
  regions: z.record(WorldRegionSchema, z.number().int().nonnegative()),
  books: z.array(LibraryBookSchema),
});
export type LibraryQueryResponse = z.infer<typeof LibraryQueryResponseSchema>;
