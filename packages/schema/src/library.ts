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
    /** Clean readable English display title (translated or shortened); original stays in `title`. */
    englishTitle: z.string().min(1).max(160).optional(),
    /** Grounded 1–2 sentence note written from the book's own opening pages. */
    description: z.string().min(15).max(520).optional(),
    /** Model that generated `description` / `englishTitle` for transparent colophon labelling. */
    descriptionModel: z.string().min(1).max(80).optional(),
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

/** Widest year window the shelf asks for (the Culture page's widest is ±50). */
export const LIBRARY_MAX_WINDOW = 50;
/** Deepest page offset served: deep offsets make D1 read every skipped row. */
export const LIBRARY_MAX_OFFSET = 600;

export const LibraryQueryResponseSchema = z.object({
  schemaVersion: z.literal(1),
  year: YearSchema,
  window: z.number().int().min(0).max(LIBRARY_MAX_WINDOW),
  axis: LibraryAxisSchema,
  total: z.number().int().nonnegative(),
  regions: z.record(WorldRegionSchema, z.number().int().nonnegative()),
  books: z.array(LibraryBookSchema),
});
export type LibraryQueryResponse = z.infer<typeof LibraryQueryResponseSchema>;

/**
 * Tables of the `palimpsest-library` D1, shared by the pipeline that writes them and the Worker
 * that reads them. The shelf reads a year window, most-read first. Ranking every book within its printed year (and
 * year and region) lets the worker read only each year's top rows instead of the whole window;
 * the count tables give the per-region totals without touching the books at all.
 */
export const LIBRARY_SCHEMA_SQL = [
  "DROP TABLE IF EXISTS library_fts;",
  "DROP TABLE IF EXISTS library_books;",
  "DROP TABLE IF EXISTS library_year_counts;",
  "DROP TABLE IF EXISTS library_period_counts;",
  "CREATE TABLE library_books (id TEXT PRIMARY KEY, printed_year INTEGER NOT NULL, year_rank INTEGER, year_region_rank INTEGER, about_from INTEGER, about_to INTEGER, region TEXT, importance REAL NOT NULL, payload_json TEXT NOT NULL);",
  "CREATE INDEX idx_library_year_rank ON library_books(printed_year, year_rank) WHERE year_rank IS NOT NULL;",
  "CREATE INDEX idx_library_year_region_rank ON library_books(region, printed_year, year_region_rank) WHERE year_region_rank IS NOT NULL;",
  "CREATE INDEX idx_library_about ON library_books(about_from, about_to) WHERE about_from IS NOT NULL;",
  "CREATE TABLE library_year_counts (printed_year INTEGER NOT NULL, region TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (printed_year, region));",
  "CREATE TABLE library_period_counts (about_from INTEGER NOT NULL, about_to INTEGER NOT NULL, region TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (about_from, about_to, region));",
].join("\n");

/** MARC language codes (and the full names some catalogues use) → English names. */
const LANGUAGE_NAMES: Readonly<Record<string, string>> = {
  eng: "English",
  fre: "French",
  ger: "German",
  ita: "Italian",
  lat: "Latin",
  dut: "Dutch",
  spa: "Spanish",
  por: "Portuguese",
  rus: "Russian",
  grc: "Ancient Greek",
  gre: "Greek",
  swe: "Swedish",
  dan: "Danish",
  nor: "Norwegian",
  cze: "Czech",
  pol: "Polish",
  hun: "Hungarian",
  cat: "Catalan",
  rum: "Romanian",
  fin: "Finnish",
  wel: "Welsh",
  gle: "Irish",
  frm: "Middle French",
  fro: "Old French",
  enm: "Middle English",
  ang: "Old English",
  chi: "Chinese",
  jpn: "Japanese",
  kor: "Korean",
  ara: "Arabic",
  per: "Persian",
  ota: "Ottoman Turkish",
  tur: "Turkish",
  urd: "Urdu",
  heb: "Hebrew",
  yid: "Yiddish",
  san: "Sanskrit",
  hin: "Hindi",
  ben: "Bengali",
  tam: "Tamil",
  tel: "Telugu",
  mar: "Marathi",
  pan: "Punjabi",
  guj: "Gujarati",
  pli: "Pali",
  tib: "Tibetan",
  arm: "Armenian",
  geo: "Georgian",
  syr: "Syriac",
  cop: "Coptic",
  gez: "Ge'ez",
  akk: "Akkadian",
  egy: "Egyptian",
  nah: "Nahuatl",
  haw: "Hawaiian",
  may: "Malay",
  ind: "Indonesian",
  vie: "Vietnamese",
  tha: "Thai",
  swa: "Swahili",
};
const LANGUAGE_BY_NAME = new Map(Object.values(LANGUAGE_NAMES).map((n) => [n.toLowerCase(), n]));

/**
 * A plain line written from the catalogue alone (no model): the book's language and up to two of its
 * library subject headings. "Early works to 1800" is dropped: it says how old the printing is, not
 * what the book is about.
 */
export function libraryBookLine(book: Pick<LibraryBook, "lang" | "subjects">): string | undefined {
  const code = book.lang?.toLowerCase().replace(/[.,;\s]+$/, "");
  const language =
    code === undefined ? undefined : (LANGUAGE_NAMES[code] ?? LANGUAGE_BY_NAME.get(code));
  const subjects = [
    ...new Set(
      book.subjects.map((s) =>
        s
          .split(/\s*--\s*/)
          .filter((part) => part !== "" && !/^early works to \d+/i.test(part))
          .join(" — ")
          .replace(/[.,;\s]+$/, ""),
      ),
    ),
  ]
    .filter((s) => s !== "")
    .slice(0, 2);
  const parts = [
    ...(language !== undefined ? [`In ${language}`] : []),
    ...(subjects.length > 0 ? [`Subjects: ${subjects.join("; ")}`] : []),
  ];
  return parts.length > 0 ? parts.join(" · ") : undefined;
}
